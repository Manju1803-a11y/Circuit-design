import { AC_DRIVE_PRODUCTS } from '../data/acDriveProducts.js';
import {
  AC_DRIVE_COMPONENTS,
  COMPONENT_CATEGORIES,
  EXPLODE_STAGES
} from '../data/acDriveComponents.js';

export function getAllProducts() {
  return AC_DRIVE_PRODUCTS;
}

export function getProductById(productId) {
  return AC_DRIVE_PRODUCTS.find((p) => p.id === productId) || AC_DRIVE_PRODUCTS[0];
}

export function filterProducts({ category = 'all', query = '' } = {}) {
  const normalized = query.trim().toLowerCase();
  return AC_DRIVE_PRODUCTS.filter((product) => {
    const catOk = category === 'all' || product.category === category;
    if (!catOk) return false;
    if (!normalized) return true;
    const haystack = [
      product.modelNumber,
      product.name,
      product.productFamily,
      product.shortDescription,
      product.voltage,
      product.phase,
      product.powerRange,
      product.controlType,
      ...(product.applications || [])
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

/**
 * Returns only components valid for the selected drive family.
 * Dynamically excludes items not supported on that model (e.g. STO on non-STO drives,
 * DC choke on micro frames, or feedback cards on open-loop drives).
 */
export function getComponentsForProduct(product) {
  const excluded = new Set(product?.excludedComponents || []);
  return AC_DRIVE_COMPONENTS.filter((comp) => !excluded.has(comp.id));
}

export function getCategoriesWithDynamicCounts(product) {
  const components = getComponentsForProduct(product);
  const counts = {};
  for (const cat of COMPONENT_CATEGORIES) {
    counts[cat.id] = 0;
  }
  for (const comp of components) {
    if (counts[comp.category] !== undefined) {
      counts[comp.category] += 1;
    }
  }
  return COMPONENT_CATEGORIES.map((cat) => ({
    ...cat,
    count: counts[cat.id]
  }));
}

export function getComponentById(product, componentId) {
  const available = getComponentsForProduct(product);
  return available.find((c) => c.id === componentId) || null;
}

export function getCategoryLabel(categoryId) {
  return COMPONENT_CATEGORIES.find((c) => c.id === categoryId)?.label || categoryId;
}

export function getExplodeStages() {
  return EXPLODE_STAGES;
}

/**
 * Resolves model-specific verified engineering facts for a given component,
 * cleanly distinguishing verified facts from generic VFD engineering notes.
 */
export function getModelComponentVerification(product, component) {
  if (!product || !component) return null;
  const isAccessory = component.category === 'accessories';
  const verifiedFacts = [];

  if (component.id === 'dc-choke' && product.modelConfig?.hasDcChoke) {
    verifiedFacts.push(`Built-in DC reactor verified for ${product.modelNumber} applicable frames (e.g., 400 V >= 18.5 kW on MD290/MD500-PLUS/MD520).`);
  }
  if (component.id === 'safety-interface' && product.modelConfig?.hasSto) {
    verifiedFacts.push(`Safe Torque Off (STO SIL 3 / PL e) verified for ${product.modelNumber}.`);
  }
  if ((component.id === 'feedback-interface' || component.id === 'encoder-interface') && product.modelConfig?.hasFeedbackCard) {
    verifiedFacts.push(`Closed-loop PG encoder feedback supported on ${product.modelNumber} for FVC operation.`);
  }
  if (component.id === 'main-control-pcb' && ['md200', 'md290', 'md500-plus'].includes(product.id)) {
    verifiedFacts.push(`Class 3C3 / 3S2 environmental PCB conformal coating verified for ${product.modelNumber}.`);
  }
  if (component.id === 'rs485-modbus') {
    verifiedFacts.push(`Onboard RS-485 Modbus-RTU communication supported on ${product.modelNumber}.`);
  }
  if (component.id === 'emi-filter' && product.id === 'md800') {
    verifiedFacts.push('Built-in Category C2 EMC filter verified in MD800 Flyer (v0.6).');
  }
  if (component.id === 'display' && product.id === 'md520') {
    verifiedFacts.push('Color LED/LCD keypad option verified in MD520 Brochure (V0.4).');
  }

  return {
    isOptionalAccessory: isAccessory,
    verifiedStatus:
      verifiedFacts.length > 0
        ? 'Verified Model Feature + Generic Illustrative Geometry'
        : isAccessory
          ? 'Optional External Accessory (Sold Separately)'
          : 'Generic Illustrative VFD Architecture (Internal CAD Not Manufacturer Verified)',
    verifiedFacts,
    datasheetUrl: product.brochureUrl || product.documentation?.[0]?.url || null,
    datasheetLabel: product.brochureUrl
      ? `${product.modelNumber} Official Brochure (PDF)`
      : product.documentation?.[0]?.title || 'Contact triVector for Datasheet'
  };
}
