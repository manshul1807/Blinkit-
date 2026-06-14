# Family Grocery Assistant

A small, personal tool to help manage recurring grocery orders for family
members in India while you're abroad. **You** place the order and pay - this
app's job is just to help decide *what* to buy.

## What this is (Phase 1)

A web dashboard where you:

1. Keep a **draft shopping list** - add items manually (with quantity and
   optionally a price).
2. Tick items off / adjust quantities / remove things.
3. Click **"Mark as Ordered"** once you've actually placed the order on
   Blinkit. This:
   - records what was ordered in history,
   - learns each item's **reorder cadence** (how many days typically pass
     between orders), and
   - starts a fresh draft list.
4. On future visits, items that are "due" again (based on learned cadence)
   are automatically added to the draft list as **predicted** suggestions,
   alongside anything you add as **requested**.

Cadence starts completely empty - nothing is predicted until an item has
been ordered at least **twice**, so the system learns purely from your own
usage.

## WhatsApp integration (Phase 2)

`POST /webhooks/whatsapp` accepts Twilio's WhatsApp inbound webhook
(`From`, `Body`, `ProfileName` form fields). Each message is:

1. logged to the `incoming_messages` table for audit/debugging,
2. run through a small built-in **naive parser** (`app/services/parser.py`)
   that splits on commas/"and"/"aur", strips filler words ("mummy ko",
   "chahiye", "bhi", ...), extracts a quantity (digit or Hindi number word
   like "do"/"teen"), and matches what's left against known item aliases -
   e.g. *"Mummy ko doodh aur bread chahiye, atta bhi kam hai"* becomes Milk
   (1L), Bread (1 pack), Atta (5kg, its default, since "kam hai" = running
   low),
3. merged into the draft list as **requested** items (anything not
   recognised becomes a new catalog item flagged `needs_review`, visible on
   `/catalog`),
4. replied to via WhatsApp with the consolidated list (Twilio REST API).

### Setting it up

Twilio isn't required for local dev - without it, replies are written to
the server log instead of sent. To enable real WhatsApp replies via the
[Twilio WhatsApp sandbox](https://www.twilio.com/docs/whatsapp/sandbox), set
in `.env`:

```bash
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_NUMBER=+14155238886   # your Twilio sandbox number
WHATSAPP_SENDER_LABELS=+919876543210:mom,+919812345678:dad
```

Then point Twilio's sandbox "When a message comes in" webhook (via ngrok or
similar, since this needs a public URL) at
`https://<your-host>/webhooks/whatsapp`.

**Not in this version (planned next):**
- Fuzzy matching (rapidfuzz) for Hinglish spelling variants the naive parser
  misses, plus an optional LLM fallback for anything still unmatched.
- Live Blinkit price/availability lookups.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# edit .env: set DASHBOARD_SECRET and DASHBOARD_PASSPHRASE to something only you know

alembic upgrade head        # create the database
python -m scripts.seed_catalog   # seed ~20 common household items
```

Run the app:

```bash
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000, log in with `DASHBOARD_PASSPHRASE`, and:

- **Draft List** (`/`) - your current shopping list.
- **Catalog** (`/catalog`) - manage items, categories, units, default
  quantities, and (optionally) manually set a cadence.
- **History** (`/history`) - past completed orders.

## Running tests

```bash
pytest
```

Tests use an in-memory SQLite database and don't touch `data/grocery.db` or
require any external services/credentials.

## Notes

- `data/grocery.db` is the local SQLite database (gitignored).
- Database schema changes are managed with Alembic
  (`alembic/versions/`). After pulling schema changes, run
  `alembic upgrade head`.
