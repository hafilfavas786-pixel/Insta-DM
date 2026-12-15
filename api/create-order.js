import { BRAND, getOfferingById } from '../config/catalog.js';
import { createRazorpayOrder, getRazorpayKeyId } from '../lib/razorpay.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { productId, customer = {}, igUserId = '' } = req.body || {};
    const offering = getOfferingById(productId);

    if (!offering) {
      return res.status(400).json({ error: 'Invalid offering selected.' });
    }

    const amountPaise = Math.round(offering.priceInr * 100);
    const receipt = `${offering.code}_${Date.now()}`.slice(0, 40);

    const order = await createRazorpayOrder({
      amountPaise,
      currency: BRAND.currency,
      receipt,
      notes: {
        product_id: offering.id,
        product_code: offering.code,
        product_title: offering.title.slice(0, 120),
        customer_name: String(customer.name || '').slice(0, 100),
        customer_email: String(customer.email || '').slice(0, 100),
        customer_phone: String(customer.phone || '').slice(0, 30),
        ig_user_id: String(igUserId || '').slice(0, 64),
      },
    });

    return res.status(200).json({
      keyId: getRazorpayKeyId(),
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
    });
  } catch (err) {
    console.error('create-order error:', err);
    return res.status(500).json({ error: err.message || 'Unable to create order.' });
  }
}
