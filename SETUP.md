# Setup Guide

This app is a private health dashboard with an optional WhatsApp integration
(log readings/medicines/meals by sending a WhatsApp message or voice note,
and receive medicine/diet reminders on WhatsApp). The dashboard works fully
on its own - WhatsApp is opt-in and only activates once you add the
credentials described below.

## 1. Local quickstart

```bash
npm install
cp .env.example .env        # defaults already point at a local SQLite file
npx prisma migrate dev       # creates prisma/dev.db and applies the schema
npx prisma db seed           # seeds Mom & Dad, marker types, medicines, sample data
npm run dev
```

Open http://localhost:3000. The dashboard, charts, medicine adherence,
and diet logging all work at this point with no further setup. The
`/api/whatsapp/webhook` and `/api/cron/reminders` routes work too, but
without credentials they just log what *would* happen to the console.

## 2. WhatsApp Cloud API access (Meta)

1. Go to https://developers.facebook.com/ and create a developer account
   (use a personal or dedicated account - this becomes the "admin" of the
   WhatsApp integration).
2. Create a new app -> type "Business" -> add the **WhatsApp** product.
3. Under WhatsApp > API Setup you'll see a **test phone number** and its
   **Phone Number ID** - copy the Phone Number ID into `WHATSAPP_PHONE_NUMBER_ID`.
4. Generate a token:
   - For quick testing, the temporary access token shown on the API Setup
     page works for ~24 hours.
   - For anything longer-lived, go to Business Settings > Users > System
     Users, create a system user, assign it to the app with
     `whatsapp_business_messaging` + `whatsapp_business_management`
     permissions, and generate a permanent token. Put it in
     `WHATSAPP_ACCESS_TOKEN`.
5. Under API Setup > "To" / recipient list, add your parents' WhatsApp
   numbers (in international format, e.g. `+91XXXXXXXXXX`) as **verified
   test recipients**. The free tier allows up to 5 verified numbers - plenty
   for two parents.
6. Note the **WhatsApp Business Account ID** (under Business Settings) and
   put it in `WHATSAPP_BUSINESS_ACCOUNT_ID`.
7. In the dashboard's Settings page, enter each parent's WhatsApp number
   (same format you verified above) so incoming messages can be matched to
   the right person.

## 3. Register the webhook

The webhook needs a public HTTPS URL, so either deploy the app (see step 8)
or use a tunnel for local testing:

```bash
npx ngrok http 3000
```

1. Pick a `WHATSAPP_VERIFY_TOKEN` value yourself (any random string) and put
   it in `.env`.
2. In Meta for Developers > your app > WhatsApp > Configuration:
   - Callback URL: `https://<your-domain>/api/whatsapp/webhook`
   - Verify token: the same string as `WHATSAPP_VERIFY_TOKEN`
   - Click "Verify and save" - Meta sends a `GET` request that this app
     answers automatically.
   - Subscribe to the **messages** webhook field.

## 4. Create message templates for reminders

Reminders are sent as WhatsApp message templates (required to message a
user outside the 24h "customer service window"). In Meta Business Manager >
WhatsApp Manager > Message Templates, create and submit for approval:

- **`medicine_reminder`** (category: Utility), body with 3 placeholders, e.g.:
  > Hi {{1}}, it's time for your {{2}} ({{3}}). Reply here once you've taken it!
  - `{{1}}` = person's display name, `{{2}}` = "Medicine Name (dosage)",
    `{{3}}` = time of day (Morning/Afternoon/Evening/Night)

- **`diet_log_prompt`** (category: Utility), body with 1 placeholder, e.g.:
  > Hi {{1}}, what did you have for meals today? Just send a message or voice
  > note and I'll log it for you.
  - `{{1}}` = person's display name

Template approval is usually quick (minutes to a couple hours). Utility
templates sent within the 24h customer-service window are free; outside that
window they cost a small fraction of a cent per message - trivial for two
people's daily reminders.

## 5. AI parsing and voice transcription

- **Claude (required for WhatsApp message understanding)**: get an API key
  from https://console.anthropic.com and set `ANTHROPIC_API_KEY`. Without
  this, the webhook replies asking the sender to use the dashboard instead.
- **Voice notes (optional)**: set `TRANSCRIPTION_PROVIDER=openai` and
  `OPENAI_API_KEY` (from https://platform.openai.com) to transcribe voice
  notes via Whisper (~$0.006/minute). Without this, voice notes get a reply
  asking for text instead.

## 6. Schedule the reminder cron job

`/api/cron/reminders` checks for medicines due in the current time-of-day
slot (and an evening diet-logging prompt) and sends WhatsApp reminders. Call
it roughly once per hour, e.g.:

- **Vercel Cron** (if deployed on Vercel): add to `vercel.json`:
  ```json
  { "crons": [{ "path": "/api/cron/reminders", "schedule": "0 * * * *" }] }
  ```
  Vercel automatically sends `Authorization: Bearer $CRON_SECRET` if
  `CRON_SECRET` is set in your project's environment variables.
- **cron-job.org** or any external scheduler: hit
  `https://<your-domain>/api/cron/reminders` with header
  `Authorization: Bearer <CRON_SECRET>` (if you set one).

`CRON_SECRET` is optional but recommended once deployed, so randos can't
trigger your reminders.

## 7. Production database (Postgres)

SQLite files don't persist on serverless platforms. For production:

1. Create a free Postgres database (e.g. https://neon.tech or
   https://supabase.com).
2. In `prisma/schema.prisma`, change the datasource block:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. Set `DATABASE_URL` to the Postgres connection string in your deployment's
   environment variables.
4. Run `npx prisma migrate deploy` against the new database, then
   `npx prisma db seed` once to create the two profiles and marker catalog.

## 8. Deploy

Vercel is the easiest target for a Next.js app:

1. Push this repo to GitHub and import it in Vercel.
2. Add all variables from `.env.example` (with real values from steps 2-7)
   in Project Settings > Environment Variables.
3. Deploy, then re-run step 3 (webhook registration) with your production
   URL, and step 6 (cron) using `vercel.json`.

At any point you can skip the WhatsApp steps entirely - the dashboard at `/`
works standalone for manual logging.
