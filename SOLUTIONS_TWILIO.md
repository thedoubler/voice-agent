# Soluții pentru Integrarea Twilio

## Problema Actuală

`@openai/agents-extensions@0.4.6` nu este compatibil cu `@openai/agents@0.1.11` din cauza unei funcții lipsă: `encodeUint8ArrayToBase64`.

## Soluția 1: Versiuni Compatibile (Recomandat)

### Opțiunea A: Versiuni mai vechi (testate)

```bash
# Șterge dependențele actuale
rm -rf node_modules pnpm-lock.yaml

# Instalează versiuni compatibile
pnpm add @openai/agents@0.0.5 @openai/agents-extensions@0.3.0

# Sau cu npm
npm install @openai/agents@0.0.5 @openai/agents-extensions@0.3.0 --legacy-peer-deps
```

**Apoi decomentează codul din `media-stream-server.ts`:**

```typescript
import { TwilioRealtimeTransportLayer } from '@openai/agents-extensions';

// În funcția createOpenAISession, înlocuiește throw cu:
const twilioTransport = new TwilioRealtimeTransportLayer({
  twilioWebSocket: twilioWebSocket,
});

const session = new RealtimeSession(rootAgent, {
  transport: twilioTransport,
  // ... rest of config
});
```

### Opțiunea B: Versiuni mai noi (dacă sunt disponibile)

```bash
# Verifică versiunile disponibile
pnpm view @openai/agents versions --json
pnpm view @openai/agents-extensions versions --json

# Instalează cele mai noi versiuni
pnpm add @openai/agents@latest @openai/agents-extensions@latest
```

## Soluția 2: Implementare Manuală (Fără Extensions)

Creează un transport layer custom care face bridging manual între Twilio și OpenAI.

### Pasul 1: Creează Custom Transport

Creează `src/app/api/twilio/custom-twilio-transport.ts`:

```typescript
import { WebSocket } from 'ws';
import { convertTwilioAudioToOpenAI, convertOpenAIAudioToTwilio } from '../../lib/twilioUtils';

export class CustomTwilioTransport {
  private twilioWs: WebSocket;
  private audioBuffer: Buffer[] = [];

  constructor(twilioWebSocket: WebSocket) {
    this.twilioWs = twilioWebSocket;
    this.setupMessageHandlers();
  }

  private setupMessageHandlers() {
    this.twilioWs.on('message', (data: Buffer) => {
      const message = JSON.parse(data.toString());
      
      if (message.event === 'media') {
        const audioPayload = message.media?.payload;
        if (audioPayload) {
          const audioBuffer = Buffer.from(audioPayload, 'base64');
          // Convert Twilio PCMU to format needed by OpenAI
          const float32Audio = convertTwilioAudioToOpenAI(audioBuffer);
          // Send to OpenAI Realtime API via WebSocket
          this.sendToOpenAI(float32Audio);
        }
      }
    });
  }

  private sendToOpenAI(audio: Float32Array) {
    // Implementează trimiterea audio către OpenAI Realtime API
    // Poți folosi OpenAI Realtime API WebSocket direct
  }

  public sendToTwilio(audio: Float32Array) {
    // Convert OpenAI audio to Twilio format
    const pcmuAudio = convertOpenAIAudioToTwilio(audio);
    
    // Send to Twilio via WebSocket
    this.twilioWs.send(JSON.stringify({
      event: 'media',
      media: {
        payload: pcmuAudio.toString('base64'),
      },
    }));
  }
}
```

### Pasul 2: Folosește OpenAI Realtime API Direct

În loc să folosești SDK-ul, conectează-te direct la OpenAI Realtime API prin WebSocket:

