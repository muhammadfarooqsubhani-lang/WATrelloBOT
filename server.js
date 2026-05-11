// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// WhatsApp → Trello Webhook Bot  (Node.js / Express)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

require('dotenv').config();
const express = require('express');
const axios = require('axios');

// ── Config from environment ──────────────────────────

const {
  TRELLO_API_KEY,
  TRELLO_TOKEN,
  TRELLO_LIST_ID,
  GREEN_API_INSTANCE_ID,
  GREEN_API_TOKEN,
  PORT = 3000,
} = process.env;

const TRELLO_BASE = 'https://api.trello.com/1';
const GREEN_BASE = `https://api.green-api.com/waInstance${GREEN_API_INSTANCE_ID}`;

// ── Helpers ──────────────────────────────────────────

/**
 * Create a Trello card on the configured list.
 * Returns the card object or null on failure.
 */
async function createTrelloCard(title, description) {
  try {
    const { data } = await axios.post(`${TRELLO_BASE}/cards`, null, {
      params: {
        key: TRELLO_API_KEY,
        token: TRELLO_TOKEN,
        idList: TRELLO_LIST_ID,
        name: title,
        desc: description,
      },
      timeout: 10000,
    });
    return data;
  } catch (err) {
    console.error(`❌  Trello error: ${err.message}`);
    return null;
  }
}

/**
 * Send a reply back to the sender via Green API.
 */
async function sendWhatsAppReply(chatId, message) {
  try {
    await axios.post(
      `${GREEN_BASE}/sendMessage/${GREEN_API_TOKEN}`,
      { chatId, message },
      { timeout: 10000 }
    );
  } catch (err) {
    console.error(`❌  Green API reply error: ${err.message}`);
  }
}

/**
 * Parse the incoming Green API webhook payload.
 * Handles both nested ({ body: { ... } }) and flat ({ typeWebhook: ... }) structures.
 * Returns a parsed message object or null if not an incoming text message.
 */
function parsePayload(payload) {
  try {
    // Normalise: unwrap 'body' if present, otherwise use payload directly
    const body = payload.body || payload;

    const webhookType = body.typeWebhook || '';
    if (webhookType !== 'incomingMessageReceived') {
      return null;
    }

    const senderData = body.senderData || {};
    const msgData = body.messageData || {};
    const msgType = msgData.typeMessage || '';

    let text;
    if (msgType === 'textMessage') {
      text = (msgData.textMessageData || {}).textMessage || '';
    } else if (msgType === 'extendedTextMessage') {
      text = (msgData.extendedTextMessageData || {}).text || '';
    } else {
      text = `[${msgType.toUpperCase()}] — non-text message received`;
    }

    const sender = (senderData.sender || '').replace('@c.us', '');
    const senderName = senderData.senderName || sender;
    const chatId = senderData.sender || '';

    const ts = body.timestamp
      ? new Date(body.timestamp * 1000)
      : new Date();
    const timestamp = ts.toISOString().replace('T', ' ').slice(0, 19);

    return { sender, chatId, senderName, message: text.trim(), timestamp, type: msgType };
  } catch (err) {
    console.warn(`⚠️  Parse error: ${err.message}`);
    return null;
  }
}

/**
 * Build a short card title from parsed message data.
 */
function buildTitle(d) {
  const short = d.message.length > 50
    ? d.message.slice(0, 47) + '…'
    : d.message;
  return `${d.senderName}: ${short}`;
}

/**
 * Build the full card description in Markdown.
 */
function buildDescription(d) {
  return [
    `**📱 From:** ${d.senderName} (+${d.sender})`,
    `**🕐 Received:** ${d.timestamp}`,
    `**📋 Type:** ${d.type}`,
    '',
    '---',
    '',
    `**Message:**\n${d.message}`,
  ].join('\n');
}

// ── Express app ──────────────────────────────────────

const app = express();
app.use(express.json());

// Webhook endpoint — receives messages from Green API
app.post('/webhook', async (req, res) => {
  // Log the full raw payload (same as your notebook)
  const raw = JSON.stringify(req.body);
  console.log(`📨  RAW PAYLOAD:\n${raw}`);

  const msg = parsePayload(req.body || {});

  if (!msg) {
    const wt =
      (req.body && req.body.typeWebhook) ||
      (req.body && req.body.body && req.body.body.typeWebhook) ||
      'unknown';
    console.log(`⏭️  Ignored — typeWebhook: ${wt}`);
    return res.json({ status: 'ignored' });
  }

  console.log(`💬  ${msg.senderName} (+${msg.sender}): ${msg.message.slice(0, 60)}`);

  const card = await createTrelloCard(buildTitle(msg), buildDescription(msg));

  if (card) {
    console.log(`✅  Card created → ${card.shortUrl}`);
    await sendWhatsAppReply(
      msg.chatId,
      '✅ Your request has been received and ticketed. Our team will update you once completed.'
    );
    return res.json({ status: 'ok', card: card.shortUrl });
  } else {
    return res.status(500).json({ status: 'error' });
  }
});

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'running', uptime: process.uptime() });
});

// Root endpoint — quick sanity check
app.get('/', (_req, res) => {
  res.send('🤖 WhatsApp → Trello Bot is running');
});

// ── Start server ─────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀  WhatsApp → Trello Bot listening on port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   Webhook:      http://localhost:${PORT}/webhook\n`);
});
