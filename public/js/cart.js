async function renderCart() {
  const cart = getCart();
  const container = document.getElementById('cart-items');
  const summary = document.getElementById('cart-summary');

  if (!cart.length) {
    container.innerHTML = '<div class="empty-state">Your cart is empty. <br><a class="btn" style="margin-top:14px;" href="/index.html">Continue Shopping</a></div>';
    summary.style.display = 'none';
    return;
  }

  const products = await Promise.all(cart.map(i => apiFetch(`/products/${i.productId}`)));
  let total = 0;

  container.innerHTML = cart.map((item, idx) => {
    const p = products[idx];
    const lineTotal = p.price * item.quantity;
    total += lineTotal;
    return `
      <div class="cart-item">
        <img src="${p.image}" alt="${p.name}">
        <div class="cart-item-info">
          <div class="card-name">${p.name}</div>
          <div style="color:var(--muted); font-size:0.9rem;">₹${p.price} × 
            <input type="number" min="1" value="${item.quantity}" style="width:50px;" data-idx="${idx}" class="qty-input">
          </div>
        </div>
        <div class="card-price">₹${lineTotal}</div>
        <button class="btn btn-outline btn-sm remove-btn" data-idx="${idx}">Remove</button>
      </div>
    `;
  }).join('');

  document.getElementById('cart-total').textContent = `₹${total}`;
  summary.style.display = 'block';

  container.querySelectorAll('.qty-input').forEach(input => {
    input.addEventListener('change', () => {
      const cart = getCart();
      cart[input.dataset.idx].quantity = Math.max(1, parseInt(input.value) || 1);
      saveCart(cart);
      renderCart();
      renderNavCartBadge();
    });
  });

  container.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cart = getCart();
      cart.splice(btn.dataset.idx, 1);
      saveCart(cart);
      renderCart();
      renderNavCartBadge();
    });
  });
}

document.getElementById('checkout-btn').addEventListener('click', async () => {
  const msg = document.getElementById('checkout-msg');
  if (!getUser()) {
    msg.innerHTML = '<p class="error-msg">Please <a href="/login.html">login</a> to checkout.</p>';
    return;
  }
  const cart = getCart();
  try {
    await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({ items: cart })
    });
    saveCart([]);
    renderNavCartBadge();
    msg.innerHTML = '<p class="success-msg">✅ Order placed successfully! Redirecting...</p>';
    setTimeout(() => window.location.href = '/orders.html', 1200);
  } catch (err) {
    msg.innerHTML = `<p class="error-msg">${err.message}</p>`;
  }
});

renderCart();
