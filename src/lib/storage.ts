import type { AppConfig, ConsumptionEvent, InventoryItem, Recipe, ShoppingEntry } from '../types';
import { defaultConfig } from './seed';

const K = { config: 'sk_config', items: 'sk_items', history: 'sk_history', shopping: 'sk_shopping', recipes: 'sk_recipes', gas: 'sk_gas', categories: 'sk_categories' };

export function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
export function save(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
}
export function loadConfig(): AppConfig { return { ...defaultConfig(), ...load<AppConfig>(K.config, defaultConfig()) }; }
export function loadItems(): InventoryItem[] { return load<InventoryItem[]>(K.items, []); }
export function loadHistory(): ConsumptionEvent[] { return load<ConsumptionEvent[]>(K.history, []); }
export function loadShopping(): ShoppingEntry[] { return load<ShoppingEntry[]>(K.shopping, []); }
export function loadRecipes(): Recipe[] { return load<Recipe[]>(K.recipes, []); }
export function loadCategories(): string[] { return load<string[]>(K.categories, []); }
export function loadGas(): { capacity: number; startLevel: number; currentLevel: number; dailyUse: number } {
  return load(K.gas, { capacity: 14.2, startLevel: 100, currentLevel: 100, dailyUse: 0.3 });
}
export function persistAll(config: AppConfig, items: InventoryItem[], history: ConsumptionEvent[], shopping: ShoppingEntry[], recipes: Recipe[], categories: string[], gas: unknown) {
  save(K.config, config); save(K.items, items); save(K.history, history); save(K.shopping, shopping); save(K.recipes, recipes); save(K.categories, categories); save(K.gas, gas);
}
export function clearAll(): void { Object.values(K).forEach(k => localStorage.removeItem(k)); }
export function uid(): string { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
export function todayISO(): string { return new Date().toISOString().slice(0, 10); }
export function nowISO(): string { return new Date().toISOString(); }
export function fmtDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return iso; }
}
export function fmtQty(n: number): string {
  if (n >= 100) return n.toFixed(0);
  if (n >= 10) return n.toFixed(1).replace(/\.0$/, '');
  return n.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
}
