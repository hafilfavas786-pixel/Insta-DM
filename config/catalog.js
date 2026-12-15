/**
 * SINGLE SOURCE OF TRUTH FOR YOUR STUDIO, OFFERINGS & INSTAGRAM AUTOMATION.
 *
 * How to update later:
 * 1. Edit prices, titles, descriptions, or accessUrls inside OFFERINGS below.
 * 2. Edit AUTOMATION messages or keyword triggers inside AUTOMATION below.
 * 3. Commit & push to GitHub `main` — Vercel updates your site & bot automatically.
 */

export const BRAND = {
  studioName: 'FORMA LABS',
  studioSubtitle: 'ARCHITECTURAL AI & COMPUTATION',
  legalName: 'FORMA LABS EDUVENTURES',
  founderName: 'Forma Faculty',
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
  // Set triggerOnAllComments to false to reply ONLY when a comment contains one of `keywords`.
  triggerOnAllComments: true,
  keywords: ['COURSE', 'AI', 'PLUGIN', 'LINK', 'PRICE', 'DETAILS', 'JOIN', 'WORKFLOW'],

  // Public reply under the user's comment (set enabled: false to only send a DM).
  publicCommentReply: {
    enabled: false,
    text: 'We have shared the access instructions with you via Direct Message.',
  },

  // Follow-gate verification settings in Instagram DM.
  followGate: {
    enabled: true,
    // Sent as the 1st Private Reply DM when someone comments on a Reel/Post
    initialPrompt:
      'Thank you for connecting with Forma Labs. To unlock access to our architectural AI courses, CAD/BIM plugins, and technical resources, please follow @hafil_favas and tap below to verify.',
    verifyButtonTitle: 'I Follow — Get Link',
    // Sent if user replies/taps button BEFORE following @hafil_favas
    notFollowingReply:
      'Follow verification is still pending for @hafil_favas. Please follow the profile first, then tap below again to unlock your private link.',
    // Sent once follow is verified (or when followGate.enabled is false)
    unlockedPrefix:
      'Follow verified. Access our architectural AI courses, plugins, and studio services directly here:',
    ctaButtonTitle: 'Open Studio Portal',
  },

  // DM sent automatically after Razorpay payment succeeds (when user arrived from Instagram DM).
  paymentConfirmationPrefix:
    'Payment confirmed. Thank you for enrolling with Forma Labs (FORMA LABS EDUVENTURES). Your order reference is',
};

