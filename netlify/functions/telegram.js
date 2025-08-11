// netlify/functions/telegram.js
const fetch = global.fetch || ((...args) => import('node-fetch').then(({default: f}) => f(...args)));

exports.handler = async function(event) {
  // CORS / preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { type, name, phone, tour, country, message, website } = JSON.parse(event.body || '{}');

    // honeypot
    if (website) return { statusCode: 200, body: JSON.stringify({ ok: true }) };

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const ids   = (process.env.TELEGRAM_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);

    if (!token || !ids.length) {
      return { statusCode: 500, body: 'Env vars missing' };
    }

    const text =
`📩 ${type === 'review' ? 'Новый отзыв' : 'Новая заявка'}
👤 Имя: ${name || '-'}
📱 Телефон/Страна: ${phone || country || '-'}
🧭 Тур: ${tour || '-'}
💬 Сообщение: ${message || '-'}`;

    const url = `https://api.telegram.org/bot${token}/sendMessage`;

    await Promise.all(ids.map(id =>
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: id, text }),
      })
    ));

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*' },
      body: JSON.stringify({ ok: true })
    };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: 'Internal Error' };
  }
};
