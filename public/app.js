function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(url) {
  const s = String(url || '').trim();
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return '#';
  }
  return '#';
}

const state = {
  offerings: [],
  brand: null,
  razorpayKeyId: null,
  filter: 'all',
  currency: 'INR',
  selected: null,
  igUserId: null,
};

function formatPrice(item, currency = state.currency) {
  if (currency === 'USD' && Number(item.priceUsd) > 0) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(item.priceUsd);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(item.priceInr);
}

function initInstagramTracking() {
  const params = new URLSearchParams(window.location.search);
  const igFromUrl = params.get('ig');
  if (igFromUrl) {
    sessionStorage.setItem('hafillabs_ig_id', igFromUrl);
  }
  state.igUserId = igFromUrl || sessionStorage.getItem('hafillabs_ig_id') || null;
  if (state.igUserId) {
    document.getElementById('igBanner')?.classList.add('visible');
  }
}

function renderFilters() {
  const filterBar = document.getElementById('filterBar');
  if (!filterBar) return;

  const categories = Array.from(new Set(state.offerings.map((o) => o.category)));
  if (categories.length <= 1) {
    filterBar.innerHTML = '';
    return;
  }

  const labels = {
    all: 'All Offerings',
    course: 'AI Courses',
    plugin: 'CAD / BIM Plugins',
    service: 'Studio Services',
  };

  filterBar.innerHTML = ['all', ...categories]
    .map(
      (cat) => `
      <button class="filter-btn ${state.filter === cat ? 'active' : ''}" data-filter="${cat}">
        ${labels[cat] || cat}
      </button>
    `
    )
    .join('');

  filterBar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter || 'all';
      renderFilters();
      renderCatalog();
    });
  });
}

function renderCatalog() {
  const grid = document.getElementById('catalogGrid');
  if (!grid) return;

  const items =
    state.filter === 'all'
      ? state.offerings
      : state.offerings.filter((item) => item.category === state.filter);

  if (!items.length) {
    grid.classList.remove('single-item');
    grid.innerHTML = '<div class="offering-card">No offerings found in this category.</div>';
    return;
  }

  if (items.length === 1) {
    const item = items[0];
    grid.classList.add('single-item');
    grid.innerHTML = `
      <article class="offering-card featured-card" data-id="${escapeHtml(item.id)}">
        <div>
          <div class="card-meta">
            <span class="card-code">${escapeHtml(item.code)} · ${escapeHtml(item.badge || 'FLAGSHIP')}</span>
            <span class="card-category">${escapeHtml(item.categoryLabel)}</span>
          </div>
          <h3 class="card-title" style="font-size:34px;">${escapeHtml(item.title)}</h3>
          <p class="card-tagline" style="font-size:15px;">${escapeHtml(item.tagline)}</p>
          <ul class="card-list">
            ${(item.deliverables || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>

        <div class="featured-aside">
          <div>
            <div class="featured-meta-grid">
              <div class="featured-meta-row">
                <span class="featured-meta-key">Format</span>
                <span class="featured-meta-val">${escapeHtml(item.format)}</span>
              </div>
              <div class="featured-meta-row">
                <span class="featured-meta-key">Structure</span>
                <span class="featured-meta-val">${escapeHtml(item.duration)}</span>
              </div>
              ${Object.entries(item.specs || {})
                .map(
                  ([k, v]) => `
                  <div class="featured-meta-row">
                    <span class="featured-meta-key">${escapeHtml(k)}</span>
                    <span class="featured-meta-val">${escapeHtml(v)}</span>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="card-footer">
            <div class="price-row">
              <span class="price-amount" style="font-size:38px;">${escapeHtml(formatPrice(item))}</span>
              <span class="price-billing">${escapeHtml(item.billingLabel)}</span>
            </div>
            <div class="card-actions">
              <button type="button" class="btn-sm js-open-modal" data-id="${escapeHtml(item.id)}" data-focus="specs">
                Curriculum Details
              </button>
              <button type="button" class="btn-sm btn-sm-primary js-open-modal" data-id="${escapeHtml(item.id)}" data-focus="pay">
                Enroll &amp; Watch Now
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  } else {
    grid.classList.remove('single-item');
    grid.innerHTML = items
      .map(
        (item) => `
        <article class="offering-card" data-id="${escapeHtml(item.id)}">
          <div>
            <div class="card-meta">
              <span class="card-code">${escapeHtml(item.code)}</span>
              <span class="card-category">${escapeHtml(item.categoryLabel)}</span>
            </div>
            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            <p class="card-tagline">${escapeHtml(item.tagline)}</p>
            <ul class="card-list">
              ${item.deliverables
                .slice(0, 3)
                .map((line) => `<li>${escapeHtml(line)}</li>`)
                .join('')}
            </ul>
          </div>
          <div class="card-footer">
            <div class="price-row">
              <span class="price-amount">${escapeHtml(formatPrice(item))}</span>
              <span class="price-billing">${escapeHtml(item.billingLabel)}</span>
            </div>
            <div class="card-actions">
              <button type="button" class="btn-sm js-open-modal" data-id="${escapeHtml(item.id)}" data-focus="specs">
                Specifications
              </button>
              <button type="button" class="btn-sm btn-sm-primary js-open-modal" data-id="${escapeHtml(item.id)}" data-focus="pay">
                Enroll / Buy
              </button>
            </div>
          </div>
        </article>
      `
      )
      .join('');
  }

  grid.querySelectorAll('.js-open-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      const offering = state.offerings.find((o) => o.id === btn.dataset.id);
      if (offering) openModal(offering, btn.dataset.focus === 'pay');
    });
  });
}

