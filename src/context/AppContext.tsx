import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppConfig, ConsumptionEvent, InventoryItem, Recipe, ShoppingEntry, UndoAction } from '../types';
import { Stack } from '../dsa/Stack';
import { Queue } from '../dsa/Queue';
import { SinglyLinkedList } from '../dsa/LinkedList';
import { TreeNode, buildCategoryTree } from '../dsa/Tree';
import { loadConfig, loadItems, loadHistory, loadShopping, loadRecipes, loadCategories, loadGas, persistAll, uid, nowISO, clearAll } from '../lib/storage';
import { seedHousehold, seedRestaurant, HOUSEHOLD_CATEGORIES, RESTAURANT_CATEGORIES } from '../lib/seed';
import { predictAll, applyEstimates } from '../lib/prediction';

export interface GasState { capacity: number; startLevel: number; currentLevel: number; dailyUse: number; }

interface AppCtx {
  config: AppConfig; items: InventoryItem[]; history: ConsumptionEvent[];
  shopping: ShoppingEntry[]; recipes: Recipe[]; customCategories: string[];
  gas: GasState; predictions: ReturnType<typeof predictAll>;
  categoryTree: TreeNode<string>; historyList: SinglyLinkedList<ConsumptionEvent>;
  shoppingQueue: Queue<ShoppingEntry>;
  canUndo: boolean; canRedo: boolean; undoLabel: string;
  setConfig: (c: Partial<AppConfig>) => void;
  addItem: (item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => void;
  updateItem: (id: string, patch: Partial<InventoryItem>) => void;
  deleteItem: (id: string) => void;
  adjustStock: (id: string, delta: number, type: 'purchase' | 'consumption' | 'adjustment', notes?: string) => void;
  markFinished: (id: string) => void;
  recordConsumption: (id: string, qty: number, notes?: string) => void;
  addToShopping: (itemId: string, qty?: number) => void;
  removeFromShopping: (itemId: string) => void;
  updateShopping: (itemId: string, patch: { qty?: number; price?: number }) => void;
  markPurchased: (itemId: string) => void;
  addRecipe: (r: Recipe) => void; deleteRecipe: (id: string) => void;
  applyRecipe: (recipeId: string, servings: number) => void;
  addCategory: (name: string) => void;
  setGas: (g: GasState) => void;
  undo: () => void; redo: () => void;
  exportData: () => string; importData: (json: string) => boolean; resetAll: () => void;
  completeOnboarding: (cfg: Partial<AppConfig>) => void;
  switchMode: (mode: 'household' | 'restaurant') => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfigState] = useState<AppConfig>(() => loadConfig());
  const [items, setItems] = useState<InventoryItem[]>(() => loadItems());
  const [history, setHistory] = useState<ConsumptionEvent[]>(() => loadHistory());
  const [shopping, setShopping] = useState<ShoppingEntry[]>(() => loadShopping());
  const [recipes, setRecipes] = useState<Recipe[]>(() => loadRecipes());
  const [customCategories, setCustomCategories] = useState<string[]>(() => loadCategories());
  const [gas, setGasState] = useState<GasState>(() => loadGas());
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [undoLabel, setUndoLabel] = useState('');
  const undoStack = useRef(new Stack<UndoAction>());
  const redoStack = useRef(new Stack<UndoAction>());

  const predictions = useMemo(() => predictAll(items, config), [items, config]);

