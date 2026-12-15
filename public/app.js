const state = {
  offerings: [],
  brand: null,
  razorpayKeyId: null,
  filter: 'all',
  selected: null,
  igUserId: null,
};

function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function initInstagramTracking() {
  const params = new URLSearchParams(window.location.search);
  const igFromUrl = params.get('ig');
  if (igFromUrl) {
    sessionStorage.setItem('formalabs_ig_id', igFromUrl);
  }
  state.igUserId = igFromUrl || sessionStorage.getItem('formalabs_ig_id') || null;
  if (state.igUserId) {
    document.getElementById('igBanner')?.classList.add('visible');
  }
}

function renderCatalog() {
  const grid = document.getElementById('catalogGrid');
  if (!grid) return;

  const items =
    state.filter === 'all'
      ? state.offerings
      : state.offerings.filter((item) => item.category === state.filter);

  if (!items.length) {
    grid.innerHTML = '<div class="offering-card">No offerings found in this category.</div>';
    return;
  }

  grid.innerHTML = items
    .map(
      (item) => `
      <article class="offering-card" data-id="${item.id}">
        <div>
          <div class="card-meta">
            <span class="card-code">${item.code}</span>
            <span class="card-category">${item.categoryLabel}</span>
          </div>
          <h3 class="card-title">${item.title}</h3>
          <p class="card-tagline">${item.tagline}</p>
          <ul class="card-list">
            ${item.deliverables
              .slice(0, 3)
              .map((line) => `<li>${line}</li>`)
              .join('')}
          </ul>
        </div>
        <div class="card-footer">
          <div class="price-row">
            <span class="price-amount">${formatInr(item.priceInr)}</span>
            <span class="price-billing">${item.billingLabel}</span>
          </div>
          <div class="card-actions">
            <button type="button" class="btn-sm js-open-modal" data-id="${item.id}" data-focus="specs">
              Specifications
            </button>
            <button type="button" class="btn-sm btn-sm-primary js-open-modal" data-id="${item.id}" data-focus="pay">
              Enroll / Buy
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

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
  document.getElementById('modalPrice').textContent = formatInr(item.priceInr);
  document.getElementById('modalBilling').textContent = item.billingLabel;

  const specs = Object.entries(item.specs || {});
  document.getElementById('modalSpecs').innerHTML = specs
    .map(
      ([k, v]) => `
      <div>
        <div class="spec-label">${k}</div>
        <div class="spec-value">${v}</div>
      </div>
    `
    )
    .join('');

  document.getElementById('modalDeliverables').innerHTML = (item.deliverables || [])
    .map((line) => `<li>${line}</li>`)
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
  payBtn.textContent = 'Initialising Razorpay Order…';
  setStatus('', '');

  try {
    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: state.selected.id,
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
      name: state.brand?.legalName || 'FORMA LABS EDUVENTURES',
      description: `${state.selected.code} — 4{state.selected.title}`,
      order_id: data.order.id,
      prefill: { name, email, contact: phone },
      notes: {
        product_id: state.selected.id,
        ig_user_id: state.igUserId || '',
      },
      theme: { color: '#111315' },
      handler: async (paymentResponse) => {
        try {
          setStatus('success', 'Verifying payment signature…');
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
          setStatus(
            'success',
            `<strong>Payment Verified.</strong><br/>Order: <code>${paymentResponse.razorpay_order_id}</code><br/>Payment: <code>${paymentResponse.razorpay_payment_id}</code><br/>Access confirmation has been prepared for <strong>${email}</strong>${ state.igUserId ? ' and dispatched to your Instagram DM.' : '.' }`
          );
        } catch (err) {
          setStatus('error', err.message || 'Verification error.');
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
      setStatus('error', resp?.error?.description || 'Payment failed or was cancelled.');
    });

    rzp.open();
  } catch (err) {
    setStatus('error', err.message || 'Unable to start checkout.');
  } finally {
    payBtn.disabled = false;
    payBtn.textContent = 'Proceed to Secure Razorpay Checkout';
  }
}

async function bootstrap() {
  initInstagramTracking();

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter || 'all';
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
    renderCatalog();
  } catch (err) {
    document.getElementById('catalogGrid').innerHTML =
      '<div class="offering-card">Failed to load catalog. Please refresh the page.</div>';
  }
}

bootstrap();