function openModal(item, focusForm = false) {
  state.selected = item;
  const backdrop = document.getElementById('modalBackdrop');
  const statusEl = document.getElementById('checkoutStatus');

  document.getElementById('modalCode').textContent = `${item.code} // ${item.categoryLabel.toUpperCase()}`;
  document.getElementById('modalTitle').textContent = item.title;
  document.getElementById('modalTagline').textContent = item.tagline;
  document.getElementById('modalPrice').textContent = `${formatPrice(item)} (${state.currency})`;
  document.getElementById('modalBilling').textContent = item.billingLabel;

  const specs = Object.entries(item.specs || {});
  document.getElementById('modalSpecs').innerHTML = specs
    .map(
      ([k, v]) => `
      <div>
        <div class="spec-label">${escapeHtml(k)}</div>
        <div class="spec-value">${escapeHtml(v)}</div>
      </div>
    `
    )
    .join('');

  document.getElementById('modalDeliverables').innerHTML = (item.deliverables || [])
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  statusEl.className = 'checkout-status';
  statusEl.textContent = '';

  backdrop.classList.add('open');
  backdrop.setAttribute('aria-hidden', 'false');

  if (focusForm) {
    setTimeout(() => document.getElementById('custName')?.focus(), 100);
  }
}

function closeModal() {
  const backdrop = document.getElementById('modalBackdrop');
  backdrop.classList.remove('open');
  backdrop.setAttribute('aria-hidden', 'true');
}

function setStatus(type, html) {
  const el = document.getElementById('checkoutStatus');
  el.className = `checkout-status ${type}`;
  el.innerHTML = html;
}

async function handleCheckoutSubmit(event) {
  event.preventDefault();
  if (!state.selected) return;

  const payBtn = document.getElementById('payBtn');
  const name = document.getElementById('custName').value.trim();
  const email = document.getElementById('custEmail').value.trim();
  const phone = document.getElementById('custPhone').value.trim();

  payBtn.disabled = true;
  payBtn.textContent = 'Initializing Razorpay Order…';
  setStatus('', '');

  try {
    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: state.selected.id,
        currency: state.currency,
        customer: { name, email, phone },
        igUserId: state.igUserId,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not create Razorpay order.');
    }

    if (typeof window.Razorpay !== 'function') {
      throw new Error('Razorpay Checkout script failed to load. Please refresh and try again.');
    }

    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.order.amount,
      currency: data.order.currency,
      name: state.brand?.legalName || 'HAFIL LABS EDUVENTURES',
      description: `${state.selected.code} — ${state.selected.title}`,
      order_id: data.order.id,
      prefill: { name, email, contact: phone },
      notes: {
        product_id: state.selected.id,
        ig_user_id: state.igUserId || '',
      },
      theme: { color: '#111315' },
      handler: async (paymentResponse) => {
        try {
          setStatus('success', 'Verifying payment signature & unlocking course portal…');
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...paymentResponse,
              productId: state.selected.id,
              igUserId: state.igUserId,
              customerEmail: email,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            throw new Error(verifyData.error || 'Payment verification failed.');
          }

          const safePortalUrl = verifyData.accessUrl ? safeHref(verifyData.accessUrl) : '';
          const portalBtn = safePortalUrl && safePortalUrl !== '#'
            ? `<div style="margin-top:14px;"><a href="${escapeHtml(safePortalUrl)}" class="btn-primary" style="display:inline-flex;text-decoration:none;">Watch Course Now &rarr;</a></div>`
            : '';

          setStatus(
            'success',
            `<strong>Payment Verified.</strong><br/>Order: <code>${escapeHtml(paymentResponse.razorpay_order_id)}</code><br/>Payment: <code>${escapeHtml(paymentResponse.razorpay_payment_id)}</code><br/>Course access is unlocked below${
              verifyData.dmDispatched ? ' and sent directly to your Instagram DM.' : '.'
            }${portalBtn}`
          );
        } catch (err) {
          setStatus('error', escapeHtml(err.message || 'Verification error.'));
        }
      },
      modal: {
        ondismiss: () => {
          payBtn.disabled = false;
          payBtn.textContent = 'Proceed to Secure Razorpay Checkout';
        },
      },
    });

    rzp.on('payment.failed', (resp) => {
      setStatus('error', escapeHtml(resp?.error?.description || 'Payment failed or was cancelled.'));
    });

    rzp.open();
  } catch (err) {
    setStatus('error', escapeHtml(err.message || 'Unable to start checkout.'));
  } finally {
    payBtn.disabled = false;
    payBtn.textContent = 'Proceed to Secure Razorpay Checkout';
  }
}

async function bootstrap() {
  initInstagramTracking();

  document.querySelectorAll('.currency-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.currency-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.currency = btn.dataset.currency || 'INR';
      renderCatalog();
    });
  });

  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('checkoutForm')?.addEventListener('submit', handleCheckoutSubmit);

  try {
    const res = await fetch('/api/catalog');
    const data = await res.json();
    state.offerings = data.offerings || [];
    state.brand = data.brand || null;
    state.razorpayKeyId = data.razorpayKeyId || null;
    renderFilters();
    renderCatalog();
  } catch (err) {
    document.getElementById('catalogGrid').innerHTML =
      '<div class="offering-card">Failed to load catalog. Please refresh the page.</div>';
  }
}

bootstrap();
