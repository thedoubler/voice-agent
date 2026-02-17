import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

/**
 * API endpoint to make outbound Twilio calls
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, from } = body;

    console.log('Make call request:', { to, from });

    if (!to || !from) {
      console.error('Missing required fields:', { to, from });
      return NextResponse.json(
        { error: 'Missing required fields: to and from' },
        { status: 400 }
      );
    }

    // Get Twilio credentials
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid || !authToken) {
      console.error('Twilio credentials missing:', { 
        hasAccountSid: !!accountSid, 
        hasAuthToken: !!authToken 
      });
      return NextResponse.json(
        { 
          error: 'Twilio credentials not configured',
          message: 'Please set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in your .env file',
          code: 'MISSING_CREDENTIALS'
        },
        { status: 500 }
      );
    }

    // Validate credentials format (but don't block if format is slightly off - let Twilio API validate)
    if (accountSid && !accountSid.startsWith('AC')) {
      console.warn('Account SID format warning: should start with "AC"');
    }

    if (authToken && authToken.length < 20) {
      console.error('Auth Token seems too short:', authToken.length, 'characters');
      return NextResponse.json(
        { 
          error: 'Invalid Twilio Auth Token',
          message: 'Auth Token appears to be too short. Please check your TWILIO_AUTH_TOKEN in .env file.',
          code: 'INVALID_AUTH_TOKEN'
        },
        { status: 500 }
      );
    }

    const client = twilio(accountSid, authToken);

    // Get the webhook URL for incoming calls
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
                    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 
                    'http://localhost:3000');
    
    const webhookUrl = `${baseUrl}/api/twilio/voice`;
    console.log('Webhook URL:', webhookUrl);

    // Make the call
    try {
      const call = await client.calls.create({
        to: to,
        from: from,
        url: webhookUrl,
        method: 'POST',
      });

      console.log('Call created successfully:', { callSid: call.sid, status: call.status });

      return NextResponse.json({
        success: true,
        callSid: call.sid,
        status: call.status,
        message: 'Apel inițiat cu succes! LLM-ul va vorbi prin OpenAI Realtime API.',
      });
    } catch (twilioError: any) {
      console.error('Twilio API error:', {
        message: twilioError.message,
        code: twilioError.code,
        status: twilioError.status,
        moreInfo: twilioError.moreInfo,
      });
      return NextResponse.json(
        { 
          error: 'Twilio API error',
          message: twilioError.message || 'Unknown Twilio error',
          code: twilioError.code,
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error making Twilio call:', error);
    console.error('Error stack:', error.stack);
    return NextResponse.json(
      { 
        error: 'Failed to make call',
        message: error.message || 'Unknown error',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
