# Dashboard Page Overrides

> **PROJECT:** Caisse Front
> **Generated:** 2026-02-26 23:04:05
> **Page Type:** Dashboard / Data View

> ⚠️ **IMPORTANT:** Rules in this file **override** the Master file (`design-system/MASTER.md`).
> Only deviations from the Master are documented here. For all other rules, refer to the Master.

---

## Page-Specific Rules

### Layout Overrides

- **Max Width:** 1200px (standard)
- **Layout:** App-shell content with 12-column dashboard grid
- **Sections:** 1. KPI summary row, 2. category analytics row, 3. member investigation card, 4. recent operations table + action shortcuts

### Spacing Overrides

- No overrides — use Master spacing

### Typography Overrides

- No overrides — use Master typography

### Color Overrides

- **Strategy:** Stable finance semantics (positive/negative/neutral) and category chips (ORDINARY/EXCEPTIONAL/LOAN).

### Component Overrides

- Avoid: Leave UI frozen with no feedback
- Avoid: Use arbitrary large z-index values

---

## Page-Specific Components

- No unique components for this page

---

## Recommendations

- Effects: Count-up KPIs on first paint, row hover highlight, status chips with clear contrast
- Animation: Use skeleton screens or spinners
- Layout: Define z-index scale system (10 20 30 50)
- CTA Placement: Quick actions in top toolbar and on each operational card
