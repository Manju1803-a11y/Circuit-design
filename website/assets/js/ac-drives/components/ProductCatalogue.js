import { escapeHtml } from './domUtils.js';

/**
 * Renders the 8-family INOVANCE AC Drives product card grid from structured data.
 */
export function renderProductCatalogue(gridEl, emptyEl, products, activeProductId, handlers) {
  if (!gridEl) return;

  if (!products.length) {
    gridEl.innerHTML = '';
    emptyEl?.classList.remove('d-none');
    return;
  }

  emptyEl?.classList.add('d-none');

  gridEl.innerHTML = products
    .map((p) => {
      const isActive = p.id === activeProductId;
      const brochureBtn = p.brochureUrl
        ? `<a class="btn btn-outline-tri btn-sm" href="${escapeHtml(p.brochureUrl)}" target="_blank" rel="noopener noreferrer" data-action="brochure">
             <i class="bi bi-file-earmark-arrow-down me-1"></i>Download Brochure
           </a>`
        : `<button type="button" class="btn btn-outline-tri btn-sm" data-action="request-datasheet" data-model="${escapeHtml(p.modelNumber)}">
             <i class="bi bi-file-earmark-text me-1"></i>Request Datasheet
           </button>`;

      return `
        <div class="col-md-6 col-xl-3">
          <article class="drive-card ${isActive ? 'is-selected' : ''}" data-product-id="${escapeHtml(p.id)}" tabindex="0" aria-label="${escapeHtml(p.modelNumber)} ${escapeHtml(p.productFamily)}">
            <div class="drive-card-media" data-action="open-detail" data-product-id="${escapeHtml(p.id)}">
              <span class="drive-badge-cat">${escapeHtml(p.categoryLabel)}</span>
              <span class="drive-badge-3d"><i class="bi bi-box me-1"></i>3D Ready</span>
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)} AC Drive" loading="lazy">
            </div>
            <div class="drive-card-body">
              <div class="drive-card-head" data-action="open-detail" data-product-id="${escapeHtml(p.id)}">
                <span class="drive-manufacturer">${escapeHtml(p.manufacturer)}</span>
                <h3 class="drive-model">${escapeHtml(p.modelNumber)}</h3>
                <p class="drive-family">${escapeHtml(p.productFamily)}</p>
              </div>
              <p class="drive-desc">${escapeHtml(p.shortDescription)}</p>
              <dl class="drive-specs-mini">
                <div><dt>Voltage</dt><dd>${escapeHtml(p.voltage)}</dd></div>
                <div><dt>Phase</dt><dd>${escapeHtml(p.phase)}</dd></div>
                <div><dt>Power Range</dt><dd>${escapeHtml(p.powerRange)}</dd></div>
                <div><dt>Control Type</dt><dd>${escapeHtml(p.controlType)}</dd></div>
              </dl>
              <div class="drive-card-actions">
                <button type="button" class="btn btn-tri-green btn-sm w-100" data-action="view-3d" data-product-id="${escapeHtml(p.id)}">
                  <i class="bi bi-badge-3d me-1"></i>View 3D Model & Details
                </button>
                <div class="d-flex gap-2">
                  ${brochureBtn}
                  <button type="button" class="btn btn-tri-soft btn-sm flex-fill" data-action="enquire" data-model="${escapeHtml(p.modelNumber)}">
                    <i class="bi bi-chat-square-text me-1"></i>Enquire Now
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      `;
    })
    .join('');

  // Event delegation
  gridEl.onclick = (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'view-3d' || action === 'open-detail') {
      handlers.onSelectProduct(target.dataset.productId, { scrollToViewer: true });
    } else if (action === 'enquire') {
      handlers.onEnquire(target.dataset.model);
    } else if (action === 'request-datasheet') {
      handlers.onEnquire(target.dataset.model, `Please send the official INOVANCE ${target.dataset.model} product datasheet / brochure and pricing.`);
    }
  };

  gridEl.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.drive-card');
      if (card && e.target === card) {
        e.preventDefault();
        handlers.onSelectProduct(card.dataset.productId, { scrollToViewer: true });
      }
    }
  };
}
