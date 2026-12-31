# Smart Kitchen — स्मार्ट किचन

A bilingual (English / हिन्दी) inventory app for **households** and **restaurants** that predicts when items will run out and builds a priority-based shopping list. No login, no backend: all data lives in the browser (localStorage) with JSON backup/restore.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (prediction, status, priority, Stack, Queue, PriorityQueue, LinkedList, Tree)
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build
```

## Features

- **Welcome & mode selection** — Household (family size, Low/Medium/High consumption, units) or Restaurant (name, type, daily customers, breakfast/lunch/dinner schedules). Saved locally; switchable from the header or Settings.
- **Dashboard** — six status cards, today's consumption chart, estimated expenses, items finishing in ≤3 and ≤7 days, recently updated items, smart restock list.
- **My Inventory** — category-wise product cards with jar/icon visuals, status badge (text + colour), days left, consumption progress, last-updated date, and quick actions (edit, add stock, record use, mark finished, add to shopping list). Search, category chips, sorting.
- **Add / edit / delete** items with validation; custom categories.
- **Smart Predictions** — per-item days remaining, status, editable daily consumption, LPG/gas cylinder tracker (capacity × level ÷ measured daily use).
- **Shopping List** — priority-ordered list (heap), urgent vs normal filters, editable quantity and price, mark purchased (updates stock automatically), total estimated cost, auto-suggestions for items needing restock.
- **Consumption History** — linked-list timeline with search and type filters; delete entries.
- **Analytics** — daily / weekly / monthly consumption, most/least consumed, category split, purchase history, monthly restocking expense; filters by date range, category, product, and period. Shows an empty state rather than misleading charts.
- **Recipes (Restaurant mode)** — define dishes with ingredient quantities per serving; the app previews the ingredient usage for N servings and deducts stock only after confirmation.
- **Undo / Redo** — header buttons backed by two stacks.
- **DSA Insights** — live visualisation of the undo stack, shopping queue, history linked list, and category tree (DFS/BFS), plus a complexity table.
- **Settings** — language, theme (light/dark), mode, family size / customers, thresholds, notifications toggle, JSON export/import, reset all data with confirmation.
- **Bilingual UI** — every label goes through `src/i18n/translations.ts`; Devanagari via Noto Sans Devanagari.

## Project structure

```
src/
  dsa/                 Pure data structures (no React)
    Stack.ts           push / pop / peek / isEmpty           — undo/redo
    Queue.ts           enqueue / dequeue / front / isEmpty   — shopping queue
    PriorityQueue.ts   binary heap enqueue / dequeue          — urgent-first ordering
    LinkedList.ts      insertAtBeginning / insertAtEnd / deleteNode / search / traverse — consumption history
    Tree.ts            TreeNode addChild / deleteChild / search / DFS / BFS — category hierarchy
  lib/                 Business logic (no React)
    prediction.ts      days remaining, status classification, priority score, family/restaurant estimates
    analytics.ts       history aggregation (uses the linked list), series, totals
    storage.ts         localStorage load/save helpers, formatting
    seed.ts            category lists, icons, sample data, default config
  context/AppContext.tsx  Global state; wires the DSA structures to actions
  i18n/                translations (en/hi) and hook
  components/          Layout, Onboarding, ProductCard, ItemForm, ui primitives
  pages/               Dashboard, Inventory, Predictions, Shopping, History, Analytics, Recipes, DSAInsights, Settings
  __tests__/           Vitest unit tests
```

## Consumption prediction algorithm

1. **Daily consumption** (`effectiveDailyConsumption`):
   - If the item has an explicit average daily consumption → use it.
   - Household: `perPersonPerDay × familyMembers × levelMultiplier` (Low 0.7, Medium 1.0, High 1.4).
   - Restaurant: `perCustomerPerDay × dailyCustomers`.
   - Otherwise → 0 (treated as *insufficient data*, never as an infinite duration).
2. **Days remaining** = `quantity ÷ dailyConsumption`. Zero or missing consumption returns `null`; zero stock returns 0.
3. **Status** (thresholds are configurable in Settings):
   - `out` — quantity 0
   - `likelyFinished` — days remaining 0 but quantity still recorded; the UI asks the user to verify rather than asserting it is finished
   - `soon` — ≤ 1 day · `almost` — ≤ 3 days · `low` — ≤ 7 days · `sufficient` — otherwise
   - `noData` — no usable consumption rate
4. **Priority score** (max-heap key): `(8 − urgencyRank) × 100 + max(0, 30 − daysRemaining) × 2 + importance`, where urgency rank runs Out of Stock (1) → Likely Finished (2) → Soon (3) → Almost (4) → Low (5) → No data (6) → Sufficient (7).
5. **Historical average** (`historicalDailyAverage`): sum of consumption events over a 14-day window ÷ span, computed by traversing the linked list. Requires at least two recorded days, otherwise returns `null`.

## DSA: where each structure is used

| Structure | Used for | Key operations | Time complexity |
|---|---|---|---|
| Stack | Undo / Redo of add, edit, delete, stock change, purchase, recipe deduction | push, pop, peek, isEmpty | O(1) amortised |
| Queue | Shopping queue (FIFO), front shown in Shopping and DSA Insights | enqueue, dequeue, front, isEmpty | O(1) amortised |
| Priority Queue (binary heap) | Urgency-ordered shopping list and prediction ranking | enqueue, dequeue | O(log n) |
| Singly linked list | Chronological consumption history; average consumption over a window | insertAtEnd / insertAtBeginning O(1); search, deleteNode, traverse O(n) | as listed |
| N-ary tree | Inventory → Category → Item hierarchy; search and traversal | addChild O(1); search, DFS, BFS O(n) | as listed |

Sorting the shopping list via the heap is O(n log n) overall; a full prediction refresh is O(n log n).

## Data & backup

- Stored in `localStorage` under keys prefixed `sk_` (config, items, history, shopping, recipes, categories, gas).
- Settings → Export downloads a JSON backup; Import restores it (validated; invalid files are rejected).
- Architecture is kept modular so authentication or cloud sync (e.g. MongoDB via Express) can replace `lib/storage.ts` later without touching UI or DSA modules.

## Known limitations

- Single-device storage only; no cloud sync, no login (by design for this version).
- Consumption rates are estimates; accuracy depends on how often stock is updated.
- Historical averages need at least two recorded days of usage.
- Recipes deduct stock only after confirmation; no per-dish sales reports yet.
- Notifications are shown in-app (dashboard and Predictions); no push or browser notifications.
- Currency is fixed to ₹ and units are free text per item.
- Hindi strings are provided for all app-level labels; user-entered product names are not auto-translated.
