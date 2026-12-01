const MATERIAL_MULTIPLIER = {
  'FR-4': 1.0,
  'High-Tg FR-4': 1.25,
  'Rogers 4350B': 2.6,
  Aluminum: 1.4,
  Polyimide: 2.2,
  CEM3: 0.9,
};

const FINISH_MULTIPLIER = {
  HASL: 1.0,
  'Lead-Free HASL': 1.08,
  ENIG: 1.35,
  OSP: 0.95,
  'Immersion Silver': 1.22,
  'Immersion Tin': 1.18,
};

function calculateQuotationPricing({
  layerCount = 2,
  boardLengthMm = 100,
  boardWidthMm = 100,
  quantity = 10,
  material = 'FR-4',
  surfaceFinish = 'HASL',
  assemblyRequired = false,
  componentCount = 0,
  testingRequired = 'E-Test',
  discountPercent = 0,
  gstRate = 18,
  manualAssemblyCost = null,
  manualTestingCharges = null,
  manualToolingCost = null,
}) {
  const qty = Math.max(1, Number(quantity) || 1);
  const layers = Math.max(1, Number(layerCount) || 2);
  const lengthMm = Math.max(5, Number(boardLengthMm) || 100);
  const widthMm = Math.max(5, Number(boardWidthMm) || 100);

  const areaSqCm = (lengthMm * widthMm) / 100;
  const matFactor = MATERIAL_MULTIPLIER[material] || 1.15;
  const finishFactor = FINISH_MULTIPLIER[surfaceFinish] || 1.1;

  // Volume discount tiers for fabrication unit pricing
  let volumeFactor = 1.0;
  if (qty >= 1000) volumeFactor = 0.55;
  else if (qty >= 250) volumeFactor = 0.68;
  else if (qty >= 50) volumeFactor = 0.82;
  else if (qty >= 10) volumeFactor = 0.92;

  const basePerSqCm = 2.4;
  const layerFactor = layers === 1 ? 0.75 : layers === 2 ? 1.0 : 1 + (layers - 2) * 0.42;

  const unitFabCost = Math.max(
    45,
    areaSqCm * basePerSqCm * layerFactor * matFactor * finishFactor * volumeFactor
  );
  const fabricationCost = round2(unitFabCost * qty);

  let assemblyCost = 0;
  if (manualAssemblyCost !== null && manualAssemblyCost !== undefined) {
    assemblyCost = round2(Number(manualAssemblyCost) || 0);
  } else if (assemblyRequired) {
    const compCount = Math.max(10, Number(componentCount) || 25);
    const setupFee = 2500;
    const perPlacement = 1.65;
    assemblyCost = round2(setupFee + qty * compCount * perPlacement);
  }

  let testingCharges = 0;
  if (manualTestingCharges !== null && manualTestingCharges !== undefined) {
    testingCharges = round2(Number(manualTestingCharges) || 0);
  } else {
    const testUpper = String(testingRequired || '').toUpperCase();
    let testPerBoard = 12;
    if (testUpper.includes('FCT') && testUpper.includes('ICT')) testPerBoard = 48;
    else if (testUpper.includes('FCT')) testPerBoard = 35;
    else if (testUpper.includes('ICT')) testPerBoard = 28;
    else if (testUpper.includes('AOI')) testPerBoard = 18;
    testingCharges = round2(600 + qty * testPerBoard);
  }

  const toolingNreCost =
    manualToolingCost !== null && manualToolingCost !== undefined
      ? round2(Number(manualToolingCost) || 0)
      : round2(layers >= 4 ? 4500 : 1800);

  const grossTotal = round2(fabricationCost + assemblyCost + testingCharges + toolingNreCost);
  const clampedDiscountPct = Math.min(50, Math.max(0, Number(discountPercent) || 0));
  const discountAmount = round2((grossTotal * clampedDiscountPct) / 100);
  const subtotal = round2(grossTotal - discountAmount);
  const effectiveGstRate = Math.max(0, Number(gstRate) ?? 18);
  const gstAmount = round2((subtotal * effectiveGstRate) / 100);
  const totalAmount = round2(subtotal + gstAmount);

  const leadTimeDays =
    (layers >= 6 ? 12 : layers >= 4 ? 8 : 5) +
    (assemblyRequired ? 4 : 0) +
    (qty >= 500 ? 4 : 0);

  return {
    areaSqCm: round2(areaSqCm),
    unitCostPerPcb: round2(subtotal / qty),
    fabricationCost,
    assemblyCost,
    testingCharges,
    toolingNreCost,
    discountPercent: clampedDiscountPct,
    discountAmount,
    subtotal,
    gstRate: effectiveGstRate,
    gstAmount,
    totalAmount,
    leadTimeDays,
  };
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

module.exports = {
  calculateQuotationPricing,
  MATERIAL_MULTIPLIER,
  FINISH_MULTIPLIER,
  round2,
};
