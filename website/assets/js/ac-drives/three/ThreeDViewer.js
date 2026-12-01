import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildVfdModel, disposeObject3D } from './vfdModelBuilder.js';
import { EXPLODE_STAGES } from '../data/acDriveComponents.js';

/**
 * Interactive Three.js 3D Engineering Viewer for INOVANCE AC Drives.
 */
export class ThreeDViewer {
  constructor(containerEl, options = {}) {
    this.container = containerEl;
    this.onComponentSelect = options.onComponentSelect || (() => {});
    this.onExplodeChange = options.onExplodeChange || (() => {});
    this.onStateChange = options.onStateChange || (() => {});
    this.onError = options.onError || (() => {});
    this.onLoadingChange = options.onLoadingChange || (() => {});

    this.prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.currentProduct = null;
    this.modelRoot = null;
    this.parts = new Map();
    this.componentMetaMap = new Map();

    this.selectedId = null;
    this.allSelected = false;
    this.isolatedId = null;
    this.ghostOthers = true;
    this.showLabels = true;
    this.hiddenIds = new Set();

    // Exploded animation state
    this.explodeProgress = 0;
    this.targetExplode = null;
    this.isPlaying = false;
    this.playDirection = 1;
    this.animationSpeed = 1;

    // Camera tween state
    this.cameraTween = null;

    // Callout overlay layer
    this.calloutLayer = null;
    this.pointerDownPos = { x: 0, y: 0 };
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.resizeObserver = null;

    this.init();
  }

