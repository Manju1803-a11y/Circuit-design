import {
  getAllProducts,
  getProductById,
  filterProducts,
  getComponentsForProduct,
  getCategoriesWithDynamicCounts,
  getComponentById
} from './services/productService.js';
import { ThreeDViewer } from './three/ThreeDViewer.js';
import { renderProductCatalogue } from './components/ProductCatalogue.js';
import { renderComponentExplorer } from './components/ComponentExplorer.js';
import { renderComponentInformation } from './components/ComponentInformation.js';
import { renderRightProductPanel, renderProductDetailSections } from './components/TechnicalSpecifications.js';
import { initQuotationModal } from './components/QuotationModal.js';

(() => {
  'use strict';

  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // DOM References
  const catalogueGrid = document.getElementById('catalogueGrid');
  const catalogueEmpty = document.getElementById('catalogueEmpty');
  const catalogueSearch = document.getElementById('catalogueSearch');
  const filterBtns = [...document.querySelectorAll('.cat-filter-pill')];

  const modelSwitcher = document.getElementById('modelSwitcher');
  const workbenchSection = document.getElementById('workbenchSection');
  const explorerContainer = document.getElementById('componentExplorerPanel');
  const compInfoContainer = document.getElementById('componentInfoPanel');
  const rightProductContainer = document.getElementById('rightProductPanel');
  const detailSectionsContainer = document.getElementById('productDetailSections');

  const viewerMount = document.getElementById('threeViewerMount');
  const viewerLoading = document.getElementById('viewerLoading');
  const viewerLoadingText = document.getElementById('viewerLoadingText');
  const viewerError = document.getElementById('viewerError');
  const viewerErrorMsg = document.getElementById('viewerErrorMsg');
  const viewerShell = document.getElementById('viewerShell');

  const explodeSlider = document.getElementById('explodeSlider');
  const explodeValue = document.getElementById('explodeValue');
  const explodeStageLabel = document.getElementById('explodeStageLabel');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const speedSelect = document.getElementById('animationSpeedSelect');
  const ghostToggle = document.getElementById('ghostOthersToggle');
  const labelsToggle = document.getElementById('showLabelsToggle');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const exportGlbBtn = document.getElementById('exportGlbBtn');
  const activeModelTitle = document.getElementById('activeModelTitle');
  const activeModelSub = document.getElementById('activeModelSub');

  // Mobile workbench pane tabs
  const mobilePaneBtns = [...document.querySelectorAll('[data-mobile-pane]')];
  const leftPane = document.getElementById('workbenchLeftPane');
  const centerPane = document.getElementById('workbenchCenterPane');
  const rightPane = document.getElementById('workbenchRightPane');

  const quotation = initQuotationModal();

  // Application State
  const initialHashId = window.location.hash.replace('#', '').toLowerCase();
  const allProducts = getAllProducts();
  const initialProduct = allProducts.find((p) => p.id === initialHashId) || allProducts[0];

  const state = {
    filterCategory: 'all',
    searchQuery: '',
    activeProductId: initialProduct.id,
    activeComponentCategory: 'external',
    selectedComponentId: null,
    viewerState: {
      selectedId: null,
      allSelected: false,
      isolatedId: null,
      ghostOthers: true,
      showLabels: true,
      isPlaying: false,
      animationSpeed: 1,
      hiddenIds: new Set()
    }
  };

  let viewer = null;

  function renderModelSwitcher() {
    if (!modelSwitcher) return;
    modelSwitcher.innerHTML = allProducts
      .map(
        (p) => `
        <button
          type="button"
          class="model-tab ${p.id === state.activeProductId ? 'active' : ''}"
          data-switch-model="${p.id}"
          aria-pressed="${p.id === state.activeProductId}"
        >
          <strong>${p.modelNumber}</strong>
          <span>${p.powerRange.split('(')[0].trim()}</span>
        </button>
      `
      )
      .join('');
  }

  function renderCatalogue() {
    const filtered = filterProducts({
      category: state.filterCategory,
      query: state.searchQuery
    });
    renderProductCatalogue(catalogueGrid, catalogueEmpty, filtered, state.activeProductId, {
      onSelectProduct: (productId, opts) => selectProduct(productId, opts),
      onEnquire: (model, notes) => quotation.open(model, notes)
    });
  }

  function renderWorkbenchPanels() {
    const product = getProductById(state.activeProductId);
    const components = getComponentsForProduct(product);
    const categories = getCategoriesWithDynamicCounts(product);
    const selectedComp = state.selectedComponentId
      ? getComponentById(product, state.selectedComponentId)
      : null;

    if (activeModelTitle) activeModelTitle.textContent = `${product.name} — Interactive 3D Explorer`;
    if (activeModelSub) activeModelSub.textContent = `${product.productFamily} · ${product.voltage} · ${product.powerRange}`;

    renderComponentExplorer(
      explorerContainer,
      {
        categories,
        activeCategory: state.activeComponentCategory,
        components,
        selectedId: state.viewerState.selectedId,
        allSelected: state.viewerState.allSelected,
        hiddenIds: state.viewerState.hiddenIds,
        isolatedId: state.viewerState.isolatedId
      },
      {
        onCategoryChange: (catId) => {
          state.activeComponentCategory = catId;
          renderWorkbenchPanels();
        },
        onSelectComponent: (compId) => handleSelectComponent(compId, { from3D: false }),
        onToggleVisibility: (compId) => viewer?.toggleComponentVisibility(compId),
        onBulkAction: (action) => handleBulkAction(action)
      }
    );

    renderComponentInformation(compInfoContainer, product, selectedComp, state.viewerState, {
      onSelectComponent: (compId) => handleSelectComponent(compId, { from3D: false }),
      onToggleVisibility: (compId) => viewer?.toggleComponentVisibility(compId),
      onIsolate: (compId) => viewer?.isolateComponent(compId)
    });

    renderRightProductPanel(rightProductContainer, product, {
      onEnquire: (model, notes) => quotation.open(model, notes)
    });

    renderProductDetailSections(detailSectionsContainer, product, {
      onEnquire: (model, notes) => quotation.open(model, notes)
    });
  }

  function handleSelectComponent(compId, { from3D = false } = {}) {
    const product = getProductById(state.activeProductId);
    const comp = getComponentById(product, compId);
    if (!comp) return;

    state.selectedComponentId = comp.id;
    state.activeComponentCategory = comp.category;

    if (!from3D) {
      viewer?.selectComponent(comp.id, { focusCamera: true });
    }
    renderWorkbenchPanels();

    // Ensure the active button stays scrolled into view inside the list
    const activeBtn = explorerContainer?.querySelector(`[data-comp-id="${comp.id}"]`);
    activeBtn?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function handleBulkAction(action) {
    if (!viewer) return;
    if (action === 'select-all') {
      state.selectedComponentId = null;
      viewer.selectAllComponents();
    } else if (action === 'show-all') {
      viewer.showAllComponents();
    } else if (action === 'hide-all') {
      state.selectedComponentId = null;
      viewer.hideAllComponents();
    } else if (action === 'reset') {
      state.selectedComponentId = null;
      viewer.resetSelection();
    } else if (action === 'explode') {
      viewer.animateExplodeTo(1);
    } else if (action === 'assemble') {
      viewer.animateExplodeTo(0);
    }
  }

  function selectProduct(productId, { scrollToViewer = false } = {}) {
    const product = getProductById(productId);
    state.activeProductId = product.id;
    state.selectedComponentId = null;
    state.activeComponentCategory = 'external';

    if (window.history?.replaceState) {
      window.history.replaceState(null, '', `#${product.id}`);
    }

    renderModelSwitcher();
    renderCatalogue();

    const components = getComponentsForProduct(product);
    viewer?.loadProduct(product, components);
    renderWorkbenchPanels();

    if (scrollToViewer && workbenchSection) {
      workbenchSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function initViewer() {
    if (!viewerMount) return;
    viewer = new ThreeDViewer(viewerMount, {
      onComponentSelect: (compId) => handleSelectComponent(compId, { from3D: true }),
      onExplodeChange: (progress, stageInfo) => {
        const pct = Math.round(progress * 100);
        if (explodeSlider && document.activeElement !== explodeSlider) {
          explodeSlider.value = String(pct);
        }
        if (explodeValue) explodeValue.textContent = `${pct}%`;
        if (explodeStageLabel) {
          explodeStageLabel.textContent = stageInfo
            ? `Stage ${stageInfo.stage}/10: ${stageInfo.title}`
            : 'Assembled State';
        }
      },
      onStateChange: (nextViewerState) => {
        state.viewerState = nextViewerState;
        state.selectedComponentId = nextViewerState.selectedId;
        if (playPauseBtn) {
          playPauseBtn.innerHTML = nextViewerState.isPlaying
            ? '<i class="bi bi-pause-fill me-1"></i>Pause'
            : '<i class="bi bi-play-fill me-1"></i>Play';
          playPauseBtn.setAttribute('aria-pressed', String(nextViewerState.isPlaying));
        }
        if (ghostToggle) ghostToggle.checked = nextViewerState.ghostOthers;
        if (labelsToggle) labelsToggle.checked = nextViewerState.showLabels;
        renderWorkbenchPanels();
      },
      onLoadingChange: (isLoading, message) => {
        if (viewerLoading) viewerLoading.classList.toggle('d-none', !isLoading);
        if (viewerLoadingText && message) viewerLoadingText.textContent = message;
      },
      onError: (msg) => {
        if (viewerLoading) viewerLoading.classList.add('d-none');
        if (viewerError) viewerError.classList.remove('d-none');
        if (viewerErrorMsg) viewerErrorMsg.textContent = msg;
      }
    });

    const startProd = getProductById(state.activeProductId);
    viewer.loadProduct(startProd, getComponentsForProduct(startProd));
  }

  // Event Wiring
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterCategory = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderCatalogue();
    });
  });

  catalogueSearch?.addEventListener('input', () => {
    state.searchQuery = catalogueSearch.value || '';
    renderCatalogue();
  });

  modelSwitcher?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-switch-model]');
    if (btn) selectProduct(btn.dataset.switchModel, { scrollToViewer: false });
  });

  // Camera Presets & Viewer Controls
  document.querySelectorAll('[data-camera-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewer?.setCameraPreset(btn.dataset.cameraPreset);
    });
  });

  document.getElementById('explodeBtn')?.addEventListener('click', () => viewer?.animateExplodeTo(1));
  document.getElementById('assembleBtn')?.addEventListener('click', () => viewer?.animateExplodeTo(0));
  playPauseBtn?.addEventListener('click', () => viewer?.togglePlayPause());

  explodeSlider?.addEventListener('input', (e) => {
    if (!viewer) return;
    viewer.isPlaying = false;
    viewer.targetExplode = null;
    viewer.setExplodeProgress(Number(e.target.value) / 100);
  });

  speedSelect?.addEventListener('change', (e) => viewer?.setAnimationSpeed(e.target.value));
  ghostToggle?.addEventListener('change', (e) => viewer?.setGhostOthers(e.target.checked));
  labelsToggle?.addEventListener('change', (e) => viewer?.setShowLabels(e.target.checked));
  exportGlbBtn?.addEventListener('click', () => viewer?.exportGlb());

  fullscreenBtn?.addEventListener('click', async () => {
    if (!viewerShell) return;
    try {
      if (!document.fullscreenElement) {
        await viewerShell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen gracefully ignored if blocked
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const isFs = Boolean(document.fullscreenElement);
    if (fullscreenBtn) {
      fullscreenBtn.innerHTML = isFs
        ? '<i class="bi bi-fullscreen-exit"></i>'
        : '<i class="bi bi-fullscreen"></i>';
    }
    setTimeout(() => viewer?.handleResize(), 80);
  });

  // Mobile Workbench Pane Tabs
  mobilePaneBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetPane = btn.dataset.mobilePane;
      mobilePaneBtns.forEach((b) => b.classList.toggle('active', b === btn));
      leftPane?.classList.toggle('mobile-active', targetPane === 'explorer');
      centerPane?.classList.toggle('mobile-active', targetPane === 'viewer');
      rightPane?.classList.toggle('mobile-active', targetPane === 'specs');
      if (targetPane === 'viewer') {
        setTimeout(() => viewer?.handleResize(), 50);
      }
    });
  });

  // Keyboard shortcuts for engineering navigation
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'r' || e.key === 'R') {
      viewer?.setCameraPreset('reset');
    } else if (e.key === 'e' || e.key === 'E') {
      const next = (viewer?.explodeProgress || 0) > 0.5 ? 0 : 1;
      viewer?.animateExplodeTo(next);
    } else if (e.key === ' ') {
      if (document.activeElement?.tagName?.toLowerCase() !== 'button') {
        e.preventDefault();
        viewer?.togglePlayPause();
      }
    } else if (e.key === 'Escape') {
      viewer?.resetSelection();
    }
  });

  // Clean disposal on page unload
  window.addEventListener('beforeunload', () => viewer?.destroy());

  // Initial render
  renderModelSwitcher();
  renderCatalogue();
  initViewer();
  renderWorkbenchPanels();
})();
