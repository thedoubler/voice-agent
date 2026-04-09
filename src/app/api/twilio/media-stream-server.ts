/**
 * Standalone WebSocket Server for Twilio Media Streams
 * 
 * Manual audio bridging between Twilio and OpenAI Realtime API
 * (without @openai/agents-extensions due to version incompatibility)
 * 
 * Run this with:
 * ts-node src/app/api/twilio/media-stream-server.ts
 */

import 'dotenv/config';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import { parse } from 'url';
import { RealtimeAgent } from '@openai/agents/realtime';
import { promises as fs } from 'fs';
import path from 'path';

// Audio conversion functions (inlined to avoid ESM import issues)
function ulawToPCM(ulawBuffer: Buffer): Int16Array {
  const pcm = new Int16Array(ulawBuffer.length);
  for (let i = 0; i < ulawBuffer.length; i++) {
    const ulawByte = ulawBuffer[i];
    const sign = (ulawByte & 0x80) ? -1 : 1;
    const exponent = (ulawByte & 0x70) >> 4;
    const mantissa = ulawByte & 0x0F;
    
    if (exponent === 0) {
      pcm[i] = sign * (mantissa << 3) + 132;
    } else {
      pcm[i] = sign * (((mantissa << 3) + 132) << (exponent - 1));
    }
  }
  return pcm;
}

function pcmToUlaw(pcm16: Int16Array): Buffer {
  const ulaw = Buffer.alloc(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    let sample = pcm16[i];
    const sign = (sample >> 8) & 0x80;
    if (sign !== 0) sample = -sample;
    if (sample > 32635) sample = 32635;
    
    sample += 0x84;
    let exponent = 7;
    for (let exp = 0; exp < 8; exp++) {
      if (sample <= (0x1F << (exp + 2))) {
        exponent = exp;
        break;
      }
    }
    
    const mantissa = (sample >> (exponent + 3)) & 0x0F;
    ulaw[i] = ~(sign | (exponent << 4) | mantissa);
  }
  return ulaw;
}

function convertTwilioAudioToOpenAI(pcmuBuffer: Buffer): Float32Array {
  const pcm16 = ulawToPCM(pcmuBuffer);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = Math.max(-1, Math.min(1, pcm16[i] / 32768.0));
  }
  return float32;
}

function convertOpenAIAudioToTwilio(float32Array: Float32Array): Buffer {
  const pcm16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const sample = Math.max(-1, Math.min(1, float32Array[i]));
    pcm16[i] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
  }
  return pcmToUlaw(pcm16);
}

// Types for call result collection
interface CollectedAnswer {
  questionIndex: number;
  question: string;
  answer: string;
  timestamp: string;
}

interface TranscriptEntry {
  role: 'agent' | 'caller';
  text: string;
  timestamp: string;
}

interface CallResult {
  callSid: string;
  phoneNumber: string;
  callStartTime: string;
  callEndTime: string;
  durationSeconds: number;
  questions: string[];
  answers: CollectedAnswer[];
  transcript: TranscriptEntry[];
  status: 'completed' | 'partial' | 'no-questions';
}

// Store active sessions
const activeSessions = new Map<string, {
  twilioWs: WebSocket;
  openaiWs: WebSocket | null;
  agentConfig: RealtimeAgent[];
  isConnected: boolean;
  // Call result collection state
  collectedAnswers: CollectedAnswer[];
  transcript: TranscriptEntry[];
  callStartTime: string;
  phoneNumber: string;
  questions: string[];
}>();

