# Setup pentru Localhost

## Pasul 1: Instalează ngrok

```bash
# macOS
brew install ngrok

# Sau descarcă de la: https://ngrok.com/download
```

## Pasul 2: Configurează .env

Creează un fișier `.env` în root-ul proiectului:

```bash
TWILIO_PHONE_NUMBER=+16508993404
TWILIO_ACCOUNT_SID=AC45fc32a26fd75846c4f1df83938b3318
TWILIO_AUTH_TOKEN=your_auth_token_here
OPENAI_API_KEY=sk-your_openai_api_key_here
```

## Pasul 3: Pornește serverele

### Terminal 1: Next.js
```bash
npm run dev
```
Serverul va rula pe `http://localhost:3000`

### Terminal 2: WebSocket Server
```bash
npm run twilio:ws
```
Serverul va rula pe `ws://localhost:8080`

## Pasul 4: Expune serverele cu ngrok

### Terminal 3: ngrok pentru Next.js
```bash
ngrok http 3000
```

Vei vedea ceva de genul:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

**Copiază URL-ul HTTPS** (ex: `https://abc123.ngrok.io`)

### Terminal 4: ngrok pentru WebSocket Server
```bash
ngrok http 8080
```

Vei vedea ceva de genul:
```
Forwarding  https://xyz789.ngrok.io -> http://localhost:8080
```

**Copiază URL-ul HTTPS** și adaugă `wss://` (ex: `wss://xyz789.ngrok.io`)

## Pasul 5: Actualizează .env cu URL-urile ngrok

Adaugă în `.env`:
```bash
NEXT_PUBLIC_BASE_URL=https://abc123.ngrok.io
TWILIO_WS_URL=wss://xyz789.ngrok.io
```

**IMPORTANT:** Restartează serverele după ce actualizezi `.env`!

## Pasul 6: Configurează Twilio Webhook

1. Mergi la: https://console.twilio.com/us1/develop/phone-numbers/manage/incoming
2. Click pe numărul tău Twilio
3. Sub "Voice & Fax" → "A CALL COMES IN":
   - URL: `https://abc123.ngrok.io/api/twilio/voice`
   - Method: `POST`
4. Salvează

## Pasul 7: Testează!

1. Deschide aplicația: `http://localhost:3000`
2. Click pe butonul "📞 Apelare"
3. Introdu un număr de telefon (ex: `+40766356935`)
4. Click "Apelează"

LLM-ul va vorbi prin telefon folosind OpenAI Realtime API! 🎉

## Troubleshooting

### "Webhook timeout"
- Verifică că ngrok rulează și URL-urile sunt corecte
- Verifică că ambele servere (Next.js și WebSocket) rulează

### "WebSocket connection failed"
- Verifică că `TWILIO_WS_URL` folosește `wss://` (nu `ws://`)
- Verifică că ngrok pentru port 8080 rulează

### "Cannot connect to OpenAI"
- Verifică că `OPENAI_API_KEY` este corect în `.env`
- Verifică că ai credit în contul OpenAI

## Note

- **ngrok free plan:** URL-urile se schimbă la fiecare restart. Trebuie să actualizezi `.env` și webhook-ul în Twilio de fiecare dată.
- **ngrok paid plan:** Poți seta domenii fixe (ex: `yourname.ngrok.io`)
- Pentru producție, folosește un domeniu real și SSL certificate
