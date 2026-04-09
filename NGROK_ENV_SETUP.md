# Configurare .env pentru ngrok

## Ce URL-uri ngrok ai nevoie

Pentru localhost, ai nevoie de **2 tuneluri ngrok** separate:

### 1. Pentru Next.js (port 3000)
```bash
ngrok http 3000
```
Vei primi ceva de genul:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

### 2. Pentru WebSocket Server (port 8080)
```bash
ngrok http 8080
```
Vei primi ceva de genul:
```
Forwarding  https://xyz789.ngrok.io -> http://localhost:8080
```

## Configurare în .env

Adaugă în fișierul `.env`:

```bash
# Twilio Credentials
TWILIO_PHONE_NUMBER=+16508993404
TWILIO_ACCOUNT_SID=AC45fc32a26fd75846c4f1df83938b3318
TWILIO_AUTH_TOKEN=your_auth_token_here

# OpenAI API Key
OPENAI_API_KEY=sk-your_openai_api_key_here

# URLs - Folosește URL-urile ngrok aici
# URL-ul pentru Next.js (webhook-ul Twilio)
NEXT_PUBLIC_BASE_URL=https://abc123.ngrok.io

# URL-ul pentru WebSocket Server (Media Stream)
# IMPORTANT: Folosește wss:// (WebSocket Secure) pentru HTTPS
TWILIO_WS_URL=wss://xyz789.ngrok.io
```

## Exemple concrete

Dacă ngrok-ul tău arată așa:

**Terminal 1 (Next.js):**
```
Session Status                online
Forwarding                    https://abc123.ngrok-free.app -> http://localhost:3000
```

**Terminal 2 (WebSocket):**
```
Session Status                online
Forwarding                    https://xyz789.ngrok-free.app -> http://localhost:8080
```

Atunci `.env` ar trebui să fie:

```bash
NEXT_PUBLIC_BASE_URL=https://abc123.ngrok-free.app
TWILIO_WS_URL=wss://xyz789.ngrok-free.app
```

## Pași completi

1. **Pornește Next.js:**
   ```bash
   npm run dev
   ```

2. **Pornește WebSocket Server:**
   ```bash
   npm run twilio:ws
   ```

3. **Terminal 3 - ngrok pentru Next.js:**
   ```bash
   ngrok http 3000
   ```
   Copiază URL-ul HTTPS (ex: `https://abc123.ngrok-free.app`)

4. **Terminal 4 - ngrok pentru WebSocket:**
   ```bash
   ngrok http 8080
   ```
   Copiază URL-ul HTTPS și adaugă `wss://` (ex: `wss://xyz789.ngrok-free.app`)

5. **Actualizează .env:**
   ```bash
   NEXT_PUBLIC_BASE_URL=https://abc123.ngrok-free.app
   TWILIO_WS_URL=wss://xyz789.ngrok-free.app
   ```

6. **Restart serverele** după ce actualizezi `.env`

7. **Configurează Twilio Webhook:**
   - URL: `https://abc123.ngrok-free.app/api/twilio/voice`
   - Method: `POST`

## Important

- **Folosește `wss://`** (nu `ws://`) pentru `TWILIO_WS_URL` când folosești HTTPS
- **URL-urile se schimbă** la fiecare restart ngrok (pe planul free)
- **Trebuie să restart serverele** după ce schimbi `.env`
- **Ambele servere trebuie să ruleze** înainte de a porni ngrok

## Verificare

După configurare, testează:
1. Accesează `https://abc123.ngrok-free.app` în browser → ar trebui să vezi aplicația
2. Fă un apel prin UI → ar trebui să funcționeze
