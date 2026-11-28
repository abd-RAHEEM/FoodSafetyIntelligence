export type RiskBreakdown = {
  violationSeverity: number;
  timeFactor: number;
  frequency: number;
  corroboration: number;
};

export type EvidenceType =
  | "inspection"
  | "news"
  | "public-review"
  | "restaurant-response"
  | "corrective-action";

export type VerificationStatus =
  | "officially-verified"
  | "corroborated"
  | "unverified"
  | "business-response"
  | "verified-corrective-action";

export type EvidenceRecord = {
  id: string;
  date: string;
  type: EvidenceType;
  summary: string;
  severity: "Critical" | "Major" | "Moderate" | "Minor" | null;
  verification: VerificationStatus;
  sourceName: string;
  sourceUrl: string | null;
};

export type ReviewRecord = {
  id: string;
  author: string;
  date: string;
  rating: number;
  aspect: "Hygiene" | "Cleanliness" | "Food quality" | "Service";
  sentiment: "Positive" | "Neutral" | "Negative";
  text: string;
  evidenceAttached: boolean;
  verifiedVisit: boolean;
  sourceName: string;
  ownerResponse: string | null;
};

export type RestaurantCertification = {
  name: string;
  verified: boolean;
  validUntil: string | null;
  demonstrationOnly: boolean;
};

export type RestaurantRecord = {
  id: string;
  name: string;
  area: string;
  address: string;
  cuisine: string;
  latitude: number | null;
  longitude: number | null;
  rating: number;
  reviewCount: number;
  riskScore: number | null;
  grade: "A" | "B" | "C" | "D" | null;
  riskBreakdown: RiskBreakdown | null;
  evidenceConfidence: "High" | "Medium" | "Low";
  evidenceCompleteness: number;
  lastInspectionDate: string | null;
  certifications: RestaurantCertification[];
  evidence: EvidenceRecord[];
  reviews: ReviewRecord[];
  branchCount: number;
  discoveryOnly: boolean;
};

export type RestaurantMapResponse = {
  dataSource: "illustrative" | "api";
  restaurants: RestaurantRecord[];
};

export type RestaurantDetailResponse = {
  dataSource: RestaurantMapResponse["dataSource"];
  restaurant: RestaurantRecord;
};
