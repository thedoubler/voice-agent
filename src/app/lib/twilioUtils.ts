/**
 * Twilio Utility Functions
 * Helper functions for Twilio integration with OpenAI Realtime API
 */

import twilio from 'twilio';

/**
 * Initialize Twilio client
 */
export function getTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    throw new Error('Twilio credentials not configured. Please set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN environment variables.');
  }

  return twilio(accountSid, authToken);
}

/**
 * Generate TwiML for incoming calls
 */
export function generateTwiML(mediaStreamUrl: string): string {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();

  // Start media stream
  const start = response.start();
  start.stream({
    url: mediaStreamUrl,
    name: 'openai-realtime',
  });

  // Connect call to media stream
  response.connect().stream({
    url: mediaStreamUrl,
    name: 'openai-realtime',
  });

  return response.toString();
}

/**
 * Convert Twilio PCMU (μ-law) audio to Float32Array for OpenAI
 */
export function convertTwilioAudioToOpenAI(pcmuBuffer: Buffer, sampleRate: number = 8000): Float32Array {
  // Convert μ-law to 16-bit PCM
  const pcm16 = ulawToPCM(pcmuBuffer);
  
  // Convert to Float32Array
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = Math.max(-1, Math.min(1, pcm16[i] / 32768.0));
  }
  
  return float32;
}

/**
 * Convert Float32Array from OpenAI to PCMU for Twilio
 */
export function convertOpenAIAudioToTwilio(float32Array: Float32Array): Buffer {
  // Convert Float32Array to 16-bit PCM
  const pcm16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const sample = Math.max(-1, Math.min(1, float32Array[i]));
    pcm16[i] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
  }
  
  // Convert 16-bit PCM to μ-law
  return pcmToUlaw(pcm16);
}

/**
 * Convert μ-law to 16-bit PCM
 */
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

/**
 * Convert 16-bit PCM to μ-law
 */
function pcmToUlaw(pcm16: Int16Array): Buffer {
  const ulaw = Buffer.alloc(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    let sample = pcm16[i];
    let sign = (sample >> 8) & 0x80;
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
    
    let mantissa = (sample >> (exponent + 3)) & 0x0F;
    ulaw[i] = ~(sign | (exponent << 4) | mantissa);
  }
  return ulaw;
}

/**
 * Validate Twilio webhook signature
 */
export function validateTwilioSignature(
  url: string,
  params: Record<string, string>,
  signature: string
): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    throw new Error('TWILIO_AUTH_TOKEN not configured');
  }

  return twilio.validateRequest(authToken, signature, url, params);
}
