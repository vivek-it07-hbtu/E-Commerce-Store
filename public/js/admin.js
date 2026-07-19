async function loadDashboard() {
  const content = document.getElementById('dashboard-content');
  const user = getUser();
  if (!user || user.role !== 'admin') {
    content.innerHTML = '<div class="empty-state">🔒 This page is for admins only. <a href="/login.html">Login as admin</a> to view AI insights (demo: admin@codealpha.com / admin123).</div>';
    return;
  }

  try {
    const data = await apiFetch('/admin/dashboard');
    const maxForecast = Math.max(...data.forecast.map(f => f.forecastNext7Days), 1);

    content.innerHTML = `
      <div class="stat-row">
        <div class="stat-box"><div class="val">₹${data.totalRevenue}</div><div class="lbl">Total Revenue</div></div>
        <div class="stat-box"><div class="val">${data.totalOrders}</div><div class="lbl">Total Orders</div></div>
        <div class="stat-box"><div class="val">${data.totalUsers}</div><div class="lbl">Registered Customers</div></div>
      </div>

      <table class="forecast-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Stock</th>
            <th>Last 7d Sold</th>
            <th>Trend</th>
            <th>🤖 Forecast (Next 7d)</th>
            <th>AI Price Suggestion</th>
          </tr>
        </thead>
        <tbody>
          ${data.forecast.map(f => `
            <tr>
              <td><strong>${f.name}</strong><br><span style="color:var(--muted); font-size:0.78rem;">${f.category}</span></td>
              <td>${f.stock}</td>
              <td>${f.last7DaysSold}</td>
              <td class="${f.trendPct >= 0 ? 'trend-pos' : 'trend-neg'}">${f.trendPct >= 0 ? '+' : ''}${f.trendPct}%</td>
              <td>
                <span class="mini-bar-wrap"><span class="mini-bar" style="width:${Math.round((f.forecastNext7Days / maxForecast) * 100)}%"></span></span>
                ${f.forecastNext7Days} units
              </td>
              <td>
                <span class="badge ${f.suggestion.includes('Increase') ? 'badge-up' : f.suggestion.includes('discount') ? 'badge-down' : 'badge-hold'}">${f.suggestion}</span>
                ${f.suggestedChangePct !== 0 ? `<div style="font-family:var(--font-mono); font-size:0.78rem; margin-top:4px;">₹${f.price} → ₹${f.suggestedPrice}</div>` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    content.innerHTML = `<p class="error-msg">${err.message}</p>`;
  }
}

loadDashboard();
