"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { EvidenceRecord, RestaurantDetailResponse } from "@/lib/types/restaurant";

const suggestedQuestions = [
  "Summarize this inspection record",
  "What findings are listed?",
  "What follow-up is recorded?"
];

type AnswerLanguage = "English" | "हिन्दी" | "اردو";

export default function InspectionReportPage() {
  const { id, reportId } = useParams<{ id: string; reportId: string }>();
  const router = useRouter();
  const [restaurant, setRestaurant] = useState<RestaurantDetailResponse["restaurant"] | null>(null);
  const [evidence, setEvidence] = useState<EvidenceRecord | null>(null);
  const [dataSource, setDataSource] = useState<RestaurantDetailResponse["dataSource"] | null>(null);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answeredQuestion, setAnsweredQuestion] = useState("");
  const [language, setLanguage] = useState<AnswerLanguage>("English");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/restaurants/${encodeURIComponent(id)}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json() as RestaurantDetailResponse | { error?: string };
        if (!response.ok || !("restaurant" in payload)) {
          throw new Error("error" in payload ? payload.error ?? "Inspection record could not be loaded." : "Inspection record could not be loaded.");
        }
        const record = payload.restaurant;
        const selectedEvidence = record.evidence.find((item) =>
          item.id === reportId && item.type === "inspection" && item.verification === "officially-verified"
        );
        if (!selectedEvidence) throw new Error("This inspection record is not available.");
        setRestaurant(record);
        setEvidence(selectedEvidence);
        setDataSource(payload.dataSource);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Inspection record could not be loaded.");
      });
    return () => controller.abort();
  }, [id, reportId]);

  const askQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || !evidence) return;
    const normalized = prompt.toLowerCase();
    let response: string;
    if (normalized.includes("follow") || normalized.includes("correct")) {
      response = language === "हिन्दी"
        ? "इस रिकॉर्ड सारांश में अनुवर्ती कार्रवाई दर्ज नहीं है। अलग सुधारात्मक कार्रवाई के लिए साक्ष्य समयरेखा देखें।"
        : language === "اردو"
          ? "اس ریکارڈ کے خلاصے میں فالو اپ کارروائی درج نہیں۔ الگ اصلاحی کارروائی کے لیے شواہد کی ٹائم لائن دیکھیں۔"
          : "This record summary does not contain a follow-up action. Check the evidence timeline for any separate corrective-action records.";
    } else if (normalized.includes("severity") || normalized.includes("major") || normalized.includes("critical")) {
      response = evidence.severity
        ? language === "हिन्दी"
          ? "स्रोत रिकॉर्ड में " + evidence.severity.toLowerCase() + " गंभीरता दी गई है। निष्कर्ष सारांश: “" + evidence.summary + "”"
          : language === "اردو"
            ? "ماخذ کے ریکارڈ میں " + evidence.severity.toLowerCase() + " شدت درج ہے۔ نتیجے کا خلاصہ: “" + evidence.summary + "”"
            : `The source record is labeled ${evidence.severity.toLowerCase()} severity. The finding summary states: “${evidence.summary}”`
        : language === "हिन्दी"
          ? "इस रिकॉर्ड सारांश में गंभीरता का स्तर नहीं दिया गया है।"
          : language === "اردو"
            ? "اس ریکارڈ کے خلاصے میں شدت کی سطح درج نہیں۔"
            : "No severity level is assigned in this record summary.";
    } else if (normalized.includes("official") || normalized.includes("verified") || normalized.includes("source")) {
      response = dataSource === "illustrative"
        ? language === "हिन्दी"
          ? "यह इस इंटरफ़ेस में एक नमूना रिकॉर्ड है; सूचीबद्ध स्रोत का नाम भी नमूना डेटा का हिस्सा है और स्वतंत्र रूप से सत्यापित नहीं है।"
          : language === "اردو"
            ? "یہ اس انٹرفیس میں ایک نمونہ ریکارڈ ہے؛ درج شدہ ماخذ کا نام بھی نمونہ ڈیٹا کا حصہ ہے اور آزادانہ طور پر تصدیق شدہ نہیں۔"
            : "This is a sample record in this interface; its listed source name is part of the sample data and has not been independently verified."
        : language === "हिन्दी"
          ? "यह जुड़े हुए डेटा में आधिकारिक निरीक्षण रिकॉर्ड है। सूचीबद्ध स्रोत: " + evidence.sourceName + "।"
          : language === "اردو"
            ? "یہ منسلک ڈیٹا میں سرکاری معائنے کا ریکارڈ ہے۔ درج شدہ ماخذ: " + evidence.sourceName + "۔"
            : "This item is an official inspection record in the connected dataset. The listed source is " + evidence.sourceName + ".";
    } else if (normalized.includes("risk") && restaurant?.riskScore !== null && restaurant?.riskScore !== undefined) {
      response = language === "हिन्दी"
        ? `जुड़े रेस्तरां रिकॉर्ड में दृश्य जोखिम संकेतक ${restaurant.riskScore}/100 है। यह इस निरीक्षण सारांश से अलग है और आधिकारिक वर्गीकरण नहीं है।`
        : language === "اردو"
          ? `منسلک ریستوراں کے ریکارڈ میں بصری خطرے کا اشاریہ ${restaurant.riskScore}/100 ہے۔ یہ معائنے کے خلاصے سے الگ ہے اور سرکاری درجہ بندی نہیں۔`
          : `The linked restaurant record shows a visual risk indicator of ${restaurant.riskScore}/100. It is separate from this inspection summary and is not an official classification.`;
    } else if (normalized.includes("summar") || normalized.includes("finding") || normalized.includes("what") || normalized.includes("explain")) {
      const severity = evidence.severity ? ` ${language === "English" ? "The assigned severity is" : language === "हिन्दी" ? "निर्धारित गंभीरता" : "مقررہ شدت"} ${evidence.severity.toLowerCase()}.` : "";
      response = language === "हिन्दी"
        ? `${evidence.date} को रिकॉर्ड सारांश में यह निष्कर्ष दर्ज है: “${evidence.summary}”${severity}`
        : language === "اردو"
          ? `${evidence.date} کو ریکارڈ کے خلاصے میں یہ نتیجہ درج ہے: “${evidence.summary}”${severity}`
          : `On ${evidence.date}, the record summary states: “${evidence.summary}”${severity}`;
    } else {
      response = language === "हिन्दी"
        ? "यह जानकारी इस रिकॉर्ड सारांश में उपलब्ध नहीं है। मूल स्रोत या किसी अन्य जुड़े रिकॉर्ड को देखें।"
        : language === "اردو"
          ? "یہ تفصیل اس ریکارڈ کے خلاصے میں دستیاب نہیں۔ اصل ماخذ یا کسی دوسرے منسلک ریکارڈ سے رجوع کریں۔"
          : "That detail is not available in this record summary. Consult the original source or another linked record.";
    }
    setAnsweredQuestion(prompt);
    setAnswer(response);
    setQuestion("");
  };

  if (error) return <main className="report-page"><Link className="quiet-button" href="/">← Back to map</Link><section className="profile-state-card" role="alert"><h1>Inspection record unavailable</h1><p>{error}</p></section></main>;
  if (!restaurant || !evidence) return <main className="report-page"><span className="loading-spinner" /><p>Loading inspection record…</p></main>;
  const attachedPdf = evidence.sourceUrl && /\.pdf(?:$|[?#])/i.test(evidence.sourceUrl) ? evidence.sourceUrl : null;
  const sampleData = dataSource === "illustrative";

  return <main className="report-page">
    <header className="profile-app-header">
      <Link className="map-brand" href="/" aria-label="Food Safety Intelligence home"><span className="map-brand-mark">F</span><span>Food Safety Intelligence</span></Link>
      <button className="profile-back-link" onClick={() => router.push(`/restaurant/${encodeURIComponent(restaurant.id)}`)}>← Restaurant details</button>
    </header>
    <div className="report-page-content">
      <div className="report-page-heading"><div><p className="profile-overline">{sampleData ? "SAMPLE INSPECTION RECORD" : "OFFICIAL INSPECTION RECORD"} · {restaurant.area.toUpperCase()}</p><h1>{restaurant.name}</h1><p>{evidence.date} · {evidence.sourceName}</p></div><span className={sampleData ? "sample-record-tag" : "official-verified-tag"}>{sampleData ? "Sample record" : evidence.verification === "officially-verified" ? "✓ Official record" : "Source record"}</span></div>
      <div className="report-workbench">
        <section className="report-record-panel">
          <div className="report-panel-heading"><div><span className="report-file-icon">▤</span><span><strong>Inspection findings</strong><small>Record summary · {evidence.date}</small></span></div>{evidence.sourceUrl && <a href={evidence.sourceUrl} target="_blank" rel="noreferrer">Open source ↗</a>}</div>
          <div className="report-record-content">
            {attachedPdf && <iframe className="report-pdf-preview" src={attachedPdf} title={`Inspection report PDF for ${restaurant.name} dated ${evidence.date}`} />}
            <div className="report-record-notice"><strong>Source summary</strong><span>{sampleData ? "This view contains sample finding information, not an original regulator record." : "This view shows the finding information available in the connected record. It is not a copy of the original report document."}</span></div>
            <dl className="report-record-fields"><div><dt>Restaurant</dt><dd>{restaurant.name}</dd></div><div><dt>Inspection date</dt><dd>{evidence.date}</dd></div><div><dt>Issuing source</dt><dd>{evidence.sourceName}</dd></div><div><dt>Severity</dt><dd>{evidence.severity ?? "Not assigned"}</dd></div><div><dt>Verification</dt><dd>{sampleData ? "Sample record" : evidence.verification === "officially-verified" ? "Officially verified" : evidence.verification}</dd></div></dl>
            <article className="report-finding-summary" id="record-summary"><span>FINDING SUMMARY</span><p>{evidence.summary}</p></article>
            {!attachedPdf && <div className="report-record-footnote">{evidence.sourceUrl ? "No PDF is attached to this record." : "No original inspection file is attached to this record."}</div>}
          </div>
        </section>
        <aside className="report-assistant-panel">
          <div className="report-assistant-heading"><span className="assistant-spark">✦</span><div><strong>Understand this record</strong><small>Answers grounded in the summary shown</small></div><label className="report-language-select">Response language<select value={language} onChange={(event) => setLanguage(event.target.value as AnswerLanguage)}><option>English</option><option>हिन्दी</option><option>اردو</option></select></label></div>
          <div className="assistant-prototype-note">Assistant preview · no external AI service is connected</div>
          <div className="report-assistant-content">
            <div className="assistant-welcome"><strong>Ask about this inspection</strong><p>I can summarize the displayed record and explain its listed source, date and severity.</p></div>
            <div className="assistant-suggested-questions"><span>SUGGESTED QUESTIONS</span>{suggestedQuestions.map((prompt) => <button key={prompt} onClick={() => { setQuestion(prompt); }} type="button">{prompt}<span>↗</span></button>)}</div>
            {answeredQuestion && <div className="assistant-answer"><span className="assistant-user-question">{answeredQuestion}</span><div className="assistant-answer-copy" dir={language === "اردو" ? "rtl" : "ltr"}><strong>Record summary</strong><p>{answer}</p><a href="#record-summary">Source: inspection record summary ↗</a></div></div>}
          </div>
          <form className="report-question-form" onSubmit={askQuestion}><label className="visually-hidden" htmlFor="record-question">Ask a question about this inspection record</label><textarea id="record-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about this record…" rows={2} /><button type="submit" disabled={!question.trim()}>Ask <span>↑</span></button></form>
        </aside>
      </div>
    </div>
  </main>;
}
