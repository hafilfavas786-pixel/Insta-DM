import { AUTOMATION, BRAND, getOfferingById } from '../config/catalog.js';
import { isValidMetaId, sendTextDm } from '../lib/instagram.js';
import {
  buildSignedAccessUrl,
  fetchRazorpayOrder,
  verifyCheckoutSignature,
} from '../lib/razorpay.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      productId,
    } = req.body || {};

    const orderId = String(razorpay_order_id || '').trim();
    const paymentId = String(razorpay_payment_id || '').trim();
    const signature = String(razorpay_signature || '').trim();

    if (
      !/^order_[A-Za-z0-9]{6,32}$/.test(orderId) ||
      !/^pay_[A-Za-z0-9]{6,32}$/.test(paymentId) ||
      !/^[a-fA-F0-9]{64}$/.test(signature)
    ) {
      return res.status(400).json({ error: 'Invalid payment verification parameters.' });
    }

    const valid = verifyCheckoutSignature({ orderId, paymentId, signature });
    if (!valid) {
      return res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
    }

    // Verify authoritative product_id and ig_user_id from Razorpay's server-side order record.
    // This prevents paying for one item and minting an access token for another, or spoofing DM recipients.
    let order = null;
    try {
      order = await fetchRazorpayOrder(orderId);
    } catch (orderErr) {
      console.error('verify-payment order fetch error:', orderErr.message);
      return res.status(502).json({ error: 'Could not confirm order record with Razorpay.' });
    }

    const notes = order?.notes || {};
    const authoritativeProductId = String(notes.product_id || '').trim();
    const requestedProductId = String(productId || '').trim();

    if (authoritativeProductId && requestedProductId && authoritativeProductId !== requestedProductId) {
      return res.status(400).json({ error: 'Product mismatch for this order.' });
    }

    const resolvedProductId = authoritativeProductId || requestedProductId;
    const offering = getOfferingById(resolvedProductId);
    if (!offering) {
      return res.status(400).json({ error: 'Unknown offering for this order.' });
    }

    const accessUrl = buildSignedAccessUrl({
      siteUrl: BRAND.siteUrl,
      orderId,
      paymentId,
      productId: offering.id,
    });

    // Only dispatch confirmation DM to the IG user ID originally bound to the Razorpay order.
    const boundIgUserId = String(notes.ig_user_id || '').trim();
    let dmDispatched = false;

    if (boundIgUserId && isValidMetaId(boundIgUserId) && process.env.IG_ACCESS_TOKEN) {
      try {
        const dmLines = [`${AUTOMATION.paymentConfirmationPrefix} ${paymentId} (${offering.title}).`];
        if (accessUrl) {
          dmLines.push('', `Access your course here: ${accessUrl}`);
        }
        await sendTextDm(boundIgUserId, dmLines.join('\n'));
        dmDispatched = true;
      } catch (dmErr) {
        console.warn('Could not send post-checkout confirmation DM:', dmErr.message);
      }
    }

    return res.status(200).json({
      verified: true,
      orderId,
      paymentId,
      dmDispatched,
      accessUrl,
    });
  } catch (err) {
    console.error('verify-payment error:', err);
    return res.status(500).json({ error: 'Payment verification failed.' });
  }
}