  const historyList = useMemo(() => {
    const ll = new SinglyLinkedList<ConsumptionEvent>();
    [...history].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()).forEach(e => ll.insertAtEnd(e));
    return ll;
  }, [history]);

  const shoppingQueue = useMemo(() => {
    const q = new Queue<ShoppingEntry>();
    shopping.forEach(s => q.enqueue(s));
    return q;
  }, [shopping]);

  const categoryTree = useMemo(() => {
    const base = config.mode === 'household' ? HOUSEHOLD_CATEGORIES : RESTAURANT_CATEGORIES;
    const cats = [...base, ...customCategories.filter(c => !base.includes(c))];
    const map = new Map<string, string[]>();
    cats.forEach(c => map.set(c, []));
    items.forEach(it => { if (!map.has(it.category)) map.set(it.category, []); map.get(it.category)!.push(it.name); });
    return buildCategoryTree(cats, map);
  }, [items, config.mode, customCategories]);

  useEffect(() => { persistAll(config, items, history, shopping, recipes, customCategories, gas); }, [config, items, history, shopping, recipes, customCategories, gas]);
  useEffect(() => { document.documentElement.classList.toggle('dark', config.theme === 'dark'); }, [config.theme]);

  const pushUndo = useCallback((label: string, beforeItems: InventoryItem[], beforeHistory: ConsumptionEvent[], afterItems: InventoryItem[], afterHistory: ConsumptionEvent[]) => {
    undoStack.current.push({ label, before: beforeItems, after: afterItems, historyBefore: beforeHistory, historyAfter: afterHistory });
    redoStack.current.clear();
    setCanUndo(true); setCanRedo(false); setUndoLabel(label);
  }, []);

  const setConfig = useCallback((c: Partial<AppConfig>) => setConfigState(prev => ({ ...prev, ...c })), []);

  const addItem = useCallback((item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => {
    const beforeItems = items; const beforeHistory = history;
    const newItem: InventoryItem = { ...item, id: uid(), lastUpdated: nowISO() };
    const afterItems = [...items, newItem];
    setItems(afterItems);
    pushUndo('Add item', beforeItems, beforeHistory, afterItems, history);
  }, [items, history, pushUndo]);

  const updateItem = useCallback((id: string, patch: Partial<InventoryItem>) => {
    const beforeItems = items; const beforeHistory = history;
    const afterItems = items.map(it => it.id === id ? { ...it, ...patch, lastUpdated: nowISO() } : it);
    setItems(afterItems);
    pushUndo('Edit item', beforeItems, beforeHistory, afterItems, history);
  }, [items, history, pushUndo]);

  const deleteItem = useCallback((id: string) => {
    const beforeItems = items; const beforeHistory = history;
    const afterItems = items.filter(it => it.id !== id);
    const afterShopping = shopping.filter(s => s.itemId !== id);
    setItems(afterItems); setShopping(afterShopping);
    pushUndo('Delete item', beforeItems, beforeHistory, afterItems, history);
  }, [items, history, shopping, pushUndo]);

  const adjustStock = useCallback((id: string, delta: number, type: 'purchase' | 'consumption' | 'adjustment', notes?: string) => {
    const target = items.find(it => it.id === id);
    if (!target) return;
    const beforeItems = items; const beforeHistory = history;
    const prevQty = target.quantity;
    const newQty = Math.max(0, +(prevQty + delta).toFixed(3));
    const afterItems = items.map(it => it.id === id ? { ...it, quantity: newQty, lastUpdated: nowISO(), isFinished: newQty <= 0 ? it.isFinished : false } : it);
    const ev: ConsumptionEvent = { id: uid(), itemId: id, itemName: target.name, previousQty: prevQty, consumedQty: Math.abs(delta), remainingQty: newQty, timestamp: nowISO(), type, notes };
    const afterHistory = [...history, ev];
    setItems(afterItems); setHistory(afterHistory);
    pushUndo(type === 'purchase' ? 'Purchase' : 'Stock update', beforeItems, beforeHistory, afterItems, afterHistory);
  }, [items, history, pushUndo]);

  const markFinished = useCallback((id: string) => {
    const target = items.find(it => it.id === id); if (!target) return;
    const beforeItems = items; const beforeHistory = history;
    const afterItems = items.map(it => it.id === id ? { ...it, quantity: 0, isFinished: true, lastUpdated: nowISO() } : it);
    const ev: ConsumptionEvent = { id: uid(), itemId: id, itemName: target.name, previousQty: target.quantity, consumedQty: target.quantity, remainingQty: 0, timestamp: nowISO(), type: 'finished' };
    const afterHistory = [...history, ev];
    setItems(afterItems); setHistory(afterHistory);
    pushUndo('Mark finished', beforeItems, beforeHistory, afterItems, afterHistory);
  }, [items, history, pushUndo]);

  const recordConsumption = useCallback((id: string, qty: number, notes?: string) => {
    if (qty <= 0) return;
    adjustStock(id, -qty, 'consumption', notes);
  }, [adjustStock]);

  const addToShopping = useCallback((itemId: string, qty?: number) => {
    const it = items.find(x => x.id === itemId); if (!it) return;
    setShopping(prev => {
      if (prev.some(s => s.itemId === itemId)) return prev;
      return [...prev, { itemId, qty: qty ?? it.reorderQty ?? 1, price: it.price ?? 0, addedAt: nowISO() }];
    });
  }, [items]);

  const removeFromShopping = useCallback((itemId: string) => setShopping(prev => prev.filter(s => s.itemId !== itemId)), []);

  const updateShopping = useCallback((itemId: string, patch: { qty?: number; price?: number }) => {
    setShopping(prev => prev.map(s => s.itemId === itemId ? { ...s, ...(patch.qty !== undefined ? { qty: patch.qty } : {}), ...(patch.price !== undefined ? { price: patch.price } : {}) } : s));
  }, []);

  const markPurchased = useCallback((itemId: string) => {
    const entry = shopping.find(s => s.itemId === itemId);
    const it = items.find(x => x.id === itemId);
    if (!entry || !it) return;
    const beforeItems = items; const beforeHistory = history;
    const prevQty = it.quantity;
    const newQty = prevQty + entry.qty;
    const afterItems = items.map(x => x.id === itemId ? { ...x, quantity: newQty, lastUpdated: nowISO(), isFinished: false } : x);
    const ev: ConsumptionEvent = { id: uid(), itemId, itemName: it.name, previousQty: prevQty, consumedQty: entry.qty, remainingQty: newQty, timestamp: nowISO(), type: 'purchase' };
    const afterHistory = [...history, ev];
    setItems(afterItems); setHistory(afterHistory);
    setShopping(prev => prev.filter(s => s.itemId !== itemId));
    pushUndo('Purchase', beforeItems, beforeHistory, afterItems, afterHistory);
  }, [shopping, items, history, pushUndo]);

  const addRecipe = useCallback((r: Recipe) => setRecipes(prev => [...prev, r]), []);
  const deleteRecipe = useCallback((id: string) => setRecipes(prev => prev.filter(r => r.id !== id)), []);

  const applyRecipe = useCallback((recipeId: string, servings: number) => {
    const recipe = recipes.find(r => r.id === recipeId); if (!recipe) return;
    const beforeItems = items; const beforeHistory = history;
    let afterItems = [...items]; let afterHistory = [...history];
    recipe.ingredients.forEach(ing => {
      const need = ing.qty * servings;
      const target = afterItems.find(it => it.id === ing.itemId);
      if (!target) return;
      const prevQty = target.quantity;
      const newQty = Math.max(0, +(prevQty - need).toFixed(3));
      afterItems = afterItems.map(it => it.id === ing.itemId ? { ...it, quantity: newQty, lastUpdated: nowISO() } : it);
      afterHistory = [...afterHistory, { id: uid(), itemId: ing.itemId, itemName: ing.itemName, previousQty: prevQty, consumedQty: need, remainingQty: newQty, timestamp: nowISO(), type: 'recipe' as const, notes: `${recipe.name} × ${servings}` }];
    });
    setItems(afterItems); setHistory(afterHistory);
    pushUndo('Recipe deduction', beforeItems, beforeHistory, afterItems, afterHistory);
  }, [recipes, items, history, pushUndo]);

  const addCategory = useCallback((name: string) => {
    const trimmed = name.trim(); if (!trimmed) return;
    setCustomCategories(prev => prev.includes(trimmed) ? prev : [...prev, trimmed]);
  }, []);

  const setGas = useCallback((g: GasState) => setGasState(g), []);

  const undo = useCallback(() => {
    const action = undoStack.current.pop();
    if (!action) return;
    redoStack.current.push(action);
    setItems(action.before); setHistory(action.historyBefore);
    setCanUndo(!undoStack.current.isEmpty()); setCanRedo(true);
    setUndoLabel(undoStack.current.peek()?.label ?? '');
  }, []);

  const redo = useCallback(() => {
    const action = redoStack.current.pop();
    if (!action) return;
    undoStack.current.push(action);
    setItems(action.after); setHistory(action.historyAfter);
    setCanRedo(!redoStack.current.isEmpty()); setCanUndo(true);
    setUndoLabel(action.label);
  }, []);

  const exportData = useCallback(() => JSON.stringify({ config, items, history, shopping, recipes, customCategories, gas }, null, 2), [config, items, history, shopping, recipes, customCategories, gas]);

  const importData = useCallback((json: string): boolean => {
    try {
      const data = JSON.parse(json);
      if (data.config) setConfigState({ ...defaultConfigSafe(), ...data.config });
      if (Array.isArray(data.items)) setItems(data.items);
      if (Array.isArray(data.history)) setHistory(data.history);
      if (Array.isArray(data.shopping)) setShopping(data.shopping);
      if (Array.isArray(data.recipes)) setRecipes(data.recipes);
      if (Array.isArray(data.customCategories)) setCustomCategories(data.customCategories);
      if (data.gas) setGasState(data.gas);
      undoStack.current.clear(); redoStack.current.clear(); setCanUndo(false); setCanRedo(false);
      return true;
    } catch { return false; }
  }, []);

  const resetAll = useCallback(() => {
    clearAll();
    setItems([]); setHistory([]); setShopping([]); setRecipes([]); setCustomCategories([]);
    undoStack.current.clear(); redoStack.current.clear(); setCanUndo(false); setCanRedo(false);
  }, []);

  const completeOnboarding = useCallback((cfg: Partial<AppConfig>) => {
    const merged: AppConfig = { ...config, ...cfg, onboarded: true };
    setConfigState(merged);
    if (items.length === 0) {
      const seeded = merged.mode === 'household' ? seedHousehold() : seedRestaurant();
      const withEstimates = seeded.map(it => applyEstimates(it, merged));
      setItems(withEstimates);
    }
  }, [config, items.length]);

  const switchMode = useCallback((mode: 'household' | 'restaurant') => {
    setConfigState(prev => ({ ...prev, mode }));
  }, []);

  const value: AppCtx = {
    config, items, history, shopping, recipes, customCategories, gas, predictions,
    categoryTree, historyList, shoppingQueue, canUndo, canRedo, undoLabel,
    setConfig, addItem, updateItem, deleteItem, adjustStock, markFinished, recordConsumption,
    addToShopping, removeFromShopping, updateShopping, markPurchased, addRecipe, deleteRecipe, applyRecipe,
    addCategory, setGas, undo, redo, exportData, importData, resetAll, completeOnboarding, switchMode,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function defaultConfigSafe(): AppConfig {
  return { mode: 'household', language: 'en', theme: 'light', onboarded: true, familyMembers: 4, consumptionLevel: 'medium', restaurantName: '', restaurantType: 'Restaurant', dailyCustomers: 100, schedules: ['Breakfast', 'Lunch', 'Dinner'], lowStockDays: 7, almostDays: 3, soonDays: 1, notificationsEnabled: true };
}

export function useApp(): AppCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp outside provider');
  return ctx;
}
