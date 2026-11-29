export type Status = "Draft" | "In Review" | "Approved" | "Scheduled" | "Completed" | "Failed";
export type Channel = "SMS" | "Email" | "WhatsApp";

export type Campaign = {
  id: number;
  title: string;
  objective: string;
  languages: string[];
  channels: Channel[];
  audience: string;
  audienceSize: number;
  scheduledAt: string | null;
  owner: string;
  status: Status;
  sent: number;
  delivered: number;
};

export const campaigns: Campaign[] = [
  { id: 1, title: "Polio Vaccination Drive", objective: "Remind parents of children under five about the pulse polio round.", languages: ["Hindi", "English", "Bengali"], channels: ["SMS", "WhatsApp"], audience: "Parents of young children", audienceSize: 4200, scheduledAt: "2026-10-05", owner: "Anita Rao", status: "Completed", sent: 4200, delivered: 3990 },
  { id: 2, title: "Monsoon Flood Safety Alert", objective: "Warn low-lying districts about rising river levels and shelter locations.", languages: ["Hindi", "Telugu", "Marathi"], channels: ["SMS", "WhatsApp"], audience: "Flood-prone districts", audienceSize: 6800, scheduledAt: "2026-09-18", owner: "Ravi Kumar", status: "Completed", sent: 6800, delivered: 6310 },
  { id: 3, title: "Voter Registration Awareness", objective: "Help first-time voters check and update their electoral roll entry.", languages: ["English", "Hindi", "Tamil"], channels: ["Email", "WhatsApp"], audience: "Young adults 18-25", audienceSize: 5400, scheduledAt: "2026-12-03", owner: "Meera Nair", status: "Scheduled", sent: 0, delivered: 0 },
  { id: 4, title: "Digital Payment Safety", objective: "Teach safe UPI practices and how to spot payment fraud.", languages: ["English", "Hindi", "Marathi"], channels: ["SMS", "Email"], audience: "Small business owners", audienceSize: 3100, scheduledAt: "2026-12-10", owner: "Suresh Iyer", status: "Scheduled", sent: 0, delivered: 0 },
  { id: 5, title: "Tuberculosis Screening Camp", objective: "Invite residents to free TB screening camps at local health centres.", languages: ["Hindi", "Telugu"], channels: ["SMS"], audience: "Urban slum residents", audienceSize: 2900, scheduledAt: null, owner: "Anita Rao", status: "Approved", sent: 0, delivered: 0 },
  { id: 6, title: "Heatwave Advisory", objective: "Share hydration and outdoor-work safety tips during peak summer.", languages: ["Hindi", "Tamil", "Bengali"], channels: ["SMS", "WhatsApp"], audience: "Outdoor workers", audienceSize: 3600, scheduledAt: null, owner: "Ravi Kumar", status: "In Review", sent: 0, delivered: 0 },
  { id: 7, title: "Skill India Enrolment", objective: "Promote free skill-training courses for school leavers.", languages: ["English", "Hindi"], channels: ["Email", "SMS"], audience: "Youth 16-24", audienceSize: 4800, scheduledAt: null, owner: "Meera Nair", status: "Draft", sent: 0, delivered: 0 },
  { id: 8, title: "Water Conservation Week", objective: "Encourage households to cut water use during the dry season.", languages: ["Marathi", "Hindi"], channels: ["SMS"], audience: "Households in Marathwada", audienceSize: 2500, scheduledAt: "2026-08-22", owner: "Suresh Iyer", status: "Failed", sent: 2500, delivered: 1150 },
  { id: 9, title: "Nutrition for Mothers", objective: "Share low-cost nutrition guidance for pregnant and nursing mothers.", languages: ["Bengali", "Hindi", "Tamil"], channels: ["WhatsApp", "SMS"], audience: "Expecting mothers", audienceSize: 3300, scheduledAt: "2026-11-02", owner: "Anita Rao", status: "Completed", sent: 3300, delivered: 3160 },
  { id: 10, title: "Cyclone Preparedness", objective: "Prepare coastal villages with evacuation steps and emergency numbers.", languages: ["Telugu", "Tamil", "English"], channels: ["SMS", "WhatsApp"], audience: "Coastal villages", audienceSize: 5200, scheduledAt: null, owner: "Ravi Kumar", status: "Draft", sent: 0, delivered: 0 },
];

export const engagement = [
  { month: "Jun", opens: 2100, clicks: 640 },
  { month: "Jul", opens: 2600, clicks: 810 },
  { month: "Aug", opens: 2300, clicks: 700 },
  { month: "Sep", opens: 3900, clicks: 1250 },
  { month: "Oct", opens: 3500, clicks: 1100 },
  { month: "Nov", opens: 4300, clicks: 1480 },
];

export const languageReach = [
  { language: "Hindi", reach: 9200 },
  { language: "English", reach: 5400 },
  { language: "Tamil", reach: 3800 },
  { language: "Telugu", reach: 3300 },
  { language: "Bengali", reach: 2900 },
  { language: "Marathi", reach: 2400 },
];

export const channelStatus: { name: string; detail: string; mode: "Live" | "Simulated" }[] = [
  { name: "SMS", detail: "Provider not connected", mode: "Simulated" },
  { name: "WhatsApp", detail: "Business API not connected", mode: "Simulated" },
  { name: "Email", detail: "Provider not connected", mode: "Simulated" },
  { name: "In-app alerts", detail: "Delivered inside this platform", mode: "Live" },
];

export const activity = [
  { id: 1, text: "Meera Nair scheduled Voter Registration Awareness", time: "2 hours ago" },
  { id: 2, text: "Tamil version of Heatwave Advisory sent for review", time: "5 hours ago" },
  { id: 3, text: "Demo delivery finished for Nutrition for Mothers", time: "Yesterday" },
  { id: 4, text: "Anita Rao approved Tuberculosis Screening Camp", time: "Yesterday" },
  { id: 5, text: "New recipient list imported: 120 contacts", time: "2 days ago" },
];

export function formatDate(iso: string | null) {
  if (!iso) return "Not scheduled";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
