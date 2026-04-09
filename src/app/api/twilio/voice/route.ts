import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

const VoiceResponse = twilio.twiml.VoiceResponse;

/**
 * Twilio Voice Webhook Endpoint
 * This endpoint handles incoming phone calls and initiates Media Streams
 */
export async function POST(request: NextRequest) {
  // Always respond quickly to avoid 502 errors
  const startTime = Date.now();
  console.log('[Twilio Voice Webhook] Request received at', new Date().toISOString());
  
  try {
    // Parse form data (Twilio sends application/x-www-form-urlencoded)
    // Use request.text() first to handle potential encoding issues
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (formError: any) {
      console.error('[Twilio Voice Webhook] Error parsing formData:', formError);
      // Try to get raw body as fallback
      const body = await request.text();
      console.log('[Twilio Voice Webhook] Raw body:', body.substring(0, 200));
      
      // Create a simple error response
      const response = new VoiceResponse();
      response.say({ voice: 'alice' }, 'Configuration error. Please try again.');
      return new NextResponse(response.toString(), {
        status: 200,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'Cache-Control': 'no-cache',
          'ngrok-skip-browser-warning': 'true',
        },
      });
    }
    
    const callSid = formData.get('CallSid') as string;
    const from = formData.get('From') as string;
    const to = formData.get('To') as string;

    console.log(`[Twilio Voice Webhook] Incoming call - CallSid: ${callSid}, From: ${from}, To: ${to}`);

    const response = new VoiceResponse();
    
    // Configure Media Stream with WebSocket URL
    // For localhost: Use TWILIO_WS_URL (from ngrok) or construct from NEXT_PUBLIC_BASE_URL
    // IMPORTANT: Twilio requires a public URL (use ngrok for localhost)
    const wsBaseUrl = process.env.TWILIO_WS_URL || 
                      (process.env.NEXT_PUBLIC_BASE_URL 
                        ? process.env.NEXT_PUBLIC_BASE_URL.replace('http://', 'ws://').replace('https://', 'wss://')
                        : null);
    
    if (!wsBaseUrl) {
      console.error('[Twilio Voice Webhook] Missing TWILIO_WS_URL or NEXT_PUBLIC_BASE_URL');
      response.say({
        voice: 'alice',
      }, 'Configuration error. Please check server settings.');
      
      return new NextResponse(response.toString(), {
        status: 200, // Return 200 even on error to avoid 502
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'Cache-Control': 'no-cache',
          'ngrok-skip-browser-warning': 'true', // Skip ngrok browser warning
        },
      });
    }
    
    const wsUrl = `${wsBaseUrl}/api/twilio/media-stream?callSid=${callSid}&phoneNumber=${encodeURIComponent(to || '')}`;

    
    console.log(`[Twilio Voice Webhook] Media Stream WebSocket URL: ${wsUrl}`);
    
    // Connect the call to a bidirectional media stream
    // OpenAI Realtime API will handle the greeting and conversation
    response.connect().stream({
      url: wsUrl,
      name: 'openai-realtime',
    });

    const twiml = response.toString();
    const responseTime = Date.now() - startTime;
    console.log(`[Twilio Voice Webhook] Returning TwiML (${twiml.length} bytes) in ${responseTime}ms`);

    return new NextResponse(twiml, {
      status: 200,
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'Cache-Control': 'no-cache',
        'ngrok-skip-browser-warning': 'true', // Skip ngrok browser warning
        'X-Response-Time': `${responseTime}ms`,
      },
    });
  } catch (error: any) {
    console.error('[Twilio Voice Webhook] Error:', error);
    console.error('[Twilio Voice Webhook] Error stack:', error?.stack);
    
    // Always return 200 with error message to avoid 502
    const response = new VoiceResponse();
    response.say({
      voice: 'alice',
    }, 'Sorry, we encountered an error. Please try again later.');
    
      return new NextResponse(response.toString(), {
        status: 200, // Return 200 even on error to avoid 502
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'Cache-Control': 'no-cache',
          'ngrok-skip-browser-warning': 'true', // Skip ngrok browser warning
        },
      });
  }
}
