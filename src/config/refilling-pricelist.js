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
      { lbs: '1.0 lbs', price: 110, brandNewPrice: 715 },
      { lbs: '3.0 lbs', price: 165, brandNewPrice: 1072.5 },
      { lbs: '5.0 lbs', price: 275, brandNewPrice: 1430 },
      { lbs: '10.0 lbs', price: 550, brandNewPrice: 2062.5 },
      { lbs: '15.0 lbs', price: 825, brandNewPrice: 2420 },
      { lbs: '20.0 lbs', price: 1100, brandNewPrice: 2750 },
      { lbs: '50.0 lbs', price: 2750, brandNewPrice: 9350 },
      { lbs: '100.0 lbs', price: 5500, brandNewPrice: 15400 },
      { lbs: '200.0 lbs', price: 11000, brandNewPrice: 20350 },
    ],
  },
  {
    id: 'afff',
    label: 'AFFF (Aqueous Film Forming Foam)',
    shortLabel: 'AFFF Foam',
    refilledWarrantyYears: 1,
    brandNewWarrantyYears: 2,
    sizes: [
      { lbs: '10.0 lbs', price: 550, brandNewPrice: 2145 },
      { lbs: '15.0 lbs', price: 825, brandNewPrice: 2475 },
      { lbs: '20.0 lbs', price: 1100, brandNewPrice: 2832.5 },
      { lbs: '50.0 lbs', price: 2750, brandNewPrice: 9790 },
      { lbs: '100.0 lbs', price: 5500, brandNewPrice: 15372.5 },
      { lbs: '200.0 lbs', price: 11000, brandNewPrice: 19800 },
    ],
  },
  {
    id: 'hcfc-123',
    label: 'HCFC-123 (Dichlorotrifluoroethane)',
    shortLabel: 'HCFC-123',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '3.0 lbs', price: 1650, brandNewPrice: 2832.5 },
      { lbs: '5.0 lbs', price: 2750, brandNewPrice: 4400 },
      { lbs: '10.0 lbs', price: 5500, brandNewPrice: 8800 },
      { lbs: '20.0 lbs', price: 11000, brandNewPrice: 18590 },
    ],
  },
  {
    id: 'hcfc-123-ceiling',
    label: 'HCFC-123 Ceiling Mounted',
    shortLabel: 'HCFC-123 Ceiling Mounted',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '10.0 lbs', price: 6600, brandNewPrice: 12650 },
      { lbs: '20.0 lbs', price: 13200, brandNewPrice: 14850 },
    ],
  },
  {
    id: 'hcfc-123-therman',
    label: 'HCFC-123 Therman Type',
    shortLabel: 'HCFC-123 Therman Type',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '10.0 lbs', price: 6600, brandNewPrice: 13200 },
      { lbs: '20.0 lbs', price: 13200, brandNewPrice: 15400 },
    ],
  },
  {
    id: 'hfc-236fa',
    label: 'HFC-236fa (Hexafluoropropane)',
    shortLabel: 'HFC-236fa',
    refilledWarrantyYears: 2,
    brandNewWarrantyYears: 5,
    sizes: [
      { lbs: '3.0 lbs', price: 1650, brandNewPrice: 4180 },
      { lbs: '5.0 lbs', price: 2750, brandNewPrice: 5940 },
      { lbs: '10.0 lbs', price: 5500, brandNewPrice: 9735 },
      { lbs: '15.0 lbs', price: 8250, brandNewPrice: 12650 },
      { lbs: '20.0 lbs', price: 11000, brandNewPrice: 14850 },
      { lbs: '50.0 lbs', price: 27500, brandNewPrice: 42350 },
      { lbs: '100.0 lbs', price: 55000, brandNewPrice: 88000 },
      { lbs: '200.0 lbs', price: 110000, brandNewPrice: 156200 },
    ],
  },
  {
    id: 'co2',
    label: 'CO₂ (Carbon Dioxide)',
    shortLabel: 'CO₂',
    refilledWarrantyYears: 1,
    brandNewWarrantyYears: 1,
    sizes: [
      { lbs: '5.0 lbs', price: 275, brandNewPrice: 3344 },
      { lbs: '10.0 lbs', price: 550, brandNewPrice: 4620 },
      { lbs: '15.0 lbs', price: 825, brandNewPrice: 8250 },
      { lbs: '20.0 lbs', price: 1100, brandNewPrice: 9500 },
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
