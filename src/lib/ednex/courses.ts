/**
 * Ednex Academy — Core Courses & Academic Constants
 * Tagline: Learn • Innovate • Excel
 */

export interface EdnexCourse {
  id: string;
  name: string;
  shortCode: string;
  categoryTag: string;
  color: string;
  description: string;
}

export const EDNEX_COURSES: EdnexCourse[] = [
  {
    id: "data-analytics",
    name: "Data Analytics & Data Science",
    shortCode: "DA/DS",
    categoryTag: "Data Analytics Enquiries",
    color: "#06b6d4", // Cyan
    description: "Hands-on Python, SQL, Power BI, Tableau, and Machine Learning algorithms for data-driven decisions.",
  },
  {
    id: "ai-ml",
    name: "Artificial Intelligence & Machine Learning",
    shortCode: "AI/ML",
    categoryTag: "AI/ML Enquiries",
    color: "#ec4899", // Pink
    description: "Deep Learning, LLMs, Neural Networks, Computer Vision, and generative AI systems engineering.",
  },
  {
    id: "digital-marketing",
    name: "Digital Marketing & Social Media",
    shortCode: "DM/SM",
    categoryTag: "Digital Marketing Enquiries",
    color: "#f97316", // Orange
    description: "SEO, Performance Marketing, Meta Ads, Google Ads, content strategy, and brand growth.",
  },
  {
    id: "cybersecurity",
    name: "Cybersecurity",
    shortCode: "CYBER",
    categoryTag: "Cybersecurity Enquiries",
    color: "#ef4444", // Red
    description: "Network security, ethical hacking, SOC analysis, penetration testing, and digital forensics.",
  },
  {
    id: "career-dev",
    name: "Career & Professional Skill Development",
    shortCode: "CPSD",
    categoryTag: "Interested Leads",
    color: "#8b5cf6", // Purple
    description: "Interview preparation, resume building, leadership skills, communication, and corporate readiness.",
  },
];

export const EDNEX_SEGMENTATION_TAGS = [
  { name: "New Leads", color: "#3b82f6" },
  { name: "Existing Students", color: "#10b981" },
  { name: "Webinar Registrations", color: "#8b5cf6" },
  { name: "Data Analytics Enquiries", color: "#06b6d4" },
  { name: "AI/ML Enquiries", color: "#ec4899" },
  { name: "Digital Marketing Enquiries", color: "#f97316" },
  { name: "Cybersecurity Enquiries", color: "#ef4444" },
  { name: "Interested Leads", color: "#6366f1" },
  { name: "Follow-up Pending", color: "#f59e0b" },
];

export const EDNEX_PIPELINE_STAGES = [
  { name: "New Enquiry", color: "#3b82f6", position: 0 },
  { name: "Contacted", color: "#06b6d4", position: 1 },
  { name: "Interested", color: "#6366f1", position: 2 },
  { name: "Counselling Scheduled", color: "#8b5cf6", position: 3 },
  { name: "Follow-up Required", color: "#f59e0b", position: 4 },
  { name: "Registered", color: "#ec4899", position: 5 },
  { name: "Payment Pending", color: "#f97316", position: 6 },
  { name: "Enrolled", color: "#10b981", position: 7 },
  { name: "Not Interested", color: "#64748b", position: 8 },
];

export const EDNEX_CUSTOM_FIELDS = [
  {
    fieldName: "Interested Course",
    fieldType: "select",
    fieldOptions: EDNEX_COURSES.map((c) => c.name),
  },
  {
    fieldName: "Lead Source",
    fieldType: "text",
    fieldOptions: null,
  },
  {
    fieldName: "Counselling Date",
    fieldType: "date",
    fieldOptions: null,
  },
  {
    fieldName: "Enrolment Status",
    fieldType: "select",
    fieldOptions: ["Enquiry", "Counselling", "Registered", "Enrolled", "Alumni"],
  },
  {
    fieldName: "Academic Background",
    fieldType: "text",
    fieldOptions: null,
  },
];

