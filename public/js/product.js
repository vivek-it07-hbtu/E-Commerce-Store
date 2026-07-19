const params = new URLSearchParams(window.location.search);
const productId = parseInt(params.get('id'));

async function loadProduct() {
  const product = await apiFetch(`/products/${productId}`);
  document.title = `${product.name} - CodeAlpha Store`;
  document.getElementById('product-detail').innerHTML = `
    <img src="${product.image}" alt="${product.name}">
    <div>
      <div class="card-cat">${product.category}</div>
      <h1>${product.name}</h1>
      <p>${product.description}</p>
      <div class="price">₹${product.price}</div>
      <div class="qty-row">
        <label>Qty:</label>
        <input type="number" id="qty" value="1" min="1" max="${product.stock}">
        <span>${product.stock} in stock</span>
      </div>
      <button class="btn btn-accent" id="add-cart-btn">Add to Cart</button>
    </div>
  `;
  document.getElementById('add-cart-btn').addEventListener('click', () => {
    const qty = parseInt(document.getElementById('qty').value) || 1;
    addToCart(product.id, qty);
    document.getElementById('add-cart-btn').textContent = 'Added ✓';
    setTimeout(() => { document.getElementById('add-cart-btn').textContent = 'Add to Cart'; }, 1200);
  });

  loadRecommendations();
}

async function loadRecommendations() {
  const recs = await apiFetch(`/products/${productId}/recommendations`);
  const el = document.getElementById('recommendations');
  if (!recs.length) {
    el.innerHTML = '<p style="color:var(--muted)">No recommendations yet.</p>';
    return;
  }
  el.innerHTML = recs.map(p => `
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

loadProduct();
