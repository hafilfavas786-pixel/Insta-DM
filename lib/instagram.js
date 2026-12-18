import crypto from 'crypto';
import { AUTOMATION, BRAND } from '../config/catalog.js';

const GRAPH_VERSION = 'v27.0';

function getAccessToken() {
  return (
    process.env.IG_ACCESS_TOKEN ||
    process.env.INSTAGRAM_ACCESS_TOKEN ||
    process.env.PAGE_ACCESS_TOKEN ||
    ''
  ).trim();
}

function getIgAccountId() {
  return (process.env.IG_ACCOUNT_ID || process.env.INSTAGRAM_ACCOUNT_ID || '17841402002748237').trim();
}

function getGraphBaseUrl(token) {
  if (token.startsWith('IG')) {
    return `https://graph.instagram.com/${GRAPH_VERSION}`;
  }
  return `https://graph.facebook.com/${GRAPH_VERSION}`;
}

export function verifyMetaSignature(rawBody, signatureHeader) {
  const rawSecret = process.env.facebook_app_secret || process.env.FACEBOOK_APP_SECRET || '';
  const appSecret = rawSecret.trim().replace(/^['"]|['"]$/g, '').trim();
  // Fail closed: require both server app secret and incoming signature header.
  if (!appSecret || !signatureHeader) return false;
  const normalizedSig = String(signatureHeader).trim().toLowerCase();
  if (!/^sha256=[a-f0-9]{64}$/.test(normalizedSig)) return false;
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8');
  const expected =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(payload).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(normalizedSig, 'utf8'));
  } catch {
    return false;
  }
}

export function isValidMetaId(value) {
  return /^[0-9A-Za-z_.-]{1,64}$/.test(String(value || '').trim());
}

async function graphRequest(path, { method = 'GET', body } = {}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Missing IG_ACCESS_TOKEN environment variable');
  }
  const baseUrl = getGraphBaseUrl(token);
  const url = `${baseUrl}${path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`;

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Meta Graph API error (${res.status}): ${JSON.stringify(data)}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function sendPrivateReplyFollowGate(commentId) {
  if (!isValidMetaId(commentId)) throw new Error('Invalid comment ID');
  const igId = getIgAccountId();
  const promptText = AUTOMATION.followGate.initialPrompt;
  const btnTitle = AUTOMATION.followGate.verifyButtonTitle.slice(0, 20);

  // Try structured button template first; fall back cleanly to quick_replies, then plain text.
  try {
    return await graphRequest(`/${igId}/messages`, {
      method: 'POST',
      body: {
        recipient: { comment_id: commentId },
        message: {
          attachment: {
            type: 'template',
            payload: {
              template_type: 'button',
              text: promptText,
              buttons: [
                {
                  type: 'postback',
                  title: btnTitle,
                  payload: 'VERIFY_FOLLOW',
                },
              ],
            },
          },
        },
      },
    });
  } catch (err) {
    console.warn('Button template private reply failed, falling back to quick_replies:', err.message);
    try {
      return await graphRequest(`/${igId}/messages`, {
        method: 'POST',
        body: {
          recipient: { comment_id: commentId },
          message: {
            text: `${promptText}\n\n(Tap "${btnTitle}" or reply FOLLOWED once followed.)`,
            quick_replies: [
              {
                content_type: 'text',
                title: btnTitle,
                payload: 'VERIFY_FOLLOW',
              },
            ],
          },
        },
      });
    } catch (qrErr) {
      console.warn('Quick reply private reply failed, falling back to plain text:', qrErr.message);
      return await graphRequest(`/${igId}/messages`, {
        method: 'POST',
        body: {
          recipient: { comment_id: commentId },
          message: {
            text: `${promptText}\n\nReply "FOLLOWED" after following ${BRAND.instagramHandle} to receive your link.`,
          },
        },
      });
    }
  }
}

export async function replyToCommentPublicly(commentId, message) {
  if (!isValidMetaId(commentId)) throw new Error('Invalid comment ID');
  return graphRequest(`/${commentId}/replies`, {
    method: 'POST',
    body: { message },
  });
}

export async function checkUserFollowsBusiness(igScopedUserId) {
  if (!isValidMetaId(igScopedUserId)) {
    return { known: false, isFollowing: false, error: 'Invalid user ID' };
  }
  try {
    const profile = await graphRequest(
      `/${igScopedUserId}?fields=name,username,is_user_follow_business`
    );
    return {
      known: typeof profile.is_user_follow_business === 'boolean',
      isFollowing: profile.is_user_follow_business === true,
      profile,
    };
  } catch (err) {
    console.warn(`Could not query follow status for ${igScopedUserId}:`, err.message);
    return { known: false, isFollowing: false, error: err.message };
  }
}