// Save call results to disk
async function saveCallResults(callSid: string, sessionData: {
  collectedAnswers: CollectedAnswer[];
  transcript: TranscriptEntry[];
  callStartTime: string;
  phoneNumber: string;
  questions: string[];
}) {
  if ((sessionData as any).resultsSaved) return; // Prevent double-saving
  (sessionData as any).resultsSaved = true;

  const resultsDir = path.join(process.cwd(), 'data', 'call-results');
  await fs.mkdir(resultsDir, { recursive: true });

  const callEndTime = new Date().toISOString();
  const startMs = new Date(sessionData.callStartTime).getTime();
  const endMs = new Date(callEndTime).getTime();

  const result: CallResult = {
    callSid,
    phoneNumber: sessionData.phoneNumber,
    callStartTime: sessionData.callStartTime,
    callEndTime,
    durationSeconds: Math.round((endMs - startMs) / 1000),
    questions: sessionData.questions,
    answers: sessionData.collectedAnswers,
    transcript: sessionData.transcript,
    status: sessionData.collectedAnswers.length === sessionData.questions.length
      ? 'completed'
      : sessionData.collectedAnswers.length > 0
        ? 'partial'
        : 'no-questions',
  };

  const filePath = path.join(resultsDir, `${callSid}.json`);
  await fs.writeFile(filePath, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`[${callSid}] Call results saved to ${filePath} (transcript: ${result.transcript.length} entries, answers: ${result.answers.length}/${result.questions.length})`);
}

// Types for the new flow config format
interface FlowStep {
  id: string;
  type: 'greeting' | 'question' | 'message';
  label: string;
  text: string;
  responseType?: 'free_text' | 'yes_no' | 'choice';
  choices?: string[];
}

interface FlowConfig {
  name?: string;
  language?: string;
  voice?: string;
  instructions: string;
  steps: FlowStep[];
}

interface LegacyConfig {
  instructions: string;
  questions: string[];
  greeting: string;
}

// Convert new flow format to legacy format used by the rest of the server
function convertFlowToLegacy(flow: FlowConfig): LegacyConfig & { voice?: string } {
  const greetingStep = flow.steps.find(s => s.type === 'greeting');
  const questionSteps = flow.steps.filter(s => s.type === 'question');

  // Build a conversation script from the ordered steps (excluding greeting, which is handled separately)
  const nonGreetingSteps = flow.steps.filter(s => s.type !== 'greeting');
  let scriptAddendum = '';
  if (nonGreetingSteps.length > 0) {
    scriptAddendum = '\n\nConversation script (follow this order):\n';
    nonGreetingSteps.forEach((step, i) => {
      if (step.type === 'question') {
        scriptAddendum += `${i + 1}. ASK: "${step.text}"`;
        if (step.responseType === 'yes_no') {
          scriptAddendum += ' (expect yes/no answer)';
        } else if (step.responseType === 'choice' && step.choices?.length) {
          scriptAddendum += ` (choices: ${step.choices.join(', ')})`;
        }
        scriptAddendum += '\n';
      } else if (step.type === 'message') {
        scriptAddendum += `${i + 1}. SAY: "${step.text}"\n`;
      }
    });
  }

  return {
    instructions: flow.instructions + scriptAddendum,
    questions: questionSteps.map(s => s.text),
    greeting: greetingStep?.text || '',
    voice: flow.voice,
  };
}

// Types for the visual flow format (SavedFlow)
interface SavedFlowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    nodeType: string;
    label: string;
    text?: string;
    responseType?: 'free_text' | 'yes_no' | 'choice';
    choices?: string[];
    variableName?: string;
    variable?: string;
    operator?: 'equals' | 'contains' | 'not_equals';
    value?: string;
  };
}

interface SavedFlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
}

interface SavedFlow {
  id: string;
  name: string;
  language: string;
  voice: string;
  instructions: string;
  nodes: SavedFlowNode[];
  edges: SavedFlowEdge[];
  isActive: boolean;
}

