/* ==========================================================================
   LGChem Trading & Manufacturing — 2026 Brand New & Refilling Pricelists
   Used by SalesDivisionPage for quick itemized quotes & order building.
   ========================================================================== */

const BRAND_NEW_GROUPS = [
  {
    category: 'Brand New — Dry Chemical (MAP)',
    code: 'DRY',
    items: [
      { size: '1.0 lbs.', price: 715 },
      { size: '3.0 lbs.', price: 1072.5 },
      { size: '5.0 lbs.', price: 1430 },
      { size: '10.0 lbs.', price: 2062.5 },
      { size: '15.0 lbs.', price: 2420 },
      { size: '20.0 lbs.', price: 2750 },
      { size: '50.0 lbs.', price: 9350 },
      { size: '100.0 lbs.', price: 15400 },
      { size: '200.0 lbs.', price: 20350 },
    ],
  },
  {
    category: 'Brand New — Dry Chemical Ceiling Mounted',
    code: 'DRY-CM',
    items: [
      { size: '10.0 lbs.', price: 3520 },
      { size: '20.0 lbs.', price: 4620 },
    ],
  },
  {
    category: 'Brand New — AFFF (Foam)',
    code: 'AFFF',
    items: [
      { size: '10.0 lbs.', price: 2145 },
      { size: '15.0 lbs.', price: 2475 },
      { size: '20.0 lbs.', price: 2832.5 },
      { size: '50.0 lbs.', price: 9790 },
      { size: '100.0 lbs.', price: 15372.5 },
      { size: '200.0 lbs.', price: 19800 },
    ],
  },
  {
    category: 'Brand New — HCFC 123',
    code: 'HCFC',
    items: [
      { size: '3.0 lbs.', price: 2832.5 },
      { size: '5.0 lbs.', price: 4400 },
      { size: '10.0 lbs.', price: 8800 },
      { size: '20.0 lbs.', price: 18590 },
      { size: '50.0 lbs.', price: 26290 },
      { size: '100.0 lbs.', price: 49500 },
    ],
  },
  {
    category: 'Brand New — HCFC 123 Ceiling Mounted',
    code: 'HCFC-CM',
    items: [
      { size: '10.0 lbs.', price: 12650 },
      { size: '20.0 lbs.', price: 14850 },
    ],
  },
  {
    category: 'Brand New — HCFC 123 Therman Type',
    code: 'HCFC-TH',
    items: [
      { size: '10.0 lbs.', price: 13200 },
      { size: '20.0 lbs.', price: 15400 },
    ],
  },
  {
    category: 'Brand New — HCF 236fa (Clean Agent)',
    code: 'HCF236',
    items: [
      { size: '3.0 lbs.', price: 4180 },
      { size: '5.0 lbs.', price: 5940 },
      { size: '10.0 lbs.', price: 9735 },
      { size: '15.0 lbs.', price: 12650 },
      { size: '20.0 lbs.', price: 14850 },
      { size: '50.0 lbs.', price: 42350 },
      { size: '100.0 lbs.', price: 88000 },
      { size: '200.0 lbs.', price: 156200 },
    ],
  },
  {
    category: 'Brand New — HCF 236fa Ceiling Mounted',
    code: 'HCF236-CM',
    items: [
      { size: '10.0 lbs.', price: 12650 },
      { size: '20.0 lbs.', price: 19250 },
    ],
  },
  {
    category: 'Brand New — HCF 236fa Therman Type',
    code: 'HCF236-TH',
    items: [
      { size: '10.0 lbs.', price: 10780 },
      { size: '20.0 lbs.', price: 18150 },
    ],
  },
  {
    category: 'Brand New — CO2 (Carbon Dioxide)',
    code: 'CO2',
    items: [
      { size: '5.0 lbs.', price: 3344 },
      { size: '10.0 lbs.', price: 4620 },
      { size: '15.0 lbs.', price: 8250 },
    ],
  },
];

