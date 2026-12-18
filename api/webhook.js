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

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.status(200).send(challenge);
    }
    return res.status(403).send('Forbidden');
  }

  if (req.method === 'POST') {
    try {
      const { buffer: rawBuffer, text: rawBody, source: bodySource } = await readRawBodyWithMeta(req);
      const signature = req.headers['x-hub-signature-256'];

      if (signature && !verifyMetaSignature(rawBuffer, signature)) {
        console.warn(
          'Invalid Meta x-hub-signature-256:',
          JSON.stringify({
            bodySource,
            rawBytes: rawBuffer.length,
            readableEnded: Boolean(req.readableEnded),
            hasBodyObj: Boolean(req.body),
            contentType: req.headers['content-type'] || '',
            sigPrefix: String(signature).slice(0, 7),
            sigLen: String(signature).length,
            hasAppSecret: Boolean(process.env.facebook_app_secret || process.env.FACEBOOK_APP_SECRET),
          })
        );
        return res.status(403).send('Invalid signature');
      }

      const payload = rawBody ? JSON.parse(rawBody) : {};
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