export async function sendFollowPromptDm(igScopedUserId) {
  if (!isValidMetaId(igScopedUserId)) throw new Error('Invalid Instagram user ID');
  const igId = getIgAccountId();
  const btnTitle = AUTOMATION.followGate.verifyButtonTitle.slice(0, 20);
  try {
    return await graphRequest(`/${igId}/messages`, {
      method: 'POST',
      body: {
        recipient: { id: igScopedUserId },
        message: {
          attachment: {
            type: 'template',
            payload: {
              template_type: 'button',
              text: AUTOMATION.followGate.notFollowingReply,
              buttons: [
                {
                  type: 'web_url',
                  url: BRAND.instagramUrl,
                  title: `Follow ${BRAND.instagramHandle}`,
                },
                {
                  type: 'postback',
                  title: btnTitle,
                  payload: 'VERIFY_FOLLOW',
                },
              ],
            },
          },
        },
      },
    });
  } catch (err) {
    console.warn('Button follow-prompt DM failed, falling back to plain text:', err.message);
    return graphRequest(`/${igId}/messages`, {
      method: 'POST',
      body: {
        recipient: { id: igScopedUserId },
        message: {
          text: `${AUTOMATION.followGate.notFollowingReply}\n\n${BRAND.instagramUrl}\n\nReply "FOLLOWED" once followed.`,
        },
      },
    });
  }
}

export async function sendUnlockedPortalDm(igScopedUserId) {
  if (!isValidMetaId(igScopedUserId)) throw new Error('Invalid Instagram user ID');
  const igId = getIgAccountId();
  const personalizedUrl = `${BRAND.siteUrl.replace(/\/$/, '')}/?ig=${encodeURIComponent(igScopedUserId)}`;

  try {
    return await graphRequest(`/${igId}/messages`, {
      method: 'POST',
      body: {
        recipient: { id: igScopedUserId },
        message: {
          attachment: {
            type: 'template',
            payload: {
              template_type: 'button',
              text: `${AUTOMATION.followGate.unlockedPrefix}\n${personalizedUrl}`,
              buttons: [
                {
                  type: 'web_url',
                  url: personalizedUrl,
                  title: AUTOMATION.followGate.ctaButtonTitle.slice(0, 20),
                },
              ],
            },
          },
        },
      },
    });
  } catch (err) {
    console.warn('Template portal DM failed, falling back to text:', err.message);
    return graphRequest(`/${igId}/messages`, {
      method: 'POST',
      body: {
        recipient: { id: igScopedUserId },
        message: {
          text: `${AUTOMATION.followGate.unlockedPrefix}\n${personalizedUrl}`,
        },
      },
    });
  }
}

export async function sendTextDm(igScopedUserId, text) {
  if (!isValidMetaId(igScopedUserId)) throw new Error('Invalid Instagram user ID');
  const igId = getIgAccountId();
  return graphRequest(`/${igId}/messages`, {
    method: 'POST',
    body: {
      recipient: { id: igScopedUserId },
      message: { text },
    },
  });
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function shouldTriggerForComment(commentText = '') {
  if (AUTOMATION.triggerOnAllComments) return true;
  const text = String(commentText || '').trim();
  if (!text) return false;
  const keywords = Array.isArray(AUTOMATION.keywords) ? AUTOMATION.keywords : [];
  return keywords.some((kw) => {
    const clean = String(kw || '').trim();
    if (!clean) return false;
    // Match whole word/token boundaries so "AI" does not match "wait", "said", "main", etc.
    const pattern = new RegExp(`(^|[^A-Za-z0-9])${escapeRegex(clean)}([^A-Za-z0-9]|$)`, 'i');
    return pattern.test(text);
  });
}

export function isFollowGateConfirmationEvent(event) {
  if (!event) return false;
  if (event.postback?.payload === 'VERIFY_FOLLOW') return true;
  if (event.message?.quick_reply?.payload === 'VERIFY_FOLLOW') return true;

  const rawText = event.message?.text;
  if (typeof rawText !== 'string') return false;
  const normalized = rawText.trim().replace(/\s+/g, ' ').toUpperCase();
  if (!normalized) return false;

  const confirmKeywords = Array.isArray(AUTOMATION.followGate?.confirmKeywords)
    ? AUTOMATION.followGate.confirmKeywords
    : ['FOLLOWED', 'GETLINK', 'GET LINK'];

  return confirmKeywords.some(
    (kw) => normalized === String(kw || '').trim().replace(/\s+/g, ' ').toUpperCase()
  );
}

export function isAllowedByTestMode({ userId, username } = {}) {
  const testMode = AUTOMATION.testMode;
  if (!testMode?.enabled) return true;

  const normalizedId = String(userId || '').trim();
  const allowedIds = (testMode.allowedUserIds || [])
    .map((id) => String(id || '').trim())
    .filter(Boolean);
  if (normalizedId && allowedIds.includes(normalizedId)) return true;

  const normalizedUsername = String(username || '').trim().replace(/^@/, '').toLowerCase();
  const allowedUsernames = (testMode.allowedUsernames || [])
    .map((u) => String(u || '').trim().replace(/^@/, '').toLowerCase())
    .filter(Boolean);
  if (normalizedUsername && allowedUsernames.includes(normalizedUsername)) return true;

  return false;
}
