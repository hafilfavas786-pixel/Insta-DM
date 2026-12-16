import { getOfferingById, OFFERINGS } from '../config/catalog.js';
import { verifyAccessToken } from '../lib/razorpay.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const orderId = String(req.query.order_id || '').trim();
  const paymentId = String(req.query.payment_id || '').trim();
  const productId = String(req.query.product_id || '').trim();
  const token = String(req.query.token || '').trim();

  if (!verifyAccessToken({ orderId, paymentId, productId, token })) {
    return res.status(403).json({
      authorized: false,
      error: 'Access denied. Valid payment verification token is required.',
    });
  }

  const offering = getOfferingById(productId) || OFFERINGS[0];
  const driveId = offering?.videoDriveId || '';

  return res.status(200).json({
    authorized: true,
    orderId,
    paymentId,
    course: {
      id: offering.id,
      code: offering.code,
      title: offering.title,
      tagline: offering.tagline,
      duration: offering.duration,
      format: offering.format,
      deliverables: offering.deliverables,
      specs: offering.specs,
      embedUrl: driveId ? `https://drive.google.com/file/d/${driveId}/preview` : null,
      openUrl: driveId ? `https://drive.google.com/file/d/${driveId}/view?usp=sharing` : null,
    },
  });
}
