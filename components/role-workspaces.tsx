"use client";

import { useEffect, useMemo, useState } from "react";
import type { RestaurantMapResponse, RestaurantRecord, ReviewRecord } from "@/lib/types/restaurant";

type WorkspaceRole = "owner" | "official";

function useRestaurantData() {
  const [data, setData] = useState<RestaurantMapResponse | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/restaurants/map", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Restaurant records could not be loaded.");
        return response.json() as Promise<RestaurantMapResponse>;
      })
      .then(setData)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Restaurant records could not be loaded.");
      });
    return () => controller.abort();
  }, []);
  return { data, error };
}

function getFollowUpSignal(restaurant: RestaurantRecord) {
  const signalCount = restaurant.evidence.filter((item) => item.verification === "unverified").length;
  const lastInspection = restaurant.lastInspectionDate ? new Date(restaurant.lastInspectionDate).getTime() : 0;
  const inspectionAgeDays = lastInspection > 0 ? Math.max(0, Math.floor((Date.now() - lastInspection) / 86_400_000)) : 365;
  const priorityValue = inspectionAgeDays + signalCount * 75 + (restaurant.riskScore ?? 35);
  return {
    label: priorityValue > 500 ? "Higher follow-up priority" : priorityValue > 300 ? "Review suggested" : "Routine review",
    detail: `${inspectionAgeDays} days since recorded inspection · ${signalCount} unverified public signal${signalCount === 1 ? "" : "s"}`
  };
}

function ResponseEditor({
  review,
  response,
  onSave
}: {
  review: ReviewRecord;
  response: string;
  onSave: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(response);
  const [saved, setSaved] = useState(Boolean(response));
  const canRespond = review.evidenceAttached && review.verifiedVisit;

  if (!canRespond) {
    return <span className="response-restricted">No visit evidence attached — response is not enabled for this review.</span>;
  }
  return <div className="owner-response-box">
    {saved && response && <p className="owner-published-response"><strong>Restaurant response</strong>{response}</p>}
    {open ? <form onSubmit={(event) => { event.preventDefault(); if (draft.trim()) { onSave(draft.trim()); setSaved(true); setOpen(false); } }}>
      <label className="visually-hidden" htmlFor={`reply-${review.id}`}>Write a public response</label>
      <textarea id={`reply-${review.id}`} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} placeholder="Add a calm, factual response with context…" />
      <div className="inline-form-actions"><small>{draft.length}/500</small><button type="button" className="quiet-button" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="owner-action" disabled={!draft.trim()}>Save response</button></div>
    </form> : <button className="owner-action subtle" onClick={() => setOpen(true)}>{saved ? "Edit response" : "Respond to review"}</button>}
  </div>;
}

