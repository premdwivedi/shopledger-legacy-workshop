'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// These are synthetic orders. Omitting gstRate models checkout's saved item shape.
const cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001-style mixed HSN lines print at 18% without a coupon',
    items: [
      { name: 'Rice', price: 90, qty: 1, hsn: '1006' },
      { name: 'Ghee', price: 520, qty: 1, hsn: '0405' },
    ],
    coupon: '',
    invoice: { subtotal: 610, discount: 0, tax: 109.80, cgst: 54.90, sgst: 54.90, total: 719.80 },
    checkout: { subtotal: 610, discount: 0, tax: 66.90, cgst: 33.45, sgst: 33.45, total: 676.90 },
    invoiceLines: [
      { hsn: '1006', gstPercent: 18, line: 90, lineTax: 16.20 },
      { hsn: '0405', gstPercent: 18, line: 520, lineTax: 93.60 },
    ],
    checkoutRates: [5, 12],
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002-style SAVE10 discounts the invoice after GST',
    items: [
      { name: 'Rice', price: 640, qty: 1, hsn: '1006' },
      { name: 'Sunflower oil', price: 190, qty: 2, hsn: '1512' },
    ],
    coupon: 'SAVE10',
    invoice: { subtotal: 1020, discount: 120.36, tax: 183.60, cgst: 91.80, sgst: 91.80, total: 1083.24 },
    checkout: { subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    invoiceLines: [
      { hsn: '1006', gstPercent: 18, line: 640, lineTax: 115.20 },
      { hsn: '1512', gstPercent: 18, line: 380, lineTax: 68.40 },
    ],
    checkoutRates: [5, 5],
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004-style SAVE10 exceeds the checkout cap on the invoice',
    items: [
      { name: 'Groundnut oil', price: 1120, qty: 2, hsn: '1508' },
    ],
    coupon: 'SAVE10',
    invoice: { subtotal: 2240, discount: 264.32, tax: 403.20, cgst: 201.60, sgst: 201.60, total: 2378.88 },
    checkout: { subtotal: 2240, discount: 150, tax: 104.50, cgst: 52.25, sgst: 52.25, total: 2194.50 },
    invoiceLines: [
      { hsn: '1508', gstPercent: 18, line: 2240, lineTax: 403.20 },
    ],
    checkoutRates: [5],
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008-style 18% lines with no coupon match checkout',
    items: [
      { name: 'Tea', price: 150, qty: 2, hsn: '0902' },
      { name: 'Coffee', price: 200, qty: 1, hsn: '0901', gstRate: 18 },
    ],
    coupon: '',
    invoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    checkout: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    invoiceLines: [
      { hsn: '0902', gstPercent: 18, line: 300, lineTax: 54 },
      { hsn: '0901', gstPercent: 18, line: 200, lineTax: 36 },
    ],
    checkoutRates: [18, 18],
  },
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const { items, coupon } = scenario;
    const { rows, ...invoiceTotals } = invoice.computeInvoiceFigures({ items, coupon });
    const { lines, taxable, ...checkoutTotals } = pricing.computeTotals(items, coupon);

    assert.deepEqual(invoiceTotals, scenario.invoice, 'invoice summary');
    assert.deepEqual(
      rows.map(({ hsn, gstPercent, line, lineTax }) => ({ hsn, gstPercent, line, lineTax })),
      scenario.invoiceLines,
      'printed line GST breakdown',
    );
    assert.deepEqual(checkoutTotals, scenario.checkout, 'checkout summary');
    assert.equal(taxable, scenario.checkout.subtotal - scenario.checkout.discount, 'checkout taxable base');
    assert.deepEqual(lines.map(({ gstPercent }) => gstPercent), scenario.checkoutRates, 'checkout line GST rates');
  });
}
