import crypto from 'crypto';
import { AUTOMATION } from '../config/catalog.js';
import {
  checkUserFollowsBusiness,
  isAllowedByTestMode,
  isFollowGateConfirmationEvent,
  replyToCommentPublicly,
  sendFollowPromptDm,
  sendPrivateReplyFollowGate,
  sendUnlockedPortalDm,
  shouldTriggerForComment,
  verifyMetaSignature,
} from '../lib/instagram.js';
import { readRawBodyWithMeta } from '../lib/razorpay.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

function safeTokenEqual(a, b) {
  const left = Buffer.from(String(a || ''), 'utf8');
  const right = Buffer.from(String(b || ''), 'utf8');
  if (left.length === 0 || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const expectedToken = (process.env.VERIFY_TOKEN || '').trim();

    if (!expectedToken) {
      return res.status(500).send('Webhook verify token not configured');
    }

    if (mode === 'subscribe' && safeTokenEqual(token, expectedToken)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.status(200).send(String(challenge || ''));
    }
    return res.status(403).send('Forbidden');
  }

  if (req.method === 'POST') {
    try {
      const appSecret = (process.env.facebook_app_secret || process.env.FACEBOOK_APP_SECRET || '').trim();
      if (!appSecret) {
        console.error('Meta app secret missing; rejecting webhook (fail-closed).');
        return res.status(500).send('Webhook secret not configured');
      }

      const { buffer: rawBuffer, text: rawBody, source: bodySource } = await readRawBodyWithMeta(req);
      const signature = req.headers['x-hub-signature-256'];

      // Fail closed: require a valid x-hub-signature-256 on EVERY webhook POST.
      if (!signature || !verifyMetaSignature(rawBuffer, signature)) {
        console.warn(
          'Rejected Meta webhook signature:',
          JSON.stringify({
            bodySource,
            rawBytes: rawBuffer.length,
            hasSignature: Boolean(signature),
            sigLen: signature ? String(signature).length : 0,
            hasAppSecret: true,
          })
        );
        return res.status(403).send('Invalid signature');
      }

      let payload = {};
      try {
        payload = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        return res.status(400).send('Invalid JSON payload');
      }
      console.log('Meta webhook payload:', JSON.stringify(payload));

      const ownIgId = (process.env.IG_ACCOUNT_ID || '17841402002748237').trim();

      if (payload.object === 'instagram' && Array.isArray(payload.entry)) {
        for (const entry of payload.entry) {
          // 1. Handle Instagram Comments -> Private Reply Follow-Gate DM
          if (Array.isArray(entry.changes)) {
            for (const change of entry.changes) {
              if (change.field !== 'comments' || !change.value) continue;

              const comment = change.value;
              const commentId = comment.id;
              const commenterId = comment.from?.id;
              const commenterUsername = comment.from?.username || '';
              const commentText = comment.text || '';

              if (!commentId || commenterId === ownIgId) {
                continue;
              }

              if (!isAllowedByTestMode({ userId: commenterId, username: commenterUsername })) {
                console.log(
                  `Comment ${commentId} ignored (testMode allowlist blocked user ${commenterUsername || commenterId || 'unknown'}).`
                );
                continue;
              }

              if (!shouldTriggerForComment(commentText)) {
                console.log(`Comment ${commentId} ignored (keyword filter did not match).`);
                continue;
              }

              try {
                await sendPrivateReplyFollowGate(commentId);
                console.log(`Sent Private Reply follow-gate DM for comment ${commentId}`);
              } catch (err) {
                console.error(`Failed Private Reply for comment ${commentId}:`, err.message);
              }

              if (AUTOMATION.publicCommentReply.enabled) {
                try {
                  await replyToCommentPublicly(commentId, AUTOMATION.publicCommentReply.text);
                } catch (err) {
                  console.warn(`Public comment reply skipped for ${commentId}:`, err.message);
                }
              }
            }
          }

          // 2. Handle ONLY Follow-Gate Verification taps or exact confirm keywords.
          //    Ordinary incoming DMs are strictly ignored.
          if (Array.isArray(entry.messaging)) {
            for (const event of entry.messaging) {
              if (event.message?.is_echo) continue;
              if (!event.message && !event.postback) continue;

              const senderId = event.sender?.id;
              if (!senderId || senderId === ownIgId) continue;

              if (!isFollowGateConfirmationEvent(event)) {
                console.log(`DM from ${senderId} ignored (not a follow-gate confirmation event).`);
                continue;
              }

              try {
                let followStatus = null;

                if (AUTOMATION.testMode?.enabled) {
                  let allowed = isAllowedByTestMode({ userId: senderId });
                  if (!allowed && (AUTOMATION.testMode.allowedUsernames || []).length > 0) {
                    followStatus = await checkUserFollowsBusiness(senderId);
                    allowed = isAllowedByTestMode({
                      userId: senderId,
                      username: followStatus.profile?.username,
                    });
                  }
                  if (!allowed) {
                    console.log(`DM from ${senderId} ignored (testMode allowlist blocked sender).`);
                    continue;
                  }
                }

                if (!AUTOMATION.followGate.enabled) {
                  await sendUnlockedPortalDm(senderId);
                  continue;
                }

                if (!followStatus) {
                  followStatus = await checkUserFollowsBusiness(senderId);
                }
                console.log(`Follow status for ${senderId}:`, JSON.stringify(followStatus));

                if (followStatus.known && !followStatus.isFollowing) {
                  await sendFollowPromptDm(senderId);
                } else {
                  if (!followStatus.known) {
                    console.warn(
                      `is_user_follow_business unavailable for ${senderId}; delivering portal link fallback.`
                    );
                  }
                  await sendUnlockedPortalDm(senderId);
                }
              } catch (err) {
                console.error(`Failed DM handling for ${senderId}:`, err.message);
              }
            }
          }
        }
      }

      return res.status(200).send('EVENT_RECEIVED');
    } catch (err) {
      console.error('Webhook processing error:', err);
      return res.status(200).send('EVENT_RECEIVED');
    }
  }

  return res.status(405).send('Method Not Allowed');
}
