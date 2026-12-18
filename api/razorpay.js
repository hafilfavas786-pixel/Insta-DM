import { AUTOMATION, BRAND } from '../config/catalog.js';
import { isValidMetaId, sendTextDm } from '../lib/instagram.js';
import {
  buildSignedAccessUrl,
  getRazorpayWebhookSecret,
  readRawBodyWithMeta,
  verifyWebhookSignature,
} from '../lib/razorpay.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  try {
    const secret = getRazorpayWebhookSecret();
    if (!secret) {
      console.error('Razorpay webhook secret missing; rejecting webhook (fail-closed).');
      return res.status(500).json({ error: 'Webhook secret not configured' });
    }

    const { buffer: rawBuffer, text: rawBody } = await readRawBodyWithMeta(req);
    const signature = req.headers['x-razorpay-signature'];

    // Fail closed: require valid x-razorpay-signature on EVERY webhook POST.
    if (!signature || !verifyWebhookSignature(rawBuffer, signature)) {
      console.warn('Invalid or missing Razorpay webhook signature');
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const payload = rawBody ? JSON.parse(rawBody) : {};
    const event = payload.event;
    console.log('Razorpay webhook event:', event);

    if (
      event === 'payment.captured' ||
      event === 'order.paid' ||
      event === 'payment_link.paid'
    ) {
      const paymentEntity = payload?.payload?.payment?.entity || {};
      const orderEntity = payload?.payload?.order?.entity || {};
      const linkEntity = payload?.payload?.payment_link?.entity || {};

      if (event === 'payment.captured' && paymentEntity.status && paymentEntity.status !== 'captured') {
        return res.status(200).json({ status: 'ignored' });
      }

      const notes =
        paymentEntity.notes || orderEntity.notes || linkEntity.notes || {};
      const igUserId = String(notes.ig_user_id || '').trim();
      const productTitle = notes.product_title || 'Hafil Labs Course';
      const productId = notes.product_id || 'course-ai-agents';
      const orderId = paymentEntity.order_id || orderEntity.id || '';
      const paymentId = paymentEntity.id || '';
      const refId = paymentId || orderId || linkEntity.id || 'confirmed';
      const accessUrl =
        orderId && paymentId
          ? buildSignedAccessUrl({
              siteUrl: BRAND.siteUrl,
              orderId,
              paymentId,
              productId,
            })
          : null;

      if (igUserId && isValidMetaId(igUserId)) {
        try {
          const dmLines = [`${AUTOMATION.paymentConfirmationPrefix} ${refId} (${productTitle}).`];
          if (accessUrl) {
            dmLines.push('', `Access your course here: ${accessUrl}`);
          }
          await sendTextDm(igUserId, dmLines.join('\n'));
          console.log(`Dispatched Razorpay confirmation DM to ${igUserId}`);
        } catch (dmErr) {
          console.error(`Failed sending Razorpay confirmation DM to ${igUserId}:`, dmErr.message);
        }
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error('Razorpay webhook error:', err);
    return res.status(400).json({ error: 'Invalid payload' });
  }
}
