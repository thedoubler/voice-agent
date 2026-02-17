import { NextResponse } from 'next/server';

/**
 * API endpoint to get Twilio phone number (safe for client-side)
 */
export async function GET() {
  const phoneNumber = process.env.TWILIO_PHONE_NUMBER || 
                      process.env.NEXT_PUBLIC_TWILIO_PHONE_NUMBER;
  
  return NextResponse.json({
    phoneNumber: phoneNumber || null,
  });
}
