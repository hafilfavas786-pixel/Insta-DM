import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];

  if (secret && signature) {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (expectedSignature !== signature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }
  }

  const event = req.body.event;
  console.log('Razorpay event:', event);

  if (event === 'payment.captured' || event === 'payment_link.paid') {
    // Handle successful payment confirmation here
  }

  return res.status(200).json({ status: 'ok' });
}
