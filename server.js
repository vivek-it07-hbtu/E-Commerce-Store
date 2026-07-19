const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { readDB, writeDB } = require('./db');
const { recommendForProduct, smartSearch, chatbotFallback, forecastDemand } = require('./ai');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'codealpha_ecommerce_secret_key';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Auth middleware ----------
function authRequired(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token provided' });
  const token = header.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function adminRequired(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access only' });
  next();
}

// ---------- Auth routes ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' });

  const db = readDB();
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Email already registered' });
  }
  const hashed = bcrypt.hashSync(password, 10);
  const user = { id: Date.now(), name, email, password: hashed, role: 'customer' };
  db.users.push(user);
  writeDB(db);

  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role || 'customer' }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role || 'customer' } });
});

// ---------- Product routes ----------
app.get('/api/products', (req, res) => {
  const db = readDB();
  const { category, search } = req.query;
  let products = db.products;

  if (search) {
    products = smartSearch(search, products); // AI-powered natural language search
  } else if (category && category !== 'All') {
    products = products.filter(p => p.category === category);
  }
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const db = readDB();
  const product = db.products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// AI-powered "you might also like" recommendations
app.get('/api/products/:id/recommendations', (req, res) => {
  const db = readDB();
  const product = db.products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  const recs = recommendForProduct(product, db.products, db.orders);
  res.json(recs);
});

app.get('/api/categories', (req, res) => {
  const db = readDB();
  const categories = ['All', ...new Set(db.products.map(p => p.category))];
  res.json(categories);
});

// ---------- Order routes ----------
app.post('/api/orders', authRequired, (req, res) => {
  const { items } = req.body; // [{productId, quantity}]
  if (!items || !items.length) return res.status(400).json({ error: 'Cart is empty' });

  const db = readDB();
  let total = 0;
  const orderItems = items.map(item => {
    const product = db.products.find(p => p.id === item.productId);
    if (!product) throw new Error('Product not found');
    total += product.price * item.quantity;
    return { productId: product.id, name: product.name, price: product.price, quantity: item.quantity };
  });

  const order = {
    id: Date.now(),
    userId: req.user.id,
    items: orderItems,
    total,
    status: 'Processing',
    createdAt: new Date().toISOString()
  };
  db.orders.push(order);
  writeDB(db);
  res.json(order);
});

app.get('/api/orders/my', authRequired, (req, res) => {
  const db = readDB();
  const myOrders = db.orders.filter(o => o.userId === req.user.id).sort((a, b) => b.id - a.id);
  res.json(myOrders);
});

// ---------- AI Chatbot ----------
// If ANTHROPIC_API_KEY is set in the environment, this calls the real
// Claude API grounded in the live product catalog for genuinely intelligent
// answers. Without a key, it falls back to a rule-based responder so the
// chatbot still works out of the box with zero configuration.
app.post('/api/chatbot', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });
  const db = readDB();

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const catalogSummary = db.products.map(p => `${p.name} (${p.category}) - ₹${p.price}`).join('; ');
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 300,
          system: `You are a friendly shopping assistant for Ecommerce Store, an e-commerce site. Only recommend products from this catalog: ${catalogSummary}. Answer shipping/returns/payment questions helpfully. Keep replies short and conversational.`,
          messages: [{ role: 'user', content: message }]
        })
      });
      const data = await response.json();
      const text = data.content?.map(c => c.text || '').join('\n') || chatbotFallback(message, db.products);
      return res.json({ reply: text, poweredBy: 'claude-api' });
    } catch (err) {
      return res.json({ reply: chatbotFallback(message, db.products), poweredBy: 'fallback' });
    }
  }

  res.json({ reply: chatbotFallback(message, db.products), poweredBy: 'fallback' });
});

// ---------- Admin AI Dashboard: demand forecast + price suggestions ----------
app.get('/api/admin/dashboard', authRequired, adminRequired, (req, res) => {
  const db = readDB();
  const forecast = forecastDemand(db.products, db.orders);
  const totalRevenue = db.orders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = db.orders.length;
  const totalUsers = db.users.filter(u => u.role !== 'admin').length;
  res.json({ forecast, totalRevenue, totalOrders, totalUsers });
});

app.listen(PORT, () => {
  console.log(`✅ Ecommerce Store running at http://localhost:${PORT}`);
});
