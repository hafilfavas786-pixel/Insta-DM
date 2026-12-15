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

export async function readRawBody(req) {
  if (typeof req.rawBody === 'string' || Buffer.isBuffer(req.rawBody)) {
    return req.rawBody;
  }
  if (req.readableEnded) {
    return req.body ? JSON.stringify(req.body) : '';
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length > 0) {
    return Buffer.concat(chunks).toString('utf8');
  }
  return req.body ? JSON.stringify(req.body) : '';
}
