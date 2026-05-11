# 🤖 WhatsApp → Trello Bot (Node.js)

Receives WhatsApp messages via [Green API](https://green-api.com) webhooks and automatically creates Trello cards.

## Quick Start (Local)

```bash
# 1. Install dependencies
npm install

# 2. Copy and fill in your credentials
cp .env.example .env
# Edit .env with your actual keys

# 3. Run
npm start
```

## Environment Variables

| Variable | Description |
|---|---|
| `TRELLO_API_KEY` | From [power-ups.trello.com](https://power-ups.trello.com) |
| `TRELLO_TOKEN` | Authorize via Trello OAuth |
| `TRELLO_LIST_ID` | Target list ID for new cards |
| `GREEN_API_INSTANCE_ID` | From [green-api.com](https://green-api.com) |
| `GREEN_API_TOKEN` | Green API instance token |
| `PORT` | Server port (default: 3000, Render sets this automatically) |

## Deploy to Render (Free)

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: WhatsApp-Trello bot"
git remote add origin https://github.com/YOUR_USERNAME/whatsapp-trello-bot.git
git branch -M main
git push -u origin main
```

### 2. Create Render Web Service

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Name**: `whatsapp-trello-bot`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`

### 3. Set Environment Variables

In Render dashboard → **Environment** tab, add all variables from `.env.example` with your actual values. **Do NOT add `PORT`** — Render sets it automatically.

### 4. Configure Green API Webhook

1. Copy your Render URL: `https://whatsapp-trello-bot.onrender.com`
2. Go to [console.green-api.com](https://console.green-api.com)
3. Open your instance → **Settings**
4. Set **Webhook URL** to: `https://whatsapp-trello-bot.onrender.com/webhook`
5. Enable **Incoming messages** notification
6. Click **Save**

> ✅ Unlike ngrok, this URL is **permanent** — no need to update it after restarts!

### 5. Keep Alive (Free Tier)

Render's free tier spins down after 15 minutes of inactivity. To prevent this:
- Use [UptimeRobot](https://uptimerobot.com) (free) to ping `https://your-app.onrender.com/health` every 14 minutes
- Or upgrade to Render's paid tier ($7/mo) for always-on

## Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/webhook` | Green API webhook receiver |
| `GET` | `/health` | Health check (returns JSON) |
| `GET` | `/` | Simple status page |

## How It Works

```
WhatsApp Message
       ↓
Green API Webhook → POST /webhook
       ↓
Parse sender, message text
       ↓
Create Trello Card (title + description)
       ↓
Reply to sender via Green API
  "✅ Your request has been received..."
```
