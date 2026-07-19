// --- Lightweight "AI" Recommendation Engine ---
// This uses content-based filtering (category similarity) + collaborative
// signals (what other users who bought this also bought). It's a genuine,
// explainable recommendation algorithm - the same core idea used by real
// e-commerce recommendation systems, just without a heavy ML library.
// Later you can swap this out for a call to OpenAI/Claude API or a trained
// ML model (e.g. using TensorFlow.js) without changing the API contract.

function recommendForProduct(product, allProducts, orders, limit = 4) {
  if (!product) return [];

  // 1. Content-based score: same category = strong match
  const scored = allProducts
    .filter(p => p.id !== product.id)
    .map(p => {
      let score = 0;
      if (p.category === product.category) score += 5;
      // price proximity boosts score slightly (closer price = more relevant)
      const priceDiff = Math.abs(p.price - product.price);
      score += Math.max(0, 3 - priceDiff / 500);
      return { ...p, score };
    });

  // 2. Collaborative signal: boost products frequently bought alongside this one
  const coBoughtCounts = {};
  orders.forEach(order => {
    const productIds = order.items.map(i => i.productId);
    if (productIds.includes(product.id)) {
      productIds.forEach(pid => {
        if (pid !== product.id) {
          coBoughtCounts[pid] = (coBoughtCounts[pid] || 0) + 1;
        }
      });
    }
  });

  scored.forEach(p => {
    if (coBoughtCounts[p.id]) {
      p.score += coBoughtCounts[p.id] * 4; // co-purchase is a strong signal
    }
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// Very simple "smart search" - understands loose natural language queries
// like "cheap running shoes" or "kitchen items under 1000".
function smartSearch(query, allProducts) {
  const q = query.toLowerCase();
  const priceMatch = q.match(/under\s?(\d+)/) || q.match(/below\s?(\d+)/);
  const maxPrice = priceMatch ? parseInt(priceMatch[1], 10) : null;
  const wantsCheap = /cheap|budget|affordable|sasta/.test(q);

  const keywords = q
    .replace(/under\s?\d+|below\s?\d+|cheap|budget|affordable|sasta/g, '')
    .split(/\s+/)
    .filter(Boolean);

  let results = allProducts.filter(p => {
    const haystack = `${p.name} ${p.category} ${p.description}`.toLowerCase();
    const matchesKeyword = keywords.length === 0 || keywords.some(k => haystack.includes(k));
    const withinPrice = maxPrice ? p.price <= maxPrice : true;
    return matchesKeyword && withinPrice;
  });

  if (wantsCheap) {
    results = results.sort((a, b) => a.price - b.price);
  }

  return results;
}

// ---------- AI Chatbot (rule-based fallback) ----------
// Used automatically when no ANTHROPIC_API_KEY is configured on the server
// (see server.js). It answers store FAQs and searches the live product
// catalog so answers are always grounded in real data, never invented.
const FAQS = [
  { keys: ['ship', 'delivery', 'deliver'], answer: 'We deliver across India in 3-5 business days. Orders above ₹999 get free shipping!' },
  { keys: ['return', 'refund', 'exchange'], answer: 'Easy 7-day returns on all products. Just go to My Orders and request a return.' },
  { keys: ['payment', 'pay', 'cod', 'cash on delivery'], answer: 'We accept UPI, cards, net banking, and Cash on Delivery (COD) on most items.' },
  { keys: ['track', 'where is my order', 'order status'], answer: 'You can check your order status anytime on the "My Orders" page after logging in.' },
  { keys: ['discount', 'offer', 'coupon', 'sale'], answer: 'Check the homepage banner for ongoing offers! We regularly add new deals across categories.' }
];

function chatbotFallback(message, products) {
  const q = message.toLowerCase();

  for (const faq of FAQS) {
    if (faq.keys.some(k => q.includes(k))) return faq.answer;
  }

  // Try to find matching products for a shopping-style question
  const matches = smartSearch(message, products).slice(0, 3);
  if (matches.length) {
    const list = matches.map(p => `${p.name} (₹${p.price})`).join(', ');
    return `Here's what I found for you: ${list}. Want me to tell you more about any of these?`;
  }

  return "I couldn't find a specific match for that, but feel free to browse our categories, or ask me about shipping, returns, or payment options!";
}

// ---------- AI Demand Forecast & Price Suggestion (for admin dashboard) ----------
// Uses a simple, explainable heuristic: recent order velocity (last 7 days
// vs previous 7 days) projects next week's demand, and demand relative to
// remaining stock drives a price-adjustment suggestion. This mirrors the
// logic real dynamic-pricing systems use, just without a trained ML model.
function forecastDemand(products, orders) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  return products.map(p => {
    let last7 = 0, prev7 = 0;
    orders.forEach(o => {
      const age = now - new Date(o.createdAt).getTime();
      o.items.forEach(item => {
        if (item.productId !== p.id) return;
        if (age <= 7 * day) last7 += item.quantity;
        else if (age <= 14 * day) prev7 += item.quantity;
      });
    });

    const trend = prev7 === 0 ? (last7 > 0 ? 1 : 0) : (last7 - prev7) / prev7;
    const forecastNext7 = Math.max(0, Math.round(last7 * (1 + Math.min(Math.max(trend, -0.5), 1))));

    // Demand vs stock ratio drives the price suggestion
    const demandRatio = p.stock > 0 ? forecastNext7 / p.stock : forecastNext7;
    let suggestion = 'Hold price';
    let suggestedChangePct = 0;
    if (demandRatio > 0.6) { suggestion = 'Increase price'; suggestedChangePct = 8; }
    else if (demandRatio > 0.35) { suggestion = 'Increase price'; suggestedChangePct = 4; }
    else if (demandRatio < 0.08 && last7 === 0 && prev7 === 0) { suggestion = 'Consider discount'; suggestedChangePct = -10; }
    else if (demandRatio < 0.15) { suggestion = 'Consider discount'; suggestedChangePct = -5; }

    const suggestedPrice = Math.round(p.price * (1 + suggestedChangePct / 100));

    return {
      id: p.id, name: p.name, category: p.category, price: p.price, stock: p.stock,
      last7DaysSold: last7, previous7DaysSold: prev7, forecastNext7Days: forecastNext7,
      trendPct: Math.round(trend * 100), suggestion, suggestedChangePct, suggestedPrice
    };
  }).sort((a, b) => b.forecastNext7Days - a.forecastNext7Days);
}

module.exports = { recommendForProduct, smartSearch, chatbotFallback, forecastDemand };
