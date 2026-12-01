'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

test('invoice matches checkout for mixed GST slabs and capped SAVE10', () => {
  const items = [
    { name: 'Rice', price: 640, qty: 2, hsn: '1006' },
    { name: 'Ghee', price: 480, qty: 2, hsn: '0405' },
  ];
  const coupon = 'SAVE10';
  const checkout = pricing.computeTotals(items, coupon);
  const { rows, ...summary } = invoice.computeInvoiceFigures({ items, coupon });

  assert.equal(checkout.discount, 150);
  assert.deepEqual(summary, {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
  });
  assert.deepEqual(
    rows.map(({ gstPercent, lineTax }) => ({ gstPercent, tax: lineTax })),
    checkout.lines.map(({ gstPercent, tax }) => ({ gstPercent, tax })),
  );
});

// These are synthetic orders. Omitting gstRate models checkout's saved item shape.
const cases = [
  {
    name: '#1001-style invoice uses 5% and 12% HSN rates without a coupon',
    items: [
      { name: 'Rice', price: 90, qty: 1, hsn: '1006' },
      { name: 'Ghee', price: 520, qty: 1, hsn: '0405' },
    ],
    coupon: '',
    invoice: { subtotal: 610, discount: 0, tax: 66.90, cgst: 33.45, sgst: 33.45, total: 676.90 },
    checkout: { subtotal: 610, discount: 0, tax: 66.90, cgst: 33.45, sgst: 33.45, total: 676.90 },
    invoiceLines: [
      { hsn: '1006', gstPercent: 5, line: 90, lineTax: 4.50 },
      { hsn: '0405', gstPercent: 12, line: 520, lineTax: 62.40 },
    ],
    checkoutRates: [5, 12],
  },
  {
    name: '#1002-style invoice applies SAVE10 before GST',
    items: [
      { name: 'Rice', price: 640, qty: 1, hsn: '1006' },
      { name: 'Sunflower oil', price: 190, qty: 2, hsn: '1512' },
    ],
    coupon: 'SAVE10',
    invoice: { subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    checkout: { subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    invoiceLines: [
      { hsn: '1006', gstPercent: 5, line: 640, lineTax: 28.80 },
      { hsn: '1512', gstPercent: 5, line: 380, lineTax: 17.10 },
    ],
    checkoutRates: [5, 5],
  },
  {
    name: '#1004-style invoice honors the SAVE10 cap',
    items: [
      { name: 'Groundnut oil', price: 1120, qty: 2, hsn: '1508' },
    ],
    coupon: 'SAVE10',
    invoice: { subtotal: 2240, discount: 150, tax: 104.50, cgst: 52.25, sgst: 52.25, total: 2194.50 },
    checkout: { subtotal: 2240, discount: 150, tax: 104.50, cgst: 52.25, sgst: 52.25, total: 2194.50 },
    invoiceLines: [
      { hsn: '1508', gstPercent: 5, line: 2240, lineTax: 104.50 },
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
