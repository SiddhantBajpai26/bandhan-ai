import { paidPlans, formatINR } from "./checkout";

export const proOriginalPrice = 10999;
export const guestPortalAvailable = false;
export const proPrice = formatINR(paidPlans.pro.amount);
export const comparisonRows = [
  ["Access", "2 weeks, free", "Until 2 months after your wedding", "As agreed"],
  ["Guests / contacts", "50", "500", "500+ (custom)"],
  ["Contact groups · coming soon", "10", "Unlimited", "Unlimited"],
  ["Forms · coming soon", "2", "Unlimited", "Unlimited"],
  ["Events", "4", "Unlimited", "Unlimited"],
  ["Tasks", "25", "Unlimited", "Unlimited"],
  ["Team size", "2", "10", "Custom"],
  ["Gallery storage · coming soon", "1 GB", "200 GB", "Custom"],
  ["Budget tracking", "—", "Included", "Included"],
  ["Guest portal · coming soon", "—", "Planned", "Planned"],
  ["Bring your own WhatsApp · coming soon", "—", "Add-on", "Included"],
  ["WhatsApp messages · coming soon", "100", "2,000", "Custom"],
  ["AI logo generation · coming soon", "—", "Planned", "Planned"],
  ["AI impact explanations", "Starter usage", "20× Basic", "Custom"],
  ["Recovery suggestions", "Change impact preview", "Included", "Included"],
  ["Planner approvals", "—", "Included", "Included"],
] as const;

export const pricingAudiences = [
  { name: "Couples & families", title: "Every function. One shared plan.", features: ["Build your guest list with both families", "Track wedding tasks and dependencies", "Plan your budget and vendor payments", "See the impact when a deadline slips", "Review AI recovery suggestions", "Stay in control of every approval"] },
  { name: "Planners", title: "Keep every wedding moving together.", features: ["Work from the same plan as the family", "Keep your own tasks in one place", "View the shared wedding graph", "Find vendors and their deliverables", "Send changes to the couple for approval", "Follow the status of every request"] },
  { name: "Guests", title: "Your celebration, a tap away.", features: ["Invitations and wedding updates", "Event venues, timings and contacts", "RSVPs and travel details", "Wedding photo gallery access"], comingSoon: !guestPortalAvailable },
];