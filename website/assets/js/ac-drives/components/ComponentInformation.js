import { escapeHtml } from './domUtils.js';
import { getCategoryLabel, getModelComponentVerification, getComponentById } from '../services/productService.js';

/**
 * Renders the Component Information Panel for the currently selected component.
 */
export function renderComponentInformation(containerEl, product, component, viewerState, handlers) {
  if (!containerEl) return;

  if (!component) {
    containerEl.innerHTML = `
      <div class="comp-info-empty">
        <i class="bi bi-cursor"></i>
        <h4>Select a Component</h4>
        <p>Click any component button above or click directly on a 3D mesh in the viewer to inspect its engineering function, connections, and verified data.</p>
      </div>
    `;
    return;
  }

  const verification = getModelComponentVerification(product, component);
  const isHidden = viewerState.hiddenIds.has(component.id);
  const isIsolated = viewerState.isolatedId === component.id;

  const relatedChips = (component.related || [])
    .map((relId) => getComponentById(product, relId))
    .filter(Boolean)
    .map(
      (rel) => `<button type="button" class="related-chip" data-related-id="${escapeHtml(rel.id)}">${escapeHtml(rel.name)}</button>`
    )
    .join('');

  containerEl.innerHTML = `
    <div class="comp-info-card">
      <div class="comp-info-header">
        <div>
          <span class="comp-info-cat">${escapeHtml(getCategoryLabel(component.category))} · Stage ${component.stage}</span>
          <h4 class="comp-info-title">${escapeHtml(component.name)}</h4>
        </div>
        <div class="comp-info-controls">
          <button type="button" class="btn btn-xs ${isHidden ? 'btn-tri-green' : 'btn-outline-secondary'}" data-info-action="toggle-vis">
            <i class="bi ${isHidden ? 'bi-eye' : 'bi-eye-slash'} me-1"></i>${isHidden ? 'Show' : 'Hide'}
          </button>
          <button type="button" class="btn btn-xs ${isIsolated ? 'btn-tri-green' : 'btn-outline-secondary'}" data-info-action="isolate">
            <i class="bi bi-bullseye me-1"></i>${isIsolated ? 'Restore All' : 'Isolate'}
          </button>
        </div>
      </div>

      <div class="verification-banner ${verification.verifiedFacts.length ? 'has-verified' : ''}">
        <i class="bi ${verification.verifiedFacts.length ? 'bi-patch-check-fill' : 'bi-info-circle-fill'} me-1"></i>
        <span>${escapeHtml(verification.verifiedStatus)}</span>
      </div>

      ${
        verification.verifiedFacts.length
          ? `<div class="verified-facts-box">
               <strong>Model-Specific Verified Data (${escapeHtml(product.modelNumber)}):</strong>
               <ul>${verification.verifiedFacts.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
             </div>`
          : ''
      }

      <dl class="comp-info-dl">
        <div>
          <dt>Technical Function</dt>
          <dd>${escapeHtml(component.purpose)}</dd>
        </div>
        <div>
          <dt>Operating Principle <span class="generic-tag">Generic VFD Reference</span></dt>
          <dd>${escapeHtml(component.operatingPrinciple)}</dd>
        </div>
        <div>
          <dt>Input / Output Connections</dt>
          <dd>${escapeHtml(component.connections)}</dd>
        </div>
        <div>
          <dt>Position Within AC Drive</dt>
          <dd>${escapeHtml(component.positionInDrive)}</dd>
        </div>
        <div>
          <dt>Electrical Characteristics</dt>
          <dd>${escapeHtml(component.electricalCharacteristics)}</dd>
        </div>
        <div>
          <dt>Manufacturer Part Number</dt>
          <dd>${escapeHtml(component.partNumber)}</dd>
        </div>
        <div>
          <dt>Reference Documentation</dt>
          <dd>
            ${
              verification.datasheetUrl
                ? `<a href="${escapeHtml(verification.datasheetUrl)}" target="_blank" rel="noopener noreferrer" class="doc-inline-link">
                     <i class="bi bi-file-earmark-pdf me-1"></i>${escapeHtml(verification.datasheetLabel)}
                   </a>`
                : '<span>Contact us for product-specific specifications.</span>'
            }
          </dd>
        </div>
      </dl>

      ${
        relatedChips
          ? `<div class="comp-related-wrap">
               <span class="comp-related-label">Related Components</span>
               <div class="comp-related-chips">${relatedChips}</div>
             </div>`
          : ''
      }
    </div>
  `;

  containerEl.onclick = (e) => {
    const relBtn = e.target.closest('[data-related-id]');
    if (relBtn) {
      handlers.onSelectComponent(relBtn.dataset.relatedId);
      return;
    }
    const actionBtn = e.target.closest('[data-info-action]');
    if (!actionBtn) return;
    if (actionBtn.dataset.infoAction === 'toggle-vis') handlers.onToggleVisibility(component.id);
    if (actionBtn.dataset.infoAction === 'isolate') handlers.onIsolate(component.id);
  };
}
