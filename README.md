# Matcha Match

[Try the Sydney café demo](https://matcha-match-eight.vercel.app/). Browse verified Sydney cafés and sample listings, explore an interactive Sydney street map powered by Leaflet and OpenStreetMap, and ask the guide for recommendations. Favorites, reviews, calendar entries and taste preferences are stored in the browser. The public build uses the bundled catalogue and rule-based recommendations without API credentials or a Django server.

## Run locally

```sh
npm ci
npm run dev
```

Run Django in a second terminal to exercise the API-backed guide locally.

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_cafes
python manage.py runserver
```

The seed command imports the shared café catalogue and image references into SQLite. Django serves the catalogue at `GET /api/places/` and stores guide conversations from `POST /api/ai/chat/`. Set `OLLAMA_ENABLED=true` to try the optional local Ollama path. By default the guide uses rule-based matching. Set `DJANGO_DEBUG=true` for local Django development if needed. Hosted Django instances need `DJANGO_SECRET_KEY`, a space-separated `DJANGO_ALLOWED_HOSTS`, and explicit `DJANGO_CORS_ALLOWED_ORIGINS` if accessed cross-origin.

## Deploy

The Vercel frontend uses `npm run build` and serves `dist`. Client routes use the rewrite in `vercel.json`. The public demo build needs no environment variables. To connect a separately hosted Django guide, configure `VITE_USE_DJANGO_GUIDE=true` and `VITE_API_BASE_URL` to its API base.

## Google Maps billing

The current front end and Django API make no Google Maps Platform requests. Older deployments may still use the old keys. Retire the Matcha Match keys in Google Cloud, or disable the Maps and Places APIs if the project is dedicated to this app. Review **Billing → Credits** for balances and expiry and **Billing → Reports** for charges.
