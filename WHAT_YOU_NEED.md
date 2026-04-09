# Twilio Integration - What You Need to Provide

## ✅ Quick Setup Checklist

### 1. **Twilio Account Credentials** (Required)

You need to provide these from your Twilio Console (https://console.twilio.com):

```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890  # Your Twilio phone number
```

**Where to find:**
- Account SID: Dashboard → Account Info
- Auth Token: Dashboard → Account Info (click to reveal)
- Phone Number: Phone Numbers → Manage → Active Numbers

### 2. **OpenAI API Key** (Required - probably already set)

```bash
OPENAI_API_KEY=sk-...
```

### 3. **Public URLs** (Required for webhooks)

For **local development**, you'll need ngrok or similar:

```bash
# Install ngrok: https://ngrok.com/download
# Then expose your servers:

# Terminal 1: Next.js app
npm run dev

# Terminal 2: Expose Next.js
ngrok http 3000
# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)

# Terminal 3: WebSocket server  
npm run twilio:ws

# Terminal 4: Expose WebSocket server
ngrok http 8080
# Copy the HTTPS URL (e.g., https://xyz789.ngrok.io)
```

Then set in `.env`:
```bash
NEXT_PUBLIC_BASE_URL=https://abc123.ngrok.io
TWILIO_WS_URL=wss://xyz789.ngrok.io
```

For **production**, use your actual domain:
```bash
NEXT_PUBLIC_BASE_URL=https://your-domain.com
TWILIO_WS_URL=wss://your-ws-domain.com
```

### 4. **Optional Configuration**

```bash
TWILIO_WS_PORT=8080  # Default is 8080
DEFAULT_AGENT_CONFIG=chatSupervisor  # Which agent to use for calls
```

## 📝 Step-by-Step Setup

### Step 1: Create `.env` file (if it doesn't exist)

```bash
# Copy this template and fill in your values
cp .env.example .env
# Or create manually
```

### Step 2: Add your credentials to `.env`

```bash
# OpenAI (probably already set)
OPENAI_API_KEY=sk-your-key-here

# Twilio (get from Twilio Console)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890

# URLs (use ngrok for local dev)
NEXT_PUBLIC_BASE_URL=https://your-ngrok-url.ngrok.io
TWILIO_WS_URL=wss://your-ws-ngrok-url.ngrok.io
```

### Step 3: Start the servers

**Terminal 1 - Next.js:**
```bash
npm run dev
```

**Terminal 2 - WebSocket Server:**
```bash
npm run twilio:ws
```

**Terminal 3 - ngrok (for Next.js):**
```bash
ngrok http 3000
# Copy the HTTPS URL to NEXT_PUBLIC_BASE_URL
```

**Terminal 4 - ngrok (for WebSocket):**
```bash
ngrok http 8080
# Copy the HTTPS URL (use wss://) to TWILIO_WS_URL
```

### Step 4: Configure Twilio Webhook

1. Go to https://console.twilio.com
2. Navigate to **Phone Numbers** → **Manage** → **Active Numbers**
3. Click on your phone number
4. Under **"Voice & Fax"** → **"A CALL COMES IN"**:
   - Set URL: `https://your-ngrok-url.ngrok.io/api/twilio/voice`
   - Method: `POST`
5. Click **Save**

### Step 5: Test!

Call your Twilio phone number. You should hear:
- "Connecting you to our AI assistant. Please wait a moment."
- Then the AI agent will start talking!

## 🔍 What's Already Done

✅ Code is written and ready
✅ Dependencies installed (`twilio`, `ws`, `@openai/agents-extensions`)
✅ Webhook endpoint created (`/api/twilio/voice`)
✅ WebSocket server created (`media-stream-server.ts`)
✅ Audio bridging handled automatically by the extension

## ❓ Common Questions

**Q: Do I need a paid Twilio account?**  
A: You can use a trial account, but you'll need to verify your phone number to make calls.

**Q: Can I test without ngrok?**  
A: No, Twilio needs a publicly accessible URL. ngrok is the easiest way for local testing.

**Q: What if I don't have a Twilio phone number?**  
A: You can buy one in the Twilio Console (starts around $1/month).

**Q: Can I use the same ngrok URL for both?**  
A: No, you need separate ngrok tunnels for port 3000 (Next.js) and port 8080 (WebSocket).

## 🚀 Ready to Go?

Once you have:
1. ✅ Twilio credentials in `.env`
2. ✅ OpenAI API key in `.env`
3. ✅ Both servers running
4. ✅ ngrok tunnels set up
5. ✅ Twilio webhook configured

**You're ready to make your first call!** 📞
