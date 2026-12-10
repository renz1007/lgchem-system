/* ==========================================================================
   LGChem Trading & Manufacturing — 2026 Fire Extinguisher Refilling Pricelist
   7 Official Fire Extinguisher Types & Updated 2026 Refilling Rates (PHP)
   ========================================================================== */

export const REFILLING_PRICELIST = [
  {
    id: 'dry-chemical',
    label: 'Dry Chemical (Mono Ammonium Phosphate)',
    shortLabel: 'Dry Chemical',
    refilledWarrantyYears: 1,
    brandNewWarrantyYears: 2,
    sizes: [
      { lbs: '1.0 lbs', price: 110, brandNewPrice: 650 },
      { lbs: '3.0 lbs', price: 165, brandNewPrice: 950 },
      { lbs: '5.0 lbs', price: 275, brandNewPrice: 1250 },
      { lbs: '10.0 lbs', price: 550, brandNewPrice: 2450 },
      { lbs: '15.0 lbs', price: 825, brandNewPrice: 3200 },
      { lbs: '20.0 lbs', price: 1100, brandNewPrice: 3950 },
      { lbs: '50.0 lbs', price: 2750, brandNewPrice: 8500 },
      { lbs: '100.0 lbs', price: 5500, brandNewPrice: 15500 },
      { lbs: '200.0 lbs', price: 11000, brandNewPrice: 28500 },
    ],
  },
  {
    id: 'afff',
    label: 'AFFF (Aqueous Film Forming Foam)',
    shortLabel: 'AFFF Foam',
    refilledWarrantyYears: 1,
    brandNewWarrantyYears: 2,
    sizes: [
      { lbs: '10.0 lbs', price: 550, brandNewPrice: 2850 },
      { lbs: '15.0 lbs', price: 825, brandNewPrice: 3650 },
      { lbs: '20.0 lbs', price: 1100, brandNewPrice: 4450 },
      { lbs: '50.0 lbs', price: 2750, brandNewPrice: 9500 },
      { lbs: '100.0 lbs', price: 5500, brandNewPrice: 17500 },
      { lbs: '200.0 lbs', price: 11000, brandNewPrice: 31500 },
    ],
  },
  {
    id: 'hcfc-123',
    label: 'HCFC-123 (Dichlorotrifluoroethane)',
    shortLabel: 'HCFC-123',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '3.0 lbs', price: 1650, brandNewPrice: 3650 },
      { lbs: '5.0 lbs', price: 2750, brandNewPrice: 4800 },
      { lbs: '10.0 lbs', price: 5500, brandNewPrice: 7500 },
      { lbs: '20.0 lbs', price: 11000, brandNewPrice: 14200 },
    ],
  },
  {
    id: 'hcfc-123-ceiling',
    label: 'HCFC-123 Ceiling Mounted',
    shortLabel: 'HCFC-123 Ceiling Mounted',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '10.0 lbs', price: 6600, brandNewPrice: 8800 },
      { lbs: '20.0 lbs', price: 13200, brandNewPrice: 16500 },
    ],
  },
  {
    id: 'hcfc-123-therman',
    label: 'HCFC-123 Therman Type',
    shortLabel: 'HCFC-123 Therman Type',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '10.0 lbs', price: 6600, brandNewPrice: 8800 },
      { lbs: '20.0 lbs', price: 13200, brandNewPrice: 16500 },
    ],
  },
  {
    id: 'hfc-236fa',
    label: 'HFC-236fa (Hexafluoropropane)',
    shortLabel: 'HFC-236fa',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '3.0 lbs', price: 1650, brandNewPrice: 3950 },
      { lbs: '5.0 lbs', price: 2750, brandNewPrice: 5200 },
      { lbs: '10.0 lbs', price: 5500, brandNewPrice: 8200 },
      { lbs: '15.0 lbs', price: 8250, brandNewPrice: 11500 },
      { lbs: '20.0 lbs', price: 11000, brandNewPrice: 14800 },
      { lbs: '50.0 lbs', price: 27500, brandNewPrice: 34500 },
      { lbs: '100.0 lbs', price: 55000, brandNewPrice: 66000 },
      { lbs: '200.0 lbs', price: 110000, brandNewPrice: 128000 },
    ],
  },
  {
    id: 'co2',
    label: 'CO₂ (Carbon Dioxide)',
    shortLabel: 'CO₂',
    refilledWarrantyYears: 1,
    brandNewWarrantyYears: 1,
    sizes: [
      { lbs: '5.0 lbs', price: 275, brandNewPrice: 2480 },
      { lbs: '10.0 lbs', price: 550, brandNewPrice: 3650 },
      { lbs: '15.0 lbs', price: 825, brandNewPrice: 4850 },
      { lbs: '20.0 lbs', price: 1100, brandNewPrice: 5950 },
      { lbs: '50.0 lbs', price: 2750, brandNewPrice: 12500 },
      { lbs: '100.0 lbs', price: 5500, brandNewPrice: 22500 },
    ],
  },
];

export function detectExtinguisherFromName(itemName = '') {
  const n = String(itemName).toLowerCase();
  let typeId = 'dry-chemical';

  if (n.includes('hcfc') && n.includes('ceiling')) {
    typeId = 'hcfc-123-ceiling';
  } else if (n.includes('hcfc') && (n.includes('therman') || n.includes('thermatic'))) {
    typeId = 'hcfc-123-therman';
  } else if (n.includes('hcfc')) {
    typeId = 'hcfc-123';
  } else if (n.includes('hfc') || n.includes('236fa') || n.includes('clean agent')) {
    typeId = 'hfc-236fa';
  } else if (n.includes('afff') || n.includes('foam')) {
    typeId = 'afff';
  } else if (n.includes('co2') || n.includes('co₂') || n.includes('carbon dioxide')) {
    typeId = 'co2';
  }

  const typeObj =
    REFILLING_PRICELIST.find((t) => t.id === typeId) || REFILLING_PRICELIST[0];

  const lbsMatch = n.match(/(\d+(?:\.\d+)?)\s*lbs?/);
  let matchedSize = typeObj.sizes[0].lbs;
  if (lbsMatch) {
    const targetNum = parseFloat(lbsMatch[1]);
    const found = typeObj.sizes.find((s) => parseFloat(s.lbs) === targetNum);
    if (found) matchedSize = found.lbs;
  } else {
    const tenLb = typeObj.sizes.find((s) => parseFloat(s.lbs) === 10);
    if (tenLb) matchedSize = tenLb.lbs;
  }

  return { typeId: typeObj.id, sizeLbs: matchedSize };
}

export function getRefillingRate(typeId, sizeLbs) {
  const typeObj =
    REFILLING_PRICELIST.find((t) => t.id === typeId) || REFILLING_PRICELIST[0];
  const sizeObj =
    typeObj.sizes.find((s) => s.lbs === sizeLbs) || typeObj.sizes[0];
  return {
    type: typeObj,
    size: sizeObj,
    unitPrice: sizeObj.price,
  };
}

export function getBrandNewRate(typeId, sizeLbs) {
  const typeObj =
    REFILLING_PRICELIST.find((t) => t.id === typeId) || REFILLING_PRICELIST[0];
  const sizeObj =
    typeObj.sizes.find((s) => s.lbs === sizeLbs) || typeObj.sizes[0];
  return {
    type: typeObj,
    size: sizeObj,
    unitPrice: sizeObj.brandNewPrice || sizeObj.price * 2,
  };
}
