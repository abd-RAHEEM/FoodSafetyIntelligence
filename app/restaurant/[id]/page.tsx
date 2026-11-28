"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { parseSavedRestaurantsSnapshot, toggleSavedRestaurant, useSavedRestaurantSnapshot } from "@/lib/saved-restaurants";
import type { FormEvent } from "react";
import type { RestaurantDetailResponse, RestaurantRecord, ReviewRecord } from "@/lib/types/restaurant";

type ReviewFilter = "all" | "five" | "four" | "critical" | "positive" | "neutral" | "negative";
type DisplayReview = ReviewRecord & { imageUrl?: string | null };

function useRestaurant(id: string) {
  const [restaurant, setRestaurant] = useState<RestaurantRecord | null>(null);
  const [dataSource, setDataSource] = useState<RestaurantDetailResponse["dataSource"] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/restaurants/${encodeURIComponent(id)}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json() as RestaurantDetailResponse | { error?: string };
        if (!response.ok || !("restaurant" in payload)) {
          throw new Error("error" in payload ? payload.error ?? "Restaurant details could not be loaded." : "Restaurant details could not be loaded.");
        }
        setRestaurant(payload.restaurant);
        setDataSource(payload.dataSource);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Restaurant details could not be loaded.");
      });
    return () => controller.abort();
  }, [id]);
  return { restaurant, dataSource, error };
}

