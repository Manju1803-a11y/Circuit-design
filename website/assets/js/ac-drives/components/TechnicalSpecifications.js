import { escapeHtml } from './domUtils.js';

/**
 * Renders the right-hand Product Summary card in the 3D Workbench,
 * plus the full Product Detail Sections (A-I) below the workbench.
 */
export function renderRightProductPanel(containerEl, product, handlers) {
  if (!containerEl || !product) return;

  const brochureButton = product.brochureUrl
    ? `<a href="${escapeHtml(product.brochureUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-tri w-100">
         <i class="bi bi-file-earmark-arrow-down me-2"></i>${escapeHtml(product.brochureLabel)}
       </a>`
    : `<button type="button" class="btn btn-outline-tri w-100" data-right-action="request-datasheet">
         <i class="bi bi-file-earmark-text me-2"></i>${escapeHtml(product.brochureLabel)}
       </button>`;

  containerEl.innerHTML = `
    <div class="right-prod-card">
      <div class="right-prod-top">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="right-prod-thumb">
        <div>
          <span class="panel-kicker">${escapeHtml(product.manufacturer)} · ${escapeHtml(product.categoryLabel)}</span>
          <h3 class="right-prod-model">${escapeHtml(product.modelNumber)}</h3>
          <p class="right-prod-family">${escapeHtml(product.productFamily)}</p>
        </div>
      </div>

      <p class="right-prod-desc">${escapeHtml(product.shortDescription)}</p>

      <dl class="right-spec-list">
        <div><dt>Voltage</dt><dd>${escapeHtml(product.voltage)}</dd></div>
        <div><dt>Phase</dt><dd>${escapeHtml(product.phase)}</dd></div>
        <div><dt>Power Range</dt><dd>${escapeHtml(product.powerRange)}</dd></div>
        <div><dt>Control Type</dt><dd>${escapeHtml(product.controlType)}</dd></div>
        <div><dt>3D Geometry</dt><dd>${escapeHtml(product.modelConfig.dimensionNote)}</dd></div>
      </dl>

      <div class="right-features">
        <span class="panel-kicker">VERIFIED KEY HIGHLIGHTS</span>
        <ul>
          ${product.operatingFeatures.map((f) => `<li><i class="bi bi-check2-circle"></i><span>${escapeHtml(f)}</span></li>`).join('')}
        </ul>
      </div>

      <div class="right-actions">
        <button type="button" class="btn btn-tri-green w-100" data-right-action="enquire">
          <i class="bi bi-send me-2"></i>Request Quotation (${escapeHtml(product.modelNumber)})
        </button>
        ${brochureButton}
        <a href="#productDetailSections" class="btn btn-tri-soft w-100">
          <i class="bi bi-table me-2"></i>Full Technical Specs & Wiring
        </a>
      </div>
    </div>
  `;

  containerEl.onclick = (e) => {
    const btn = e.target.closest('[data-right-action]');
    if (!btn) return;
    if (btn.dataset.rightAction === 'enquire') handlers.onEnquire(product.modelNumber);
    if (btn.dataset.rightAction === 'request-datasheet') {
      handlers.onEnquire(product.modelNumber, `Please send the official INOVANCE ${product.modelNumber} product datasheet / brochure and pricing.`);
    }
  };
}

/**
 * Renders full Product Detail sections A-I below the 3D engineering workbench.
 */
export function renderProductDetailSections(containerEl, product, handlers) {
  if (!containerEl || !product) return;

  containerEl.innerHTML = `
    <div class="detail-grid">
      <div class="detail-card detail-overview">
        <span class="panel-kicker">A. PRODUCT OVERVIEW</span>
        <h3>${escapeHtml(product.name)} — ${escapeHtml(product.productFamily)}</h3>
        <p>${escapeHtml(product.overview)}</p>
        <div class="row g-3 mt-2">
          <div class="col-md-6">
            <div class="sub-box">
              <h4><i class="bi bi-award me-2"></i>C. Product Advantages</h4>
              <ul class="clean-list">
                ${product.advantages.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="col-md-6">
            <div class="sub-box">
              <h4><i class="bi bi-gear-wide-connected me-2"></i>D. Industrial Applications</h4>
              <div class="app-chips">
                ${product.applications.map((app) => `<span class="app-chip">${escapeHtml(app)}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="detail-card">
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
          <div>
            <span class="panel-kicker">B. VERIFIED TECHNICAL SPECIFICATIONS</span>
            <h3 class="mb-0">${escapeHtml(product.modelNumber)} Datasheet & Source Attribution</h3>
          </div>
          <span class="verified-pill"><i class="bi bi-shield-check me-1"></i>Source-Verified Data Policy</span>
        </div>
        <div class="table-responsive">
          <table class="table spec-table align-middle mb-0">
            <thead>
              <tr>
                <th>Specification Name</th>
                <th>Verified Value</th>
                <th>Source Document</th>
                <th>Verification Date</th>
              </tr>
            </thead>
            <tbody>
              ${product.specifications
                .map(
                  (spec) => `
                  <tr>
                    <td class="fw-semibold">${escapeHtml(spec.name)}</td>
                    <td>${escapeHtml(spec.value)}</td>
                    <td>
                      <a href="${escapeHtml(spec.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="doc-inline-link">
                        ${escapeHtml(spec.sourceDocument)} <i class="bi bi-box-arrow-up-right ms-1"></i>
                      </a>
                    </td>
                    <td><code>${escapeHtml(spec.verificationDate)}</code></td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-7">
          <div class="detail-card h-100">
            <span class="panel-kicker">E. WIRING & INTERFACE OVERVIEW</span>
            <h3>Power, Control & Communication Interfaces</h3>
            <ul class="wiring-list">
              ${product.wiringOverview.verifiedInterfaces
                .map((item) => `<li><i class="bi bi-diagram-2"></i><span>${escapeHtml(item)}</span></li>`)
                .join('')}
            </ul>
            <div class="wiring-note">
              <i class="bi bi-exclamation-triangle me-2"></i>${escapeHtml(product.wiringOverview.note)}
            </div>
          </div>
        </div>

        <div class="col-lg-5">
          <div class="detail-card h-100 d-flex flex-column justify-content-between">
            <div>
              <span class="panel-kicker">F & I. DOCUMENTATION & QUOTATION</span>
              <h3>Official Manuals & Engineering Quote</h3>
              <div class="doc-list mt-3">
                ${product.documentation
                  .map(
                    (doc) => `
                    <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" class="doc-item">
                      <div>
                        <span class="doc-type">${escapeHtml(doc.type)}</span>
                        <strong>${escapeHtml(doc.title)}</strong>
                      </div>
                      <i class="bi bi-download"></i>
                    </a>
                  `
                  )
                  .join('')}
              </div>
            </div>
            <div class="mt-4 pt-3 border-top d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-tri-green flex-fill" data-detail-action="enquire">
                <i class="bi bi-send me-1"></i>Request Quotation
              </button>
              <a href="#workbenchSection" class="btn btn-tri-soft">
                <i class="bi bi-badge-3d me-1"></i>Back to 3D Explorer
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  containerEl.onclick = (e) => {
    const btn = e.target.closest('[data-detail-action="enquire"]');
    if (btn) handlers.onEnquire(product.modelNumber);
  };
}
