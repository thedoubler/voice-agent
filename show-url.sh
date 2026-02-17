#!/bin/bash

# Simple script to show the web app URL

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEBAPP_URL_FILE="$PROJECT_DIR/webapp-url.txt"

if [ -f "$WEBAPP_URL_FILE" ]; then
    URL=$(cat "$WEBAPP_URL_FILE")
    if [ -n "$URL" ]; then
        echo ""
        echo "╔════════════════════════════════════════════════════════════╗"
        echo "║                                                            ║"
        echo "║  🚀 URL APLICAȚIE WEB:                                     ║"
        echo "║                                                            ║"
        echo "║  $URL"
        echo "║                                                            ║"
        echo "╚════════════════════════════════════════════════════════════╝"
        echo ""
        echo "Deschide acest URL în browser pentru a accesa aplicația!"
        echo ""
        echo "URL: $URL"
        echo ""
        
        # Try to open in browser (macOS)
        if [[ "$OSTYPE" == "darwin"* ]]; then
            read -p "Vrei să deschizi URL-ul în browser? (y/n): " -n 1 -r
            echo
            if [[ $REPLY =~ ^[Yy]$ ]]; then
                open "$URL"
            fi
        fi
    else
        echo "❌ URL-ul este gol. Rulează: npm run start:all"
        exit 1
    fi
else
    echo "❌ Nu s-a găsit URL-ul. Rulează: npm run start:all"
    exit 1
fi
