// ---------- Shared helpers used across all pages ----------
const API = '/api';

function getToken() { return localStorage.getItem('token'); }
function getUser() { return JSON.parse(localStorage.getItem('user') || 'null'); }
function setSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function getCart() { return JSON.parse(localStorage.getItem('cart') || '[]'); }
function saveCart(cart) { localStorage.setItem('cart', JSON.stringify(cart)); }
function cartCount() { return getCart().reduce((sum, i) => sum + i.quantity, 0); }

function addToCart(productId, quantity = 1) {
  const cart = getCart();
  const existing = cart.find(i => i.productId === productId);
  if (existing) existing.quantity += quantity;
  else cart.push({ productId, quantity });
  saveCart(cart);
  renderNavCartBadge();
}

async function apiFetch(path, options = {}) {
  const headers = options.headers || {};
  headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

function renderNavCartBadge() {
  const badge = document.getElementById('cart-count');
  if (badge) badge.textContent = cartCount();
}

function renderNavAuth() {
  const slot = document.getElementById('nav-auth-slot');
  if (!slot) return;
  
  // Force flex layout directly to bypass any CSS caching issues
  slot.style.display = 'flex';
  slot.style.alignItems = 'center';
  slot.style.gap = '28px';

  const user = getUser();
  if (user) {
    const adminLink = user.role === 'admin' ? `<a href="/admin.html" style="margin-right: 28px; display: inline-block;">📊 Admin</a>` : '';
    slot.innerHTML = `${adminLink}<a href="/orders.html" style="margin-right: 28px; display: inline-block;">My Orders</a><a href="#" id="logout-link" style="display: inline-block;">Logout (${user.name.split(' ')[0]})</a>`;
    document.getElementById('logout-link').addEventListener('click', (e) => {
      e.preventDefault();
      clearSession();
      window.location.href = '/index.html';
    });
  } else {
    slot.innerHTML = `<a href="/login.html" style="margin-right: 28px; display: inline-block;">Login</a><a href="/register.html" style="display: inline-block;">Register</a>`;
  }
}

// ---------- AI Chatbot Widget (injected on every page) ----------
function injectChatbotWidget() {
  if (document.getElementById('ai-chat-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'ai-chat-btn';
  btn.title = 'Chat with our AI shopping assistant';
  btn.textContent = '💬';
  document.body.appendChild(btn);

  const panel = document.createElement('div');
  panel.id = 'ai-chat-panel';
  panel.innerHTML = `
    <div class="chat-header">
      <div>AI Shopping Assistant<span class="sub">Ask about products, shipping, returns</span></div>
      <span class="chat-close" id="chat-close">&times;</span>
    </div>
    <div class="chat-body" id="chat-body">
      <div class="chat-msg bot">Hi! 👋 I can help you find products or answer questions about shipping, returns, and payments. What are you looking for?</div>
    </div>
    <div class="chat-input-row">
      <input type="text" id="chat-input" placeholder="Type a message...">
      <button id="chat-send">Send</button>
    </div>
  `;
  document.body.appendChild(panel);

  btn.addEventListener('click', () => panel.classList.toggle('open'));
  document.getElementById('chat-close').addEventListener('click', () => panel.classList.remove('open'));

  async function sendChat() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    const body = document.getElementById('chat-body');
    body.innerHTML += `<div class="chat-msg user">${text}</div>`;
    input.value = '';
    body.scrollTop = body.scrollHeight;

    body.innerHTML += `<div class="chat-msg bot" id="typing-indicator">Typing...</div>`;
    body.scrollTop = body.scrollHeight;

    try {
      const res = await fetch(API + '/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      document.getElementById('typing-indicator').remove();
      body.innerHTML += `<div class="chat-msg bot">${data.reply}</div>`;
    } catch {
      document.getElementById('typing-indicator').remove();
      body.innerHTML += `<div class="chat-msg bot">Sorry, something went wrong. Please try again.</div>`;
    }
    body.scrollTop = body.scrollHeight;
  }

  document.getElementById('chat-send').addEventListener('click', sendChat);
  document.getElementById('chat-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
}

document.addEventListener('DOMContentLoaded', () => {
  renderNavCartBadge();
  renderNavAuth();
  injectChatbotWidget();

  // Highlight active nav link
  const path = window.location.pathname;
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '/' && href === '/index.html')) {
      a.classList.add('active-nav');
    }
  });
});
