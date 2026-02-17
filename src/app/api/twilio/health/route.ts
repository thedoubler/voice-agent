import { NextResponse } from 'next/server';

/**
 * Health check endpoint for Twilio webhooks
 * Twilio can use this to verify the server is accessible
 */
export async function GET() {
  return NextResponse.json(
    { status: 'ok', service: 'twilio-webhook' },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
    }
  );
}

export async function POST() {
  return NextResponse.json(
    { status: 'ok', service: 'twilio-webhook' },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
    }
  );
}