// Convert visual flow graph to agent execution config (BFS traversal)
function convertVisualFlowToConfig(flow: SavedFlow): {
  instructions: string;
  questions: string[];
  greeting: string;
  voice: string;
} {
  const nodeMap = new Map<string, SavedFlowNode>();
  for (const node of flow.nodes) nodeMap.set(node.id, node);

  const adjacency = new Map<string, { target: string; sourceHandle?: string }[]>();
  for (const edge of flow.edges) {
    if (!adjacency.has(edge.source)) adjacency.set(edge.source, []);
    adjacency.get(edge.source)!.push({ target: edge.target, sourceHandle: edge.sourceHandle });
  }

  const startNode = flow.nodes.find(n => n.data.nodeType === 'start');
  if (!startNode) {
    return { instructions: flow.instructions, questions: [], greeting: '', voice: flow.voice };
  }

  let greeting = '';
  const questions: string[] = [];
  const scriptLines: string[] = [];
  const visited = new Set<string>();
  const queue: string[] = [startNode.id];
  let stepNum = 0;

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const node = nodeMap.get(currentId);
    if (!node) continue;

    const outgoing = adjacency.get(currentId) || [];

    switch (node.data.nodeType) {
      case 'start':
        for (const e of outgoing) queue.push(e.target);
        break;

      case 'greeting':
        greeting = node.data.text || '';
        for (const e of outgoing) queue.push(e.target);
        break;

      case 'question': {
        stepNum++;
        questions.push(node.data.text || '');
        let line = `${stepNum}. ASK: "${node.data.text || ''}"`;
        if (node.data.responseType === 'yes_no') {
          line += ' (expect yes/no answer)';
          const yesEdge = outgoing.find(e => e.sourceHandle === 'yes');
          const noEdge = outgoing.find(e => e.sourceHandle === 'no');
          if (yesEdge || noEdge) {
            line += '\n   - After the caller responds, follow the appropriate branch:';
            if (yesEdge) {
              const yesNode = nodeMap.get(yesEdge.target);
              if (yesNode) {
                line += `\n     If YES → continue with "${yesNode.data.text || yesNode.data.label}"`;
                queue.push(yesEdge.target);
              }
            }
            if (noEdge) {
              const noNode = nodeMap.get(noEdge.target);
              if (noNode) {
                line += `\n     If NO → continue with "${noNode.data.text || noNode.data.label}"`;
                queue.push(noEdge.target);
              }
            }
          } else {
            for (const e of outgoing) queue.push(e.target);
          }
        } else if (node.data.responseType === 'choice' && node.data.choices?.length) {
          line += ` (choices: ${node.data.choices.join(', ')})`;
          for (const e of outgoing) queue.push(e.target);
        } else {
          for (const e of outgoing) queue.push(e.target);
        }
        scriptLines.push(line);
        break;
      }

      case 'message':
        stepNum++;
        scriptLines.push(`${stepNum}. SAY: "${node.data.text || ''}"`);
        for (const e of outgoing) queue.push(e.target);
        break;

      case 'condition': {
        stepNum++;
        const variable = node.data.variable || 'raspuns';
        const operator = node.data.operator || 'equals';
        const value = node.data.value || '';
        const opLabel = operator === 'contains' ? 'contine' : operator === 'not_equals' ? 'nu este' : 'este';
        let line = `${stepNum}. CHECK: If ${variable} ${opLabel} "${value}":`;
        const trueEdge = outgoing.find(e => e.sourceHandle === 'true');
        const falseEdge = outgoing.find(e => e.sourceHandle === 'false');
        if (trueEdge) {
          const trueNode = nodeMap.get(trueEdge.target);
          if (trueNode) {
            line += `\n     TRUE → continue with "${trueNode.data.text || trueNode.data.label}"`;
            queue.push(trueEdge.target);
          }
        }
        if (falseEdge) {
          const falseNode = nodeMap.get(falseEdge.target);
          if (falseNode) {
            line += `\n     FALSE → continue with "${falseNode.data.text || falseNode.data.label}"`;
            queue.push(falseEdge.target);
          }
        }
        if (!trueEdge && !falseEdge) {
          for (const e of outgoing) queue.push(e.target);
        }
        scriptLines.push(line);
        break;
      }

      case 'end':
        if (node.data.text) {
          stepNum++;
          scriptLines.push(`${stepNum}. END: Say "${node.data.text}" and end the conversation.`);
        }
        break;
    }
  }

  let fullInstructions = flow.instructions;
  if (scriptLines.length > 0) {
    fullInstructions += '\n\nConversation script (follow this order):\n' + scriptLines.join('\n');
  }

  return {
    instructions: fullInstructions,
    questions,
    greeting,
    voice: flow.voice,
  };
}