export const OFFERINGS = [
  {
    id: 'course-ai-viz',
    code: 'MOD-01',
    category: 'course',
    categoryLabel: 'AI Course',
    title: 'Architectural AI Rendering & ComfyUI Pipeline',
    tagline: 'Production-grade exterior and interior visualization from CAD massing to client presentation.',
    priceInr: 4999,
    billingLabel: 'One-Time Enrollment',
    format: 'Self-Paced Modules + Project Files',
    duration: '14 Hours · 6 Studio Modules',
    badge: 'Flagship Curriculum',
    deliverables: [
      'Geometry-locked ControlNet & Depth workflows for SketchUp, Rhino, and Revit views',
      'Custom material, lighting, and atmosphere consistency pipelines (SDXL & Flux)',
      'Downloadable ComfyUI node graphs, LoRA presets, and post-production PSD templates',
      'Lifetime updates & private studio resource vault access',
    ],
    specs: {
      compatibility: 'SketchUp, Revit, Rhino, ComfyUI',
      level: 'Architects & 3D Visualizers',
      access: 'Immediate Portal Access',
    },
    accessUrl: 'https://insta-pay-webhook.vercel.app/#portal-access',
  },
  {
    id: 'course-parametric-bim',
    code: 'MOD-02',
    category: 'course',
    categoryLabel: 'AI Course',
    title: 'Parametric BIM & Agentic Design Automation',
    tagline: 'Automate repetitive drafting, code-compliance checks, and facade systems with AI.',
    priceInr: 7999,
    billingLabel: 'One-Time Enrollment',
    format: 'Technical Cohort + Scripts',
    duration: '18 Hours · 8 Studio Modules',
    badge: 'Enterprise Track',
    deliverables: [
      'Revit + Dynamo + Python scripting workflows assisted by structured AI agents',
      'Automated area schedules, KMBR/KPBR-style code check frameworks, and BOQ extraction',
      'Parametric wall, louver, and curtain-wall generation libraries',
      'Complete GitHub template pack for studio deployment',
    ],
    specs: {
      compatibility: 'Autodesk Revit, Dynamo, Python, SketchUp',
      level: 'Intermediate to Senior Practitioners',
      access: 'Immediate Portal Access',
    },
    accessUrl: 'https://insta-pay-webhook.vercel.app/#portal-access',
  },
  {
    id: 'plugin-parametric-suite',
    code: 'PLG-01',
    category: 'plugin',
    categoryLabel: 'CAD / BIM Plugin',
    title: 'Forma Parametric Facade & Fenestration Suite',
    tagline: 'Precision Ruby & Python plugin for rapid louvers, parametric openings, and architectural detailing.',
    priceInr: 2499,
    billingLabel: 'Single Seat License',
    format: 'RBZ / Plugin Installer + Docs',
    duration: 'v2.4 · Lifetime Updates for v2.x',
    badge: 'Studio Toolset',
    deliverables: [
      'Parametric window, skylight, and kinetic louver generator with live dimension controls',
      'Clean layered geometry ready for LayOut, Revit import, and photorealistic rendering',
      'Commercial project license for individual architects and design studios',
      'Installation guide + 12 preset architectural assemblies',
    ],
    specs: {
      compatibility: 'SketchUp 2022–2026 (Win / macOS)',
      license: 'Perpetual Single-Seat Commercial',
      access: 'Instant License Key & Download',
    },
    accessUrl: 'https://insta-pay-webhook.vercel.app/#portal-access',
  },
  {
    id: 'plugin-render-bridge',
    code: 'PLG-02',
    category: 'plugin',
    categoryLabel: 'AI Plugin',
    title: 'StudioRender AI Viewport Bridge',
    tagline: 'One-click viewport capture to photorealistic architectural concept renders inside your CAD tool.',
    priceInr: 1499,
    billingLabel: 'Monthly Access Pass',
    format: 'Plugin + Cloud/Local Connector',
    duration: '30-Day Active Pass',
    badge: 'Active Release',
    deliverables: [
      'Direct camera-sync bridge preserving exact architectural perspective and proportions',
      'Pre-calibrated Kerala tropical, minimalist concrete, and neoclassical material presets',
      'Batch clay-to-render ideation for rapid client design reviews',
      'Priority email & WhatsApp technical support',
    ],
    specs: {
      compatibility: 'SketchUp / Rhino + Local or Cloud GPU',
      license: '30-Day Renewable Pass',
      access: 'Instant Activation',
    },
    accessUrl: 'https://insta-pay-webhook.vercel.app/#portal-access',
  },
  {
    id: 'service-studio-deployment',
    code: 'SRV-01',
    category: 'service',
    categoryLabel: 'Corporate Service',
    title: 'Custom Architectural AI Pipeline Deployment',
    tagline: 'End-to-end computational workflow, custom LoRA training, and team enablement for firms.',
    priceInr: 24999,
    billingLabel: 'Studio Retainer',
    format: 'Dedicated Architecture & Setup',
    duration: '2-Week Implementation',
    badge: 'Bespoke Advisory',
    deliverables: [
      'Audit of existing CAD/BIM/visualization bottlenecks across your studio',
      'Custom-trained style & materiality pipeline matching your firm’s portfolio aesthetic',
      'Hardware / cloud GPU architecture & team standard operating procedures (SOPs)',
      'Two live team training workshops + 30 days post-deployment support',
    ],
    specs: {
      compatibility: 'Tailored to Firm Stack (Revit/Rhino/SketchUp)',
      engagement: 'Architectural Practices & Developers',
      access: 'Kickoff Scheduled Within 24h',
    },
    accessUrl: 'https://insta-pay-webhook.vercel.app/#portal-access',
  },
  {
    id: 'service-technical-advisory',
    code: 'SRV-02',
    category: 'service',
    categoryLabel: 'Advisory Session',
    title: '1-on-1 Architectural AI & Pipeline Consultation',
    tagline: 'Focused 60-minute architectural strategy, visualization critique, or custom plugin scoping.',
    priceInr: 3499,
    billingLabel: 'Single Session',
    format: 'Live Video Technical Audit',
    duration: '60 Minutes + Action Plan',
    badge: 'Advisory',
    deliverables: [
      'Deep-dive review of your current rendering, BIM, or AI automation setup',
      'Hardware, workflow, and plugin recommendations tailored to your project type',
      'Recorded session summary & written implementation roadmap',
    ],
    specs: {
      compatibility: 'Remote Video Consultation',
      engagement: 'Architects, Principals & Leads',
      access: 'Booking Link Delivered Immediately',
    },
    accessUrl: 'https://insta-pay-webhook.vercel.app/#portal-access',
  },
];

export function getOfferingById(id) {
  return OFFERINGS.find((item) => item.id === id) || null;
}
