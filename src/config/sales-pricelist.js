/* ==========================================================================
   LGChem Trading & Manufacturing — 2026 Refilling Pricelist
   Used by SalesDivisionPage for quick itemized quotes & order building.
   ========================================================================== */

const REFILLING_GROUPS = [
  {
    category: 'Dry Chemical (Mono Ammonium Phosphate)',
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
    category: 'AFFF (Aqueous Film Forming Foam)',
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
    category: 'HCFC 123 (Dichloro Trifluoroethane)',
    code: 'HCFC',
    items: [
      { size: '3.0 lbs.', price: 1650 },
      { size: '5.0 lbs.', price: 2750 },
      { size: '10.0 lbs.', price: 5500 },
      { size: '20.0 lbs.', price: 11000 },
    ],
  },
  {
    category: 'HCFC 123 Ceiling Mounted',
    code: 'HCFC-CM',
    items: [
      { size: '10.0 lbs.', price: 6600 },
      { size: '20.0 lbs.', price: 13200 },
    ],
  },
  {
    category: 'HCFC 123 Therman Type',
    code: 'HCFC-TH',
    items: [
      { size: '10.0 lbs.', price: 6600 },
      { size: '20.0 lbs.', price: 13200 },
    ],
  },
  {
    category: 'HCF 236fa (Hexafluoropropane)',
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
    category: 'CO2 (Carbon Dioxide)',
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

export const SALES_REFILLING_PRICELIST_2026 = REFILLING_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    id: `REF-${group.code}-${item.size.replace(/[^a-z0-9]/gi, '')}`,
    category: group.category,
    name: `${group.category} — ${item.size} (Refilling)`,
    shortName: `${group.code} ${item.size} (Refilling)`,
    unitPrice: item.price,
  }))
);
