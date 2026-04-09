# Twilio Integration Setup Guide

This guide will help you set up Twilio Voice integration with OpenAI Realtime Agents.

## Prerequisites

1. A Twilio account (sign up at https://www.twilio.com)
2. A Twilio phone number with Voice capabilities
3. OpenAI API key (already configured)
4. A publicly accessible URL for webhooks (use ngrok for local development)

## How It Works

This integration uses the official `@openai/agents-extensions` package, which provides `TwilioRealtimeTransportLayer`. This transport layer automatically handles:
- Audio format conversion (PCMU ↔ Float32Array)
- Audio streaming between Twilio WebSocket and OpenAI Realtime API
- Interruption timing using Twilio's mark events
- Event forwarding between Twilio and OpenAI

**No manual audio bridging needed!** The extension handles everything automatically.

## Environment Variables

Add the following environment variables to your `.env` file or deployment environment:

```bash
# Twilio Credentials
TWILIO_ACCOUNT_SID=your_account_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890

# WebSocket Server (for Media Streams)
TWILIO_WS_PORT=8080

# Base URL for webhooks (use ngrok URL for local dev)
NEXT_PUBLIC_BASE_URL=https://your-domain.com
# Or for local development with ngrok:
# NEXT_PUBLIC_BASE_URL=https://your-ngrok-url.ngrok.io

# Default agent configuration
DEFAULT_AGENT_CONFIG=chatSupervisor
```

## Setup Steps

### 1. Install Dependencies

Dependencies are already installed. If you need to reinstall:

```bash
npm install twilio ws
```

### 2. Start the Media Stream WebSocket Server

Since Next.js API routes don't fully support WebSocket upgrades, you need to run a separate WebSocket server for Twilio Media Streams.

**Option A: Using ts-node (Development)**

```bash
npx ts-node src/app/api/twilio/media-stream-server.ts
```

**Option B: Compile and Run (Production)**

```bash
# Compile TypeScript
npx tsc

# Run the server
node dist/app/api/twilio/media-stream-server.js
```

**Option C: Use PM2 or similar process manager**

```bash
pm2 start src/app/api/twilio/media-stream-server.ts --interpreter ts-node
```

The WebSocket server will run on port 8080 by default (configurable via `TWILIO_WS_PORT`).

### 3. Expose Your Server (Local Development)

For local development, use ngrok to expose your servers:

```bash
# Terminal 1: Start Next.js app
npm run dev

# Terminal 2: Expose Next.js (port 3000)
ngrok http 3000

# Terminal 3: Expose WebSocket server (port 8080)
ngrok http 8080 --scheme=ws
```

Update your environment variables with the ngrok URLs:
- `NEXT_PUBLIC_BASE_URL` = your Next.js ngrok URL
- WebSocket URL = your WebSocket ngrok URL (ws:// or wss://)

### 4. Configure Twilio Webhook

1. Log in to your Twilio Console: https://console.twilio.com
2. Navigate to Phone Numbers → Manage → Active Numbers
3. Click on your phone number
4. Under "Voice & Fax", set the webhook URL:
   - **A CALL COMES IN**: `https://your-domain.com/api/twilio/voice`
   - Method: `POST`
5. Save the configuration

### 5. Update Media Stream URL

In `src/app/api/twilio/voice/route.ts`, update the WebSocket URL to point to your Media Stream server:

```typescript
const wsUrl = `wss://your-ws-domain.com/api/twilio/media-stream?callSid=${callSid}`;
```

Or use environment variable:

```typescript
const wsUrl = `${process.env.TWILIO_WS_URL}/api/twilio/media-stream?callSid=${callSid}`;
```

## Testing

1. Make sure both servers are running:
   - Next.js app (port 3000)
   - WebSocket server (port 8080)

2. Call your Twilio phone number

3. The call should:
   - Connect to the webhook endpoint
   - Start a Media Stream WebSocket connection
   - Create an OpenAI Realtime session
   - Bridge audio between Twilio and OpenAI

## Architecture

```
Phone Call → Twilio → Webhook (/api/twilio/voice)
                          ↓
                    Media Stream WebSocket Server
                          ↓
                    OpenAI Realtime API
```

## Troubleshooting

### WebSocket Connection Issues

- Ensure the WebSocket server is running and accessible
- Check firewall rules allow WebSocket connections
- Verify the WebSocket URL is correct (ws:// for local, wss:// for production)

### Audio Issues

- Check audio format conversion (PCMU ↔ Float32Array)
- Verify sample rates match (Twilio uses 8kHz, OpenAI may use different rates)
- Check WebSocket message format matches Twilio Media Streams spec

### OpenAI Session Issues

- Verify `OPENAI_API_KEY` is set correctly
- Check OpenAI API quota/limits
- Review OpenAI session creation logs

## Production Deployment

For production:

1. Deploy Next.js app to Vercel, Railway, or similar
2. Deploy WebSocket server separately (Railway, Render, AWS EC2, etc.)
3. Use proper SSL certificates (wss:// for WebSocket)
4. Set up proper logging and monitoring
5. Configure Twilio webhook URLs to point to production endpoints

## Additional Resources

- [Twilio Media Streams Documentation](https://www.twilio.com/docs/voice/twiml/stream)
- [OpenAI Realtime API Documentation](https://platform.openai.com/docs/guides/realtime)
- [Twilio Webhook Security](https://www.twilio.com/docs/usage/webhooks/webhooks-security)

## Notes

- The current implementation is a basic bridge. You may need to adjust audio format conversions based on your specific requirements.
- Consider implementing proper error handling, reconnection logic, and session management for production use.
- The WebSocket server should be scaled horizontally if handling multiple concurrent calls.
