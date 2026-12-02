# Food Safety Intelligence

**Built for [DATANYX'26](https://www.datanyx.in) · UrbanTech Track**

DATANYX'26 was a 24-hour National Datathon held on 28–29 November 2026 at MJCET, Hyderabad. This project was developed under the event's UrbanTech track.

Food Safety Intelligence is a multilingual, evidence-aware platform for making restaurant inspection and public-safety information easier to discover, verify, and act on. It combines geospatial restaurant discovery, inspection-report OCR, record-grounded AI assistance, role-based operational workspaces, and source-integrity controls in a deployable full-stack system.

> This project is not presented as an autonomous regulator or a verified certification engine. The application distinguishes official, dataset-declared, corroborated, and unverified records and prevents unsupported findings from being generated or displayed as facts.

---

## Team

- **X**
- **Y**
- **Z**

---

## Why It Matters

Food-safety information is often fragmented across inspection reports, public reviews, news coverage, restaurant responses, and regulatory sources. Consumers struggle to determine what is official, while owners and inspectors need faster ways to turn unstructured reports into actionable records.

This platform addresses the gap with a traceable evidence model:

- Official inspection records remain separate from news and public opinion.
- Missing grades, scores, certificates, and addresses are shown as unavailable rather than fabricated.
- Dataset-declared records are labeled as such and are not independently described as verified.
- AI answers are restricted to a selected inspection record and explicitly disabled from web search.
- OCR output is treated as a review draft until a human can validate it.

---

## Core Technical Features

### 1. Evidence-Driven Restaurant Data Pipeline

- Typed, normalized restaurant records for data served by the bundled dataset or an external API.
- Runtime validation of coordinates, ratings, grades, risk scores, evidence types, verification states, findings, certifications, and review records.
- Clear separation of inspection evidence, corrective actions, news signals, public reviews, and restaurant responses.
- An optional `FOODTRUST_RESTAURANT_API_URL` integration that can replace the local dataset at runtime.
- Dataset and API data modes exposed through server endpoints for transparent traceability.

### 2. Geospatial Discovery and Clustered Mapping

- Interactive Leaflet map for Hyderabad restaurant discovery.
- Supercluster-based point clustering for scalable map rendering.
- Cluster expansion, viewport-bound loading, and distance-aware restaurant search.
- MapTiler basemap support with an automatic Esri/OpenStreetMap fallback.
- Restaurant QR-code scanning through the browser camera using ZXing.
- Browser-local saved places synchronized across tabs.

### 3. Inspection Report OCR and Document Intelligence

- Dedicated PaddleOCR FastAPI microservice deployed independently from the Next.js application.
- PDF and JPEG/PNG ingestion with limits for file size and document length.
- PDF rasterization through `pypdfium2`, image normalization, and bounded OCR processing.
- Per-page extraction plus average recognition confidence.
- Heuristic field extraction for restaurant name, inspection date, authority, findings, and observations.
- Human-in-the-loop draft review before records enter the internal queue.
- Server-side SQLite persistence for uploaded reports and official-draft records.

### 4. Grounded Generative AI Report Q&A

- xAI Grok Responses API integration for record-specific report questions.
- Strict context assembly from the selected restaurant and inspection record only.
- Web search is explicitly disabled; answers cannot silently pull external claims.
- Server-side prompting requires the model to avoid fabricated dates, findings, grades, and certificates.
- Built-in handling for missing context and unavailable evidence.
- English, Hindi, and Urdu response support.

### 5. Multilingual Voice Interaction

- Browser `MediaRecorder` integration for question capture.
- WebM, OGG, MP4, MP3, and WAV support with size and MIME validation.
- Sarvam speech-to-text in translation mode.
- Sarvam translation pipeline for Hindi and Urdu answers.
- Graceful fallback to typed questions and explicit voice-processing states.

### 6. Role-Oriented Operational Workspaces

- **Public workspace:** restaurant discovery, inspection summaries, evidence views, reviews, and saved places.
- **Owner workspace:** evidence-backed feedback, public-signal review, factual response tools, and follow-up activity.
- **Official intake workspace:** OCR uploads, extracted-field editing, draft submission, review queue, and follow-up prioritization.
- Follow-up prioritization uses inspection age, unverified public signals, and available risk score to rank review needs.
- Owner responses are intentionally restricted to reviews with attached visit evidence.

### 7. Data Integrity and Security Controls

- Server-side API-key management: Sarvam and xAI credentials are never exposed to the browser.
- Server-side file validation for extension, MIME type, file size, PDF structure, and page count.
- OCR request timeouts, upstream error normalization, and bounded response text.
- Pydantic request validation and SQLite uniqueness constraints in the OCR service.
- Loopback-only host binding for the OCR port in Docker Compose.
- Source-status labeling designed to prevent public, news, or owner-provided statements from being interpreted as official findings.
- Persistent containers and volumes isolate OCR uploads and review data.

---

## System Architecture

```mermaid
flowchart LR
    Browser["Next.js 16 Web Application"]
    API["Next.js Server Route APIs"]
    Data["Dataset / External Restaurant API"]
    OCR["PaddleOCR FastAPI Microservice"]
    SQLite["SQLite Draft Queue"]
    Storage["Docker Persistent Volume"]
    XAI["xAI Grok Responses API"]
    Sarvam["Sarvam STT / Translation"]
    Map["MapTiler / Esri Basemap"]

    Browser --> API
    API --> Data
    Browser --> Map
    Browser -->|"PDF / Image / Audio"| API
    API -->|"OCR proxy"| OCR
    OCR --> Storage
    OCR --> SQLite
    API -->|"Record-grounded question"| XAI
    API -->|"Speech and translation"| Sarvam
```

### Processing Flow

1. The Next.js server loads validated restaurant records from the local dataset or external API.
2. The public UI renders evidence-aware records on a clustered geospatial map.
3. A report is uploaded through the official workspace and validated by the Next.js API route.
4. The PaddleOCR service rasterizes or reads the document, runs OCR, extracts page-level text, and returns structured fields.
5. A reviewer edits the extracted data before saving a pending draft.
6. The report assistant receives only the selected record context and asks Grok to answer a bounded question.
7. Voice input is transcribed by Sarvam, then translated back to Hindi or Urdu when requested.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16 App Router, React 19, TypeScript |
| Mapping | React Leaflet, Leaflet, Supercluster, MapTiler, Esri |
| QR Scanning | ZXing Browser, MediaDevices camera access |
| Application API | Next.js server route handlers |
| OCR Service | Python, FastAPI, PaddleOCR, PyPDFium2, Pillow, NumPy |
| Draft Storage | SQLite |
| AI Q&A | xAI Grok Responses API |
| Speech and Translation | Sarvam Saaras and Sarvam Translate |
| Deployment | Docker, Docker Compose |

---

## Repository Layout

```text
app/
  api/
    assistant/ask/          Record-grounded AI report Q&A
    official/               OCR extraction and draft review queue
    restaurants/            Dataset/API restaurant endpoints
    sarvam/                 Speech-to-text route
  restaurant/[id]/          Restaurant and report detail pages
components/
  restaurant-leaflet-map.tsx
  role-workspaces.tsx
lib/
  server/                 Data adapters and provider integrations
  types/                  Shared application record types
services/
  paddle-ocr/             FastAPI OCR microservice
```

---

## Local Development

### Prerequisites

- Node.js 20 or later
- Docker and Docker Compose
- Optional API keys for AI and speech features

### Install and Run the Web Application

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Run the Complete Stack

```bash
docker compose --env-file .env.local up --build
```

The web application is available at `http://localhost:3000`. The OCR service is bound to loopback at `http://localhost:8001`.

To run Next.js on the host while keeping OCR in Docker:

```bash
docker compose --env-file .env.local up paddle-ocr
npm run dev
```

---

## Environment Configuration

Create `.env.local` in the project root:

```bash
# Browser-safe public map key
NEXT_PUBLIC_MAPTILER_KEY=

# Optional external restaurant source
FOODTRUST_RESTAURANT_API_URL=

# Server-only provider keys
SARVAM_API_KEY=
XAI_API_KEY=
XAI_MODEL=grok-4.7

# Internal OCR service URL
PADDLE_OCR_URL=http://localhost:8001
```

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_MAPTILER_KEY` | Enables the MapTiler basemap. If absent, Esri fallback is used. |
| `FOODTRUST_RESTAURANT_API_URL` | Connects the app to an external restaurant JSON API. |
| `SARVAM_API_KEY` | Enables speech-to-text and Hindi/Urdu translation. |
| `XAI_API_KEY` | Enables grounded report Q&A. |
| `XAI_MODEL` | Overrides the Grok model; defaults to `grok-4.7`. |
| `PADDLE_OCR_URL` | Proxies report extraction and draft queue operations to the OCR service. |

Never prefix server-only keys with `NEXT_PUBLIC_`.

---

## API Surface

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/restaurants/map` | `GET` | Load restaurant records and expose the active data source |
| `/api/restaurants/{id}` | `GET` | Load one restaurant record |
| `/api/official/extract` | `POST` | Validate and proxy a PDF or image for OCR |
| `/api/official/drafts` | `GET` | Read the persistent official-draft review queue |
| `/api/official/drafts` | `POST` | Save a validated OCR draft |
| `/api/assistant/ask` | `POST` | Ask a record-grounded question about an inspection |
| `/api/sarvam/transcribe` | `POST` | Transcribe recorded voice questions |

---

## Report Intake Limits

- PDF, JPEG, JPG, and PNG formats
- Maximum upload size: 20 MB
- Maximum PDF length: 10 pages
- Maximum recognized text: 50,000 characters
- Voice upload limit: 15 MB
- OCR processing timeout: 160 seconds
- Grok response timeout: 45 seconds

The OCR service persists uploaded files and review drafts in the named `paddle-ocr-data` Docker volume.

---

## Data and Deployment Integrity

The bundled source contains 13 restaurant records for demonstration and evaluation. The project does not independently verify every source record or maintain a live connection to a regulator.

The owner and official workspaces are demonstration workflows rather than authenticated government systems. For public deployment, add:

- Authentication and role-based authorization
- Audit logging and immutable review history
- Regulator API integration
- Database-backed multi-user persistence
- Encryption for uploaded reports
- Retention and deletion policies
- Domain restrictions and abuse protection

---

## Validation

```bash
npm run lint
npx tsc --noEmit --incremental false
```

For production builds:

```bash
npm run build
npm run start
```
