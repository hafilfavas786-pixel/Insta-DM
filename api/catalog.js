import { BRAND, getPublicOfferings } from '../config/catalog.js';
import { getRazorpayKeyId } from '../lib/razorpay.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  return res.status(200).json({
    brand: {
      studioName: BRAND.studioName,
      studioSubtitle: BRAND.studioSubtitle,
      legalName: BRAND.legalName,
      email: BRAND.email,
      phone: BRAND.phone,
      instagramHandle: BRAND.instagramHandle,
      location: BRAND.location,
    },
    razorpayKeyId: getRazorpayKeyId() ? 'configured' : 'missing',
    offerings: getPublicOfferings(),
  });
}
