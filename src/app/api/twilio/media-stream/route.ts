import { NextRequest } from 'next/server';
import { WebSocket } from 'ws';
import { RealtimeSession, RealtimeAgent } from '@openai/agents/realtime';
import { OpenAIRealtimeWebRTC } from '@openai/agents/realtime';
import { createServer } from 'http';
import { parse } from 'url';

/**
 * Twilio Media Stream WebSocket Handler
 * Bridges audio between Twilio and OpenAI Realtime API
 */

// Store active sessions
const activeSessions = new Map<string, {
  twilioWs: WebSocket;
  openaiSession: RealtimeSession | null;
  audioBuffer: Buffer[];
}>();

// Convert Twilio PCMU (μ-law) to 16-bit PCM
function ulawToPCM(ulawBuffer: Buffer): Int16Array {
  const pcm = new Int16Array(ulawBuffer.length);
  for (let i = 0; i < ulawBuffer.length; i++) {
    const ulawByte = ulawBuffer[i];
    let sign = (ulawByte & 0x80) ? -1 : 1;
    let exponent = (ulawByte & 0x70) >> 4;
    let mantissa = ulawByte & 0x0F;
    
    if (exponent === 0) {
      pcm[i] = sign * (mantissa << 3) + 132;
    } else {
      pcm[i] = sign * (((mantissa << 3) + 132) << (exponent - 1));
    }
  }
  return pcm;
}

// Convert 16-bit PCM to Float32Array for OpenAI
function pcm16ToFloat32(pcm16: Int16Array): Float32Array {
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = pcm16[i] / 32768.0;
  }
  return float32;
}

// Create OpenAI Realtime Session for a call
async function createOpenAISession(callSid: string, agentConfig: RealtimeAgent[]): Promise<RealtimeSession> {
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

  // Create a custom transport that bridges with Twilio
  const rootAgent = agentConfig[0];
  
  const session = new RealtimeSession(rootAgent, {
    transport: new OpenAIRealtimeWebRTC({
      // We'll handle audio manually via WebSocket
      audioElement: null,
    }),
    model: 'gpt-4o-realtime-preview-2025-06-03',
    config: {
      inputAudioTranscription: {
        model: 'gpt-4o-mini-transcribe',
      },
    },
  });

  await session.connect({ apiKey: ephemeralKey });
  
  return session;
}

// Handle Twilio Media Stream WebSocket connection
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const callSid = searchParams.get('callSid');

  if (!callSid) {
    return new NextResponse('Missing callSid parameter', { status: 400 });
  }

  // Upgrade to WebSocket
  const upgradeHeader = request.headers.get('upgrade');
  if (upgradeHeader !== 'websocket') {
    return new NextResponse('Expected WebSocket upgrade', { status: 426 });
  }

  // Note: Next.js doesn't natively support WebSocket upgrades
  // This is a simplified version. For production, consider using:
  // - A separate Node.js server for WebSocket handling
  // - Or a service like Pusher, Ably, or Socket.io
  // - Or deploy this as a separate Express/Fastify server

  return new NextResponse('WebSocket upgrade not fully supported in Next.js API routes. Consider using a separate WebSocket server.', {
    status: 501,
  });
}
