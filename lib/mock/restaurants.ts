import type { EvidenceRecord, RestaurantRecord, ReviewRecord } from "@/lib/types/restaurant";

const reviewCopy = [
  { aspect: "Cleanliness", sentiment: "Positive", rating: 5, text: "The dining space looked well-kept and the staff were attentive.", evidenceAttached: true, verifiedVisit: true },
  { aspect: "Service", sentiment: "Positive", rating: 4, text: "Friendly service and the food arrived quickly.", evidenceAttached: false, verifiedVisit: false },
  { aspect: "Hygiene", sentiment: "Negative", rating: 2, text: "I noticed a concern around the wash area during my visit.", evidenceAttached: false, verifiedVisit: false },
  { aspect: "Food quality", sentiment: "Neutral", rating: 3, text: "A pleasant meal overall; the waiting area could use more attention.", evidenceAttached: true, verifiedVisit: true }
] as const;

function makeReviews(restaurantId: string): ReviewRecord[] {
  return reviewCopy.map((review, index) => ({
    id: `${restaurantId}-review-${index + 1}`,
    author: ["A. Rao", "M. Khan", "S. Reddy", "N. Patel"][index],
    date: ["24 Nov 2026", "18 Nov 2026", "11 Nov 2026", "05 Nov 2026"][index],
    rating: review.rating,
    aspect: review.aspect,
    sentiment: review.sentiment,
    text: review.text,
    evidenceAttached: review.evidenceAttached,
    verifiedVisit: review.verifiedVisit,
    sourceName: "Public review feed",
    ownerResponse: null
  }));
}

function makeEvidence(
  restaurantId: string,
  items: Array<Pick<EvidenceRecord, "date" | "type" | "summary" | "severity" | "verification" | "sourceName">>
): EvidenceRecord[] {
  return items.map((item, index) => ({
    ...item,
    id: `${restaurantId}-evidence-${index + 1}`,
    sourceUrl: null
  }));
}

function restaurant(
  record: Omit<RestaurantRecord, "reviews" | "certifications" | "discoveryOnly"> & {
    certifications?: RestaurantRecord["certifications"];
    discoveryOnly?: boolean;
    reviews?: ReviewRecord[];
  }
): RestaurantRecord {
  return {
    ...record,
    certifications: record.certifications ?? [{
      name: "FSSAI certificate",
      verified: false,
      validUntil: null,
      demonstrationOnly: true
    }],
    discoveryOnly: record.discoveryOnly ?? false,
    reviews: record.reviews ?? makeReviews(record.id)
  };
}

