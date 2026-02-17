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

// Store active sessions
const activeSessions = new Map<string, {
  twilioWs: WebSocket;
  openaiWs: WebSocket | null;
  agentConfig: RealtimeAgent[];
  isConnected: boolean;
}>();

// Load phone agent configuration
async function loadPhoneAgentConfig(): Promise<{
  instructions: string;
  questions: string[];
  greeting: string;
}> {
  const CONFIG_FILE = path.join(process.cwd(), 'data', 'phone-agent-config.json');
  
  try {
    const fileContent = await fs.readFile(CONFIG_FILE, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      // Return default config if file doesn't exist
      return {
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
    
    // Send session configuration
    openaiWs.send(JSON.stringify({
      type: 'session.update',
      session: {
        modalities: ['audio', 'text'],
        instructions: rootAgent.instructions,
        voice: 'alloy',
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
        tools: rootAgent.tools || [],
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
      
      if (message.type === 'response.audio_transcript.delta') {
        console.log(`[${callSid}] Transcript: ${message.delta}`);
      } else if (message.type === 'response.audio_transcript.done') {
        console.log(`[${callSid}] Transcript complete: ${message.text}`);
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

  console.log(`[WS] New connection (initial id: ${callSid}, url: ${req.url})`);

  // Session state — OpenAI connection deferred until we get the 'start' event
  const sessionData = {
    twilioWs: ws,
    openaiWs: null as WebSocket | null,
    agentConfig: [] as RealtimeAgent[],
    isConnected: false,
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

        let fullInstructions = phoneConfig.instructions;
        if (phoneConfig.greeting) {
          fullInstructions = `When the call connects, greet the caller with: "${phoneConfig.greeting}"\n\n${fullInstructions}`;
        }
        if (phoneConfig.questions.length > 0) {
          fullInstructions += `\n\nIMPORTANT: You must ask the following questions in order and wait for the caller's response before moving to the next question:\n${phoneConfig.questions.map((q: string, i: number) => `${i + 1}. ${q}`).join('\n')}\n\nAfter asking each question, wait for the caller to respond completely before proceeding.`;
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
          const openaiWs = await connectToOpenAIRealtime(callSid, sessionData.agentConfig, ws, phoneConfig.greeting, streamSid);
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

  ws.on('close', () => {
    console.log(`[${callSid}] WebSocket closed`);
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
