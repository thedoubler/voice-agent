# How to Find Your Twilio Auth Token

## Step-by-Step Guide

### 1. Log in to Twilio Console
Go to: https://console.twilio.com

### 2. Navigate to Account Info
- Look at the **top right** of the dashboard
- You'll see your **Account SID** displayed (starts with `AC...`)
- Click on it or look for **"Account Info"** / **"Show API Credentials"**

### 3. Find Your Auth Token
- In the Account Info section, you'll see:
  - **Account SID**: `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` (visible)
  - **Auth Token**: `[Click to reveal]` (hidden by default)
- **Click "Show" or "Reveal"** next to the Auth Token
- Copy the token (it's a long string of characters)

## Visual Guide

```
Twilio Console Dashboard
├── Top Right Corner
│   ├── Account SID: ACxxxxxxxxxxxxx (visible)
│   └── Auth Token: [Click to reveal] ← Click here!
│
└── Or go to:
    Settings → General → API Credentials
```

## Alternative Method

1. Go to: https://console.twilio.com/us1/account/settings/credentials
2. You'll see both Account SID and Auth Token there
3. Click "Show" to reveal the Auth Token

## Important Notes

⚠️ **Security Warning:**
- The Auth Token is like a password - keep it secret!
- Never commit it to git or share it publicly
- If exposed, regenerate it immediately in the Twilio Console

## What It Looks Like

Your `.env` file should have:
```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here_32_characters_long
```

The Auth Token is typically **32 characters long** and contains letters and numbers.

## Can't Find It?

If you can't find it:
1. Make sure you're logged into the correct Twilio account
2. Check that you have permission to view credentials
3. Try the direct link: https://console.twilio.com/us1/account/settings/credentials
