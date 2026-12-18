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

export function getSupportedCurrency(requestedCurrency, offering) {
  const upper = String(requestedCurrency || 'INR').trim().toUpperCase();
  if (upper === 'USD' && Number(offering?.priceUsd) > 0) {
    return 'USD';
  }
  return 'INR';
}

export async function createRazorpayOrder({
  amountSubunits,
  amountPaise,
  currency = 'INR',
  receipt,
  notes = {},
}) {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();

  if (!keyId || !keySecret) {
    throw new Error('Razorpay API credentials (razorpay_key / razorpay_secret) are not configured.');
  }

  const amount = Number.isFinite(amountSubunits) ? amountSubunits : amountPaise;
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('Invalid order amount.');
  }
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount,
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

export async function fetchRazorpayOrder(orderId) {
  const cleanId = String(orderId || '').trim();
  if (!/^order_[A-Za-z0-9]{6,32}$/.test(cleanId)) {
    throw new Error('Invalid Razorpay order ID.');
  }
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();
  if (!keyId || !keySecret) {
    throw new Error('Razorpay API credentials are not configured.');
  }
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(cleanId)}`, {
    method: 'GET',
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || `Failed to verify Razorpay order (${res.status})`);
  }
  return data;
}

function getAccessSigningKey() {
  return (process.env.COURSE_ACCESS_SECRET || '').trim() || getRazorpayKeySecret() || getRazorpayWebhookSecret();
}

function timingSafeHexEqual(expectedHex, providedHex) {
  const a = String(expectedHex || '').trim().toLowerCase();
  const b = String(providedHex || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(a) || !/^[a-f0-9]{64}$/.test(b)) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

/**
 * Generates an HMAC-SHA256 token authorizing post-payment access to a course portal URL.
 */
export function signAccessToken({ orderId, paymentId, productId }) {
  const key = getAccessSigningKey();
  if (!key || !orderId || !paymentId || !productId) return '';
  return crypto
    .createHmac('sha256', key)
    .update(`access|${orderId}|${paymentId}|${productId}`)
    .digest('hex');
}

export function verifyAccessToken({ orderId, paymentId, productId, token }) {
  const key = getAccessSigningKey();
  if (!key || !orderId || !paymentId || !productId || !token) return false;
  const expected = signAccessToken({ orderId, paymentId, productId });
  return timingSafeHexEqual(expected, token);
}

export function buildSignedAccessUrl({ siteUrl, orderId, paymentId, productId }) {
  const token = signAccessToken({ orderId, paymentId, productId });
  if (!token) return null;
  const base = String(siteUrl || 'https://insta-pay-webhook.vercel.app').replace(/\/$/, '');
  const qs = new URLSearchParams({
    order_id: orderId,
    payment_id: paymentId,
    product_id: productId,
    token,
  });
  return `${base}/access?${qs.toString()}`;
}

export function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  const keySecret = getRazorpayKeySecret();
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, signature);
}

export function verifyWebhookSignature(rawBody, signature) {
  const secret = getRazorpayWebhookSecret();
  if (!secret || !signature) return false;
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return timingSafeHexEqual(expected, signature);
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
