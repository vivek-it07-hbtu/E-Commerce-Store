# 🛒 CodeAlpha Store — "Aaj Ka Bazaar — everyday essentials"

A full-stack e-commerce store built for the CodeAlpha Full Stack Development internship,
with a distinctive market-inspired visual design and four real AI features.

## Design
A daily-life marketplace identity — deep indigo signage, marigold price-tag
accents, a scrolling "Aaj Ka Bazaar" rates ticker, condensed poster-style
headings (Rajdhani), and monospace price tags (JetBrains Mono) that read
like a receipt. Product cards are styled like hand-written market tags.

## Features
- Product listing with categories, product detail pages
- Shopping cart (persisted in browser) and checkout / order processing
- User registration & login (JWT-based auth, passwords hashed with bcrypt)
- Order history page
- 🤖 **AI "You Might Also Like"** — recommends products using content-based
  filtering (same category, similar price) + collaborative filtering
  (frequently bought together, learned from real orders in the database)
- 🤖 **AI Smart Search** — understands natural phrases like
  `"cheap running shoes"` or `"kitchen items under 1000"`
- 🤖 **AI Shopping Chatbot** — floating chat widget on every page, answers
  product questions and FAQs (shipping/returns/payment). Works out of the
  box with a rule-based responder; if you set an `ANTHROPIC_API_KEY`
  environment variable, it automatically upgrades to real Claude API calls
  grounded in your live product catalog (see below).
- 🤖 **AI Admin Dashboard** — demand forecasting and price suggestions per
  product, based on real order velocity (last 7 vs. previous 7 days).
  Login as admin to view it (see credentials below).

## Tech Stack
- **Frontend:** HTML, CSS, Vanilla JavaScript (no framework/build step needed)
- **Backend:** Node.js + Express.js
- **Database:** Simple JSON file storage (`data.json`, auto-created on first
  run with sample products + 2 weeks of demo orders so the AI dashboard has
  data to analyze immediately — no MongoDB/PostgreSQL setup required)
- **Auth:** JWT + bcryptjs, with role-based access (`customer` / `admin`)

## Demo Logins
- **Admin:** `admin@codealpha.com` / `admin123` → unlocks `/admin.html`
- Or just register a new account as a regular customer.

## Enabling the Real AI Chatbot (optional)
By default the chatbot uses a smart rule-based responder — no setup needed.
To power it with the real Claude API instead:
```bash
export ANTHROPIC_API_KEY=your_key_here
npm start
```
The server automatically detects the key and switches the `/api/chatbot`
route to call `api.anthropic.com` with your live product catalog as
context. No code changes needed.

## How to Run

```bash
cd CodeAlpha_EcommerceStore
npm install
npm start
```

Then open **http://localhost:5000** in your browser.

The database file (`data.json`) is created automatically on first run with
12 sample products. Delete it anytime to reset to a fresh demo state.

## Project Structure
```
CodeAlpha_EcommerceStore/
├── server.js         # Express server + all API routes (incl. chatbot, admin)
├── db.js             # Simple JSON file database helper + seed data
├── ai.js             # Recommendations, smart search, chatbot, demand forecast
├── data.json          # Auto-generated database (products/users/orders)
└── public/            # Frontend (HTML/CSS/JS)
    ├── index.html      # Home: hero, bazaar ticker, product listing
    ├── product.html     # Product detail + AI recommendations
    ├── cart.html         # Shopping cart & checkout
    ├── login.html / register.html
    ├── orders.html        # Order history
    ├── admin.html          # AI demand forecast & pricing dashboard
    └── css/js/               # style.css has all design tokens; app.js has
                                 the chatbot widget shared across every page
```

## How to Make It Even Better (Next Steps)
1. **Swap JSON file storage for MongoDB** using Mongoose — the `db.js` file
   is intentionally isolated so you only need to change that one file.
2. **Replace the heuristic recommender/forecaster with real ML** — train a
   proper collaborative-filtering model (e.g. with `TensorFlow.js`) or send
   the catalog + order history to an LLM and ask it to rank/forecast.
3. **Extend the chatbot** to place orders directly in the conversation
   ("add 2 running shoes to my cart") using Claude's tool-use / function
   calling.
4. Add payment gateway integration (Razorpay/Stripe test mode).
5. Let admins edit stock/price directly from the dashboard (currently
   read-only suggestions).
6. Deploy to Render/Railway (backend) — it's already a single Node process,
   so deployment is straightforward. Remember to set `ANTHROPIC_API_KEY`
   as an environment variable there too if you want the real chatbot live.

## Submitting to CodeAlpha
1. Push this project to GitHub in a repo named `CodeAlpha_EcommerceStore`.
2. Record a short video walking through the features (cart, checkout, AI
   recommendations, AI search) and post it on LinkedIn tagging @CodeAlpha.
3. Submit via the CodeAlpha submission form shared in your WhatsApp group.
