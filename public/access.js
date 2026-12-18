function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeDriveUrl(url) {
  return typeof url === 'string' && /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+\//.test(url);
}

(async function initCoursePortal() {
  const params = new URLSearchParams(window.location.search);
  const bodyEl = document.getElementById('portalBody');
  const titleEl = document.getElementById('courseTitle');
  const subEl = document.getElementById('courseSubtitle');

  try {
    const res = await fetch('/api/course-access?' + params.toString());
    const data = await res.json();
    if (!res.ok || !data.authorized) {
      throw new Error(data.error || 'Valid payment receipt required to view this course.');
    }

    const c = data.course;
    titleEl.textContent = c.title;
    subEl.textContent = c.tagline;

    const embedHtml = isSafeDriveUrl(c.embedUrl)
      ? `<div class="player-frame">
           <iframe src="${escapeHtml(c.embedUrl)}" allow="autoplay; fullscreen" allowfullscreen title="${escapeHtml(c.title)}"></iframe>
         </div>`
      : '';

    const openHtml = isSafeDriveUrl(c.openUrl)
      ? `<a href="${escapeHtml(c.openUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="text-decoration:none;">Open Full HD Video in Drive</a>`
      : '';

    bodyEl.innerHTML = `
      <div class="receipt-bar">
        <span>ACCESS VERIFIED // ${escapeHtml(c.code)} · ${escapeHtml(c.duration)}</span>
        <span>ORDER: ${escapeHtml(data.orderId)} · PAY: ${escapeHtml(data.paymentId)}</span>
      </div>

      ${embedHtml}

      <div class="portal-actions">
        ${openHtml}
        <a href="/contact" class="btn-secondary" style="text-decoration:none;">Need Support?</a>
      </div>

      <h2 style="font-family:var(--font-serif);font-size:26px;margin:34px 0 12px;">Curriculum Breakdown</h2>
      <ul class="card-list" style="margin-bottom:0;">
        ${(c.deliverables || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
      </ul>
    `;
  } catch (err) {
    const message = err?.message || 'Valid payment receipt required to view this course.';
    titleEl.textContent = 'Enrollment Verification Required';
    subEl.textContent = message;
    bodyEl.innerHTML = `
      <div class="checkout-status error" style="display:block;margin-bottom:20px;">
        ${escapeHtml(message)}
      </div>
      <a href="/" class="btn-primary" style="text-decoration:none;">Enroll Now on Storefront</a>
    `;
  }
})();