// Load active visual flow from data/flows/ directory
async function loadActiveFlow(): Promise<{
  instructions: string;
  questions: string[];
  greeting: string;
  voice?: string;
} | null> {
  const FLOWS_DIR = path.join(process.cwd(), 'data', 'flows');
  try {
    const files = await fs.readdir(FLOWS_DIR);
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      try {
        const content = await fs.readFile(path.join(FLOWS_DIR, file), 'utf-8');
        const flow = JSON.parse(content) as SavedFlow;
        if (flow.isActive) {
          console.log(`[Config] Found active visual flow: "${flow.name}" (${flow.id})`);
          return convertVisualFlowToConfig(flow);
        }
      } catch {
        // skip corrupt files
      }
    }
    return null;
  } catch {
    return null;
  }
}

// Load phone agent configuration (with visual flow fallback)
async function loadPhoneAgentConfig(): Promise<{
  instructions: string;
  questions: string[];
  greeting: string;
  voice?: string;
}> {
  // First, try to load active visual flow
  const activeFlow = await loadActiveFlow();
  if (activeFlow) {
    console.log('[Config] Using active visual flow');
    return activeFlow;
  }

  // Fallback to legacy phone-agent-config.json
  console.log('[Config] No active visual flow found, falling back to phone-agent-config.json');
  const CONFIG_FILE = path.join(process.cwd(), 'data', 'phone-agent-config.json');

  try {
    const fileContent = await fs.readFile(CONFIG_FILE, 'utf-8');
    const config = JSON.parse(fileContent);

    // Detect format: new format has steps[], legacy has questions[]
    if (Array.isArray(config.steps)) {
      console.log('[Config] Detected new flow format, converting to legacy...');
      return convertFlowToLegacy(config as FlowConfig);
    }

    // Legacy format — return as-is
    return config;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      // Return default config if file doesn't exist
      return {
        instructions: `You are a phone assistant. Speak Romanian.
- Keep ALL responses to 1-2 short sentences maximum
- Be direct and to the point, no filler words
- Never repeat what the caller said back to them
- Answer questions briefly, then move on
- Do not over-explain or give long lists unless explicitly asked`,
        questions: [],
        greeting: 'Hello! How can I help you today?',
      };
    }
    console.error('Error loading phone agent config:', error);
    throw error;
  }
}

