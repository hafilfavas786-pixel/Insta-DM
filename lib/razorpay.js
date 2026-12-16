import crypto from 'crypto';

export function getRazorpayKeyId() {
  return (process.env.RAZORPAY_KEY_ID || process.env.razorpay_key || '').trim();
}

export function getRazorpayKeySecret() {
  return (process.env.RAZORPAY_KEY_SECRET || process.env.razorpay_secret || '').trim();
}

export function getRazorpayWebhookSecret() {
  return (
    process.env.RAZORPAY_WEBHOOK_SECRET ||
    process.env.razorpay_webhook_secret ||
    process.env.razorpay_secret ||
    ''
  ).trim();
}

export async function createRazorpayOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();

  if (!keyId || !keySecret) {
    throw new Error('Razorpay API credentials (razorpay_key / razorpay_secret) are not configured.');
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency,
      receipt,
      notes,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || `Razorpay order creation failed (${res.status})`);
  }
  return data;
}

export function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  const keySecret = getRazorpayKeySecret();
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export function verifyWebhookSignature(rawBody, signature) {
  const secret = getRazorpayWebhookSecret();
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

/**
 * Read the raw HTTP request body as both exact Buffer and UTF-8 string along with how it was captured.
 */
export async function readRawBodyWithMeta(req) {
  if (Buffer.isBuffer(req.rawBody)) {
    return { buffer: req.rawBody, text: req.rawBody.toString('utf8'), source: 'req.rawBody' };
  }
  if (typeof req.rawBody === 'string') {
    return { buffer: Buffer.from(req.rawBody, 'utf8'), text: req.rawBody, source: 'req.rawBody' };
  }
  if (req.readableEnded) {
    const text = req.body ? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body)) : '';
    return { buffer: Buffer.from(text, 'utf8'), text, source: 'readableEnded-body' };
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  if (chunks.length > 0) {
    const buffer = Buffer.concat(chunks);
    return { buffer, text: buffer.toString('utf8'), source: 'chunks' };
  }
  const fallback = req.body ? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body)) : '';
  return {
    buffer: Buffer.from(fallback, 'utf8'),
    text: fallback,
    source: fallback ? 'fallback-body' : 'empty',
  };
}

export async function readRawBody(req) {
  const { text } = await readRawBodyWithMeta(req);
  return text;
}