```typescript
// În media-stream-server.ts
import { WebSocket as OpenAIWebSocket } from 'ws';

async function connectToOpenAIRealtime(callSid: string) {
  // Get ephemeral key
  const sessionResponse = await fetch('https://api.openai.com/v1/realtime/sessions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-realtime-preview-2025-06-03',
    }),
  });

  const sessionData = await sessionResponse.json();
  const wsUrl = sessionData.wss_url; // WebSocket URL from OpenAI

  // Connect to OpenAI Realtime WebSocket
  const openaiWs = new OpenAIWebSocket(wsUrl, {
    headers: {
      'Authorization': `Bearer ${sessionData.client_secret.value}`,
    },
  });

  return openaiWs;
}
```

## Soluția 3: Workaround - Adaugă Funcția Lipsă

Creează un patch pentru funcția lipsă:

### Pasul 1: Creează `src/app/lib/openai-agents-patch.ts`:

```typescript
// Patch pentru funcția lipsă din @openai/agents/utils
export function encodeUint8ArrayToBase64(uint8Array: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    // Node.js environment
    return Buffer.from(uint8Array).toString('base64');
  } else {
    // Browser environment
    const binary = String.fromCharCode(...uint8Array);
    return btoa(binary);
  }
}

// Export pentru a putea fi folosit de extensions
export { encodeUint8ArrayToBase64 as default };
```

### Pasul 2: Monkey-patch în `media-stream-server.ts`:

```typescript
// La începutul fișierului, înainte de importuri
import { encodeUint8ArrayToBase64 } from '../../lib/openai-agents-patch';

// Patch module
const Module = require('module');
const originalRequire = Module.prototype.require;
Module.prototype.require = function(id: string) {
  if (id === '@openai/agents/utils') {
    return {
      encodeUint8ArrayToBase64,
      // Adaugă alte exporturi dacă sunt necesare
    };
  }
  return originalRequire.apply(this, arguments);
};

// Apoi importă normal
import { TwilioRealtimeTransportLayer } from '@openai/agents-extensions';
```

## Soluția 4: Folosește OpenAI Realtime API REST (Simplu)

În loc de WebSocket, folosește REST API pentru conversații:

```typescript
// În media-stream-server.ts
async function handleTwilioCall(callSid: string, twilioWs: WebSocket) {
  // Când primești audio de la Twilio
  twilioWs.on('message', async (data: Buffer) => {
    const message = JSON.parse(data.toString());
    
    if (message.event === 'media') {
      const audioPayload = message.media?.payload;
      
      // 1. Convert Twilio audio to text (folosește Twilio Speech Recognition sau OpenAI Whisper)
      const transcript = await transcribeAudio(audioPayload);
      
      // 2. Trimite text la OpenAI Chat API
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [{ role: 'user', content: transcript }],
        }),
      });
      
      const aiResponse = await response.json();
      const text = aiResponse.choices[0].message.content;
      
      // 3. Convert text to speech (folosește Twilio TTS sau OpenAI TTS)
      const audioUrl = await textToSpeech(text);
      
      // 4. Trimite audio înapoi la Twilio
      twilioWs.send(JSON.stringify({
        event: 'media',
        media: {
          payload: audioUrl,
        },
      }));
    }
  });
}
```

## Soluția 5: Așteaptă Actualizări Oficiale

Monitorizează:
- [OpenAI Agents SDK GitHub](https://github.com/openai/openai-agents-js)
- [OpenAI Agents Extensions GitHub](https://github.com/openai/openai-agents-extensions)
- [npm @openai/agents-extensions](https://www.npmjs.com/package/@openai/agents-extensions)

Când apar versiuni compatibile:
```bash
pnpm update @openai/agents @openai/agents-extensions
```

## Recomandare

**Încearcă Soluția 1 - Opțiunea A** (versiuni mai vechi). Este cea mai simplă și ar trebui să funcționeze imediat.

Dacă nu funcționează, **Soluția 4** (REST API) este cea mai stabilă, deși are latență mai mare.

## Testare Rapidă

După aplicarea unei soluții:

```bash
# 1. Reinstalează dependențele
pnpm install

# 2. Pornește serverul
npm run twilio:ws

# 3. Testează cu un apel
# Folosește UI-ul sau curl pentru a face un apel
```
