import { getOfferingById } from '../config/catalog.js';
import { isValidMetaId } from '../lib/instagram.js';
import {
  createRazorpayOrder,
  getRazorpayKeyId,
  getSupportedCurrency,
} from '../lib/razorpay.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { productId, currency: requestedCurrency, customer = {}, igUserId = '' } = req.body || {};
    const offering = getOfferingById(String(productId || '').trim());

    if (!offering) {
      return res.status(400).json({ error: 'Invalid offering selected.' });
    }

    const name = String(customer.name || '').trim().slice(0, 100);
    const email = String(customer.email || '').trim().slice(0, 100);
    const phone = String(customer.phone || '').trim().slice(0, 30);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/[^0-9]/g, '').length < 7) {
      return res.status(400).json({ error: 'Please provide a valid name, email address, and phone number.' });
    }

    const cleanIgUserId = String(igUserId || '').trim();
    const safeIgUserId = cleanIgUserId && isValidMetaId(cleanIgUserId) ? cleanIgUserId : '';

    const currency = getSupportedCurrency(requestedCurrency, offering);
    const unitPrice = Number(currency === 'USD' ? offering.priceUsd : offering.priceInr);
    const amountSubunits = Math.round(unitPrice * 100);
    if (!Number.isInteger(amountSubunits) || amountSubunits <= 0) {
      return res.status(400).json({ error: 'Offering price is not configured.' });
    }
    const receipt = `${offering.code}_${Date.now()}`.slice(0, 40);

    const order = await createRazorpayOrder({
      amountSubunits,
      currency,
      receipt,
      notes: {
        product_id: offering.id,
        product_code: offering.code,
        product_title: offering.title.slice(0, 120),
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        ig_user_id: safeIgUserId,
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
    return res.status(500).json({ error: 'Unable to create order. Please try again.' });
  }
}
