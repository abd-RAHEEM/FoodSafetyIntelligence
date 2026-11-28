# Food Safety Intelligence

A no-login restaurant transparency frontend for Hyderabad. Diners can explore a live Leaflet/OpenStreetMap map beside a concise nearby-restaurant list, open restaurant profiles and inspection-report summaries, and submit a local review preview. Restaurant owners and food-safety officials have separate prototype workspaces.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Allow browser location access to center the map near you and sort nearby places; if permission is unavailable, the map remains centered on Hyderabad. The reset control returns to Hyderabad. The Esri World Light Gray basemap includes OpenStreetMap data, with required attribution visible on the map. Tiles need an internet connection; no map API key is needed.

## Run with Docker Compose

From the project directory, build and start the production container:

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). Stop the container with `Ctrl+C`, or run `docker compose down` in another terminal. To connect a restaurant API, set `FOODTRUST_RESTAURANT_API_URL` in a local `.env` file before starting Compose.

## Data source

The app uses illustrative restaurant records by default. These fixtures are kept outside the UI components in `lib/mock/restaurants.ts`; they are not live regulatory data.

To connect an existing restaurant API, copy `.env.example` to `.env.local` and set:

```dotenv
FOODTRUST_RESTAURANT_API_URL=https://your-api.example/restaurants
```

The configured URL must return either a JSON array of records or an object shaped as `{ "restaurants": [...] }`. Each record follows `RestaurantRecord` in `lib/types/restaurant.ts` and includes restaurant coordinates, risk data, categorized evidence, and sampled reviews. `certifications` is an optional array; the UI displays a badge only when an entry is explicitly marked `verified` and is not past `validUntil`. Do not mark a certificate verified without supporting data. `discoveryOnly` can be set for map-only listings that should not appear in owner or official workspaces. Coordinates may be `null`; records without coordinates remain searchable but are not rendered as map markers. Invalid responses surface as API errors rather than silently reverting to fixtures.

The Next.js endpoints are:

- `GET /api/restaurants/map` — returns `{ "dataSource": "illustrative" | "api", "restaurants": [...] }`.
- `GET /api/restaurants/{id}` — returns `{ "dataSource": "illustrative" | "api", "restaurant": {...} }`.

Map colors classify prototype risk-score ranges only: 0–25 green, 26–50 yellow, 51–75 orange, and 76–100 red. They are not official food-safety classifications.

## Prototype limitations

- The owner and official workspaces use the same illustrative dataset and do not authenticate users.
- Report Q&A is a local, record-grounded preview; no external AI service is connected.
- Report upload and extraction are frontend-only previews. Files are not sent to a server, and no OCR or official record publishing is implemented.
- Customer review text and image previews, owner responses, and official review drafts are held in page state and are not submitted or persisted.

## Validate

```bash
npm run lint
npm run build
```
