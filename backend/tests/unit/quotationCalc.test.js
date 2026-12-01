const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateQuotationPricing } = require('../../src/services/quotationCalcService');

test('calculateQuotationPricing computes fabrication, assembly, testing, discount, and GST accurately', () => {
  const result = calculateQuotationPricing({
    layerCount: 4,
    boardLengthMm: 120,
    boardWidthMm: 90,
    quantity: 100,
    material: 'FR-4',
    surfaceFinish: 'ENIG',
    assemblyRequired: true,
    componentCount: 50,
    testingRequired: 'FCT',
    discountPercent: 10,
    gstRate: 18,
  });

  assert.equal(result.areaSqCm, 108);
  assert.ok(result.fabricationCost > 0);
  assert.ok(result.assemblyCost > 2500);
  assert.ok(result.testingCharges > 600);
  assert.equal(result.toolingNreCost, 4500);

  const gross = result.fabricationCost + result.assemblyCost + result.testingCharges + result.toolingNreCost;
  const expectedDiscount = Math.round((gross * 10) / 100 * 100) / 100;
  assert.equal(result.discountAmount, expectedDiscount);
  assert.equal(result.subtotal, Math.round((gross - expectedDiscount) * 100) / 100);
  assert.equal(result.gstAmount, Math.round((result.subtotal * 18) / 100 * 100) / 100);
  assert.equal(result.totalAmount, Math.round((result.subtotal + result.gstAmount) * 100) / 100);
});

test('calculateQuotationPricing applies volume discount tiers for mass production', () => {
  const proto = calculateQuotationPricing({ layerCount: 2, quantity: 5 });
  const mass = calculateQuotationPricing({ layerCount: 2, quantity: 1000 });
  assert.ok(mass.unitCostPerPcb < proto.unitCostPerPcb);
});
