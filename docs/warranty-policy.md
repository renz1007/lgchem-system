# LGChem Equipment Warranty & After-Sales Service Policy

This document defines the official **LGChem Trading & Manufacturing** warranty periods and how customer service requests from `/customer` route to the **After-Sales Portal** (`/after-sales/*`).

---

## 1. Fire Extinguisher Warranty Matrix

| Agent / Equipment Type | Brand New | Refilled |
| :--- | :---: | :---: |
| **Dry Chemical (ABC)** | 2 years | 1 year |
| **AFFF (Foam)** | 2 years | 1 year |
| **HCFC** | 5 years | 2 years |
| **HFC / FM-200 (Clean Agent)** | 5 years | 2 years |
| **Other Equipment & PPE (Default)** | 1 year | 1 year |

- **Implementation:** `computeWarrantyYears(itemName, condition)` and `computeOrderWarrantySummary(items, baseDate, condition)` in `src/services/customer-orders-service.js`.
- **Storefront Quick-View:** Displays the exact brand-new and refilled warranty terms for each product.
- **Customer Orders:** Automatically calculates `warrantyUntil` and `warrantyLabel` upon checkout in `/store`, and recalculates to the **Refilled** term when a **Refilling & Recharging** request is submitted.

---

## 2. Customer Request → After-Sales Division Routing

| Customer Selection | Target After-Sales Division | Route |
| :--- | :--- | :--- |
| **Installation & Setup (Brand New)** | Installation & Upgrades | `/after-sales/technical-warranty/installation-upgrades` |
| **Onboarding & Training** | Onboarding & Training | `/after-sales/customer-assistance/onboarding-training` |
| **Refilling & Recharging** | Repairs & Maintenance | `/after-sales/technical-warranty/repairs-maintenance` |
| **Warranty Claim** | Warranties & Replacements | `/after-sales/technical-warranty/warranties-replacements` |
| **Return / Exchange** | Returns & Exchanges | `/after-sales/returns-exchanges/returns-exchanges` |
