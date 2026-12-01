import * as THREE from 'three';

/**
 * Procedural 3D Industrial AC Drive (VFD) Builder.
 *
 * Generates distinct external geometry variants for all eight INOVANCE families
 * (MD200, MD290, MD310, MD500-PLUS, MD520, MD800, MD810, MD880) alongside a
 * modular, 10-stage explodable internal engineering assembly.
 *
 * Note: Internal PCB/power arrangements are generic illustrative engineering
 * models (not manufacturer CAD geometry).
 */

function createCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPcbTexture() {
  return createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#145a3a';
    ctx.fillRect(0, 0, w, h);
    // Subtle FR-4 weave grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let i = 0; i < w; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    // Copper routing buses
    ctx.strokeStyle = '#2da86b';
    ctx.lineWidth = 3;
    for (let i = 28; i < w - 24; i += 24) {
      ctx.beginPath();
      ctx.moveTo(24, i);
      ctx.lineTo(w * 0.45, i);
      ctx.lineTo(w * 0.55, i + 10);
      ctx.lineTo(w - 24, i + 10);
      ctx.stroke();
    }
    // Gold via pads & silkscreen markings
    ctx.fillStyle = '#e5be53';
    for (let x = 36; x < w - 30; x += 36) {
      for (let y = 36; y < h - 30; y += 44) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(235,248,240,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = 'rgba(235,248,240,0.7)';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('CTRL-REV-IND  CONFORMAL COATED', 28, 42);
  });
}

function createDisplayTexture(modelNumber, style) {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    const isColorLcd = style === 'color-lcd';
    const isGreenLed = style === 'green-led-rectifier';
    ctx.fillStyle = isColorLcd ? '#0b1926' : '#0b1014';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = isColorLcd ? '#2596be' : '#2a333b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    if (isColorLcd) {
      ctx.fillStyle = '#114d74';
      ctx.fillRect(14, 14, w - 28, 42);
      ctx.fillStyle = '#8ef0ff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(`${modelNumber}  LOCAL / SVC`, 26, 42);
      ctx.fillStyle = '#eefaff';
      ctx.font = 'bold 88px monospace';
      ctx.fillText('50.00', 36, 152);
      ctx.font = 'bold 34px sans-serif';
      ctx.fillStyle = '#4ad7a3';
      ctx.fillText('Hz', 330, 152);
      ctx.fillStyle = '#9ac6db';
      ctx.font = '22px monospace';
      ctx.fillText('RUN  |  I: 12.4 A   DC: 540 V', 28, 214);
    } else {
      ctx.fillStyle = isGreenLed ? '#65ff8f' : '#ff473d';
      ctx.shadowColor = isGreenLed ? 'rgba(101,255,143,0.6)' : 'rgba(255,71,61,0.55)';
      ctx.shadowBlur = 14;
      ctx.font = 'bold 116px monospace';
      ctx.fillText('50.00', 48, 155);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#9aa8b4';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Hz   RPM   A   V   %', 48, 218);
    }
  });
}

function createBadgeTexture(modelNumber, accentHex) {
  return createCanvasTexture(512, 140, (ctx, w, h) => {
    ctx.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 62px Arial, sans-serif';
    ctx.fillText('INOVANCE', 28, 86);
    ctx.font = 'bold 28px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(modelNumber, 342, 84);
  });
}

function createWarningLabelTexture(modelNumber) {
  return createCanvasTexture(384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#24292e';
    ctx.fillRect(0, 0, w, h);
    // Yellow safety triangles
    const drawTri = (cx, cy, sym) => {
      ctx.fillStyle = '#f5c400';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28);
      ctx.lineTo(cx + 30, cy + 24);
      ctx.lineTo(cx - 30, cy + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(sym, cx - 7, cy + 16);
    };
    drawTri(64, 62, '!');
    drawTri(64, 142, '⚡');
    ctx.fillStyle = '#d8e0e6';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('READ MANUAL BEFORE USE', 112, 68);
    ctx.fillText('DISCHARGE WAIT: 10 MIN', 112, 148);
    ctx.fillStyle = '#95a3b0';
    ctx.font = '16px monospace';
    ctx.fillText(`${modelNumber} | ILLUSTRATIVE MODEL`, 26, 224);
  });
}

function createRatingPlateTexture(modelNumber) {
  return createCanvasTexture(384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#eff3f5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c4954';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#0b85c9';
    ctx.fillRect(16, 16, w - 32, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText(`INOVANCE ${modelNumber}`, 30, 58);
    ctx.fillStyle = '#17232c';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('ILLUSTRATIVE 3D MODEL', 28, 122);
    ctx.font = '17px monospace';
    ctx.fillText('Verify exact nameplate ratings,', 28, 162);
    ctx.fillText('frame size, and certifications', 28, 188);
    ctx.fillText('in official manufacturer manual.', 28, 214);
    ctx.strokeStyle = '#9fb0bc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 244);
    ctx.lineTo(w - 24, 244);
    ctx.stroke();
    ctx.fillStyle = '#2d4438';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('triVector Solutions', 28, 290);
    ctx.font = '16px sans-serif';
    ctx.fillText('Bengaluru, India', 28, 320);
  });
}

