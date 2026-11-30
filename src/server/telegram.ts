import { db } from './db.ts';

export interface TelegramOrderPayload {
  orderCode: string;
  customerName: string;
  phone: string;
  orderCategory: string;
  requestedItem: string;
  description: string;
  submittedAt: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getConfiguredChatId(): string {
  if (process.env.TELEGRAM_CHAT_ID && process.env.TELEGRAM_CHAT_ID.trim()) {
    return process.env.TELEGRAM_CHAT_ID.trim();
  }
  const row = db
    .prepare(`SELECT setting_value FROM site_settings WHERE setting_key = 'telegram_chat_id'`)
    .get() as { setting_value: string } | undefined;
  return row?.setting_value?.trim() || '';
}

export async function sendTelegramNotification(
  payload: TelegramOrderPayload
): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = getConfiguredChatId();

  if (!token || !chatId) {
    return {
      sent: false,
      reason: 'Telegram Bot credentials are not configured on the server.',
    };
  }

  // Basic validation on chatId format (numeric ID or @channel)
  if (!/^(-?\d+|@[a-zA-Z0-9_]{5,})$/.test(chatId)) {
    return {
      sent: false,
      reason: 'Configured Telegram Chat ID format is invalid.',
    };
  }

  const lines = [
    `<b>ISLOMJON TECH — New Submission</b>`,
    ``,
    `<b>Order ID:</b> <code>${escapeHtml(payload.orderCode)}</code>`,
    `<b>Customer:</b> ${escapeHtml(payload.customerName)}`,
    `<b>Phone:</b> ${escapeHtml(payload.phone)}`,
    `<b>Category:</b> ${escapeHtml(payload.orderCategory)}`,
    `<b>Requested:</b> ${escapeHtml(payload.requestedItem)}`,
    `<b>Details:</b> ${escapeHtml(payload.description || '—')}`,
    `<b>Time:</b> ${escapeHtml(payload.submittedAt)}`,
  ];

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Telegram API error:', response.status, errText);
      return { sent: false, reason: `Telegram API returned HTTP ${response.status}` };
    }

    return { sent: true };
  } catch (error) {
    console.error('Telegram send failed:', error);
    return { sent: false, reason: 'Network error sending Telegram notification' };
  }
}