// Connect to OpenAI Realtime API via WebSocket
async function connectToOpenAIRealtime(
  callSid: string,
  agentConfig: RealtimeAgent[],
  twilioWebSocket: WebSocket,
  greeting?: string,
  streamSid?: string,
  questions?: string[],
  voice?: string,
): Promise<WebSocket> {
  // Get ephemeral key
  const sessionResponse = await fetch('https://api.openai.com/v1/realtime/sessions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-realtime-preview-2025-06-03',
    }),
  });

  const sessionData = await sessionResponse.json();
  const ephemeralKey = sessionData.client_secret?.value;

  if (!ephemeralKey) {
    throw new Error('Failed to get OpenAI ephemeral key');
  }

  // Connect to OpenAI Realtime API WebSocket
  const openaiWs = new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2025-06-03', {
    headers: {
      'Authorization': `Bearer ${ephemeralKey}`,
      'OpenAI-Beta': 'realtime=v1',
    },
  });

  const rootAgent = agentConfig[0];

  // Send session configuration
  openaiWs.on('open', () => {
    console.log(`OpenAI WebSocket connected for call: ${callSid}`);
    
    // Build tools list — add record_answer if questions are configured
    const tools: any[] = [...(rootAgent.tools || [])];
    if (questions && questions.length > 0) {
      tools.push({
        type: 'function',
        name: 'record_answer',
        description: 'Record the caller\'s answer to a scripted question. Call this after the caller has answered each question.',
        parameters: {
          type: 'object',
          properties: {
            question_index: {
              type: 'number',
              description: 'The 0-based index of the question being answered',
            },
            question: {
              type: 'string',
              description: 'The question that was asked',
            },
            answer: {
              type: 'string',
              description: 'The caller\'s answer, summarized clearly',
            },
          },
          required: ['question_index', 'question', 'answer'],
        },
      });
    }

    // Send session configuration
    openaiWs.send(JSON.stringify({
      type: 'session.update',
      session: {
        modalities: ['audio', 'text'],
        instructions: rootAgent.instructions,
        voice: voice || 'alloy',
        input_audio_format: 'g711_ulaw',
        output_audio_format: 'g711_ulaw',
        input_audio_transcription: {
          model: 'gpt-4o-mini-transcribe',
        },
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
        },
        tools,
      },
    }));

    // Wait a bit for session to be ready, then start conversation with greeting
    setTimeout(() => {
      if (greeting) {
        console.log(`[${callSid}] Starting conversation with greeting: ${greeting}`);
        // Create a response to trigger the greeting
        openaiWs.send(JSON.stringify({
          type: 'response.create',
        }));
      } else {
        // Even without explicit greeting, start the conversation
        console.log(`[${callSid}] Starting conversation`);
        openaiWs.send(JSON.stringify({
          type: 'response.create',
        }));
      }
    }, 500);
  });

  // Handle messages from OpenAI
  openaiWs.on('message', (data: Buffer) => {
    try {
      const message = JSON.parse(data.toString());
      
      if (message.type === 'conversation.item.input_audio_transcription.completed') {
        // Caller's speech transcribed
        const callerText = message.transcript?.trim();
        if (callerText) {
          console.log(`[${callSid}] 🎤 Caller: ${callerText}`);
          const sessionInfo = activeSessions.get(callSid);
          if (sessionInfo) {
            sessionInfo.transcript.push({
              role: 'caller',
              text: callerText,
              timestamp: new Date().toISOString(),
            });
          }
        }
      } else if (message.type === 'response.audio_transcript.delta') {
        // Streaming agent response (log only)
      } else if (message.type === 'response.audio_transcript.done') {
        // Agent's full response transcribed
        const agentText = message.transcript?.trim();
        if (agentText) {
          console.log(`[${callSid}] 🤖 Agent: ${agentText}`);
          const sessionInfo = activeSessions.get(callSid);
          if (sessionInfo) {
            sessionInfo.transcript.push({
              role: 'agent',
              text: agentText,
              timestamp: new Date().toISOString(),
            });
          }
        }
      } else if (message.type === 'response.audio.delta') {
        // Audio is already g711_ulaw — pass directly to Twilio
        const mediaMsg: any = {
          event: 'media',
          media: {
            payload: message.delta, // already base64 g711_ulaw
          },
        };
        if (streamSid) {
          mediaMsg.streamSid = streamSid;
        }
        twilioWebSocket.send(JSON.stringify(mediaMsg));
      } else if (message.type === 'response.output_item.done' && message.item?.type === 'function_call') {
        // Handle function call from OpenAI (record_answer tool)
        const item = message.item;
        console.log(`[${callSid}] Function call: ${item.name}`, item.arguments);

        if (item.name === 'record_answer') {
          try {
            const args = JSON.parse(item.arguments);
            const sessionInfo = activeSessions.get(callSid);
            if (sessionInfo) {
              const answer: CollectedAnswer = {
                questionIndex: args.question_index,
                question: args.question,
                answer: args.answer,
                timestamp: new Date().toISOString(),
              };
              sessionInfo.collectedAnswers.push(answer);
              console.log(`[${callSid}] Recorded answer ${args.question_index + 1}: "${args.answer}"`);
            }

            // Send function_call_output back to OpenAI
            openaiWs.send(JSON.stringify({
              type: 'conversation.item.create',
              item: {
                type: 'function_call_output',
                call_id: item.call_id,
                output: JSON.stringify({ success: true, recorded: true }),
              },
            }));

            // Trigger continuation
            openaiWs.send(JSON.stringify({
              type: 'response.create',
            }));
          } catch (err) {
            console.error(`[${callSid}] Error processing record_answer:`, err);
          }
        }
      } else if (message.type === 'response.done') {
        console.log(`[${callSid}] Response done`);
      } else if (message.type === 'error') {
        console.error(`[${callSid}] OpenAI error:`, message);
      }
    } catch (error) {
      console.error(`[${callSid}] Error processing OpenAI message:`, error);
    }
  });

  openaiWs.on('error', (error) => {
    console.error(`[${callSid}] OpenAI WebSocket error:`, error);
  });

  openaiWs.on('close', () => {
    console.log(`[${callSid}] OpenAI WebSocket closed`);
    const sessionData = activeSessions.get(callSid);
    if (sessionData) {
      sessionData.openaiWs = null;
      sessionData.isConnected = false;
    }
  });

  return openaiWs;
}

