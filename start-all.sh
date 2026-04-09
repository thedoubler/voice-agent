#!/bin/bash

# Script to start ngrok FIRST, extract URLs, inject into .env,
# then start WebSocket server and Next.js app in background
# Displays all URLs in console for easy access

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Starting Twilio + OpenAI Realtime Agents Setup${NC}"

# Check if ngrok is installed
if ! command -v ngrok &> /dev/null; then
    echo -e "${RED}❌ ngrok is not installed. Please install it from https://ngrok.com/download${NC}"
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env file not found. Creating from .env.example if it exists...${NC}"
    if [ -f ".env.example" ]; then
        cp .env.example .env
    else
        touch .env
    fi
fi

# Function to extract ngrok URLs from API
get_ngrok_urls() {
    local max_attempts=30
    local attempt=0
    
    echo -e "${YELLOW}⏳ Waiting for ngrok to start and extract URLs...${NC}"
    
    while [ $attempt -lt $max_attempts ]; do
        sleep 1
        attempt=$((attempt + 1))
        
        # Get tunnel info from ngrok API
        local response=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null || echo "")
        
        if [ -n "$response" ] && [ "$response" != "null" ]; then
            # Use Python or jq to parse JSON if available, otherwise use grep/sed
            if command -v python3 &> /dev/null; then
                # Extract URLs using Python - check by name first, then by port
                local nextjs_url=$(echo "$response" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    # First try to find by name 'nextjs'
    for tunnel in data.get('tunnels', []):
        name = tunnel.get('name', '')
        if 'nextjs' in name.lower():
            print(tunnel.get('public_url', ''))
            exit(0)
    # Fallback: find by port 3000
    for tunnel in data.get('tunnels', []):
        config = tunnel.get('config', {})
        addr = config.get('addr', '')
        if '3000' in str(addr):
            print(tunnel.get('public_url', ''))
            break
except:
    pass
" 2>/dev/null)
                
                local ws_url=$(echo "$response" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    # First try to find by name 'websocket'
    for tunnel in data.get('tunnels', []):
        name = tunnel.get('name', '')
        if 'websocket' in name.lower():
            print(tunnel.get('public_url', ''))
            exit(0)
    # Fallback: find by port 8080
    for tunnel in data.get('tunnels', []):
        config = tunnel.get('config', {})
        addr = config.get('addr', '')
        if '8080' in str(addr):
            print(tunnel.get('public_url', ''))
            break
except:
    pass
" 2>/dev/null)
                
                if [ -n "$nextjs_url" ] && [ -n "$ws_url" ]; then
                    echo -e "${GREEN}✅ Found ngrok URLs:${NC}"
                    echo -e "   Next.js (3000): $nextjs_url"
                    echo -e "   WebSocket (8080): $ws_url"
                    echo ""
                    echo "Console Log - ngrok URLs detected:"
                    echo "  Next.js URL: $nextjs_url"
                    echo "  WebSocket URL: $ws_url"
                    echo ""
                    echo "$nextjs_url|$ws_url"
                    return 0
                fi
            else
                # Fallback: try to extract by name from ngrok.yml
                # Get all public URLs
                local urls=$(echo "$response" | grep -o '"public_url":"https://[^"]*"' | sed 's/"public_url":"//g' | sed 's/"//g')
                local url_count=$(echo "$urls" | wc -l | tr -d ' ')
                
                if [ "$url_count" -ge 2 ]; then
                    # Assume first is nextjs (3000), second is websocket (8080)
                    local nextjs_url=$(echo "$urls" | head -1)
                    local ws_url=$(echo "$urls" | tail -1)
                    
                    if [ -n "$nextjs_url" ] && [ -n "$ws_url" ]; then
                        echo -e "${GREEN}✅ Found ngrok URLs:${NC}"
                        echo -e "   Next.js (3000): $nextjs_url"
                        echo -e "   WebSocket (8080): $ws_url"
                        echo ""
                        echo "Console Log - ngrok URLs detected:"
                        echo "  Next.js URL: $nextjs_url"
                        echo "  WebSocket URL: $ws_url"
                        echo ""
                        echo "$nextjs_url|$ws_url"
                        return 0
                    fi
                fi
            fi
        fi
        
        if [ $((attempt % 5)) -eq 0 ]; then
            echo -e "${YELLOW}   Still waiting... (attempt $attempt/$max_attempts)${NC}"
        fi
    done
    
    echo -e "${RED}❌ Failed to get ngrok URLs after $max_attempts attempts${NC}"
    return 1
}

# Function to update .env file
update_env_file() {
    local nextjs_url=$1
    local ws_url=$2
    
    echo -e "${YELLOW}📝 Updating .env file...${NC}"
    
    # Convert https:// to wss:// for WebSocket URL
    local ws_url_wss=$(echo "$ws_url" | sed 's|https://|wss://|')
    
    # Backup .env
    cp .env .env.backup

    # Update or add NEXT_PUBLIC_BASE_URL using grep-filter + append (avoids sed newline issues)
    if grep -q "^NEXT_PUBLIC_BASE_URL=" .env; then
        grep -v "^NEXT_PUBLIC_BASE_URL=" .env > .env.tmp && mv .env.tmp .env
    fi
    echo "NEXT_PUBLIC_BASE_URL=$nextjs_url" >> .env

    # Update or add TWILIO_WS_URL
    if grep -q "^TWILIO_WS_URL=" .env; then
        grep -v "^TWILIO_WS_URL=" .env > .env.tmp && mv .env.tmp .env
    fi
    echo "TWILIO_WS_URL=$ws_url_wss" >> .env
    
    echo -e "${GREEN}✅ Updated .env:${NC}"
    echo -e "   NEXT_PUBLIC_BASE_URL=$nextjs_url"
    echo -e "   TWILIO_WS_URL=$ws_url_wss"
}

# Kill any existing ngrok processes
echo -e "${YELLOW}🧹 Cleaning up existing ngrok processes...${NC}"
pkill -f "ngrok" || true
sleep 1

# Start ngrok in background
echo -e "${GREEN}🌐 Starting ngrok with config...${NC}"
if [ -f "ngrok.yml" ]; then
    ngrok start --all --config=ngrok.yml > /tmp/ngrok.log 2>&1 &
else
    echo -e "${RED}❌ ngrok.yml not found!${NC}"
    exit 1
fi

NGROK_PID=$!
echo -e "${GREEN}✅ ngrok started (PID: $NGROK_PID)${NC}"

# Wait for ngrok to be ready
sleep 3

# Get ngrok URLs
URLS=$(get_ngrok_urls)

if [ -z "$URLS" ]; then
    echo -e "${RED}❌ Failed to get ngrok URLs. Check ngrok status at http://localhost:4040${NC}"
    kill $NGROK_PID 2>/dev/null || true
    exit 1
fi

# Extract only the line containing the pipe-separated URLs (last line with '|')
URL_LINE=$(echo "$URLS" | grep '|' | tail -1)
NEXTJS_URL=$(echo "$URL_LINE" | cut -d'|' -f1)
WS_URL=$(echo "$URL_LINE" | cut -d'|' -f2)
WS_URL_WSS=$(echo "$WS_URL" | sed 's|https://|wss://|')

# Log URLs to file (always, even if empty)
LOG_FILE="$PROJECT_DIR/ngrok-urls.log"
WEBAPP_URL_FILE="$PROJECT_DIR/webapp-url.txt"

{
    echo "=== ngrok URLs - $(date) ==="
    echo ""
    echo "🌐 WEB APP URL (Next.js):"
    echo "$NEXTJS_URL"
    echo ""
    echo "🔌 WebSocket URL:"
    echo "$WS_URL"
    echo ""
    echo "🔌 WebSocket URL (wss://):"
    echo "$WS_URL_WSS"
    echo ""
    echo "📊 ngrok Dashboard:"
    echo "http://localhost:4040"
    echo ""
    echo "--- Full ngrok API Response ---"
    curl -s http://localhost:4040/api/tunnels 2>/dev/null || echo "Failed to get ngrok API response"
    echo ""
} > "$LOG_FILE"

# Create a simple file with just the web app URL for easy copying
echo "$NEXTJS_URL" > "$WEBAPP_URL_FILE"

# Update .env file BEFORE starting services
echo -e "${GREEN}📝 Injecting URLs into .env file...${NC}"
update_env_file "$NEXTJS_URL" "$WS_URL"
echo -e "${GREEN}✅ .env file updated with ngrok URLs${NC}"
echo ""

# Display URLs prominently BEFORE starting services
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║  🌐 URL-URI NGROK - GATA PENTRU UTILIZARE                  ║${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo "=========================================="
echo "📱 URL APLICAȚIE WEB (Next.js):"
echo "=========================================="
echo -e "${GREEN}$NEXTJS_URL${NC}"
echo "=========================================="
echo ""
echo "🔌 URL WebSocket Server:"
echo -e "${GREEN}$WS_URL_WSS${NC}"
echo ""
echo "📊 ngrok Dashboard:"
echo -e "${GREEN}http://localhost:4040${NC}"
echo ""
echo "[CONSOLE LOG] =========================================="
echo "[CONSOLE LOG] URL-URI NGROK EXTRASE ȘI INJECTATE ÎN .ENV:"
echo "[CONSOLE LOG] =========================================="
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] 📱 APLICAȚIE WEB (Next.js):"
echo "[CONSOLE LOG] $NEXTJS_URL"
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] 🔌 WebSocket Server:"
echo "[CONSOLE LOG] $WS_URL_WSS"
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] 📊 ngrok Dashboard:"
echo "[CONSOLE LOG] http://localhost:4040"
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] =========================================="
echo ""
echo -e "${YELLOW}💡 Aceste URL-uri au fost injectate în .env și sunt gata!${NC}"
echo -e "${YELLOW}💡 Pornesc acum serviciile...${NC}"
echo ""