export const illustrativeRestaurants: RestaurantRecord[] = [
  restaurant({
    id: "saffron-courtyard",
    name: "Saffron Courtyard",
    area: "Jubilee Hills",
    address: "Road No. 36, Jubilee Hills, Hyderabad",
    cuisine: "North Indian",
    latitude: 17.4319,
    longitude: 78.4074,
    rating: 4.6,
    reviewCount: 284,
    riskScore: 11,
    grade: "A",
    riskBreakdown: { violationSeverity: 15, timeFactor: 10, frequency: 5, corroboration: 10 },
    evidenceConfidence: "High",
    evidenceCompleteness: 91,
    lastInspectionDate: "14 Aug 2026",
    branchCount: 1,
    evidence: makeEvidence("saffron-courtyard", [
      { date: "14 Aug 2026", type: "inspection", summary: "No major findings in the latest available inspection.", severity: null, verification: "officially-verified", sourceName: "Telangana State Food Safety" },
      { date: "06 Nov 2026", type: "public-review", summary: "A public review mentions a positive cleanliness experience.", severity: null, verification: "unverified", sourceName: "Public review feed" }
    ])
  }),
  restaurant({
    id: "green-leaf-tiffins",
    name: "Green Leaf Tiffins",
    area: "Shaikpet",
    address: "Shaikpet Main Road, Hyderabad",
    cuisine: "South Indian",
    latitude: 17.3949,
    longitude: 78.4071,
    rating: 4.5,
    reviewCount: 196,
    riskScore: 15,
    grade: "A",
    riskBreakdown: { violationSeverity: 15, timeFactor: 20, frequency: 10, corroboration: 10 },
    evidenceConfidence: "High",
    evidenceCompleteness: 88,
    lastInspectionDate: "02 Jul 2026",
    branchCount: 1,
    evidence: makeEvidence("green-leaf-tiffins", [
      { date: "02 Jul 2026", type: "inspection", summary: "A recent official record is available for this location.", severity: "Minor", verification: "officially-verified", sourceName: "Telangana State Food Safety" },
      { date: "18 Oct 2026", type: "public-review", summary: "A customer review describes the dining area as well-maintained.", severity: null, verification: "unverified", sourceName: "Public review feed" }
    ])
  }),
  restaurant({
    id: "banjara-bites",
    name: "Banjara Bites",
    area: "Banjara Hills",
    address: "Road No. 12, Banjara Hills, Hyderabad",
    cuisine: "Multi-cuisine",
    latitude: 17.4126,
    longitude: 78.4482,
    rating: 4.3,
    reviewCount: 341,
    riskScore: 31,
    grade: "B",
    riskBreakdown: { violationSeverity: 40, timeFactor: 30, frequency: 20, corroboration: 20 },
    evidenceConfidence: "Medium",
    evidenceCompleteness: 74,
    lastInspectionDate: "22 May 2026",
    branchCount: 3,
    evidence: makeEvidence("banjara-bites", [
      { date: "22 May 2026", type: "inspection", summary: "One follow-up item is recorded in the inspection history.", severity: "Moderate", verification: "officially-verified", sourceName: "Telangana State Food Safety" },
      { date: "08 Jun 2026", type: "corrective-action", summary: "A corrective-action submission was recorded for review.", severity: null, verification: "verified-corrective-action", sourceName: "Official verification queue" },
      { date: "17 Nov 2026", type: "news", summary: "A local report raised a question about service conditions; the claim has not been independently verified.", severity: null, verification: "unverified", sourceName: "Local news coverage" },
      { date: "19 Nov 2026", type: "restaurant-response", summary: "The restaurant posted a response to the public concern.", severity: null, verification: "business-response", sourceName: "Restaurant owner" }
    ])
  }),
  restaurant({
    id: "lotus-noodle-bar",
    name: "Lotus Noodle Bar",
    area: "Madhapur",
    address: "Hitech City Road, Madhapur, Hyderabad",
    cuisine: "Chinese",
    latitude: 17.4486,
    longitude: 78.3908,
    rating: 4.2,
    reviewCount: 173,
    riskScore: 35,
    grade: "B",
    riskBreakdown: { violationSeverity: 40, timeFactor: 35, frequency: 30, corroboration: 25 },
    evidenceConfidence: "Medium",
    evidenceCompleteness: 60,
    lastInspectionDate: "09 Apr 2026",
    branchCount: 1,
    evidence: makeEvidence("lotus-noodle-bar", [
      { date: "09 Apr 2026", type: "inspection", summary: "Evidence coverage is partial; source details should be reviewed.", severity: "Moderate", verification: "officially-verified", sourceName: "Telangana State Food Safety" }
    ])
  }),
  restaurant({
    id: "mehfil-biryani-house",
    name: "Mehfil Biryani House",
    area: "Tolichowki",
    address: "Tolichowki Main Road, Hyderabad",
    cuisine: "Biryani",
    latitude: 17.396,
    longitude: 78.4087,
    rating: 4.1,
    reviewCount: 426,
    riskScore: 53,
    grade: "C",
    riskBreakdown: { violationSeverity: 70, timeFactor: 50, frequency: 40, corroboration: 30 },
    evidenceConfidence: "High",
    evidenceCompleteness: 82,
    lastInspectionDate: "18 Mar 2026",
    branchCount: 1,
    evidence: makeEvidence("mehfil-biryani-house", [
      { date: "18 Mar 2026", type: "inspection", summary: "A pest-related finding was recorded in the inspection summary.", severity: "Major", verification: "officially-verified", sourceName: "Telangana State Food Safety" },
      { date: "12 Sep 2025", type: "inspection", summary: "An earlier record also noted a pest-related concern.", severity: "Moderate", verification: "officially-verified", sourceName: "Telangana State Food Safety" },
      { date: "20 Nov 2026", type: "public-review", summary: "A public review raises a cleanliness concern; this is not an official finding.", severity: null, verification: "unverified", sourceName: "Public review feed" }
    ])
  }),
  restaurant({
    id: "charminar-dum-house",
    name: "Charminar Dum House",
    area: "Charminar",
    address: "Near Charminar, Hyderabad",
    cuisine: "Hyderabadi",
    latitude: 17.3616,
    longitude: 78.4747,
    rating: 4,
    reviewCount: 209,
    riskScore: 61,
    grade: "D",
    riskBreakdown: { violationSeverity: 70, timeFactor: 60, frequency: 55, corroboration: 45 },
    evidenceConfidence: "Medium",
    evidenceCompleteness: 69,
    lastInspectionDate: "11 Feb 2026",
    branchCount: 1,
    evidence: makeEvidence("charminar-dum-house", [
      { date: "11 Feb 2026", type: "inspection", summary: "Several major findings are listed in the latest record.", severity: "Major", verification: "officially-verified", sourceName: "Telangana State Food Safety" }
    ])
  }),
  restaurant({
    id: "dragon-wok-kitchen",
    name: "Dragon Wok Kitchen",
    area: "Gachibowli",
    address: "Financial District Road, Gachibowli, Hyderabad",
    cuisine: "Chinese",
    latitude: 17.4401,
    longitude: 78.3489,
    rating: 4.2,
    reviewCount: 317,
    riskScore: 83,
    grade: "D",
    riskBreakdown: { violationSeverity: 100, timeFactor: 80, frequency: 70, corroboration: 60 },
    evidenceConfidence: "High",
    evidenceCompleteness: 93,
    lastInspectionDate: "04 Jan 2026",
    branchCount: 2,
    evidence: makeEvidence("dragon-wok-kitchen", [
      { date: "04 Jan 2026", type: "inspection", summary: "The latest record includes multiple critical-severity findings.", severity: "Critical", verification: "officially-verified", sourceName: "Telangana State Food Safety" },
      { date: "15 Nov 2026", type: "public-review", summary: "A public review mentions a hygiene concern; this is not an official finding.", severity: null, verification: "unverified", sourceName: "Public review feed" }
    ])
  }),
  restaurant({
    id: "nizams-tandoor",
    name: "Nizam’s Tandoor Co.",
    area: "Secunderabad",
    address: "Clock Tower Road, Secunderabad, Hyderabad",
    cuisine: "Tandoor",
    latitude: 17.4399,
    longitude: 78.4983,
    rating: 4.4,
    reviewCount: 82,
    riskScore: null,
    grade: null,
    riskBreakdown: null,
    evidenceConfidence: "Low",
    evidenceCompleteness: 28,
    lastInspectionDate: null,
    branchCount: 1,
    evidence: makeEvidence("nizams-tandoor", [
      { date: "21 Nov 2026", type: "public-review", summary: "A public review mentions a hygiene concern; no official inspection record is linked.", severity: null, verification: "unverified", sourceName: "Public review feed" }
    ])
  }),
  restaurant({
    id: "charminar-the-house",
    name: "Charminar The House",
    area: "Charminar",
    address: "Near Charminar, Hyderabad",
    cuisine: "Hyderabadi",
    latitude: 17.3611,
    longitude: 78.4756,
    rating: 0,
    reviewCount: 0,
    riskScore: null,
    grade: null,
    riskBreakdown: null,
    evidenceConfidence: "Low",
    evidenceCompleteness: 0,
    lastInspectionDate: null,
    branchCount: 1,
    evidence: [],
    reviews: [],
    discoveryOnly: true
  }),
  restaurant({
    id: "deccan-tiffin-house",
    name: "Deccan Tiffin House",
    area: "Kukatpally",
    address: "Kukatpally, Hyderabad",
    cuisine: "South Indian",
    latitude: 17.4932,
    longitude: 78.3998,
    rating: 0,
    reviewCount: 0,
    riskScore: null,
    grade: null,
    riskBreakdown: null,
    evidenceConfidence: "Low",
    evidenceCompleteness: 0,
    lastInspectionDate: null,
    branchCount: 1,
    evidence: [],
    reviews: [],
    discoveryOnly: true
  }),
  restaurant({
    id: "pearl-city-kitchen",
    name: "Pearl City Kitchen",
    area: "Secunderabad",
    address: "Secunderabad, Hyderabad",
    cuisine: "Indian",
    latitude: 17.4399,
    longitude: 78.4983,
    rating: 0,
    reviewCount: 0,
    riskScore: null,
    grade: null,
    riskBreakdown: null,
    evidenceConfidence: "Low",
    evidenceCompleteness: 0,
    lastInspectionDate: null,
    branchCount: 1,
    evidence: [],
    reviews: [],
    discoveryOnly: true
  }),
  restaurant({
    id: "golconda-garden-cafe",
    name: "Golconda Garden Cafe",
    area: "Gachibowli",
    address: "Gachibowli, Hyderabad",
    cuisine: "Cafe",
    latitude: 17.4409,
    longitude: 78.3475,
    rating: 0,
    reviewCount: 0,
    riskScore: null,
    grade: null,
    riskBreakdown: null,
    evidenceConfidence: "Low",
    evidenceCompleteness: 0,
    lastInspectionDate: null,
    branchCount: 1,
    evidence: [],
    reviews: [],
    discoveryOnly: true
  })
];