// Start WebSocket server
const PORT = process.env.TWILIO_WS_PORT || 8080;
const server = createServer();
const wss = new WebSocketServer({ 
  server,
  path: '/api/twilio/media-stream',
});

wss.on('connection', async (ws: WebSocket, req) => {
  // Try to get callSid from query params, but don't require it —
  // Twilio sends callSid in the 'start' event instead
  const { query } = parse(req.url || '', true);
  let callSid = (query.callSid as string) || `pending-${Date.now()}`;
  const phoneNumber = (query.phoneNumber as string) || 'unknown';

  console.log(`[WS] New connection (initial id: ${callSid}, phoneNumber: ${phoneNumber}, url: ${req.url})`);

  // Session state — OpenAI connection deferred until we get the 'start' event
  const sessionData = {
    twilioWs: ws,
    openaiWs: null as WebSocket | null,
    agentConfig: [] as RealtimeAgent[],
    isConnected: false,
    // Call result collection state
    collectedAnswers: [] as CollectedAnswer[],
    transcript: [] as TranscriptEntry[],
    callStartTime: new Date().toISOString(),
    phoneNumber,
    questions: [] as string[],
    resultsSaved: false,
  };

  activeSessions.set(callSid, sessionData);

  // Buffer incoming media until OpenAI is connected
  const mediaBuffer: string[] = [];

  // Handle WebSocket messages from Twilio
  ws.on('message', async (data: Buffer) => {
    try {
      const message = JSON.parse(data.toString());

      if (message.event === 'connected') {
        console.log(`[${callSid}] Twilio connected event received`);
      } else if (message.event === 'start') {
        // Extract callSid from start event
        const startData = message.start || {};
        const realCallSid = startData.callSid || callSid;

        // Update callSid if we got a real one
        if (realCallSid !== callSid) {
          activeSessions.delete(callSid);
          callSid = realCallSid;
          activeSessions.set(callSid, sessionData);
        }

        console.log(`[${callSid}] Media stream started:`, JSON.stringify(startData));

        // Now connect to OpenAI
        let phoneConfig;
        try {
          phoneConfig = await loadPhoneAgentConfig();
        } catch (error) {
          console.error(`[${callSid}] Error loading phone config, using defaults:`, error);
          phoneConfig = {
            instructions: `You are a helpful AI assistant handling phone calls.
- Greet the caller warmly and naturally when the call connects
- Be conversational, friendly, and helpful
- Listen carefully to what the caller says
- Respond naturally as if you're having a real phone conversation
- Keep responses concise but informative
- Ask clarifying questions when needed`,
            questions: [],
            greeting: 'Hello! How can I help you today?',
          };
        }

        // Store questions on session for result saving
        sessionData.questions = phoneConfig.questions || [];
        const configVoice = (phoneConfig as any).voice || 'alloy';

        let fullInstructions = phoneConfig.instructions;
        if (phoneConfig.greeting) {
          fullInstructions = `When the call connects, greet the caller with: "${phoneConfig.greeting}"\n\n${fullInstructions}`;
        }
        if (phoneConfig.questions.length > 0) {
          fullInstructions += `\n\nIMPORTANT: You must ask the following questions in order and wait for the caller's response before moving to the next question:\n${phoneConfig.questions.map((q: string, i: number) => `${i + 1}. ${q}`).join('\n')}\n\nAfter asking each question, wait for the caller to respond completely before proceeding.\n\nCRITICAL: After the caller answers each question, you MUST call the "record_answer" tool to save their response before moving to the next question. Pass the question_index (0-based), the question text, and a clear summary of the caller's answer.`;
        }

        const defaultAgent = new RealtimeAgent({
          name: 'twilio-agent',
          instructions: fullInstructions,
          tools: [],
          handoffs: [],
        });
        sessionData.agentConfig = [defaultAgent];

        try {
          const streamSid = startData.streamSid;
          console.log(`[${callSid}] Connecting to OpenAI Realtime API (streamSid: ${streamSid})...`);
          const openaiWs = await connectToOpenAIRealtime(callSid, sessionData.agentConfig, ws, phoneConfig.greeting, streamSid, phoneConfig.questions, configVoice);
          sessionData.openaiWs = openaiWs;
          sessionData.isConnected = true;
          console.log(`[${callSid}] OpenAI connection established`);

          // Flush buffered media
          if (mediaBuffer.length > 0) {
            console.log(`[${callSid}] Flushing ${mediaBuffer.length} buffered media packets`);
            for (const payload of mediaBuffer) {
              sendAudioToOpenAI(payload, sessionData);
            }
            mediaBuffer.length = 0;
          }
        } catch (error: any) {
          console.error(`[${callSid}] Error connecting to OpenAI:`, error);
          ws.close(1011, 'Failed to connect to OpenAI');
          return;
        }
      } else if (message.event === 'media') {
        const audioPayload = message.media?.payload;
        if (!audioPayload) return;

        if (sessionData.openaiWs && sessionData.openaiWs.readyState === WebSocket.OPEN) {
          sendAudioToOpenAI(audioPayload, sessionData);
        } else {
          // Buffer until OpenAI is ready
          mediaBuffer.push(audioPayload);
        }
      } else if (message.event === 'stop') {
        console.log(`[${callSid}] Media stream stopped`);
        // Save call results before cleanup
        try {
          await saveCallResults(callSid, sessionData);
        } catch (err) {
          console.error(`[${callSid}] Error saving call results:`, err);
        }
        sessionData.openaiWs?.close();
        activeSessions.delete(callSid);
      } else {
        console.log(`[${callSid}] Unknown event: ${message.event}`);
      }
    } catch (error) {
      console.error(`[${callSid}] Error processing message:`, error);
    }
  });

  ws.on('error', (error) => {
    console.error(`[${callSid}] WebSocket error:`, error);
  });

  ws.on('close', async () => {
    console.log(`[${callSid}] WebSocket closed`);
    // Save call results before cleanup
    try {
      await saveCallResults(callSid, sessionData);
    } catch (err) {
      console.error(`[${callSid}] Error saving call results on close:`, err);
    }
    sessionData.openaiWs?.close();
    activeSessions.delete(callSid);
  });
});

// Helper: send Twilio audio to OpenAI (g711_ulaw passthrough — no conversion needed)
function sendAudioToOpenAI(base64Payload: string, sessionData: { openaiWs: WebSocket | null }) {
  if (!sessionData.openaiWs || sessionData.openaiWs.readyState !== WebSocket.OPEN) return;

  sessionData.openaiWs.send(JSON.stringify({
    type: 'input_audio_buffer.append',
    audio: base64Payload, // already g711_ulaw from Twilio
  }));
}

server.listen(PORT, () => {
  console.log(`✅ Twilio Media Stream WebSocket server listening on port ${PORT}`);
  console.log(`WebSocket URL: ws://localhost:${PORT}/api/twilio/media-stream`);
  console.log(`Make sure to configure your Twilio webhook to point to this URL`);
  console.log(`\n📞 Ready to handle calls with OpenAI Realtime API!`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  // Close all active sessions
  activeSessions.forEach((sessionData) => {
    sessionData.openaiWs?.close();
    sessionData.twilioWs.close();
  });
  activeSessions.clear();
  
  wss.close(() => {
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
});
