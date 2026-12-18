import { getOfferingById } from '../config/catalog.js';
import { verifyAccessToken } from '../lib/razorpay.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const orderId = String(req.query.order_id || '').trim();
  const paymentId = String(req.query.payment_id || '').trim();
  const productId = String(req.query.product_id || '').trim();
  const token = String(req.query.token || '').trim();

  if (
    !/^order_[A-Za-z0-9]{6,32}$/.test(orderId) ||
    !/^pay_[A-Za-z0-9]{6,32}$/.test(paymentId) ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(productId) ||
    !/^[a-fA-F0-9]{64}$/.test(token)
  ) {
    return res.status(403).json({
      authorized: false,
      error: 'Access denied. Valid payment verification token is required.',
    });
  }

  if (!verifyAccessToken({ orderId, paymentId, productId, token })) {
    return res.status(403).json({
      authorized: false,
      error: 'Access denied. Valid payment verification token is required.',
    });
  }

  const offering = getOfferingById(productId);
  if (!offering) {
    return res.status(404).json({
      authorized: false,
      error: 'Course offering not found.',
    });
  }

  const driveId = /^[A-Za-z0-9_-]{10,80}$/.test(String(offering.videoDriveId || ''))
    ? offering.videoDriveId
    : '';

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
