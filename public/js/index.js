let currentCategory = 'All';

async function loadTicker() {
  const products = await apiFetch('/products');
  const track = document.getElementById('ticker-track');
  const picks = products.slice(0, 8);
  const html = picks.map((p, i) => {
    const up = (p.id + p.price) % 2 === 0;
    return `<span><a href="/product.html?id=${p.id}"><b>${p.name}</b> ₹${p.price} ${up ? '▲' : '▼'}</a></span>`;
  }).join('');
  track.innerHTML = html + html; // duplicate for seamless scroll loop
}
loadTicker();

async function loadCategories() {
  const categories = await apiFetch('/categories');
  const el = document.getElementById('categories');
  el.innerHTML = categories.map(c =>
    `<div class="chip ${c === currentCategory ? 'active' : ''}" data-cat="${c}">${c}</div>`
  ).join('');
  el.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      currentCategory = chip.dataset.cat;
      document.getElementById('search-input').value = '';
      loadProducts();
      loadCategories();
    });
  });
}

async function loadProducts(search = '') {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = '<p>Loading products...</p>';
  const query = search
    ? `?search=${encodeURIComponent(search)}`
    : `?category=${encodeURIComponent(currentCategory)}`;
  const products = await apiFetch(`/products${query}`);

  if (!products.length) {
    grid.innerHTML = '<div class="empty-state">No products matched. Try a different search.</div>';
    return;
  }

  grid.innerHTML = products.map(p => `
    <a class="card" href="/product.html?id=${p.id}">
      <img src="${p.image}" alt="${p.name}">
      <div class="card-body">
        <div class="card-cat">${p.category}</div>
        <div class="card-name">${p.name}</div>
        <div class="card-price">₹${p.price}</div>
      </div>
    </a>
  `).join('');
}

document.getElementById('search-btn').addEventListener('click', () => {
  const val = document.getElementById('search-input').value.trim();
  loadProducts(val);
});
document.getElementById('search-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('search-btn').click();
});

loadCategories();
loadProducts();
