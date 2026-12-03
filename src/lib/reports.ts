export const REPORT_REASONS = {
  SCAM: "Scam or fraud",
  MISLEADING: "Misleading or false details",
  SOLD: "Already sold",
  WRONG_CATEGORY: "Wrong category",
  OFFENSIVE: "Offensive or inappropriate",
  OTHER: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
