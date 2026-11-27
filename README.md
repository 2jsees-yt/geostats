# GeoStats — GeoGuessr creator analytics

A responsive React + Vite starter for tracking every GeoGuessr round in a YouTuber's videos.

## Included
- Overview dashboard with derived totals and accuracy
- Video library and individual video round tables
- Country leaderboard and country breakdown
- Statistics charts
- Admin panel to add/delete videos and rounds
- Local browser persistence (localStorage) out of the box
- Optional Supabase client and SQL schema
- Clearly marked demo data; replace it with verified results

## Run locally
1. Install Node.js (LTS).
2. In this folder run:
   ```bash
   npm install
   npm run dev
   ```
3. Open the local URL printed by Vite.

## Supabase setup (optional)
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env`.
4. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Restart the dev server.

The UI currently uses local browser storage as its active data source so you can test it immediately. `src/supabase.js` contains the Supabase client setup point. Before switching the app to cloud sync, implement authenticated admin write policies. Do not expose a service-role key in the browser.

## Data model
- `videos`: YouTube metadata
- `rounds`: one record per round, including actual and guessed country
- `countries`: ISO-style country code, display name and flag

Accuracy is calculated from rounds where actual and guessed country are both present. A round counts as correct when those country codes match. Unique countries counts distinct actual countries seen in the tracked rounds.

## YouTube API
The schema includes `youtube_id`, `thumbnail_url`, `youtube_url` and `published_at` to support a future YouTube Data API import. The YouTube API does not provide GeoGuessr round outcomes; those still need to be entered or extracted from video footage.

## Notes
- Demo records are fictional examples and are labeled as demo data in the UI.
- The country list is a practical starter list, not a complete ISO country database.
- For a public production site, add authentication for admin actions, validate input, and configure restrictive Supabase RLS policies.
