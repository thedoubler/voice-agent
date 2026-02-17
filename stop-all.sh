#!/bin/bash

# Script to stop all services started by start-all.sh

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${YELLOW}🛑 Stopping all services...${NC}"

# Try to read PIDs from file
PIDS_FILE="$PROJECT_DIR/.service-pids"
if [ -f "$PIDS_FILE" ]; then
    echo -e "${YELLOW}   Reading PIDs from $PIDS_FILE${NC}"
    source "$PIDS_FILE"
    
    if [ -n "$NGROK_PID" ] && ps -p "$NGROK_PID" > /dev/null 2>&1; then
        echo -e "${YELLOW}   Stopping ngrok (PID: $NGROK_PID)...${NC}"
        kill "$NGROK_PID" 2>/dev/null || true
    fi
    
    if [ -n "$WS_PID" ] && ps -p "$WS_PID" > /dev/null 2>&1; then
        echo -e "${YELLOW}   Stopping WebSocket Server (PID: $WS_PID)...${NC}"
        kill "$WS_PID" 2>/dev/null || true
    fi
    
    if [ -n "$NEXTJS_PID" ] && ps -p "$NEXTJS_PID" > /dev/null 2>&1; then
        echo -e "${YELLOW}   Stopping Next.js Dev Server (PID: $NEXTJS_PID)...${NC}"
        kill "$NEXTJS_PID" 2>/dev/null || true
    fi
    
    rm -f "$PIDS_FILE"
fi

# Also kill by process name (fallback)
echo -e "${YELLOW}   Killing processes by name...${NC}"
pkill -f "ngrok start" 2>/dev/null || true
pkill -f "ts-node.*media-stream-server" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true

# Kill processes on ports
echo -e "${YELLOW}   Freeing ports 3000 and 8080...${NC}"
lsof -ti:3000 | xargs kill -9 2>/dev/null || true
lsof -ti:8080 | xargs kill -9 2>/dev/null || true

sleep 1

echo -e "${GREEN}✅ All services stopped!${NC}"
echo ""