export default function RestaurantProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { restaurant, dataSource, error } = useRestaurant(params.id);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [reviewSort, setReviewSort] = useState<"top" | "newest" | "lowest">("top");
  const [saveError, setSaveError] = useState("");
  const [localReviews, setLocalReviews] = useState<DisplayReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewPhotoPreview, setReviewPhotoPreview] = useState<string | null>(null);
  const [reviewPhotoLoading, setReviewPhotoLoading] = useState(false);
  const [reviewFormError, setReviewFormError] = useState("");
  const reviewPhotoInput = useRef<HTMLInputElement>(null);
  const savedState = parseSavedRestaurantsSnapshot(useSavedRestaurantSnapshot());
  const isSaved = savedState.ids.includes(params.id);

  const inspections = useMemo(() => restaurant?.evidence
    .filter((item) => item.type === "inspection" && item.verification === "officially-verified")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) ?? [], [restaurant]);
  const communityReviews = useMemo<DisplayReview[]>(() => [...localReviews, ...(restaurant?.reviews ?? [])], [localReviews, restaurant]);
  const visibleReviews = useMemo(() => {
    const filtered = communityReviews.filter((review) => {
      if (reviewFilter === "five") return review.rating === 5;
      if (reviewFilter === "four") return review.rating === 4;
      if (reviewFilter === "critical") return review.sentiment === "Negative" || review.aspect === "Hygiene";
      if (reviewFilter === "positive" || reviewFilter === "neutral" || reviewFilter === "negative") return review.sentiment.toLowerCase() === reviewFilter;
      return true;
    });
    return filtered.sort((a, b) => reviewSort === "lowest" ? a.rating - b.rating : reviewSort === "newest" ? new Date(b.date).getTime() - new Date(a.date).getTime() : b.rating - a.rating);
  }, [communityReviews, reviewFilter, reviewSort]);

  if (error) return <main className="profile-state-screen"><Link className="quiet-button" href="/">← Back to map</Link><section className="profile-state-card" role="alert"><h1>Restaurant details unavailable</h1><p>{error}</p></section></main>;
  if (!restaurant) return <main className="profile-state-screen"><span className="loading-spinner" /><p>Loading restaurant details…</p></main>;

  const publicReviewCount = communityReviews.length;
  const sampleData = dataSource === "illustrative";
  const sentimentCounts = communityReviews.reduce((counts, review) => {
    counts[review.sentiment] += 1;
    return counts;
  }, { Positive: 0, Neutral: 0, Negative: 0 });
  const reviewDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: communityReviews.filter((review) => review.rating === rating).length
  }));
  const toggleSaved = () => {
    try {
      toggleSavedRestaurant(restaurant.id);
      setSaveError("");
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "This restaurant could not be saved.");
    }
  };
  const submitReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = reviewText.trim();
    if (!text) {
      setReviewFormError("Write a review before submitting.");
      return;
    }
    if (reviewPhotoLoading) {
      setReviewFormError("Wait for the photo preview to finish loading.");
      return;
    }
    const rating = reviewRating;
    setLocalReviews((current) => [{
      id: `local-review-${Date.now()}`,
      author: "You",
      date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      rating,
      aspect: "Hygiene",
      sentiment: rating >= 4 ? "Positive" : rating === 3 ? "Neutral" : "Negative",
      text,
      evidenceAttached: false,
      verifiedVisit: false,
      sourceName: "This session",
      ownerResponse: null,
      imageUrl: reviewPhotoPreview
    }, ...current]);
    setReviewText("");
    setReviewPhotoPreview(null);
    if (reviewPhotoInput.current) reviewPhotoInput.current.value = "";
    setReviewFormError("");
  };

  const chooseReviewPhoto = (file: File | undefined) => {
    if (file && !file.type.startsWith("image/")) {
      setReviewPhotoPreview(null);
      setReviewPhotoLoading(false);
      setReviewFormError("Choose an image file.");
      return;
    }
    if (!file) {
      setReviewPhotoPreview(null);
      setReviewPhotoLoading(false);
      setReviewFormError("");
      return;
    }
    setReviewPhotoLoading(true);
    setReviewFormError("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setReviewFormError("The selected image preview is unavailable.");
      } else {
        setReviewPhotoPreview(reader.result);
      }
      setReviewPhotoLoading(false);
    };
    reader.onerror = () => {
      setReviewFormError("The selected image could not be read.");
      setReviewPhotoLoading(false);
    };
    try {
      reader.readAsDataURL(file);
    } catch {
      setReviewFormError("The selected image could not be read.");
      setReviewPhotoLoading(false);
    }
  };

  return <main className="restaurant-profile-page">
    <header className="profile-app-header">
      <Link className="map-brand" href="/" aria-label="Food Safety Intelligence home"><span className="map-brand-mark">F</span><span>Food Safety Intelligence</span></Link>
      <div className="profile-header-actions"><Link href="/saved" className="profile-back-link">Saved places</Link><Link href="/" className="profile-back-link">← Map</Link></div>
    </header>
    <div className="restaurant-profile-content">
      <div className="profile-intro">
        <div className="profile-breadcrumb"><Link href="/">Hyderabad map</Link><span>/</span><span>{restaurant.area}</span></div>
        {sampleData && <div className="profile-source-mode"><span className="data-mode illustrative">Sample restaurant data</span></div>}
        {(savedState.error || saveError) && <p className="save-error" role="status">{savedState.error || saveError}</p>}
      </div>
      <section className="restaurant-profile-hero">
        <div className="profile-hero-main"><span className="profile-restaurant-symbol" aria-hidden="true">⌂</span><div><div className="profile-overline">{restaurant.cuisine} <span>·</span> {restaurant.area}</div><h1>{restaurant.name}</h1><p>{restaurant.address}</p><div className="profile-rating-line"><strong>{restaurant.reviewCount ? `★ ${restaurant.rating.toFixed(1)}` : "No ratings"}</strong><span>{restaurant.reviewCount.toLocaleString()} public ratings</span><span className="rating-dot">·</span><span>{restaurant.branchCount} branch{restaurant.branchCount === 1 ? "" : "es"}</span></div></div></div>
        <div className="profile-hero-score"><span>VISUAL RISK INDICATOR</span><strong>{restaurant.riskScore ?? "—"}<small>{restaurant.riskScore === null ? "" : "/100"}</small></strong><em>{restaurant.grade ? `Grade ${restaurant.grade}` : "Not enough official evidence"}</em><button className="profile-save-button" aria-pressed={isSaved} onClick={toggleSaved}>{isSaved ? "✓ Saved" : "＋ Save place"}</button></div>
      </section>

      <div className="profile-dashboard-grid">
        <div className="profile-details-column">
          <section className="profile-facts" aria-label="Restaurant information">
            <article><span>Evidence confidence</span><strong>{restaurant.evidenceConfidence}</strong><small>Based on source coverage</small></article>
            <article><span>Last recorded inspection</span><strong>{restaurant.lastInspectionDate ?? "No record"}</strong><small>{sampleData ? "Sample record" : "Official source only"}</small></article>
          </section>

          <section className="profile-section timeline-section">
            <div className="profile-section-heading"><div><p className="profile-overline">{sampleData ? "SAMPLE RECORDS" : "OFFICIAL RECORDS"}</p><h2>Inspection timeline</h2></div><button className="timeline-toggle" aria-expanded={timelineExpanded} onClick={() => setTimelineExpanded((expanded) => !expanded)}>{timelineExpanded ? "Hide timeline" : "Inspection timeline"}<span>{timelineExpanded ? "−" : "+"}</span></button></div>
            {timelineExpanded && <div className="timeline-scroll" aria-label="Inspection timeline">
              {inspections.length ? inspections.map((item, index) => <button key={item.id} className="timeline-event" onClick={() => router.push(`/restaurant/${encodeURIComponent(restaurant.id)}/report/${encodeURIComponent(item.id)}`)}>
                <span className={`timeline-node ${index === 0 ? "latest" : ""}`} /><time>{item.date}</time><span className="timeline-view">View report →</span>
              </button>) : <div className="timeline-empty">{sampleData ? "No sample inspection records are available." : "No official inspection records are available."}</div>}
            </div>}
          </section>
        </div>

      <section className="profile-section reviews-section">
        <div className="reviews-heading-block"><div><p className="profile-overline">COMMUNITY FEEDBACK</p><h2>Customer reviews</h2></div><div className="reviews-aggregate"><strong>{restaurant.reviewCount ? `★ ${restaurant.rating.toFixed(1)}` : "No ratings"}</strong><span>{restaurant.reviewCount.toLocaleString()} public ratings</span><small>{publicReviewCount} reviews shown</small></div></div>
        <details className="review-insights-disclosure">
          <summary>Review insights</summary>
          <div className="reviews-insights-grid">
            <div className="rating-breakdown"><h3>Rating distribution</h3><div className="rating-sample-note">Sample review data</div>{reviewDistribution.map(({ rating, count }) => <div className="rating-bar-row" key={rating}><span>{rating} ★</span><span className="rating-bar-track"><i style={{ width: `${publicReviewCount ? count / publicReviewCount * 100 : 0}%` }} /></span><small>{count}</small></div>)}</div>
            <div className="sentiment-card"><h3>Sentiment analysis</h3><div className="sentiment-stats">{(["Positive", "Neutral", "Negative"] as const).map((sentiment) => <div key={sentiment}><strong>{sentimentCounts[sentiment]}</strong><span className={`sentiment-dot sentiment-${sentiment.toLowerCase()}`} />{sentiment}</div>)}</div></div>
          </div>
        </details>
        <div className="review-toolbar"><div className="review-filter-chips" aria-label="Filter reviews">{([
          ["all", "All reviews"], ["five", "5 star"], ["four", "4 star"], ["critical", "Critical"], ["positive", "Positive"], ["neutral", "Neutral"], ["negative", "Negative"]
        ] as Array<[ReviewFilter, string]>).map(([filter, label]) => <button key={filter} className={reviewFilter === filter ? "active" : ""} onClick={() => setReviewFilter(filter)}>{label}</button>)}</div><label className="review-sort-control">Sort by <select value={reviewSort} onChange={(event) => setReviewSort(event.target.value as typeof reviewSort)}><option value="top">Top rated</option><option value="newest">Most recent</option><option value="lowest">Lowest rated</option></select></label></div>
        <details className="customer-review-form-disclosure">
          <summary>Write a review</summary>
          <form className="customer-review-form" onSubmit={submitReview}>
            <div className="review-form-heading"><span>Shared in this browser session</span></div>
            <label className="review-rating-input">Your rating<select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))}><option value={5}>5 stars</option><option value={4}>4 stars</option><option value={3}>3 stars</option><option value={2}>2 stars</option><option value={1}>1 star</option></select></label>
            <label className="visually-hidden" htmlFor="customer-review-text">Your review</label>
            <textarea id="customer-review-text" value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="Share your experience…" maxLength={1000} rows={4} required />
            <label className="review-photo-input">Add a photo<input ref={reviewPhotoInput} type="file" accept="image/*" onChange={(event) => chooseReviewPhoto(event.target.files?.[0])} /></label>
            {reviewPhotoLoading && <p className="review-photo-loading" role="status">Preparing photo preview…</p>}
            {reviewPhotoPreview && <div className="review-photo-preview"><Image src={reviewPhotoPreview} alt="Review photo preview" width={180} height={130} unoptimized /><button type="button" className="quiet-button" onClick={() => { chooseReviewPhoto(undefined); if (reviewPhotoInput.current) reviewPhotoInput.current.value = ""; }}>Remove photo</button></div>}
            {reviewFormError && <p className="review-form-error" role="alert">{reviewFormError}</p>}
            <button type="submit" className="owner-action" disabled={reviewPhotoLoading}>Post review</button>
          </form>
        </details>
        <div className="review-list" tabIndex={0} aria-label="Customer reviews">{visibleReviews.length ? visibleReviews.map((review) => <article className="customer-review" key={review.id}>
          <div className="customer-review-head"><span className="review-avatar">{review.author.charAt(0)}</span><div><strong>{review.author}</strong><small>{review.date} · {review.sourceName}</small></div><span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span></div>
          <div className="review-meta-tags"><span>{review.aspect}</span><span className={`review-sentiment sentiment-text-${review.sentiment.toLowerCase()}`}>{review.sentiment}</span>{review.verifiedVisit && review.evidenceAttached && <span className="review-visit-verified">Visit evidence attached</span>}</div>
          <p>{review.text}</p>
          {review.imageUrl && <Image className="customer-review-image" src={review.imageUrl} alt="Photo attached to customer review" width={220} height={160} unoptimized />}
          {review.ownerResponse && <div className="profile-owner-response"><strong>Restaurant response</strong><span>{review.ownerResponse}</span></div>}
        </article>) : <div className="profile-category-empty">No sample reviews match this filter.</div>}</div>
      </section>
      </div>
    </div>
  </main>;
}