  init() {
    try {
      const width = this.container.clientWidth || 720;
      const height = this.container.clientHeight || 520;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0xf3f6f4);

      this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      this.camera.position.set(4.1, 2.3, 5.4);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;

      this.container.appendChild(this.renderer.domElement);

      // Callout overlay container
      this.calloutLayer = document.createElement('div');
      this.calloutLayer.className = 'viewer-callout-layer';
      this.container.appendChild(this.calloutLayer);

      // Industrial studio lighting
      const hemi = new THREE.HemisphereLight(0xf6faf8, 0x8da095, 1.15);
      this.scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
      keyLight.position.set(5.5, 7.5, 6.5);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
      this.scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xd9f0e3, 0.72);
      fillLight.position.set(-6, 3, 4);
      this.scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xcbe8ff, 0.65);
      rimLight.position.set(-2, 5, -6);
      this.scene.add(rimLight);

      // Subtle engineering ground plane & grid
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.ShadowMaterial({ opacity: 0.14 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.1;
      floor.receiveShadow = true;
      this.scene.add(floor);

      const grid = new THREE.GridHelper(16, 24, 0xbfd0c6, 0xdbe5df);
      grid.position.y = -2.11;
      this.scene.add(grid);

      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.minDistance = 1.6;
      this.controls.maxDistance = 14;
      this.controls.maxPolarAngle = Math.PI * 0.92;
      this.controls.target.set(0, 0, 0);

      this.bindEvents();
      this.animate();
    } catch (err) {
      this.onError(err?.message || 'WebGL 3D context could not be initialized on this browser.');
    }
  }

  bindEvents() {
    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit drag releases
      this.pickComponentAt(e.clientX, e.clientY);
    };

    this._onPointerMove = (e) => {
      if (!this.modelRoot) return;
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.modelRoot.children, true).filter((h) => h.object.visible);
      dom.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
    dom.addEventListener('pointermove', this._onPointerMove);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  loadProduct(product, componentMetadataList = []) {
    if (!this.scene) return;
    this.onLoadingChange(true, `Building 3D ${product.modelNumber} assembly…`);

    if (this.modelRoot) {
      this.scene.remove(this.modelRoot);
      disposeObject3D(this.modelRoot);
      this.modelRoot = null;
    }

    this.currentProduct = product;
    this.componentMetaMap = new Map(componentMetadataList.map((c) => [c.id, c]));
    this.selectedId = null;
    this.allSelected = false;
    this.isolatedId = null;
    this.hiddenIds.clear();
    this.isPlaying = false;
    this.targetExplode = null;
    this.explodeProgress = 0;

    const { root, parts } = buildVfdModel(product);
    this.modelRoot = root;
    this.parts = parts;

    // Position the drive comfortably above the floor grid
    const h = product.modelConfig.dimensions.height;
    this.modelRoot.position.y = Math.max(-0.15, h * 0.5 - 2.05);
    this.scene.add(this.modelRoot);

    this.applyVisibilityAndMaterials();
    this.setCameraPreset('reset', { immediate: true });
    this.onExplodeChange(0, null);
    this.emitState();
    this.onLoadingChange(false, '');
  }

  pickComponentAt(clientX, clientY) {
    if (!this.modelRoot) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster
      .intersectObjects(this.modelRoot.children, true)
      .filter((h) => {
        let cur = h.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return Boolean(h.object.userData?.componentId);
      });

    if (hits.length > 0) {
      const compId = hits[0].object.userData.componentId;
      this.selectComponent(compId, { focusCamera: true });
      this.onComponentSelect(compId);
    }
  }

  selectComponent(componentId, { focusCamera = true } = {}) {
    if (!componentId || !this.parts.has(componentId)) return;
    this.allSelected = false;
    this.selectedId = componentId;
    this.hiddenIds.delete(componentId);

    const part = this.parts.get(componentId);
    if (part.userData.isAccessory) {
      part.visible = true;
    }

    // If selecting an internal component while assembled, gently crack open the cover so it's inspectable
    if (part.userData.stage >= 4 && this.explodeProgress < 0.35 && !this.isolatedId) {
      this.animateExplodeTo(0.65);
    }

    this.applyVisibilityAndMaterials();
    this.updateCallouts();

    if (focusCamera) {
      this.focusOnComponent(componentId);
    }
    this.emitState();
  }

  focusOnComponent(componentId) {
    const part = this.parts.get(componentId);
    if (!part) return;
    this.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(part);
    if (box.isEmpty()) return;

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z, 0.55);
    const dist = Math.min(Math.max(maxDim * 2.8, 2.0), 5.6);
    const dir = new THREE.Vector3(0.55, 0.32, 0.85).normalize();
    const targetPos = center.clone().addScaledVector(dir, dist);

    this.tweenCamera(targetPos, center);
  }

  setCameraPreset(preset, { immediate = false } = {}) {
    if (!this.currentProduct) return;
    const dims = this.currentProduct.modelConfig.dimensions;
    const span = Math.max(dims.width, dims.height, dims.depth);
    const d = span * (preset === 'exploded' ? 2.45 : 1.78);
    const cy = this.modelRoot ? this.modelRoot.position.y : 0;
    const lookAt = new THREE.Vector3(0, cy, 0);

    const positions = {
      reset: new THREE.Vector3(d * 0.72, cy + d * 0.42, d * 0.96),
      front: new THREE.Vector3(0, cy + 0.15, d * 1.15),
      back: new THREE.Vector3(0, cy + 0.25, -d * 1.18),
      side: new THREE.Vector3(d * 1.22, cy + 0.2, 0.15),
      top: new THREE.Vector3(0.05, cy + d * 1.25, 0.35),
      exploded: new THREE.Vector3(d * 0.92, cy + d * 0.48, d * 1.02),
      closeup: new THREE.Vector3(d * 0.36, cy + d * 0.22, d * 0.65)
    };

    const targetPos = positions[preset] || positions.reset;
    if (preset === 'exploded' && this.explodeProgress < 0.85) {
      this.animateExplodeTo(1);
    }

    if (immediate || this.prefersReducedMotion) {
      this.camera.position.copy(targetPos);
      this.controls.target.copy(lookAt);
      this.controls.update();
      this.cameraTween = null;
    } else {
      this.tweenCamera(targetPos, lookAt);
    }
  }

  tweenCamera(endPos, endTarget) {
    if (this.prefersReducedMotion) {
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      return;
    }
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos: endPos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: endTarget.clone(),
      elapsed: 0,
      duration: 0.55
    };
  }

  setExplodeProgress(value) {
    const clamped = Math.max(0, Math.min(1, value));
    this.explodeProgress = clamped;

    this.parts.forEach((group) => {
      const stage = group.userData.stage || 1;
      // Staggered 10-stage separation window
      const stageStart = (stage - 1) * 0.065;
      const stageSpan = 0.415;
      const localT = Math.max(0, Math.min(1, (clamped - stageStart) / stageSpan));
      // Smoothstep easing
      const eased = localT * localT * (3 - 2 * localT);
      group.position.copy(group.userData.assembledPos).addScaledVector(group.userData.explodedOffset, eased);
    });

    const activeStage = this.getActiveStageInfo(clamped);
    this.onExplodeChange(clamped, activeStage);
  }

  getActiveStageInfo(progress) {
    if (progress <= 0.01) return null;
    const idx = Math.min(EXPLODE_STAGES.length - 1, Math.floor(progress * EXPLODE_STAGES.length));
    return EXPLODE_STAGES[idx];
  }

  animateExplodeTo(target) {
    this.isPlaying = false;
    if (this.prefersReducedMotion) {
      this.targetExplode = null;
      this.setExplodeProgress(target);
    } else {
      this.targetExplode = Math.max(0, Math.min(1, target));
    }
    this.emitState();
  }

  togglePlayPause() {
    this.targetExplode = null;
    this.isPlaying = !this.isPlaying;
    if (this.isPlaying) {
      if (this.explodeProgress >= 0.99) this.playDirection = -1;
      else if (this.explodeProgress <= 0.01) this.playDirection = 1;
    }
    this.emitState();
  }

  setAnimationSpeed(speed) {
    this.animationSpeed = Number(speed) || 1;
    this.emitState();
  }

  setGhostOthers(enabled) {
    this.ghostOthers = Boolean(enabled);
    this.applyVisibilityAndMaterials();
    this.emitState();
  }

  setShowLabels(enabled) {
    this.showLabels = Boolean(enabled);
    this.updateCallouts();
    this.emitState();
  }

  toggleComponentVisibility(componentId) {
    if (this.hiddenIds.has(componentId)) {
      this.hiddenIds.delete(componentId);
    } else {
      this.hiddenIds.add(componentId);
      if (this.isolatedId === componentId) this.isolatedId = null;
    }
    this.applyVisibilityAndMaterials();
    this.emitState();
  }

  isolateComponent(componentId) {
    if (!componentId) return;
    if (this.isolatedId === componentId) {
      this.isolatedId = null;
    } else {
      this.isolatedId = componentId;
      this.selectedId = componentId;
      this.hiddenIds.delete(componentId);
      this.focusOnComponent(componentId);
    }
    this.applyVisibilityAndMaterials();
    this.emitState();
  }

  selectAllComponents() {
    this.isolatedId = null;
    this.hiddenIds.clear();
    this.selectedId = null;
    this.allSelected = true;
    this.parts.forEach((p) => {
      if (p.userData.isAccessory) p.visible = true;
    });
    this.applyVisibilityAndMaterials();
    this.emitState();
  }

  showAllComponents() {
    this.isolatedId = null;
    this.hiddenIds.clear();
    this.parts.forEach((p) => {
      if (p.userData.isAccessory) p.visible = true;
    });
    this.applyVisibilityAndMaterials();
    this.emitState();
  }

  hideAllComponents() {
    this.isolatedId = null;
    this.selectedId = null;
    this.allSelected = false;
    this.parts.forEach((_, id) => this.hiddenIds.add(id));
    this.applyVisibilityAndMaterials();
    this.emitState();
  }

  resetSelection() {
    this.isolatedId = null;
    this.selectedId = null;
    this.allSelected = false;
    this.hiddenIds.clear();
    this.parts.forEach((p) => {
      if (p.userData.isAccessory) p.visible = false;
    });
    this.applyVisibilityAndMaterials();
    this.setCameraPreset('reset');
    this.emitState();
  }

  applyVisibilityAndMaterials() {
    this.parts.forEach((group, id) => {
      const isAccessory = Boolean(group.userData.isAccessory);
      const isSelected = this.allSelected || this.selectedId === id;

      if (this.isolatedId) {
        group.visible = id === this.isolatedId;
      } else if (this.hiddenIds.has(id)) {
        group.visible = false;
      } else if (isAccessory) {
        group.visible = isSelected || this.allSelected;
      } else {
        group.visible = true;
      }

      const shouldGhost = Boolean(this.selectedId && !this.allSelected && !this.isolatedId && this.ghostOthers && !isSelected);

      group.traverse((obj) => {
        if (!obj.isMesh || !obj.userData.originalMaterial) return;
        const baseMat = obj.userData.originalMaterial;

        if (isSelected) {
          if (!obj.userData.highlightMaterial) {
            const hi = baseMat.clone();
            hi.emissive = new THREE.Color(0x2b7a4e);
            hi.emissiveIntensity = 0.55;
            obj.userData.highlightMaterial = hi;
          }
          obj.material = obj.userData.highlightMaterial;
        } else if (shouldGhost) {
          if (!obj.userData.ghostMaterial) {
            const ghost = baseMat.clone();
            ghost.transparent = true;
            ghost.opacity = 0.17;
            ghost.depthWrite = false;
            obj.userData.ghostMaterial = ghost;
          }
          obj.material = obj.userData.ghostMaterial;
        } else {
          obj.material = baseMat;
        }
      });
    });
  }

  updateCallouts() {
    if (!this.calloutLayer || !this.camera || !this.modelRoot) return;
    this.calloutLayer.innerHTML = '';

    if (!this.showLabels) return;

    const targetIds = [];
    if (this.selectedId && this.parts.get(this.selectedId)?.visible) {
      targetIds.push(this.selectedId);
    } else if (this.explodeProgress > 0.25) {
      // Show clean callouts for key stages when exploded
      ['front-cover', 'keypad', 'main-control-pcb', 'dc-link-capacitors', 'igbt-module', 'heat-sink', 'cooling-fan'].forEach((id) => {
        if (this.parts.get(id)?.visible) targetIds.push(id);
      });
    }

    if (targetIds.length === 0) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const box = new THREE.Box3();
    const pos = new THREE.Vector3();

    this.scene.updateMatrixWorld(true);

    targetIds.forEach((id) => {
      const part = this.parts.get(id);
      if (!part) return;
      box.setFromObject(part);
      if (box.isEmpty()) return;
      box.getCenter(pos);
      pos.project(this.camera);
      if (pos.z > 1) return;

      const x = (pos.x * 0.5 + 0.5) * width;
      const y = (-pos.y * 0.5 + 0.5) * height;
      if (x < 24 || x > width - 24 || y < 24 || y > height - 24) return;

      const meta = this.componentMetaMap.get(id);
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = `viewer-callout-pin ${this.selectedId === id ? 'active' : ''}`;
      pin.style.left = `${x}px`;
      pin.style.top = `${y}px`;
      pin.innerHTML = `<span class="pin-dot"></span><span class="pin-label">${meta ? meta.name : id}</span>`;
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectComponent(id, { focusCamera: true });
        this.onComponentSelect(id);
      });
      this.calloutLayer.appendChild(pin);
    });
  }

  exportGlb() {
    if (!this.modelRoot) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      this.modelRoot,
      (result) => {
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `trivector-${this.currentProduct?.id || 'vfd'}-illustrative.glb`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      (err) => {
        this.onError(`GLB export failed: ${err?.message || 'Unknown error'}`);
      },
      { binary: true }
    );
  }

  emitState() {
    this.onStateChange({
      selectedId: this.selectedId,
      allSelected: this.allSelected,
      isolatedId: this.isolatedId,
      ghostOthers: this.ghostOthers,
      showLabels: this.showLabels,
      isPlaying: this.isPlaying,
      animationSpeed: this.animationSpeed,
      hiddenIds: new Set(this.hiddenIds)
    });
  }

  animate() {
    this.rafId = requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.isPlaying) {
      const next = this.explodeProgress + this.playDirection * dt * 0.28 * this.animationSpeed;
      if (next >= 1) {
        this.setExplodeProgress(1);
        this.playDirection = -1;
      } else if (next <= 0) {
        this.setExplodeProgress(0);
        this.playDirection = 1;
      } else {
        this.setExplodeProgress(next);
      }
    } else if (this.targetExplode !== null) {
      const diff = this.targetExplode - this.explodeProgress;
      if (Math.abs(diff) < 0.004) {
        this.setExplodeProgress(this.targetExplode);
        this.targetExplode = null;
      } else {
        this.setExplodeProgress(this.explodeProgress + diff * Math.min(1, dt * 6 * this.animationSpeed));
      }
    }

    if (this.cameraTween) {
      this.cameraTween.elapsed += dt;
      const t = Math.min(1, this.cameraTween.elapsed / this.cameraTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.cameraTween.startPos, this.cameraTween.endPos, ease);
      this.controls.target.lerpVectors(this.cameraTween.startTarget, this.cameraTween.endTarget, ease);
      if (t >= 1) this.cameraTween = null;
    }

    this.controls?.update();
    this.renderer?.render(this.scene, this.camera);
    this.updateCallouts();
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    const dom = this.renderer?.domElement;
    if (dom) {
      dom.removeEventListener('pointerdown', this._onPointerDown);
      dom.removeEventListener('pointerup', this._onPointerUp);
      dom.removeEventListener('pointermove', this._onPointerMove);
    }
    if (this.modelRoot) {
      disposeObject3D(this.modelRoot);
    }
    this.controls?.dispose();
    this.renderer?.dispose();
  }
}