export default function RoleWorkspace({ role, onBack }: { role: WorkspaceRole; onBack: () => void }) {
  const { data, error } = useRestaurantData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const restaurants = useMemo(() => data?.restaurants.filter((restaurant) => !restaurant.discoveryOnly) ?? [], [data]);
  const selected = restaurants.find((restaurant) => restaurant.id === selectedId) ?? null;
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [activeOwnerTab, setActiveOwnerTab] = useState<"reviews" | "public-signals">("reviews");
  const [officialTab, setOfficialTab] = useState<"records" | "upload" | "priorities">("records");
  const [file, setFile] = useState<File | null>(null);
  const [ocrStage, setOcrStage] = useState<"idle" | "reading" | "review">("idle");
  const [draftSaved, setDraftSaved] = useState(false);
  const [officialRestaurantFilter, setOfficialRestaurantFilter] = useState<string | null>(null);
  const [publicResponseId, setPublicResponseId] = useState<string | null>(null);
  const [publicResponse, setPublicResponse] = useState("");
  const [publicResponseSaved, setPublicResponseSaved] = useState<Record<string, string>>({});

  const allInspections = useMemo(() => restaurants.flatMap((restaurant) =>
    restaurant.evidence
      .filter((item) => item.type === "inspection" && item.verification === "officially-verified")
      .map((item) => ({ ...item, restaurantName: restaurant.name, restaurantId: restaurant.id }))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [restaurants]);
  const visibleInspections = officialRestaurantFilter
    ? allInspections.filter((record) => record.restaurantId === officialRestaurantFilter)
    : allInspections;
  const priorities = useMemo(() => restaurants
    .map((restaurant) => ({ restaurant, ...getFollowUpSignal(restaurant) }))
    .filter((item) => item.label !== "Routine review")
    .sort((a, b) => getPriorityValue(b.restaurant) - getPriorityValue(a.restaurant)), [restaurants]);

  if (error) return <section className="workspace-empty" role="alert"><h1>Workspace data unavailable</h1><p>{error}</p><button className="owner-action" onClick={() => window.location.reload()}>Reload workspace</button></section>;
  if (!data) return <section className="workspace-empty" role="status"><span className="loading-spinner" /><p>Loading workspace information…</p></section>;

  const sampleData = data.dataSource === "illustrative";

  if (role === "owner" && !selected) {
    return <section className="owner-picker-screen">
      <div className="workspace-topline"><button className="quiet-button" onClick={onBack}>← Back to map</button><span className={`data-mode ${data.dataSource}`}>{sampleData ? "Sample restaurant data" : "Connected API"}</span></div>
      <h1>Choose a restaurant</h1>
      <div className="owner-restaurant-grid">{restaurants.map((restaurant) => <button key={restaurant.id} className="owner-restaurant-choice" onClick={() => setSelectedId(restaurant.id)}>
        <span className="owner-choice-monogram">{restaurant.name.charAt(0)}</span>
        <span><strong>{restaurant.name}</strong><small>{restaurant.area} · {restaurant.cuisine}</small><small>{restaurant.branchCount} branch{restaurant.branchCount === 1 ? "" : "es"}</small></span>
        <span className="owner-choice-arrow">→</span>
      </button>)}</div>
    </section>;
  }

  if (role === "owner" && selected) {
    const signals = selected.evidence.filter((item) => item.type === "news" || item.verification === "unverified");
    const reviews = selected.reviews.filter((review) => review.verifiedVisit && review.evidenceAttached);
    return <section className="owner-workspace">
      <div className="workspace-topline"><button className="quiet-button" onClick={onBack}>← Back to map</button><div className="workspace-topline-actions">{sampleData && <span className="data-mode illustrative">Sample data</span>}<button className="quiet-button" onClick={() => setSelectedId(null)}>Switch restaurant</button></div></div>
      <header className="workspace-page-heading"><div><h1>{selected.name}</h1><p>{selected.area}</p></div></header>
      <div className="owner-kpis">
        <article><span>Current indicator</span><strong>{selected.riskScore ?? "—"}<small>/100</small></strong><em>{selected.grade ? `Grade ${selected.grade}` : "Not enough official evidence"}</em></article>
        <article><span>Evidence-backed reviews</span><strong>{selected.reviews.filter((review) => review.verifiedVisit && review.evidenceAttached).length}</strong><em>Visit evidence attached</em></article>
        <article><span>Last inspection</span><strong className="owner-kpi-date">{selected.lastInspectionDate ?? "No record"}</strong><em>{selected.branchCount} branch{selected.branchCount === 1 ? "" : "es"}</em></article>
      </div>
      <div className="owner-content-grid">
        <section className="workspace-panel owner-reviews-panel">
          <div className="owner-panel-head"><div><p className="workspace-kicker">{activeOwnerTab === "reviews" ? "EVIDENCE-BACKED" : "PUBLIC SIGNALS"}</p>          <h2>{activeOwnerTab === "reviews" ? "Recent reviews" : "News and public feedback"}</h2></div><span className="review-total">{activeOwnerTab === "reviews" ? reviews.length : signals.length} items</span></div>
          <div className="workspace-tabs" role="tablist" aria-label="Owner feedback">
            <button role="tab" aria-selected={activeOwnerTab === "reviews"} className={activeOwnerTab === "reviews" ? "selected" : ""} onClick={() => setActiveOwnerTab("reviews")}>Verified visits</button>
            <button role="tab" aria-selected={activeOwnerTab === "public-signals"} className={activeOwnerTab === "public-signals" ? "selected" : ""} onClick={() => setActiveOwnerTab("public-signals")}>News & public signals</button>
          </div>
          {activeOwnerTab === "reviews" ? reviews.length > 0 ? reviews.map((review) => <article className="owner-review" key={review.id}>
            <div className="owner-review-top"><span className="owner-avatar">{review.author.charAt(0)}</span><div><strong>{review.author}</strong><small>{review.date} · {review.sourceName}</small></div><span className="owner-review-rating">★ {review.rating}</span></div>
            <div className="review-proof-tag"><span>✓</span> Visit evidence attached <span>·</span> {review.aspect} · {review.sentiment}</div>
            <p>{review.text}</p>
            <ResponseEditor
              review={review}
              response={responses[review.id] ?? review.ownerResponse ?? ""}
              onSave={(value) => setResponses((current) => ({ ...current, [review.id]: value }))}
            />
          </article>) : <div className="workspace-inline-empty">No evidence-backed reviews are available for this restaurant.</div> : signals.length > 0 ? signals.map((signal) => <article className="public-signal" key={signal.id}>
            <div className="public-signal-meta"><span className="unverified-tag">Unverified signal</span><time>{signal.date}</time></div>
            <p>{signal.summary}</p><small>{signal.sourceName} · Not an official finding</small>
            {publicResponseSaved[signal.id] ? <p className="owner-published-response"><strong>Restaurant context</strong>{publicResponseSaved[signal.id]}</p> : null}
            {publicResponseId === signal.id ? <form className="public-response-form" onSubmit={(event) => { event.preventDefault(); if (publicResponse.trim()) { setPublicResponseSaved((current) => ({ ...current, [signal.id]: publicResponse.trim() })); setPublicResponse(""); setPublicResponseId(null); } }}>
              <textarea aria-label="Write a public context note" value={publicResponse} onChange={(event) => setPublicResponse(event.target.value)} placeholder="Share a factual response or context…" maxLength={500} />
              <button type="button" className="quiet-button" onClick={() => setPublicResponseId(null)}>Cancel</button><button className="owner-action" disabled={!publicResponse.trim()}>Publish context</button>
            </form> : <button className="owner-action subtle" onClick={() => setPublicResponseId(signal.id)}>Add context</button>}
          </article>) : <div className="workspace-inline-empty">No news or community signals are available for this restaurant.</div>}
        </section>
        <aside className="workspace-panel owner-trends-panel">
          <p className="workspace-kicker">PUBLIC INFORMATION</p><h2>Recent activity</h2>
          {selected.evidence.slice(0, 4).map((item) => <div className="owner-activity-row" key={item.id}><span className={`activity-marker evidence-${item.verification}`} /><div><strong>{sampleData && item.type === "inspection" ? "Sample inspection record" : item.type === "inspection" ? item.verification === "officially-verified" ? "Official inspection record" : "Unverified inspection record" : item.type === "corrective-action" ? "Corrective action update" : item.type === "news" ? "News coverage signal" : "Public feedback signal"}</strong><p>{item.summary}</p><small>{item.date} · {sampleData ? "Sample source" : item.verification === "officially-verified" || item.verification === "verified-corrective-action" ? "Verified source" : "Unverified source"}</small></div></div>)}
        </aside>
      </div>
    </section>;
  }

  const suggestedRestaurant = selected ?? restaurants.find((item) => item.lastInspectionDate) ?? restaurants[0];
  return <section className="official-workspace">
    <div className="workspace-topline"><button className="quiet-button" onClick={onBack}>← Back to map</button></div>
    <header className="workspace-page-heading"><div><p className="workspace-kicker">FOOD SAFETY OFFICIAL</p><h1>Inspection records</h1></div>{sampleData && <span className="data-mode illustrative">Sample data</span>}</header>
    <div className="official-kpis"><article><span>Records in this workspace</span><strong>{allInspections.length}</strong></article><article><span>Waiting for review</span><strong>{draftSaved ? 1 : 0}</strong></article><article><span>Follow-up priorities</span><strong>{priorities.length}</strong></article></div>
    <div className="workspace-tabs official-tabs" role="tablist" aria-label="Official tools">
      <button role="tab" aria-selected={officialTab === "records"} className={officialTab === "records" ? "selected" : ""} onClick={() => setOfficialTab("records")}>Inspection records</button>
      <button role="tab" aria-selected={officialTab === "upload"} className={officialTab === "upload" ? "selected" : ""} onClick={() => setOfficialTab("upload")}>Upload & extract</button>
      <button role="tab" aria-selected={officialTab === "priorities"} className={officialTab === "priorities" ? "selected" : ""} onClick={() => setOfficialTab("priorities")}>Follow-up priorities</button>
    </div>
    {officialTab === "records" && <section className="workspace-panel official-records-panel"><div className="owner-panel-head"><div><p className="workspace-kicker">{sampleData ? "SAMPLE RECORDS" : "OFFICIAL SOURCES ONLY"}</p><h2>{officialRestaurantFilter ? `Records · ${restaurants.find((item) => item.id === officialRestaurantFilter)?.name}` : "Recent inspection records"}</h2></div>{officialRestaurantFilter ? <button className="quiet-button" onClick={() => setOfficialRestaurantFilter(null)}>Show all records</button> : sampleData ? <span className="sample-record-tag">Sample records</span> : <span className="verified-count"><i /> Verified source</span>}</div>
      <div className="inspection-table-wrap"><table className="inspection-table"><thead><tr><th>Restaurant</th><th>Inspection date</th><th>Finding summary</th><th>Severity</th><th>Record status</th></tr></thead><tbody>{visibleInspections.map((record) => <tr key={record.id}><td><strong>{record.restaurantName}</strong></td><td>{record.date}</td><td>{record.summary}</td><td>{record.severity ?? "Not assigned"}</td><td><span className={sampleData ? "sample-record-tag" : "official-verified-tag"}>{sampleData ? "Sample record" : "✓ Verified"}</span></td></tr>)}</tbody></table></div>
      {draftSaved && <p className="draft-saved-note">A reviewed upload draft is saved locally. It has not been published as an official record.</p>}
    </section>}
    {officialTab === "upload" && <section className="official-upload-grid">
      <div className="workspace-panel upload-panel"><p className="workspace-kicker">DOCUMENT INTAKE</p><h2>Upload an inspection report</h2><p className="workspace-subtitle">Add a PDF, JPG or PNG to review an extraction preview before it is saved as a draft.</p>
        <label className="upload-dropzone"><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setOcrStage("idle"); setDraftSaved(false); }} /><span className="upload-file-icon">↑</span><strong>{file ? file.name : "Choose a report file"}</strong><small>{file ? `${(file.size / 1024).toFixed(0)} KB · Ready to review` : "PDF, JPG or PNG · stored in this browser session"}</small><span className="upload-browse-button">Browse files</span></label>
        {file && <div className="upload-actions"><button className="quiet-button" onClick={() => { setFile(null); setOcrStage("idle"); setDraftSaved(false); }}>Remove file</button><button className="owner-action" onClick={() => { setOcrStage("reading"); window.setTimeout(() => setOcrStage("review"), 650); }} disabled={ocrStage === "reading"}>{ocrStage === "reading" ? "Reading document…" : "Run extraction preview"}</button></div>}
      </div>
      <div className="workspace-panel extraction-panel"><p className="workspace-kicker">EXTRACTION REVIEW</p><h2>{ocrStage === "review" ? "Review extracted fields" : "Extraction preview"}</h2>
        {ocrStage === "idle" && <div className="extraction-empty"><span>▤</span><p>Choose a document to prepare its local extraction preview.</p></div>}
        {ocrStage === "reading" && <div className="extraction-empty" role="status"><span className="loading-spinner" /><p>Reading document details…</p></div>}
        {ocrStage === "review" && <><div className="extraction-warning">Front-end extraction preview only. Review all values; no OCR service or official record publishing is connected.</div><div className="extracted-fields"><label>Restaurant<strong>{suggestedRestaurant.name}</strong></label><label>Inspection date<strong>{suggestedRestaurant.lastInspectionDate ?? "Not detected"}</strong></label><label>Authority<strong>Telangana State Food Safety</strong></label><label>Finding summary<strong>{suggestedRestaurant.evidence.find((item) => item.type === "inspection")?.summary ?? "No official finding available"}</strong></label></div><button className="owner-action" onClick={() => { setDraftSaved(true); setOfficialTab("records"); }}>Save reviewed draft</button></>}
      </div>
    </section>}
    {officialTab === "priorities" && <section className="workspace-panel priority-panel"><p className="workspace-kicker">REVIEW QUEUE</p><h2>Inspection follow-up priorities</h2><p className="priority-disclaimer">Signals are for review planning only. Public feedback is unverified and is not an official finding or a basis for enforcement on its own.</p>
      {priorities.length > 0 ? priorities.map(({ restaurant, label, detail }) => <article className="priority-row" key={restaurant.id}><span className={`priority-score ${label === "Higher follow-up priority" ? "priority-high" : ""}`}>{restaurant.riskScore ?? "—"}</span><div><strong>{restaurant.name} <small>{restaurant.area}</small></strong><p>{detail}</p><span>{label} · Evidence confidence: {restaurant.evidenceConfidence}</span></div><button className="quiet-button" onClick={() => { setOfficialRestaurantFilter(restaurant.id); setOfficialTab("records"); }}>Review record</button></article>) : <div className="workspace-inline-empty">No follow-up signals are available.</div>}
    </section>}
  </section>;
}

function getPriorityValue(restaurant: RestaurantRecord) {
  const signalCount = restaurant.evidence.filter((item) => item.verification === "unverified").length;
  const inspectedAt = restaurant.lastInspectionDate ? new Date(restaurant.lastInspectionDate).getTime() : 0;
  const ageDays = inspectedAt > 0 ? Math.max(0, Math.floor((Date.now() - inspectedAt) / 86_400_000)) : 365;
  return ageDays + signalCount * 75 + (restaurant.riskScore ?? 35);
}
