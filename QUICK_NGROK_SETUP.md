# Setup Rapid ngrok

## Soluție: ngrok cu configurare pentru ambele porturi

### Problema: ngrok free permite doar 1 sesiune simultană

Soluția: Folosește un singur ngrok cu configurare pentru ambele porturi!

### URL-ul tău actual:
`https://61bf-2a02-2f0e-3e16-4c00-c078-4f7d-1065-9bb1.ngrok-free.app`

## Pași:

### 1. Pornește Next.js (dacă nu rulează deja):
```bash
npm run dev
```

### 2. Pornește WebSocket Server (dacă nu rulează deja):
```bash
npm run twilio:ws
```

### 3. Configurează ngrok pentru ambele porturi:

Am creat `ngrok.yml` în root-ul proiectului. Pornește ngrok cu configurația:

```bash
ngrok start --all
```

Sau dacă ai deja un ngrok care rulează pentru port 3000, oprește-l și pornește:

```bash
ngrok start --all
```

Vei primi 2 URL-uri:
- `https://abc123.ngrok-free.app` → port 3000 (Next.js)
- `https://xyz789.ngrok-free.app` → port 8080 (WebSocket)

## Configurare .env

După ce pornești `ngrok start --all`, vei primi 2 URL-uri. Folosește-le astfel:

```bash
# URL pentru Next.js (port 3000) - webhook Twilio
NEXT_PUBLIC_BASE_URL=https://abc123.ngrok-free.app

# URL pentru WebSocket (port 8080) - Media Stream
# FOLOSEȘTE wss:// (nu https://) pentru WebSocket
TWILIO_WS_URL=wss://xyz789.ngrok-free.app
```

**Dacă ai doar un URL ngrok** (pentru port 3000), poți folosi același URL pentru ambele:

```bash
NEXT_PUBLIC_BASE_URL=https://61bf-2a02-2f0e-3e16-4c00-c078-4f7d-1065-9bb1.ngrok-free.app
TWILIO_WS_URL=wss://61bf-2a02-2f0e-3e16-4c00-c078-4f7d-1065-9bb1.ngrok-free.app
```

**DAR** trebuie să configurezi ngrok să forwardeze și portul 8080. Folosește `ngrok start --all` cu `ngrok.yml`.

## Important:

- **NU poți folosi același URL** pentru ambele!
- **Trebuie 2 ngrok-uri separate** (unul pentru port 3000, unul pentru port 8080)
- **Folosește `wss://`** (nu `https://`) pentru `TWILIO_WS_URL`

## Dacă ai doar un ngrok:

Poți folosi același URL, dar trebuie să configurezi ngrok să forwardeze ambele porturi:

```bash
# În ngrok config (ngrok.yml)
tunnels:
  nextjs:
    addr: 3000
    proto: http
  websocket:
    addr: 8080
    proto: http
```

Apoi pornește:
```bash
ngrok start --all
```

Vei primi 2 URL-uri diferite.
