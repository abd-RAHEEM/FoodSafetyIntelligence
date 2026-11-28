import { illustrativeRestaurants } from "@/lib/mock/restaurants";
import type {
  EvidenceRecord,
  EvidenceType,
  RestaurantMapResponse,
  RestaurantCertification,
  RestaurantRecord,
  ReviewRecord,
  RiskBreakdown,
  VerificationStatus
} from "@/lib/types/restaurant";

const evidenceTypes: EvidenceType[] = ["inspection", "news", "public-review", "restaurant-response", "corrective-action"];
const verificationStatuses: VerificationStatus[] = ["officially-verified", "corroborated", "unverified", "business-response", "verified-corrective-action"];
const severities = ["Critical", "Major", "Moderate", "Minor"] as const;
const grades = ["A", "B", "C", "D"] as const;

function record(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function string(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`${label} must be a non-empty string.`);
  return value;
}

function nullableCoordinate(value: unknown, label: string, min: number, max: number): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be a valid coordinate or null.`);
  }
  return value;
}

function nullableScore(value: unknown, label: string): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`${label} must be between 0 and 100 or null.`);
  }
  return value;
}

function nullableSourceUrl(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string" || value.trim() === "") throw new Error("evidence.sourceUrl must be a URL or null.");
  let url: URL;
  try {
    url = new URL(value, "https://food-safety.invalid");
  } catch {
    throw new Error("evidence.sourceUrl must be a valid URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("evidence.sourceUrl must use HTTP or HTTPS.");
  }
  return value;
}

function parseBreakdown(value: unknown): RiskBreakdown | null {
  if (value === null || value === undefined) return null;
  const item = record(value, "riskBreakdown");
  const fields = ["violationSeverity", "timeFactor", "frequency", "corroboration"] as const;
  const result = {} as RiskBreakdown;
  for (const field of fields) {
    const score = nullableScore(item[field], `riskBreakdown.${field}`);
    if (score === null) throw new Error(`riskBreakdown.${field} is required.`);
    result[field] = score;
  }
  return result;
}

function parseEvidence(value: unknown): EvidenceRecord {
  const item = record(value, "evidence item");
  const severity = item.severity;
  if (severity !== null && severity !== undefined && !severities.includes(severity as typeof severities[number])) {
    throw new Error("Evidence severity is invalid.");
  }
  if (!evidenceTypes.includes(item.type as EvidenceType)) throw new Error("Evidence type is invalid.");
  if (!verificationStatuses.includes(item.verification as VerificationStatus)) throw new Error("Evidence verification status is invalid.");
  return {
    id: string(item.id, "evidence.id"),
    date: string(item.date, "evidence.date"),
    type: item.type as EvidenceType,
    summary: string(item.summary, "evidence.summary"),
    severity: (severity as EvidenceRecord["severity"]) ?? null,
    verification: item.verification as VerificationStatus,
    sourceName: string(item.sourceName, "evidence.sourceName"),
    sourceUrl: nullableSourceUrl(item.sourceUrl)
  };
}

function parseReview(value: unknown): ReviewRecord {
  const item = record(value, "review");
  const aspects = ["Hygiene", "Cleanliness", "Food quality", "Service"] as const;
  const sentiments = ["Positive", "Neutral", "Negative"] as const;
  if (!aspects.includes(item.aspect as typeof aspects[number])) throw new Error("Review aspect is invalid.");
  if (!sentiments.includes(item.sentiment as typeof sentiments[number])) throw new Error("Review sentiment is invalid.");
  if (typeof item.rating !== "number" || !Number.isFinite(item.rating) || item.rating < 1 || item.rating > 5) {
    throw new Error("Review rating must be between 1 and 5.");
  }
  if (typeof item.evidenceAttached !== "boolean" || typeof item.verifiedVisit !== "boolean") {
    throw new Error("Review evidence flags must be booleans.");
  }
  return {
    id: string(item.id, "review.id"),
    author: string(item.author, "review.author"),
    date: string(item.date, "review.date"),
    rating: item.rating,
    aspect: item.aspect as ReviewRecord["aspect"],
    sentiment: item.sentiment as ReviewRecord["sentiment"],
    text: string(item.text, "review.text"),
    evidenceAttached: item.evidenceAttached,
    verifiedVisit: item.verifiedVisit,
    sourceName: string(item.sourceName, "review.sourceName"),
    ownerResponse: typeof item.ownerResponse === "string" ? item.ownerResponse : null
  };
}

function parseCertification(value: unknown): RestaurantCertification {
  const item = record(value, "certification");
  if (typeof item.verified !== "boolean") {
    throw new Error("Certification verification status must be a boolean.");
  }
  if (item.demonstrationOnly !== undefined && typeof item.demonstrationOnly !== "boolean") {
    throw new Error("Certification demonstrationOnly must be a boolean when provided.");
  }
  if (item.validUntil !== null && item.validUntil !== undefined && typeof item.validUntil !== "string") {
    throw new Error("Certification validUntil must be a date string or null.");
  }
  if (typeof item.validUntil === "string" && !Number.isFinite(Date.parse(item.validUntil))) {
    throw new Error("Certification validUntil must be a valid date.");
  }
  return {
    name: string(item.name, "certification.name"),
    verified: item.verified,
    validUntil: typeof item.validUntil === "string" ? item.validUntil : null,
    demonstrationOnly: item.demonstrationOnly === true
  };
}

function parseRestaurant(value: unknown): RestaurantRecord {
  const item = record(value, "restaurant");
  const grade = item.grade;
  if (grade !== null && grade !== undefined && !grades.includes(grade as typeof grades[number])) {
    throw new Error("Restaurant grade is invalid.");
  }
  const score = nullableScore(item.riskScore, "riskScore");
  const latitude = nullableCoordinate(item.latitude, "latitude", -90, 90);
  const longitude = nullableCoordinate(item.longitude, "longitude", -180, 180);
  const evidence = item.evidence ?? [];
  const reviews = item.reviews ?? [];
  const certifications = item.certifications ?? [];
  if (!Array.isArray(evidence) || !Array.isArray(reviews) || !Array.isArray(certifications)) {
    throw new Error("Restaurant evidence, reviews, and certifications must be arrays.");
  }
  if (typeof item.rating !== "number" || !Number.isFinite(item.rating) || item.rating < 0 || item.rating > 5) {
    throw new Error("Restaurant rating must be between 0 and 5.");
  }
  if (typeof item.reviewCount !== "number" || !Number.isInteger(item.reviewCount) || item.reviewCount < 0) {
    throw new Error("Restaurant reviewCount must be a non-negative integer.");
  }
  if (typeof item.evidenceCompleteness !== "number" || item.evidenceCompleteness < 0 || item.evidenceCompleteness > 100) {
    throw new Error("evidenceCompleteness must be between 0 and 100.");
  }
  if (!["High", "Medium", "Low"].includes(item.evidenceConfidence as string)) {
    throw new Error("evidenceConfidence must be High, Medium, or Low.");
  }
  if (typeof item.branchCount !== "number" || !Number.isInteger(item.branchCount) || item.branchCount < 1) {
    throw new Error("branchCount must be a positive integer.");
  }
  if (item.discoveryOnly !== undefined && typeof item.discoveryOnly !== "boolean") {
    throw new Error("discoveryOnly must be a boolean when provided.");
  }
  return {
    id: string(item.id, "restaurant.id"),
    name: string(item.name, "restaurant.name"),
    area: string(item.area, "restaurant.area"),
    address: string(item.address, "restaurant.address"),
    cuisine: string(item.cuisine, "restaurant.cuisine"),
    latitude,
    longitude,
    rating: item.rating,
    reviewCount: item.reviewCount,
    riskScore: score,
    grade: (grade as RestaurantRecord["grade"]) ?? null,
    riskBreakdown: parseBreakdown(item.riskBreakdown),
    evidenceConfidence: item.evidenceConfidence as RestaurantRecord["evidenceConfidence"],
    evidenceCompleteness: item.evidenceCompleteness,
    lastInspectionDate: typeof item.lastInspectionDate === "string" ? item.lastInspectionDate : null,
    certifications: certifications.map(parseCertification),
    evidence: evidence.map(parseEvidence),
    reviews: reviews.map(parseReview),
    branchCount: item.branchCount,
    discoveryOnly: item.discoveryOnly === true
  };
}

export async function getRestaurantData(): Promise<RestaurantMapResponse> {
  const endpoint = process.env.FOODTRUST_RESTAURANT_API_URL;
  if (!endpoint) {
    return { dataSource: "illustrative", restaurants: illustrativeRestaurants };
  }

  const response = await fetch(endpoint, { cache: "no-store", headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Restaurant API returned ${response.status}.`);
  const payload: unknown = await response.json();
  const payloadRecord = typeof payload === "object" && payload !== null && !Array.isArray(payload)
    ? payload as Record<string, unknown>
    : null;
  const items = Array.isArray(payload) ? payload : payloadRecord?.restaurants;
  if (!Array.isArray(items)) throw new Error("Restaurant API response must contain a restaurants array.");

  return { dataSource: "api", restaurants: items.map(parseRestaurant) };
}
