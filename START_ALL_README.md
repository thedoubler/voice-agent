# Start All Services Script

This script automatically starts all required services for the Twilio + OpenAI Realtime Agents integration:

1. **ngrok** - Creates public tunnels for Next.js (port 3000) and WebSocket server (port 8080)
2. **WebSocket Server** - Twilio Media Stream bridge (port 8080)
3. **Next.js Dev Server** - Main application (port 3000)

The script also automatically:
- Extracts ngrok URLs from the ngrok API
- Updates `.env` file with the correct URLs
- Opens separate Terminal windows for each service

## Prerequisites

- **ngrok** installed and configured (https://ngrok.com/download)
- **ngrok.yml** file in the project root (already created)
- **Python 3** (usually pre-installed on macOS) or `jq` for JSON parsing
- **Node.js** and dependencies installed (`npm install`)

## Usage

### Option 1: Using npm script (Recommended)
```bash
npm run start:all
```

### Option 2: Direct execution
```bash
./start-all.sh
```

## What the Script Does

1. **Checks prerequisites** - Verifies ngrok is installed and .env exists
2. **Starts ngrok** - Runs `ngrok start --all` using `ngrok.yml` config
3. **Waits for ngrok** - Polls ngrok API until tunnels are ready
4. **Extracts URLs** - Gets public URLs for both tunnels
5. **Updates .env** - Sets `NEXT_PUBLIC_BASE_URL` and `TWILIO_WS_URL`
6. **Opens Terminals** - Launches 3 separate Terminal windows:
   - WebSocket Server (port 8080)
   - Next.js Dev Server (port 3000)
   - ngrok Status (shows logs and URLs)

## Environment Variables Updated

The script automatically updates these in `.env`:

```bash
NEXT_PUBLIC_BASE_URL=https://your-ngrok-url.ngrok-free.app
TWILIO_WS_URL=wss://your-ngrok-url.ngrok-free.app
```

## Stopping Services

To stop all services:

```bash
# Kill all processes
pkill -f 'ngrok|next|ts-node'

# Or manually:
# - Close Terminal windows
# - Press Ctrl+C in each terminal
```

## Troubleshooting

### ngrok URLs not found
- Check ngrok dashboard: http://localhost:4040
- Verify `ngrok.yml` is correct
- Ensure ngrok account is authenticated

### Terminal windows not opening
- On macOS, ensure Terminal app has permissions
- Try running manually: `npm run twilio:ws` and `npm run dev` in separate terminals

### Port already in use
- Kill existing processes: `lsof -ti:3000 | xargs kill` and `lsof -ti:8080 | xargs kill`
- Or change ports in `ngrok.yml` and update the script

## Manual Alternative

If the script doesn't work, you can start services manually:

**Terminal 1: ngrok**
```bash
ngrok start --all --config=ngrok.yml
```

**Terminal 2: WebSocket Server**
```bash
npm run twilio:ws
```

**Terminal 3: Next.js**
```bash
npm run dev
```

Then manually update `.env` with the ngrok URLs from http://localhost:4040
