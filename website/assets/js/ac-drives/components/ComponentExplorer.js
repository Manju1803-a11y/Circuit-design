import { escapeHtml } from './domUtils.js';

/**
 * Renders the 7-category Component Explorer with dynamic counts and interactive buttons.
 */
export function renderComponentExplorer(containerEl, state, handlers) {
  if (!containerEl) return;
  const {
    categories,
    activeCategory,
    components,
    selectedId,
    allSelected,
    hiddenIds,
    isolatedId
  } = state;

  const filteredComponents = components.filter((c) => c.category === activeCategory);
  const totalCount = components.length;

  containerEl.innerHTML = `
    <div class="explorer-head">
      <div>
        <span class="panel-kicker">COMPONENT EXPLORER</span>
        <h3 class="panel-title">Interactive Architecture <span class="badge-count">${totalCount} Parts</span></h3>
      </div>
      <div class="explorer-bulk-actions" role="group" aria-label="Component bulk controls">
        <button type="button" class="btn btn-xs btn-outline-secondary" data-bulk="select-all">Select All</button>
        <button type="button" class="btn btn-xs btn-outline-secondary" data-bulk="show-all">Show All</button>
        <button type="button" class="btn btn-xs btn-outline-secondary" data-bulk="hide-all">Hide All</button>
        <button type="button" class="btn btn-xs btn-outline-secondary" data-bulk="reset">Reset</button>
      </div>
      <div class="explorer-bulk-actions mt-2" role="group" aria-label="Exploded view quick actions">
        <button type="button" class="btn btn-xs btn-tri-soft flex-fill" data-bulk="explode"><i class="bi bi-arrows-expand me-1"></i>Explode</button>
        <button type="button" class="btn btn-xs btn-tri-soft flex-fill" data-bulk="assemble"><i class="bi bi-arrows-collapse me-1"></i>Assemble</button>
      </div>
    </div>

    <div class="category-tabs" role="tablist" aria-label="Component categories">
      ${categories
        .map(
          (cat) => `
          <button
            type="button"
            role="tab"
            aria-selected="${cat.id === activeCategory}"
            class="cat-btn ${cat.id === activeCategory ? 'active' : ''}"
            data-category="${escapeHtml(cat.id)}"
          >
            <span><i class="bi ${escapeHtml(cat.icon)} me-2"></i>${escapeHtml(cat.label)}</span>
            <span class="cat-count">${cat.count}</span>
          </button>
        `
        )
        .join('')}
    </div>

    ${
      activeCategory === 'accessories'
        ? `<div class="accessory-hint"><i class="bi bi-info-circle me-1"></i>Optional external accessories appear adjacent to the drive when selected.</div>`
        : ''
    }

    <div class="component-list" role="list" aria-label="Components in selected category">
      ${filteredComponents
        .map((comp) => {
          const isSelected = allSelected || selectedId === comp.id;
          const isHidden = hiddenIds.has(comp.id);
          const isIsolated = isolatedId === comp.id;
          return `
            <div class="comp-item ${isSelected ? 'active' : ''} ${isHidden ? 'is-hidden' : ''}" role="listitem">
              <button
                type="button"
                class="comp-select-btn"
                data-comp-id="${escapeHtml(comp.id)}"
                aria-pressed="${isSelected}"
              >
                <span class="comp-stage-dot">S${comp.stage}</span>
                <span class="comp-name">${escapeHtml(comp.name)}</span>
                ${isIsolated ? '<span class="comp-iso-pill">Isolated</span>' : ''}
              </button>
              <button
                type="button"
                class="comp-eye-btn"
                data-toggle-vis="${escapeHtml(comp.id)}"
                title="${isHidden ? 'Show component' : 'Hide component'}"
                aria-label="${isHidden ? 'Show' : 'Hide'} ${escapeHtml(comp.name)}"
              >
                <i class="bi ${isHidden ? 'bi-eye-slash' : 'bi-eye'}"></i>
              </button>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  containerEl.onclick = (e) => {
    const catBtn = e.target.closest('[data-category]');
    if (catBtn) {
      handlers.onCategoryChange(catBtn.dataset.category);
      return;
    }
    const visBtn = e.target.closest('[data-toggle-vis]');
    if (visBtn) {
      handlers.onToggleVisibility(visBtn.dataset.toggleVis);
      return;
    }
    const compBtn = e.target.closest('[data-comp-id]');
    if (compBtn) {
      handlers.onSelectComponent(compBtn.dataset.compId);
      return;
    }
    const bulkBtn = e.target.closest('[data-bulk]');
    if (bulkBtn) {
      handlers.onBulkAction(bulkBtn.dataset.bulk);
    }
  };
}