const REFILLING_GROUPS = [
  {
    category: 'Refill — Dry Chemical (MAP)',
    code: 'DRY',
    items: [
      { size: '1.0 lbs.', price: 110 },
      { size: '3.0 lbs.', price: 165 },
      { size: '5.0 lbs.', price: 275 },
      { size: '10.0 lbs.', price: 550 },
      { size: '15.0 lbs.', price: 825 },
      { size: '20.0 lbs.', price: 1100 },
      { size: '50.0 lbs.', price: 2750 },
      { size: '100.0 lbs.', price: 5500 },
      { size: '200.0 lbs.', price: 11000 },
    ],
  },
  {
    category: 'Refill — AFFF (Foam)',
    code: 'AFFF',
    items: [
      { size: '10.0 lbs.', price: 550 },
      { size: '15.0 lbs.', price: 825 },
      { size: '20.0 lbs.', price: 1100 },
      { size: '50.0 lbs.', price: 2750 },
      { size: '100.0 lbs.', price: 5500 },
      { size: '200.0 lbs.', price: 11000 },
    ],
  },
  {
    category: 'Refill — HCFC 123',
    code: 'HCFC',
    items: [
      { size: '3.0 lbs.', price: 1650 },
      { size: '5.0 lbs.', price: 2750 },
      { size: '10.0 lbs.', price: 5500 },
      { size: '20.0 lbs.', price: 11000 },
    ],
  },
  {
    category: 'Refill — HCFC 123 Ceiling Mounted',
    code: 'HCFC-CM',
    items: [
      { size: '10.0 lbs.', price: 6600 },
      { size: '20.0 lbs.', price: 13200 },
    ],
  },
  {
    category: 'Refill — HCFC 123 Therman Type',
    code: 'HCFC-TH',
    items: [
      { size: '10.0 lbs.', price: 6600 },
      { size: '20.0 lbs.', price: 13200 },
    ],
  },
  {
    category: 'Refill — HCF 236fa (Clean Agent)',
    code: 'HCF236',
    items: [
      { size: '3.0 lbs.', price: 1650 },
      { size: '5.0 lbs.', price: 2750 },
      { size: '10.0 lbs.', price: 5500 },
      { size: '15.0 lbs.', price: 8250 },
      { size: '20.0 lbs.', price: 11000 },
      { size: '50.0 lbs.', price: 27500 },
      { size: '100.0 lbs.', price: 55000 },
      { size: '200.0 lbs.', price: 110000 },
    ],
  },
  {
    category: 'Refill — CO2 (Carbon Dioxide)',
    code: 'CO2',
    items: [
      { size: '5.0 lbs.', price: 275 },
      { size: '10.0 lbs.', price: 550 },
      { size: '15.0 lbs.', price: 825 },
      { size: '20.0 lbs.', price: 1100 },
      { size: '50.0 lbs.', price: 2750 },
      { size: '100.0 lbs.', price: 5500 },
    ],
  },
];

export const SALES_BRAND_NEW_PRICELIST_2026 = BRAND_NEW_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    id: `NEW-${group.code}-${item.size.replace(/[^a-z0-9]/gi, '')}`,
    serviceType: 'Brand New',
    category: group.category,
    name: `${group.category.replace('Brand New — ', '')} — ${item.size} (Brand New)`,
    shortName: `${group.code} ${item.size} (Brand New)`,
    unitPrice: item.price,
  }))
);

export const SALES_REFILLING_PRICELIST_2026 = REFILLING_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    id: `REF-${group.code}-${item.size.replace(/[^a-z0-9]/gi, '')}`,
    serviceType: 'Refill',
    category: group.category,
    name: `${group.category.replace('Refill — ', '')} — ${item.size} (Refilling)`,
    shortName: `${group.code} ${item.size} (Refilling)`,
    unitPrice: item.price,
  }))
);

export const SALES_PRICELIST_2026 = [
  ...SALES_REFILLING_PRICELIST_2026,
  ...SALES_BRAND_NEW_PRICELIST_2026,
];
