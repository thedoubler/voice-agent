# Fix Complet - ngrok + Versiuni

## Problema 1: ngrok Free - Doar 1 sesiune simultană ✅ REZOLVAT

**Soluție:** Folosește `ngrok start --all` cu configurație

### Pasul 1: Pornește ngrok cu ambele porturi

Am creat `ngrok.yml` în root. Pornește:

```bash
ngrok start --all
```

Vei primi 2 URL-uri:
- `https://abc123.ngrok-free.app` → port 3000 (Next.js)  
- `https://xyz789.ngrok-free.app` → port 8080 (WebSocket)

### Pasul 2: Configurează .env

```bash
# URL pentru Next.js
NEXT_PUBLIC_BASE_URL=https://abc123.ngrok-free.app

# URL pentru WebSocket (folosește wss://)
TWILIO_WS_URL=wss://xyz789.ngrok-free.app
```

## Problema 2: Versiuni Incompatibile ⚠️ WORKAROUND

**Problema:** `@openai/agents-extensions@0.3.0` încearcă să importe `encodeUint8ArrayToBase64` care nu există în `@openai/agents@0.0.5`.

**Soluții:**

### Soluția A: Reinstalează dependențele (încearcă primul)

```bash
# Șterge tot
rm -rf node_modules pnpm-lock.yaml

# Reinstalează
pnpm install

# Testează
npm run twilio:ws
```

### Soluția B: Folosește versiuni mai vechi

Dacă încă nu funcționează, încearcă versiuni și mai vechi:

```bash
pnpm add @openai/agents@0.0.4 @openai/agents-extensions@0.2.0
```

### Soluția C: Implementare manuală (vezi SOLUTIONS_TWILIO.md)

Dacă niciuna nu funcționează, implementează manual bridging-ul fără extensions package.

## Pași Compleți

1. **Pornește serverele:**
   ```bash
   # Terminal 1
   npm run dev
   
   # Terminal 2  
   npm run twilio:ws
   ```

2. **Pornește ngrok:**
   ```bash
   # Terminal 3
   ngrok start --all
   ```
   Copiază ambele URL-uri.

3. **Actualizează .env:**
   ```bash
   NEXT_PUBLIC_BASE_URL=https://abc123.ngrok-free.app
   TWILIO_WS_URL=wss://xyz789.ngrok-free.app
   ```

4. **Restart serverele** după actualizarea .env

5. **Configurează Twilio webhook:**
   - URL: `https://abc123.ngrok-free.app/api/twilio/voice`
   - Method: `POST`

6. **Testează!** 📞

## Verificare

După ce rulezi `npm run twilio:ws`, ar trebui să vezi:
```
✅ Twilio Media Stream WebSocket server listening on port 8080
```

Dacă vezi eroarea de import, înseamnă că trebuie să aplici una din soluțiile de mai sus.