function createBrushedMetalTexture(baseHex = '#a8b2ba') {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const alpha = ((y * 17) % 10) * 0.012;
      ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(0, y, w, 1);
    }
  });
}

function makePartGroup(id, stage, explodedOffset, isAccessory = false) {
  const group = new THREE.Group();
  group.name = id;
  group.userData = {
    componentId: id,
    stage,
    assembledPos: new THREE.Vector3(0, 0, 0),
    explodedOffset: explodedOffset.clone(),
    isAccessory
  };
  if (isAccessory) {
    group.visible = false;
  }
  return group;
}

function tagMeshRecursive(root, componentId) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.componentId = componentId;
      if (obj.material && !obj.userData.originalMaterial) {
        obj.userData.originalMaterial = obj.material;
      }
    }
  });
}

function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rTop, rBot, h, segs, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

/**
 * Builds the complete interactive 3D drive assembly for a specific INOVANCE product.
 */
export function buildVfdModel(product) {
  const cfg = product.modelConfig;
  const { width: W, height: H, depth: D } = cfg.dimensions;
  const excluded = new Set(product.excludedComponents || []);

  const root = new THREE.Group();
  root.name = `vfd-${product.id}`;

  // Shared procedural textures
  const pcbTex = createPcbTexture();
  const displayTex = createDisplayTexture(product.modelNumber, cfg.keypadStyle);
  const badgeTex = createBadgeTexture(product.modelNumber, cfg.accentColor);
  const warnTex = createWarningLabelTexture(product.modelNumber);
  const plateTex = createRatingPlateTexture(product.modelNumber);
  const alumTex = createBrushedMetalTexture('#b7c1c9');

  // Shared industrial PBR materials
  const mats = {
    bodyPrimary: new THREE.MeshStandardMaterial({ color: cfg.primaryColor, roughness: 0.45, metalness: 0.28 }),
    bodyDark: new THREE.MeshStandardMaterial({ color: cfg.secondaryColor, roughness: 0.52, metalness: 0.25 }),
    steel: new THREE.MeshStandardMaterial({ map: alumTex, color: 0xc2cbd2, roughness: 0.34, metalness: 0.85 }),
    heatsink: new THREE.MeshStandardMaterial({ map: alumTex, color: 0xd0d7dd, roughness: 0.28, metalness: 0.88 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc9733b, roughness: 0.26, metalness: 0.92 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xdab24c, roughness: 0.25, metalness: 0.9 }),
    pcb: new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.48, metalness: 0.14 }),
    pcbBlue: new THREE.MeshStandardMaterial({ color: 0x164a70, roughness: 0.48, metalness: 0.14 }),
    blackPlastic: new THREE.MeshStandardMaterial({ color: 0x181b1f, roughness: 0.6, metalness: 0.08 }),
    silverKey: new THREE.MeshStandardMaterial({ color: 0xd7dde2, roughness: 0.38, metalness: 0.4 }),
    greenBtn: new THREE.MeshStandardMaterial({ color: 0x179a66, roughness: 0.38, metalness: 0.1 }),
    redBtn: new THREE.MeshStandardMaterial({ color: 0xd63b3b, roughness: 0.38, metalness: 0.1 }),
    amberLed: new THREE.MeshStandardMaterial({ color: 0x22d17a, emissive: 0x169c56, emissiveIntensity: 0.8 }),
    faultLed: new THREE.MeshStandardMaterial({ color: 0x613030, emissive: 0x301010, emissiveIntensity: 0.3 }),
    blueAccent: new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.35, metalness: 0.18 }),
    orangeConn: new THREE.MeshStandardMaterial({ color: 0xe67a22, roughness: 0.45, metalness: 0.08 }),
    greenConn: new THREE.MeshStandardMaterial({ color: 0x249c5d, roughness: 0.45, metalness: 0.08 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xded9ce, roughness: 0.72, metalness: 0.04 }),
    capSleeve: new THREE.MeshStandardMaterial({ color: 0x1b2b4a, roughness: 0.32, metalness: 0.35 }),
    ferrite: new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.65, metalness: 0.2 }),
    earthYellowGreen: new THREE.MeshStandardMaterial({ color: 0x7cb518, roughness: 0.45, metalness: 0.15 }),
    badge: new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.35, metalness: 0.15 }),
    display: new THREE.MeshStandardMaterial({ map: displayTex, roughness: 0.18, metalness: 0.1, emissive: 0xffffff, emissiveMap: displayTex, emissiveIntensity: 0.35 }),
    warn: new THREE.MeshStandardMaterial({ map: warnTex, roughness: 0.45, metalness: 0.05 }),
    plate: new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4, metalness: 0.15 }),
    silicon: new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.42, metalness: 0.2 })
  };

  const parts = new Map();
  const register = (id, stage, offset, buildFn, isAccessory = false) => {
    if (excluded.has(id)) return null;
    const g = makePartGroup(id, stage, offset, isAccessory);
    buildFn(g);
    tagMeshRecursive(g, id);
    root.add(g);
    parts.set(id, g);
    return g;
  };

  const frontZ = D * 0.5;
  const rearZ = -D * 0.5;
  const hsZ = -D * 0.24;
  const powerZ = -D * 0.03;
  const gateZ = D * 0.14;
  const ctrlZ = D * 0.28;

  // =========================================================================
  // 1. EXTERNAL COMPONENTS
  // =========================================================================
  register('rear-cover', 10, new THREE.Vector3(0, 0, -1.55), (g) => {
    addBox(g, W * 0.96, H * 0.96, D * 0.12, mats.bodyDark, 0, 0, rearZ + D * 0.06);
  });

  register('mounting-bracket', 10, new THREE.Vector3(0, 0.25, -1.7), (g) => {
    const bw = W * 0.88;
    const bh = H * 0.09;
    addBox(g, bw, bh, 0.04, mats.steel, 0, H * 0.5 + bh * 0.35, rearZ + 0.02);
    addBox(g, bw, bh, 0.04, mats.steel, 0, -H * 0.5 - bh * 0.35, rearZ + 0.02);
    // Mounting ear bolts
    [-bw * 0.38, bw * 0.38].forEach((mx) => {
      addCyl(g, 0.035, 0.035, 0.05, 12, mats.blackPlastic, mx, H * 0.5 + bh * 0.35, rearZ + 0.02, Math.PI / 2);
      addCyl(g, 0.035, 0.035, 0.05, 12, mats.blackPlastic, mx, -H * 0.5 - bh * 0.35, rearZ + 0.02, Math.PI / 2);
    });
    if (cfg.chassisStyle === 'md810-modular') {
      // Chrome top lifting handles seen in MD810 photo
      for (let i = -1; i <= 1; i += 2) {
        addBox(g, 0.28, 0.05, 0.04, mats.steel, i * W * 0.22, H * 0.5 + 0.07, 0);
      }
    }
  });

  register('side-panel', 1, new THREE.Vector3(-0.75, 0, 0.35), (g) => {
    const wallT = 0.045;
    addBox(g, wallT, H * 0.96, D * 0.66, mats.bodyPrimary, -W * 0.5 + wallT * 0.5, 0, D * 0.06);
    addBox(g, wallT, H * 0.96, D * 0.66, mats.bodyPrimary, W * 0.5 - wallT * 0.5, 0, D * 0.06);
  });

  register('ventilation-grille', 1, new THREE.Vector3(0.75, 0, 0.35), (g) => {
    for (let i = 0; i < 6; i++) {
      const y = -H * 0.1 + i * (H * 0.075);
      addBox(g, 0.03, H * 0.035, D * 0.28, mats.blackPlastic, -W * 0.505, y, 0.04);
      addBox(g, 0.03, H * 0.035, D * 0.28, mats.blackPlastic, W * 0.505, y, 0.04);
    }
    // Lower intake louver
    for (let i = 0; i < 4; i++) {
      addBox(g, W * 0.62, 0.025, 0.03, mats.blackPlastic, 0, -H * 0.36 + i * 0.055, frontZ + 0.005);
    }
  });

  register('front-cover', 1, new THREE.Vector3(0, 0, 1.45), (g) => {
    if (cfg.chassisStyle === 'md800-bookrack') {
      // MD800: Left rectifier/control module + 3 slim book-style inverter modules
      const modW = W / 4;
      for (let m = 0; m < 4; m++) {
        const cx = -W * 0.5 + modW * (m + 0.5);
        addBox(g, modW * 0.94, H * 0.96, 0.07, mats.bodyPrimary, cx, 0, frontZ - 0.02);
        // Signature vertical blue stripe on each MD800 inverter module
        addBox(g, modW * 0.14, H * 0.9, 0.02, mats.blueAccent, cx - modW * 0.34, 0, frontZ + 0.02);
        if (m > 0) {
          // Orange top DC jumper block
          addBox(g, modW * 0.34, 0.12, 0.16, mats.orangeConn, cx, H * 0.49, frontZ - 0.12);
        }
      }
      addBox(g, W * 0.23, 0.14, 0.03, mats.badge, -W * 0.37, H * 0.4, frontZ + 0.022);
    } else if (cfg.chassisStyle === 'md810-modular') {
      // MD810: Left dark rectifier + 3 light-grey ribbed inverter bays with blue stripe
      const modW = W / 4;
      for (let m = 0; m < 4; m++) {
        const cx = -W * 0.5 + modW * (m + 0.5);
        const faceMat = m === 0 ? mats.bodyDark : mats.bodyPrimary;
        addBox(g, modW * 0.96, H * 0.84, 0.08, faceMat, cx, H * 0.05, frontZ - 0.02);
        // Signature blue vertical stripe & black top bezel
        addBox(g, modW * 0.13, H * 0.78, 0.02, mats.blueAccent, cx + modW * 0.25, H * 0.05, frontZ + 0.025);
        addBox(g, modW * 0.24, H * 0.22, 0.03, mats.blackPlastic, cx + modW * 0.25, H * 0.34, frontZ + 0.03);
        // Lower dark bus plenum
        addBox(g, modW * 0.96, H * 0.14, 0.14, mats.bodyDark, cx, -H * 0.43, frontZ - 0.04);
      }
      addBox(g, W * 0.22, 0.14, 0.025, mats.badge, -W * 0.37, H * 0.41, frontZ + 0.045);
    } else if (cfg.chassisStyle === 'md880-cabinet') {
      // MD880: Tall modular cabinet bay with charcoal vertical bar & lower mesh
      addBox(g, W * 0.47, H * 0.96, 0.08, mats.bodyPrimary, -W * 0.24, 0, frontZ - 0.02);
      addBox(g, W * 0.47, H * 0.96, 0.08, mats.bodyPrimary, W * 0.24, 0, frontZ - 0.02);
      addBox(g, W * 0.08, H * 0.88, 0.03, mats.bodyDark, 0.05, 0, frontZ + 0.025);
      // Door handle
      addBox(g, 0.06, 0.28, 0.06, mats.blackPlastic, -W * 0.42, -0.05, frontZ + 0.04);
      addBox(g, 0.06, 0.28, 0.06, mats.blackPlastic, W * 0.06, -0.05, frontZ + 0.04);
      addBox(g, W * 0.32, 0.14, 0.025, mats.badge, W * 0.24, H * 0.38, frontZ + 0.03);
    } else {
      // Single-axis drive enclosures (MD200, MD290, MD310, MD500-PLUS, MD520)
      const faceH = cfg.exposedBottomTerminals ? H * 0.78 : H * 0.95;
      const faceY = cfg.exposedBottomTerminals ? H * 0.09 : 0;
      addBox(g, W * 0.96, faceH, 0.08, mats.bodyPrimary, 0, faceY, frontZ - 0.02);

      if (cfg.chassisStyle === 'md290-stepped') {
        addBox(g, W * 0.92, H * 0.16, 0.06, mats.bodyDark, 0, H * 0.41, frontZ - 0.01);
      } else if (cfg.chassisStyle === 'md520-modern') {
        // Signature vertical charcoal accent bar
        addBox(g, W * 0.22, H * 0.88, 0.03, mats.bodyDark, W * 0.22, 0, frontZ + 0.02);
      } else if (cfg.chassisStyle === 'md500-industrial') {
        addBox(g, W * 0.04, H * 0.86, 0.02, mats.bodyDark, -W * 0.06, 0, frontZ + 0.02);
      }

      const badgeX = cfg.keypadPlacement === 'right' ? W * 0.18 : cfg.keypadPlacement === 'center' ? 0 : -W * 0.18;
      const badgeW = W * 0.44;
      addBox(g, badgeW, 0.16, 0.02, mats.badge, badgeX, H * 0.40, frontZ + 0.03);
    }
  });

  register('product-label', 1, new THREE.Vector3(0.9, -0.1, 0.6), (g) => {
    // Side nameplate
    addBox(g, 0.015, H * 0.36, D * 0.38, mats.plate, W * 0.505, 0, -0.05);
    // Front safety warning decal
    const wy = cfg.exposedBottomTerminals ? -H * 0.13 : -H * 0.28;
    const wx = cfg.keypadPlacement === 'right' ? -W * 0.2 : 0;
    addBox(g, W * 0.34, H * 0.15, 0.015, mats.warn, wx, wy, frontZ + 0.03);
  });

  register('enclosure-screws', 1, new THREE.Vector3(0, 0, 1.65), (g) => {
    const corners = [
      [-W * 0.43, H * 0.43],
      [W * 0.43, H * 0.43],
      [-W * 0.43, -H * 0.34],
      [W * 0.43, -H * 0.34]
    ];
    corners.forEach(([sx, sy]) => {
      addCyl(g, 0.022, 0.022, 0.03, 12, mats.steel, sx, sy, frontZ + 0.035, Math.PI / 2);
    });
  });

  // Keypad coordinates adapt per model family
  const kpX =
    cfg.keypadPlacement === 'right'
      ? W * 0.18
      : cfg.keypadPlacement === 'rectifier-module'
        ? -W * 0.34
        : cfg.keypadPlacement === 'cabinet-door'
          ? -W * 0.24
          : 0;
  const kpY = H * 0.17;
  const kpW = Math.min(W * 0.46, 0.82);
  const kpH = Math.min(H * 0.33, 0.92);
  const kpZ = frontZ + 0.05;

  register('keypad', 2, new THREE.Vector3(0, 0.22, 1.9), (g) => {
    const bezelMat = cfg.keypadStyle === 'color-lcd' ? mats.blackPlastic : mats.silverKey;
    addBox(g, kpW, kpH, 0.055, bezelMat, kpX, kpY, kpZ);
    // Tactile navigation keys (PRG, ENTER, MF.K, UP, DOWN, RIGHT)
    const keyPositions = [
      [-kpW * 0.28, -kpH * 0.04],
      [0, -kpH * 0.04],
      [kpW * 0.28, -kpH * 0.04],
      [-kpW * 0.28, -kpH * 0.20],
      [0, -kpH * 0.20],
      [kpW * 0.28, -kpH * 0.20]
    ];
    keyPositions.forEach(([kx, ky]) => {
      addCyl(g, kpW * 0.08, kpW * 0.08, 0.025, 16, mats.bodyDark, kpX + kx, kpY + ky, kpZ + 0.028, Math.PI / 2);
    });
  });

  register('display', 2, new THREE.Vector3(0, 0.32, 2.02), (g) => {
    addBox(g, kpW * 0.84, kpH * 0.28, 0.025, mats.display, kpX, kpY + kpH * 0.24, kpZ + 0.026);
  });

  register('start-button', 2, new THREE.Vector3(-0.14, 0.18, 2.04), (g) => {
    addBox(g, kpW * 0.24, kpH * 0.12, 0.03, mats.greenBtn, kpX - kpW * 0.25, kpY - kpH * 0.36, kpZ + 0.028);
  });

  register('stop-button', 2, new THREE.Vector3(0.14, 0.18, 2.04), (g) => {
    addBox(g, kpW * 0.24, kpH * 0.12, 0.03, mats.redBtn, kpX + kpW * 0.25, kpY - kpH * 0.36, kpZ + 0.028);
  });

  register('run-indicator', 2, new THREE.Vector3(-0.08, 0.38, 2.04), (g) => {
    addCyl(g, 0.018, 0.018, 0.025, 12, mats.amberLed, kpX - kpW * 0.24, kpY + kpH * 0.43, kpZ + 0.028, Math.PI / 2);
  });

  register('fault-indicator', 2, new THREE.Vector3(0.08, 0.38, 2.04), (g) => {
    addCyl(g, 0.018, 0.018, 0.025, 12, mats.faultLed, kpX + kpW * 0.24, kpY + kpH * 0.43, kpZ + 0.028, Math.PI / 2);
  });

  // Terminal Strip Group (Stage 3)
  const termY = -H * 0.41;
  register('control-terminals', 3, new THREE.Vector3(0, -0.32, 1.35), (g) => {
    addBox(g, W * 0.72, 0.11, 0.16, mats.greenConn, 0, termY + 0.19, ctrlZ + 0.12);
    for (let i = -5; i <= 5; i++) {
      addCyl(g, 0.014, 0.014, 0.03, 8, mats.steel, i * (W * 0.055), termY + 0.23, ctrlZ + 0.14);
    }
  });

  register('input-terminals', 3, new THREE.Vector3(-0.45, -0.45, 1.15), (g) => {
    addBox(g, W * 0.34, 0.16, 0.22, mats.blackPlastic, -W * 0.21, termY, frontZ - 0.14);
    for (let i = 0; i < 3; i++) {
      addBox(g, W * 0.08, 0.08, 0.14, mats.copper, -W * 0.31 + i * (W * 0.1), termY, frontZ - 0.08);
    }
  });

  register('output-terminals', 3, new THREE.Vector3(0.45, -0.45, 1.15), (g) => {
    addBox(g, W * 0.34, 0.16, 0.22, mats.blackPlastic, W * 0.21, termY, frontZ - 0.14);
    for (let i = 0; i < 3; i++) {
      addBox(g, W * 0.08, 0.08, 0.14, mats.copper, W * 0.11 + i * (W * 0.1), termY, frontZ - 0.08);
    }
  });

  register('ground-terminal', 3, new THREE.Vector3(0, -0.55, 1.15), (g) => {
    addBox(g, 0.12, 0.1, 0.14, mats.earthYellowGreen, 0, termY - 0.03, frontZ - 0.14);
    addCyl(g, 0.025, 0.025, 0.06, 12, mats.copper, 0, termY - 0.03, frontZ - 0.06, Math.PI / 2);
  });

  // =========================================================================
  // 2. CONTROL ELECTRONICS & COMMUNICATION (Stages 4 & 5)
  // =========================================================================
  register('main-control-pcb', 4, new THREE.Vector3(0, 0.22, 0.92), (g) => {
    addBox(g, W * 0.72, H * 0.44, 0.035, mats.pcb, 0, H * 0.14, ctrlZ);
  });

  register('microcontroller', 4, new THREE.Vector3(0, 0.24, 1.05), (g) => {
    addBox(g, 0.22, 0.22, 0.035, mats.silicon, -0.04, H * 0.16, ctrlZ + 0.03);
    addBox(g, 0.25, 0.25, 0.012, mats.steel, -0.04, H * 0.16, ctrlZ + 0.02);
  });

  register('memory-module', 4, new THREE.Vector3(0.22, 0.26, 1.05), (g) => {
    addBox(g, 0.11, 0.09, 0.03, mats.blackPlastic, 0.18, H * 0.22, ctrlZ + 0.028);
  });

  register('io-interface-pcb', 4, new THREE.Vector3(0, -0.1, 0.95), (g) => {
    addBox(g, W * 0.68, H * 0.16, 0.03, mats.pcb, 0, -H * 0.16, ctrlZ + 0.02);
    for (let i = -3; i <= 3; i++) {
      addBox(g, 0.06, 0.08, 0.035, mats.orangeConn, i * 0.12, -H * 0.16, ctrlZ + 0.045);
    }
  });

  register('protection-circuit', 4, new THREE.Vector3(-0.25, 0.18, 1.05), (g) => {
    addBox(g, 0.14, 0.12, 0.03, mats.silicon, -W * 0.22, H * 0.06, ctrlZ + 0.03);
  });

  register('communication-pcb', 4, new THREE.Vector3(-0.48, 0.25, 0.96), (g) => {
    addBox(g, W * 0.24, H * 0.24, 0.028, mats.pcbBlue, -W * 0.22, H * 0.22, ctrlZ + 0.045);
  });

  register('rs485-modbus', 3, new THREE.Vector3(-0.32, -0.22, 1.2), (g) => {
    addBox(g, 0.13, 0.11, 0.11, mats.silverKey, -W * 0.24, -H * 0.24, ctrlZ + 0.08);
    addBox(g, 0.08, 0.07, 0.04, mats.blackPlastic, -W * 0.24, -H * 0.24, ctrlZ + 0.13);
  });

  register('fieldbus-option', 4, new THREE.Vector3(-0.55, 0.22, 1.06), (g) => {
    // Dual RJ45 + USB housing
    addBox(g, 0.14, 0.12, 0.09, mats.steel, -W * 0.23, H * 0.18, ctrlZ + 0.08);
    addBox(g, 0.14, 0.12, 0.09, mats.steel, -W * 0.23, H * 0.31, ctrlZ + 0.08);
  });

  register('feedback-interface', 4, new THREE.Vector3(0.48, 0.22, 1.0), (g) => {
    addBox(g, W * 0.22, H * 0.22, 0.028, mats.pcbBlue, W * 0.22, H * 0.2, ctrlZ + 0.045);
    addBox(g, 0.14, 0.07, 0.06, mats.gold, W * 0.22, H * 0.12, ctrlZ + 0.075);
  });

  register('safety-interface', 4, new THREE.Vector3(0.45, -0.05, 1.05), (g) => {
    addBox(g, 0.16, 0.14, 0.08, mats.orangeConn, W * 0.23, -H * 0.04, ctrlZ + 0.06);
  });

  // Stage 5: Gate Driver Plane
  register('gate-driver-pcb', 5, new THREE.Vector3(0, 0, 0.56), (g) => {
    addBox(g, W * 0.78, H * 0.62, 0.035, mats.pcb, 0, 0.02, gateZ);
  });

  register('gate-driver', 5, new THREE.Vector3(0, -0.06, 0.65), (g) => {
    for (let i = -2; i <= 2; i++) {
      addBox(g, 0.09, 0.07, 0.04, mats.silicon, i * 0.16, -0.06, gateZ + 0.035);
    }
  });

  register('auxiliary-psu', 5, new THREE.Vector3(0.38, 0.2, 0.65), (g) => {
    addBox(g, 0.22, 0.22, 0.14, mats.orangeConn, W * 0.22, H * 0.16, gateZ + 0.07);
    addCyl(g, 0.06, 0.06, 0.16, 16, mats.capSleeve, W * 0.22, H * 0.01, gateZ + 0.07, Math.PI / 2);
  });

  register('temp-sensor-elec', 5, new THREE.Vector3(-0.32, -0.18, 0.65), (g) => {
    addBox(g, 0.1, 0.08, 0.04, mats.pcbBlue, -W * 0.2, -H * 0.16, gateZ + 0.035);
  });

  // =========================================================================
  // 3. POWER STAGE (Stages 6, 7, 8)
  // =========================================================================
  register('dc-link-capacitors', 6, new THREE.Vector3(0, 0.28, 0.25), (g) => {
    const count = W > 2.2 ? 6 : 4;
    const span = W * 0.58;
    for (let i = 0; i < count; i++) {
      const cx = -span * 0.5 + (span / (count - 1)) * i;
      addCyl(g, 0.11, 0.11, 0.42, 20, mats.capSleeve, cx, H * 0.16, powerZ + 0.05, Math.PI / 2);
      addCyl(g, 0.095, 0.095, 0.02, 20, mats.steel, cx, H * 0.16, powerZ + 0.265, Math.PI / 2);
    }
  });

  register('dc-busbars', 6, new THREE.Vector3(0, 0.1, 0.32), (g) => {
    addBox(g, W * 0.66, 0.06, 0.025, mats.copper, 0, H * 0.08, powerZ + 0.16);
    addBox(g, W * 0.66, 0.06, 0.025, mats.copper, 0, H * 0.22, powerZ + 0.14);
  });

  register('dc-choke', 6, new THREE.Vector3(-0.65, -0.1, 0.25), (g) => {
    addBox(g, 0.34, 0.34, 0.24, mats.steel, -W * 0.2, -H * 0.05, powerZ + 0.04);
    addCyl(g, 0.13, 0.13, 0.18, 20, mats.copper, -W * 0.2, -H * 0.05, powerZ + 0.04, 0, 0, Math.PI / 2);
  });

  register('ac-input-section', 7, new THREE.Vector3(-0.45, -0.3, 0.12), (g) => {
    addBox(g, W * 0.34, 0.12, 0.08, mats.copper, -W * 0.2, -H * 0.28, powerZ + 0.02);
  });

  register('emi-filter', 7, new THREE.Vector3(-0.35, -0.25, 0.2), (g) => {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 12, 24), mats.ferrite);
    torus.position.set(-W * 0.18, -H * 0.22, powerZ + 0.08);
    g.add(torus);
    addBox(g, 0.12, 0.08, 0.08, mats.blueAccent, -W * 0.04, -H * 0.22, powerZ + 0.08);
  });

  register('input-protection', 7, new THREE.Vector3(-0.55, -0.25, 0.24), (g) => {
    addBox(g, 0.18, 0.14, 0.05, mats.pcb, -W * 0.24, -H * 0.24, powerZ + 0.05);
  });

  register('input-fuse', 7, new THREE.Vector3(-0.65, -0.34, 0.28), (g) => {
    for (let i = 0; i < 3; i++) {
      addCyl(g, 0.025, 0.025, 0.14, 12, mats.ceramic, -W * 0.28 + i * 0.06, -H * 0.3, powerZ + 0.08);
    }
  });

  register('surge-protection', 7, new THREE.Vector3(-0.45, -0.34, 0.28), (g) => {
    for (let i = 0; i < 3; i++) {
      addCyl(g, 0.038, 0.038, 0.02, 16, mats.blueAccent, -W * 0.1 + i * 0.06, -H * 0.28, powerZ + 0.09, Math.PI / 2);
    }
  });

  register('rectifier-bridge', 7, new THREE.Vector3(-0.45, 0.02, -0.05), (g) => {
    addBox(g, W * 0.28, H * 0.16, 0.12, mats.silicon, -W * 0.18, 0, powerZ);
    addBox(g, W * 0.3, H * 0.17, 0.02, mats.copper, -W * 0.18, 0, powerZ - 0.06);
  });

  register('precharge-resistor', 7, new THREE.Vector3(-0.22, 0.14, 0.16), (g) => {
    addBox(g, 0.22, 0.08, 0.08, mats.ceramic, -W * 0.08, H * 0.04, powerZ + 0.08);
  });

  register('precharge-relay', 7, new THREE.Vector3(0.05, 0.14, 0.16), (g) => {
    addBox(g, 0.14, 0.12, 0.12, mats.blackPlastic, 0.06, H * 0.04, powerZ + 0.08);
  });

  register('igbt-module', 8, new THREE.Vector3(0.35, -0.02, -0.14), (g) => {
    addBox(g, W * 0.42, H * 0.22, 0.12, mats.silicon, W * 0.12, -H * 0.03, powerZ);
    addBox(g, W * 0.46, H * 0.24, 0.025, mats.copper, W * 0.12, -H * 0.03, powerZ - 0.065);
  });

  register('brake-chopper', 8, new THREE.Vector3(0.55, 0.05, -0.08), (g) => {
    addBox(g, 0.16, 0.14, 0.09, mats.silicon, W * 0.28, H * 0.04, powerZ);
  });

  register('current-sensor', 8, new THREE.Vector3(0.35, -0.24, 0.06), (g) => {
    for (let i = 0; i < 3; i++) {
      addBox(g, 0.08, 0.1, 0.09, mats.blueAccent, W * 0.06 + i * 0.11, -H * 0.19, powerZ + 0.04);
    }
  });

  register('voltage-sensor', 8, new THREE.Vector3(0.15, 0.22, 0.1), (g) => {
    addBox(g, 0.14, 0.08, 0.04, mats.pcb, 0.04, H * 0.15, powerZ + 0.04);
  });

  register('motor-output-section', 8, new THREE.Vector3(0.45, -0.32, 0.1), (g) => {
    for (let i = 0; i < 3; i++) {
      addBox(g, 0.045, 0.18, 0.04, mats.copper, W * 0.06 + i * 0.11, -H * 0.28, powerZ + 0.02);
    }
  });

  // =========================================================================
  // 4. COOLING & PROTECTION SYSTEM (Stages 9 & 10)
  // =========================================================================
  register('heat-sink', 9, new THREE.Vector3(0, 0, -0.78), (g) => {
    const hsW = cfg.exposedRearHeatsink ? W * 0.98 : W * 0.86;
    const hsH = H * 0.86;
    // Baseplate
    addBox(g, hsW, hsH, 0.07, mats.heatsink, 0, 0, hsZ + 0.06);
    // Vertical extruded fins
    const finCount = Math.max(9, Math.round(hsW * 7));
    for (let i = 0; i < finCount; i++) {
      const fx = -hsW * 0.47 + (hsW * 0.94 / (finCount - 1)) * i;
      addBox(g, 0.022, hsH, D * 0.24, mats.heatsink, fx, 0, hsZ - D * 0.09);
    }
  });

  register('thermal-sensor', 9, new THREE.Vector3(-0.25, -0.1, -0.72), (g) => {
    addBox(g, 0.08, 0.06, 0.04, mats.gold, W * 0.08, -H * 0.05, hsZ + 0.11);
  });

  register('airflow-channel', 9, new THREE.Vector3(0, 0.15, -0.92), (g) => {
    addBox(g, W * 0.88, 0.03, D * 0.24, mats.blackPlastic, 0, H * 0.43, hsZ - D * 0.08);
    addBox(g, 0.03, H * 0.84, D * 0.24, mats.blackPlastic, -W * 0.44, 0, hsZ - D * 0.08);
    addBox(g, 0.03, H * 0.84, D * 0.24, mats.blackPlastic, W * 0.44, 0, hsZ - D * 0.08);
  });

  register('cooling-fan', 10, new THREE.Vector3(0, -0.85, -0.75), (g) => {
    const fanR = Math.min(W * 0.26, 0.38);
    const fanY = -H * 0.46;
    const fanZ = hsZ - 0.08;
    // Fan shroud box
    addBox(g, fanR * 2.15, 0.1, fanR * 2.15, mats.blackPlastic, 0, fanY, fanZ);
    // Hub + 7 blades
    addCyl(g, fanR * 0.34, fanR * 0.34, 0.09, 18, mats.bodyDark, 0, fanY, fanZ);
    for (let b = 0; b < 7; b++) {
      const angle = (b / 7) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(fanR * 0.62, 0.018, fanR * 0.24), mats.bodyPrimary);
      blade.position.set(Math.cos(angle) * fanR * 0.56, fanY, fanZ + Math.sin(angle) * fanR * 0.56);
      blade.rotation.set(0.35, -angle, 0);
      g.add(blade);
    }
  });

  register('protective-earth', 10, new THREE.Vector3(0.4, -0.5, -1.2), (g) => {
    addBox(g, 0.06, H * 0.45, 0.025, mats.copper, W * 0.36, -H * 0.25, hsZ + 0.1);
  });

  register('thermal-protection', 9, new THREE.Vector3(-0.35, 0.05, -0.68), (g) => {
    addBox(g, 0.1, 0.08, 0.03, mats.orangeConn, -W * 0.05, -H * 0.08, hsZ + 0.11);
  });

  // =========================================================================
  // 5. OPTIONAL EXTERNAL ACCESSORIES (Hidden until explored/selected)
  // =========================================================================
  const accX = W * 0.92;
  register(
    'braking-resistor',
    10,
    new THREE.Vector3(0.35, 0.25, 0),
    (g) => {
      addBox(g, 0.38, 0.72, 0.24, mats.steel, accX, H * 0.22, -0.1);
      addBox(g, 0.32, 0.58, 0.04, mats.heatsink, accX, H * 0.22, 0.03);
    },
    true
  );

  register(
    'input-line-reactor',
    10,
    new THREE.Vector3(0.35, -0.15, 0),
    (g) => {
      addBox(g, 0.44, 0.44, 0.32, mats.steel, accX, -H * 0.22, -0.2);
      for (let i = -1; i <= 1; i++) {
        addCyl(g, 0.06, 0.06, 0.26, 16, mats.copper, accX + i * 0.12, -H * 0.22, -0.2);
      }
    },
    true
  );

  register(
    'output-reactor',
    10,
    new THREE.Vector3(0.55, -0.15, 0.2),
    (g) => {
      addBox(g, 0.44, 0.44, 0.32, mats.bodyDark, accX + 0.52, -H * 0.22, -0.2);
      for (let i = -1; i <= 1; i++) {
        addCyl(g, 0.06, 0.06, 0.26, 16, mats.copper, accX + 0.52 + i * 0.12, -H * 0.22, -0.2);
      }
    },
    true
  );

  register(
    'external-emc-filter',
    10,
    new THREE.Vector3(0.55, 0.25, 0.2),
    (g) => {
      addBox(g, 0.36, 0.64, 0.22, mats.steel, accX + 0.52, H * 0.22, -0.1);
      addBox(g, 0.28, 0.12, 0.05, mats.blueAccent, accX + 0.52, H * 0.36, 0.02);
    },
    true
  );

  register(
    'encoder-interface',
    4,
    new THREE.Vector3(0.55, 0.2, 0.7),
    (g) => {
      addBox(g, 0.26, 0.24, 0.05, mats.pcbBlue, accX, H * 0.02, 0.22);
      addBox(g, 0.16, 0.08, 0.06, mats.gold, accX, -H * 0.05, 0.26);
    },
    true
  );

  return { root, parts };
}

/**
 * Safely disposes all geometries, materials, and canvas textures in a Three.js subtree.
 */
export function disposeObject3D(root) {
  if (!root) return;
  const textures = new Set();
  const materials = new Set();
  const geometries = new Set();

  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    const matList = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    matList.forEach((m) => {
      materials.add(m);
      if (m.map) textures.add(m.map);
      if (m.emissiveMap) textures.add(m.emissiveMap);
    });
    ['originalMaterial', 'highlightMaterial', 'ghostMaterial'].forEach((key) => {
      const m = obj.userData?.[key];
      if (m) {
        materials.add(m);
        if (m.map) textures.add(m.map);
        if (m.emissiveMap) textures.add(m.emissiveMap);
      }
    });
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}