# Display URLs prominently BEFORE starting services
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║  🌐 URL-URI NGROK - GATA PENTRU UTILIZARE                  ║${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo "=========================================="
echo "📱 URL APLICAȚIE WEB (Next.js):"
echo "=========================================="
echo -e "${GREEN}$NEXTJS_URL${NC}"
echo "=========================================="
echo ""
echo "🔌 URL WebSocket Server:"
echo -e "${GREEN}$WS_URL_WSS${NC}"
echo ""
echo "📊 ngrok Dashboard:"
echo -e "${GREEN}http://localhost:4040${NC}"
echo ""
echo -e "${YELLOW}💡 Aceste URL-uri au fost injectate în .env și sunt gata!${NC}"
echo -e "${YELLOW}💡 Pornesc acum serviciile...${NC}"
echo ""

# Kill any existing processes on ports 3000 and 8080
echo -e "${YELLOW}🧹 Cleaning up existing processes...${NC}"
lsof -ti:3000 | xargs kill -9 2>/dev/null || true
lsof -ti:8080 | xargs kill -9 2>/dev/null || true
sleep 1

# Start WebSocket Server in background
echo -e "${GREEN}🔌 Starting WebSocket Server (port 8080)...${NC}"
cd "$PROJECT_DIR"
npm run twilio:ws > /tmp/websocket-server.log 2>&1 &
WS_PID=$!
echo -e "${GREEN}✅ WebSocket Server started (PID: $WS_PID)${NC}"
sleep 2

# Start Next.js Dev Server in background
echo -e "${GREEN}🚀 Starting Next.js Dev Server (port 3000)...${NC}"
cd "$PROJECT_DIR"
npm run dev > /tmp/nextjs-server.log 2>&1 &
NEXTJS_PID=$!
echo -e "${GREEN}✅ Next.js Dev Server started (PID: $NEXTJS_PID)${NC}"
sleep 3

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to start...${NC}"
sleep 3

# Check if services are running
if ps -p $WS_PID > /dev/null 2>&1; then
    echo -e "${GREEN}✅ WebSocket Server is running${NC}"
else
    echo -e "${RED}⚠️  WebSocket Server may have failed. Check: tail -f /tmp/websocket-server.log${NC}"
fi

if ps -p $NEXTJS_PID > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Next.js Dev Server is running${NC}"
else
    echo -e "${RED}⚠️  Next.js Dev Server may have failed. Check: tail -f /tmp/nextjs-server.log${NC}"
fi

# Save PIDs to file for easy stopping
PIDS_FILE="$PROJECT_DIR/.service-pids"
echo "NGROK_PID=$NGROK_PID" > "$PIDS_FILE"
echo "WS_PID=$WS_PID" >> "$PIDS_FILE"
echo "NEXTJS_PID=$NEXTJS_PID" >> "$PIDS_FILE"
echo -e "${GREEN}📝 Service PIDs saved to: $PIDS_FILE${NC}"

echo ""
echo -e "${GREEN}✅ Toate serviciile au pornit!${NC}"
echo ""
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║  🚀 APLICAȚIA TA WEB ESTE DISPONIBILĂ LA:                  ║${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║  ${NEXTJS_URL}${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}║  Deschide acest URL în browser pentru a accesa aplicația! ║${NC}"
echo -e "${GREEN}║                                                            ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo "=========================================="
echo "🌐 URL-URI DISPONIBILE:"
echo "=========================================="
echo ""
echo "📱 APLICAȚIE WEB (Next.js):"
echo -e "${GREEN}$NEXTJS_URL${NC}"
echo ""
echo "🔌 WebSocket Server:"
echo -e "${GREEN}$WS_URL_WSS${NC}"
echo ""
echo "📊 ngrok Dashboard:"
echo -e "${GREEN}http://localhost:4040${NC}"
echo ""
echo "=========================================="
echo ""
echo -e "${YELLOW}💡 Deschide URL-ul aplicației în browser:${NC}"
echo -e "${GREEN}$NEXTJS_URL${NC}"
echo ""
echo "[CONSOLE LOG] =========================================="
echo "[CONSOLE LOG] FINAL SUMMARY - URL-URI DISPONIBILE:"
echo "[CONSOLE LOG] =========================================="
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] 📱 APLICAȚIE WEB (Next.js):"
echo "[CONSOLE LOG] $NEXTJS_URL"
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] 🔌 WebSocket Server:"
echo "[CONSOLE LOG] $WS_URL_WSS"
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] 📊 ngrok Dashboard:"
echo "[CONSOLE LOG] http://localhost:4040"
echo "[CONSOLE LOG]"
echo "[CONSOLE LOG] =========================================="
echo ""
echo -e "${GREEN}📋 Complete Summary:${NC}"
echo -e "   🌐 Web App URL:      ${GREEN}$NEXTJS_URL${NC}"
echo -e "   🔌 WebSocket URL:    ${GREEN}$WS_URL_WSS${NC}"
echo -e "   📊 ngrok Dashboard:  ${GREEN}http://localhost:4040${NC}"
echo ""
echo -e "${GREEN}📄 Files Created:${NC}"
echo -e "   Full log:    ${GREEN}$LOG_FILE${NC}"
echo -e "   Web App URL: ${GREEN}$WEBAPP_URL_FILE${NC} (just the URL, easy to copy)"
echo ""
echo -e "${YELLOW}💡 Quick Commands:${NC}"
echo -e "   View all URLs:      ${GREEN}npm run show:urls${NC}"
echo -e "   Get web app URL:    ${GREEN}cat $WEBAPP_URL_FILE${NC}"
echo -e "   View full log:      ${GREEN}cat $LOG_FILE${NC}"
echo ""
echo -e "${YELLOW}💡 Tips:${NC}"
echo -e "   - Web app URL is saved to: ${GREEN}$WEBAPP_URL_FILE${NC}"
echo -e "   - ngrok URLs are automatically updated in .env"
echo -e "   - All services are running in background"
echo -e "   - View logs:"
echo -e "     • WebSocket: ${GREEN}tail -f /tmp/websocket-server.log${NC}"
echo -e "     • Next.js:   ${GREEN}tail -f /tmp/nextjs-server.log${NC}"
echo -e "     • ngrok:     ${GREEN}tail -f /tmp/ngrok.log${NC}"
echo -e "   - To stop all services: ${GREEN}npm run stop:all${NC} or ${GREEN}pkill -f 'ngrok|next|ts-node'${NC}"
echo ""
echo -e "${GREEN}📊 Service Status:${NC}"
echo -e "   ngrok:        ${GREEN}Running (PID: $NGROK_PID)${NC}"
echo -e "   WebSocket:    ${GREEN}Running (PID: $WS_PID)${NC}"
echo -e "   Next.js:      ${GREEN}Running (PID: $NEXTJS_PID)${NC}"
echo ""
