# Family Health Dashboard

A private dashboard for tracking health markers, medicines, and diet for two
people (Mom and Dad), built with Next.js, Prisma/SQLite, and Recharts.

## Features

- **Overview**: today's medicine checklist, latest readings (BP, blood sugar,
  weight, SpO2) with trend deltas, BMI, and quick-log shortcuts.
- **Health Markers**: log and chart readings for 14+ markers (blood pressure,
  blood sugar, HbA1c, weight, heart rate, SpO2, peak flow, breathlessness,
  sleep, pain level, hydration, mood/energy, and more) over 7/30/90 days or
  all time.
- **Medicines**: manage medicines and dosage schedules, with a 7-day
  adherence grid.
- **Diet**: log meals per day, flag high-protein meals, and see a weekly
  protein-tracking chart, plus a reference table of protein content for
  common Indian foods.
- **Settings**: edit each person's profile (height, target weight, DOB,
  WhatsApp number) and manage the marker catalog.
- **WhatsApp integration (optional)**: a ready-to-activate module that lets
  Mom and Dad log entries via WhatsApp text/voice messages (parsed by Claude)
  and receive medicine/diet reminders. See [SETUP.md](./SETUP.md) to turn
  this on - the dashboard works fully without it.

## Getting started

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Tech stack

Next.js (App Router, TypeScript), Tailwind CSS, Prisma + SQLite (portable to
Postgres for production), Recharts, zod, date-fns, and the Anthropic SDK for
WhatsApp message parsing.

## WhatsApp setup

See [SETUP.md](./SETUP.md) for connecting WhatsApp Cloud API, message
templates, AI parsing, voice transcription, and the reminder cron job.
