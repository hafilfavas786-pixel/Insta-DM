/**
 * SINGLE SOURCE OF TRUTH FOR YOUR STUDIO, OFFERINGS & INSTAGRAM AUTOMATION.
 *
 * How to update later:
 * 1. Edit prices, titles, descriptions, or videoDriveId inside OFFERINGS below.
 * 2. Edit AUTOMATION messages or keyword triggers inside AUTOMATION below.
 * 3. Commit & push to GitHub `main` — Vercel updates your site & bot automatically.
 */

export const BRAND = {
  studioName: 'HAFIL LABS',
  studioSubtitle: 'ARCHITECTURAL AI & COMPUTATION',
  legalName: 'HAFIL LABS EDUVENTURES',
  founderName: 'Hafil Favas',
  founderRole: 'Principal Architect & Computational AI Lead',
  instagramHandle: '@hafil_favas',
  instagramUrl: 'https://www.instagram.com/hafil_favas/',
  email: 'hafilfavas786@gmail.com',
  phone: '+91 9746 281821',
  location: 'Kerala, India',
  siteUrl: process.env.PUBLIC_SITE_URL || 'https://insta-pay-webhook.vercel.app',
  currency: 'INR',
};

export const AUTOMATION = {
  // Set triggerOnAllComments to false to reply ONLY when a post/reel comment contains a whole-word keyword below.
  triggerOnAllComments: false,
  keywords: ['COURSE', 'AI', 'AGENT', 'AGENTS', 'LINK', 'GUIDE', 'PRICE', 'DETAILS', 'JOIN', 'WORKFLOW'],

  // Optional test-only allowlist (useful while Meta app is Live/Published).
  // Set enabled: true and add your tester Instagram username(s) or IG user ID(s) to block everyone else.
  testMode: {
    enabled: false,
    allowedUsernames: [], // e.g. ['your_test_account']
    allowedUserIds: [],   // e.g. ['1234567890123456']
  },

  // Public reply under the user's comment (set enabled: false to only send a DM).
  publicCommentReply: {
    enabled: false,
    text: 'We have shared the course access instructions with you via Direct Message.',
  },

  // Follow-gate verification settings in Instagram DM.
  // Ordinary incoming DMs are IGNORED. Automation only responds to the Verify button tap
  // or one of the exact confirmKeywords below.
  followGate: {
    enabled: true,
    confirmKeywords: ['FOLLOWED', 'GETLINK', 'GET LINK'],
    // Sent as the 1st Private Reply DM when someone comments a matching keyword on a Reel/Post
    initialPrompt:
      'Thank you for connecting with Hafil Labs. To unlock access to our AI Agents for Architecture Designers course, please follow @hafil_favas and tap below to verify.',
    verifyButtonTitle: 'I Follow — Get Link',
    // Sent if user replies/taps button BEFORE following @hafil_favas
    notFollowingReply:
      'Follow verification is still pending for @hafil_favas. Please follow the profile first, then tap below again to unlock your private link.',
    // Sent once follow is verified (or when followGate.enabled is false)
    unlockedPrefix:
      'Follow verified. Enroll in AI Agents for Architecture Designers (₹99 / $5) directly here:',
    ctaButtonTitle: 'Open Course Portal',
  },

  // DM sent automatically after Razorpay payment succeeds (when user arrived from Instagram DM).
  paymentConfirmationPrefix:
    'Payment confirmed. Thank you for enrolling with Hafil Labs (HAFIL LABS EDUVENTURES). Your order reference is',
};

export const OFFERINGS = [
  {
    id: 'course-ai-agents',
    code: 'MOD-01',
    category: 'course',
    categoryLabel: 'AI Course · Video Curriculum',
    title: 'AI Agents for Architecture Designers',
    tagline:
      'A practical, non-coding guide to understanding autonomous AI agents, evaluating what they can reliably handle, and integrating them safely into real architectural workflows.',
    priceInr: 99,
    priceUsd: 5,
    billingLabel: 'One-Time Enrollment · Instant Access',
    format: 'Full HD 1080p Studio Video Course',
    duration: '4 Modules · Basic to Intermediate',
    badge: 'Flagship Curriculum',
    deliverables: [
      'Module 01 · Basics: Autonomous AI agents vs. single-prompt chat workflows',
      'Module 02 · How Agents Work: Inside the Agentic Loop (Reason -> Act -> Verify)',
      'Module 03 · Capabilities & Limits: Pre-design site research, area schedules & construction admin',
      'Module 04 · Studio Integration: Worked 30-minute no-code zoning intake & feasibility agent',
    ],
    specs: {
      level: 'Basic to Intermediate',
      prerequisites: 'Non-Coding · Zero Programming',
      access: 'Immediate Course Portal',
    },
    // Protected Google Drive file ID — delivered ONLY after Razorpay HMAC verification via /access
    videoDriveId: process.env.COURSE_VIDEO_DRIVE_ID || '1Ysx7WMMJkIiD6vhKHRcj8-jMT7VntUQ7',
  },

  /*
   * FUTURE ADDITIONS: Uncomment or duplicate a block below whenever you launch plugins or advisory services.
   *
   * {
   *   id: 'plugin-parametric-suite',
   *   code: 'PLG-01',
   *   category: 'plugin',
   *   categoryLabel: 'CAD / BIM Plugin',
   *   title: 'Hafil Labs Parametric Facade & Fenestration Suite',
   *   tagline: 'Precision Ruby & Python plugin for rapid louvers, parametric openings, and architectural detailing.',
   *   priceInr: 2499,
   *   priceUsd: 35,
   *   billingLabel: 'Single Seat License',
   *   format: 'RBZ / Plugin Installer + Docs',
   *   duration: 'Lifetime Updates for v2.x',
   *   badge: 'Studio Toolset',
   *   deliverables: ['...'],
   *   specs: { compatibility: 'SketchUp 2022–2026', access: 'Instant Download' },
   * },
   */
];

export function getOfferingById(id) {
  return OFFERINGS.find((item) => item.id === id) || null;
}

export function getPublicOfferings() {
  return OFFERINGS.map(({ videoDriveId, accessUrl, ...publicFields }) => publicFields);
}
