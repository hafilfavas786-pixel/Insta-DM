import { AUTOMATION, BRAND, getOfferingById } from '../config/catalog.js';
import { sendTextDm } from '../lib/instagram.js';
import { buildSignedAccessUrl, verifyCheckoutSignature } from '../lib/razorpay.js';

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
      igUserId,
    } = req.body || {};

    const valid = verifyCheckoutSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      return res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
    }

    const offering = getOfferingById(productId);
    const resolvedProductId = offering?.id || productId || 'course-ai-agents';
    const accessUrl = buildSignedAccessUrl({
      siteUrl: BRAND.siteUrl,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      productId: resolvedProductId,
    });

    let dmDispatched = false;

    if (igUserId && process.env.IG_ACCESS_TOKEN) {
      try {
        const title = offering ? offering.title : 'Forma Labs Course';
        const dmLines = [`${AUTOMATION.paymentConfirmationPrefix} ${razorpay_payment_id} (${title}).`];
        if (accessUrl) {
          dmLines.push('', `Access your course here: ${accessUrl}`);
        }
        await sendTextDm(igUserId, dmLines.join('\n'));
        dmDispatched = true;
      } catch (dmErr) {
        console.warn('Could not send post-checkout confirmation DM:', dmErr.message);
      }
    }

    return res.status(200).json({
      verified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      dmDispatched,
      accessUrl,
    });
  } catch (err) {
    console.error('verify-payment error:', err);
    return res.status(500).json({ error: err.message || 'Verification failed.' });
  }
}
