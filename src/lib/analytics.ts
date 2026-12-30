import type { ConsumptionEvent, InventoryItem } from '../types';
import { SinglyLinkedList } from '../dsa/LinkedList';

export const CONSUMING_TYPES: ConsumptionEvent['type'][] = ['consumption', 'recipe', 'finished'];

/** Builds a chronological linked list of consumption events (insertAtEnd per event). */
export function buildHistoryList(events: ConsumptionEvent[]): SinglyLinkedList<ConsumptionEvent> {
  const list = new SinglyLinkedList<ConsumptionEvent>();
  [...events]
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .forEach(e => list.insertAtEnd(e));
  return list;
}

export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfDay(d = new Date()): number {
  const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime();
}

/** Sum of consumed quantities for one item within the last `windowDays`, found by traversing the list. */
export function consumedInWindow(list: SinglyLinkedList<ConsumptionEvent>, itemId: string, windowDays: number, now = Date.now()): { total: number; span: number } {
  const cutoff = now - windowDays * 86400000;
  let total = 0; let earliest = Infinity;
  list.traverse(e => {
    const ts = new Date(e.timestamp).getTime();
    if (e.itemId === itemId && CONSUMING_TYPES.includes(e.type) && ts >= cutoff) {
      total += e.consumedQty; earliest = Math.min(earliest, ts);
    }
  });
  const span = earliest === Infinity ? 0 : Math.max(1, Math.ceil((now - earliest) / 86400000));
  return { total, span };
}

/**
 * Historical average daily consumption. Returns null when there is not enough data
 * (fewer than 2 distinct recorded days), so we never show misleading numbers.
 */
export function historicalDailyAverage(list: SinglyLinkedList<ConsumptionEvent>, itemId: string, windowDays = 14): number | null {
  const { total, span } = consumedInWindow(list, itemId, windowDays);
  if (total <= 0) return null;
  const days = new Set<string>();
  list.traverse(e => { if (e.itemId === itemId && CONSUMING_TYPES.includes(e.type)) days.add(dayKey(e.timestamp)); });
  if (days.size < 2) return null;
  return total / Math.max(span, days.size);
}

export function consumedToday(events: ConsumptionEvent[]): number {
  const start = startOfDay();
  return events.filter(e => CONSUMING_TYPES.includes(e.type) && new Date(e.timestamp).getTime() >= start).reduce((s, e) => s + e.consumedQty, 0);
}

export function dailySeries(events: ConsumptionEvent[], days: number): { label: string; qty: number }[] {
  const out: { label: string; qty: number }[] = [];
  const today = startOfDay();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today - i * 86400000);
    const key = dayKey(d.toISOString());
    const qty = events.filter(e => CONSUMING_TYPES.includes(e.type) && dayKey(e.timestamp) === key).reduce((s, e) => s + e.consumedQty, 0);
    out.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, qty: +qty.toFixed(2) });
  }
  return out;
}

export function weeklySeries(events: ConsumptionEvent[], weeks: number): { label: string; qty: number }[] {
  const out: { label: string; qty: number }[] = [];
  const now = Date.now();
  for (let i = weeks - 1; i >= 0; i--) {
    const end = now - i * 7 * 86400000;
    const start = end - 7 * 86400000;
    const qty = events.filter(e => CONSUMING_TYPES.includes(e.type) && new Date(e.timestamp).getTime() >= start && new Date(e.timestamp).getTime() < end).reduce((s, e) => s + e.consumedQty, 0);
    out.push({ label: `W${weeks - i}`, qty: +qty.toFixed(2) });
  }
  return out;
}

export function monthlySeries(events: ConsumptionEvent[], months: number): { label: string; qty: number }[] {
  const out: { label: string; qty: number }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const qty = events.filter(e => CONSUMING_TYPES.includes(e.type) && e.timestamp.slice(0, 7) === key && dayKey(e.timestamp).startsWith(key)).reduce((s, e) => s + e.consumedQty, 0);
    out.push({ label: d.toLocaleString('en', { month: 'short' }), qty: +qty.toFixed(2) });
  }
  return out;
}

export function productTotals(events: ConsumptionEvent[]): { itemId: string; name: string; qty: number }[] {
  const m = new Map<string, { itemId: string; name: string; qty: number }>();
  events.forEach(e => {
    if (!CONSUMING_TYPES.includes(e.type)) return;
    const cur = m.get(e.itemId) ?? { itemId: e.itemId, name: e.itemName, qty: 0 };
    cur.qty += e.consumedQty; m.set(e.itemId, cur);
  });
  return [...m.values()].sort((a, b) => b.qty - a.qty);
}

export function categoryTotals(events: ConsumptionEvent[], items: InventoryItem[]): { category: string; qty: number }[] {
  const catOf = new Map(items.map(i => [i.id, i.category]));
  const m = new Map<string, number>();
  events.forEach(e => {
    if (!CONSUMING_TYPES.includes(e.type)) return;
    const c = catOf.get(e.itemId) ?? 'Other';
    m.set(c, (m.get(c) ?? 0) + e.consumedQty);
  });
  return [...m.entries()].map(([category, qty]) => ({ category, qty: +qty.toFixed(2) })).sort((a, b) => b.qty - a.qty);
}

export function purchaseEvents(events: ConsumptionEvent[]): ConsumptionEvent[] {
  return events.filter(e => e.type === 'purchase');
}

export function filterEvents(events: ConsumptionEvent[], opts: { fromMs?: number; itemId?: string; category?: string; items: InventoryItem[] }): ConsumptionEvent[] {
  const catOf = new Map(opts.items.map(i => [i.id, i.category]));
  return events.filter(e => {
    if (opts.fromMs && new Date(e.timestamp).getTime() < opts.fromMs) return false;
    if (opts.itemId && opts.itemId !== 'all' && e.itemId !== opts.itemId) return false;
    if (opts.category && opts.category !== 'all' && catOf.get(e.itemId) !== opts.category) return false;
    return true;
  });
}
