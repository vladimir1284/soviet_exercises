# SovietFit 💪

A progressive exercise tracking app built with SvelteKit and deployed on Cloudflare Pages.

## Features

- 🏋️ **Multi-exercise tracking** - Track any exercise type with custom icons and colors
- 📊 **Automatic progression** - 50% of max reps per set, recalibrate every 2 weeks
- 📱 **Mobile-first PWA** - Install on any device, works offline
- 🌍 **Multi-language** - Spanish and English support
- 🎨 **Dark/Light themes** - System preference or manual selection
- 📈 **Weekly evaluations** - Green/Orange/Red status based on completion

## Tech Stack

- **Frontend**: SvelteKit 2 + TypeScript
- **Styling**: Tailwind CSS
- **Database**: Cloudflare D1 (SQLite)
- **Auth**: Clerk
- **Hosting**: Cloudflare Pages
- **i18n**: svelte-i18n

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm
- Cloudflare account
- Clerk account

### Installation

1. **Clone and install dependencies**

   ```bash
   git clone <repo>
   cd sovietfit
   npm install
   ```

2. **Set up Clerk**
   - Create a Clerk application at https://dashboard.clerk.com
   - Enable Email and Google OAuth providers
   - Copy your publishable key

3. **Set up Cloudflare D1**

   ```bash
   # Login to Cloudflare
   npx wrangler login

   # Create the database
   npx wrangler d1 create flexfit-db

   # Copy the database_id to wrangler.toml
   ```

4. **Configure environment**

   ```bash
   # Create .env file
   echo "VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key" > .env
   ```

5. **Run database migrations**

   ```bash
   # Local development
   npm run db:migrate:local

   # Production
   npm run db:migrate
   ```

6. **Update wrangler.toml**

   ```toml
   [[d1_databases]]
   binding = "DB"
   database_name = "flexfit-db"
   database_id = "YOUR_DATABASE_ID_HERE"

   [vars]
   PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_YOUR_KEY"
   ```

### Development

```bash
npm run dev
```

### Deployment

```bash
npm run deploy
```

## Demo Sessions

The auth screen has a **Try the demo** button. It calls `POST /api/demo`, which creates a throwaway
user (`clerk_id` prefixed with `demo_`) seeded with three exercises, four weeks of training history,
and a partially completed session for the current day. The visitor lands in `/app` with no sign-up.

- Each visitor gets their own demo user, so concurrent reviewers never overwrite each other's data.
- Demo sessions bypass Clerk entirely: the client keeps `isDemo` in `localStorage` and the app layout
  uses the stored user instead of a Clerk session. Signing out clears it.
- Seed content lives in `src/lib/db/demoSeed.ts`.

Demo accounts accumulate, so `.github/workflows/purge-demo.yml` runs the purge every day at 04:15 UTC
(and on demand via *Run workflow*). To run it by hand:

```bash
npm run db:purge-demo        # remote, deletes demo users older than 7 days
npm run db:purge-demo:local  # same, against the local D1
```

### Bot protection

`POST /api/demo` is anonymous and writes rows, so it is gated behind Cloudflare Turnstile. The widget
renders with `execution: "execute"`, meaning it stays invisible until the visitor presses the demo
button, then runs the challenge and sends the token with the request. The endpoint validates it with
`siteverify` before creating anything.

Setup:

1. Create a Managed widget in the Cloudflare dashboard (Turnstile → Add widget) with the hostnames
   `sovietfit.ladetec.com`, `localhost` and `127.0.0.1`.
2. Put the **site key** in `wrangler.toml` as `PUBLIC_TURNSTILE_SITE_KEY` (it is public).
3. Store the **secret** outside the repo: `npx wrangler pages secret put TURNSTILE_SECRET`.

Without `TURNSTILE_SECRET` bound, the endpoint returns `503` in production — it fails closed rather
than running unprotected. In `vite dev` the check is skipped so the demo works offline from Cloudflare.
For `wrangler pages dev`, put the secret in `.dev.vars` (gitignored):

```
TURNSTILE_SECRET=1x0000000000000000000000000000000AA
```

That value is Cloudflare's "always passes" test secret; pair it with the test site key
`1x00000000000000000000AA` for local work.

## Google Play Store Review Access

For publishing to Google Play Console, embedded WebViews disable Google OAuth, and email OTP links require an external inbox. We support **Email + Password** authentication for reviewers.

See [PLAY_STORE_REVIEW.md](./PLAY_STORE_REVIEW.md) for full instructions on setting up a reviewer test account in Clerk and configuring App Access credentials in Google Play Console. Reviewers can also skip credentials entirely with the demo button described above.

## Project Structure

```
sovietfit/
├── src/
│   ├── lib/
│   │   ├── components/    # Reusable UI components
│   │   ├── db/            # Database queries and types
│   │   ├── i18n/          # Translations
│   │   ├── stores/        # Svelte stores
│   │   └── utils/         # Utility functions
│   ├── routes/
│   │   ├── api/           # API endpoints (includes /api/demo)
│   │   ├── app/           # Authenticated app routes
│   │   └── +page.svelte   # Landing/auth page
│   └── app.html           # HTML template
├── static/
│   ├── icons/             # PWA icons
│   ├── manifest.json      # PWA manifest
│   └── sw.js              # Service worker
├── schema.sql             # Database schema
├── scripts/               # Maintenance SQL (demo account purge)
├── wrangler.toml          # Cloudflare config
└── package.json
```

## Database Schema

- **users** - User profiles (linked to Clerk)
- **exercises** - Exercise definitions per user
- **cycles** - Training cycles with max reps and duration
- **sets** - Individual set logs with timestamps
- **user_settings** - User preferences

## Training Logic

1. **Initial calibration**: Do exercise to failure, record max reps
2. **Set calculation**: 50% of max = reps per set
3. **Daily goal**: 10 sets (configurable)
4. **Weekly evaluation**:
   - 🟢 Green: Completed target days
   - 🟠 Orange: Missed 1 day
   - 🔴 Red: Missed 2+ days
5. **Recalibration**: Every 2 weeks, test new max

## Generate PWA Icons

Use a tool like [Real Favicon Generator](https://realfavicongenerator.net/) or:

```bash
# Using ImageMagick from the SVG
convert -background none static/icons/icon.svg -resize 72x72 static/icons/icon-72.png
convert -background none static/icons/icon.svg -resize 96x96 static/icons/icon-96.png
convert -background none static/icons/icon.svg -resize 128x128 static/icons/icon-128.png
convert -background none static/icons/icon.svg -resize 144x144 static/icons/icon-144.png
convert -background none static/icons/icon.svg -resize 152x152 static/icons/icon-152.png
convert -background none static/icons/icon.svg -resize 192x192 static/icons/icon-192.png
convert -background none static/icons/icon.svg -resize 384x384 static/icons/icon-384.png
convert -background none static/icons/icon.svg -resize 512x512 static/icons/icon-512.png
```

## License

MIT
