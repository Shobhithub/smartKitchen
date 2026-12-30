import type { InventoryItem, AppConfig } from '../types';

export const HOUSEHOLD_CATEGORIES = ['Vegetables', 'Fruits', 'Spices & Masalas', 'Grains & Pulses', 'Dairy Products', 'Cooking Essentials', 'Kitchen Supplies', 'Other'];
export const RESTAURANT_CATEGORIES = ['Vegetables & Fruits', 'Raw Materials', 'Spices & Seasonings', 'Grains & Pulses', 'Dairy Products', 'Meat & Seafood', 'Beverages', 'Cooking Oil & Essentials', 'LPG & Fuel', 'Cleaning Supplies', 'Packaging Materials', 'Other'];

export const ICON_MAP: Record<string, { icon: string; color: string }> = {
  'Potato': { icon: '🥔', color: 'from-amber-100 to-yellow-200' },
  'Onion': { icon: '🧅', color: 'from-purple-100 to-pink-200' },
  'Tomato': { icon: '🍅', color: 'from-red-100 to-rose-200' },
  'Garlic': { icon: '🧄', color: 'from-stone-100 to-amber-100' },
  'Ginger': { icon: '🫚', color: 'from-amber-100 to-orange-200' },
  'Green Chilli': { icon: '🌶️', color: 'from-green-100 to-emerald-200' },
  'Cauliflower': { icon: '🥦', color: 'from-green-100 to-lime-200' },
  'Cabbage': { icon: '🥬', color: 'from-green-100 to-emerald-200' },
  'Carrot': { icon: '🥕', color: 'from-orange-100 to-amber-200' },
  'Apple': { icon: '🍎', color: 'from-red-100 to-rose-200' },
  'Banana': { icon: '🍌', color: 'from-yellow-100 to-amber-200' },
  'Orange': { icon: '🍊', color: 'from-orange-100 to-amber-200' },
  'Mango': { icon: '🥭', color: 'from-yellow-100 to-orange-200' },
  'Turmeric Powder': { icon: '🫙', color: 'from-yellow-100 to-amber-300' },
  'Red Chilli Powder': { icon: '🫙', color: 'from-red-100 to-orange-300' },
  'Coriander Powder': { icon: '🫙', color: 'from-green-100 to-lime-300' },
  'Cumin': { icon: '🫙', color: 'from-amber-100 to-yellow-300' },
  'Garam Masala': { icon: '🫙', color: 'from-orange-100 to-amber-300' },
  'Black Pepper': { icon: '🫙', color: 'from-gray-100 to-stone-300' },
  'Mustard Seeds': { icon: '🫙', color: 'from-yellow-100 to-amber-300' },
  'Salt': { icon: '🧂', color: 'from-slate-100 to-gray-200' },
  'Rice': { icon: '🍚', color: 'from-stone-100 to-amber-100' },
  'Wheat Flour (Atta)': { icon: '🌾', color: 'from-amber-100 to-yellow-200' },
  'Maida': { icon: '🌾', color: 'from-stone-100 to-amber-100' },
  'Dal': { icon: '🫘', color: 'from-yellow-100 to-orange-200' },
  'Rajma': { icon: '🫘', color: 'from-red-100 to-rose-200' },
  'Chana': { icon: '🫘', color: 'from-amber-100 to-orange-200' },
  'Milk': { icon: '🥛', color: 'from-sky-100 to-blue-200' },
  'Curd': { icon: '🍶', color: 'from-slate-100 to-blue-100' },
  'Butter': { icon: '🧈', color: 'from-yellow-100 to-amber-200' },
  'Paneer': { icon: '🧀', color: 'from-amber-100 to-yellow-200' },
  'Cheese': { icon: '🧀', color: 'from-yellow-100 to-orange-200' },
  'Ghee': { icon: '🫙', color: 'from-yellow-100 to-amber-300' },
  'Cooking Oil': { icon: '🫗', color: 'from-amber-100 to-yellow-300' },
  'Sugar': { icon: '🍬', color: 'from-pink-100 to-rose-200' },
  'Tea': { icon: '🍵', color: 'from-green-100 to-emerald-200' },
  'Coffee': { icon: '☕', color: 'from-amber-100 to-stone-300' },
  'LPG Cylinder': { icon: '🔥', color: 'from-blue-100 to-sky-300' },
  'Gas Refill': { icon: '🔥', color: 'from-blue-100 to-sky-300' },
  'Dishwashing Liquid': { icon: '🧴', color: 'from-cyan-100 to-sky-200' },
  'Kitchen Cleaning Supplies': { icon: '🧽', color: 'from-teal-100 to-emerald-200' },
  'Chicken': { icon: '🍗', color: 'from-red-100 to-orange-200' },
  'Fish': { icon: '🐟', color: 'from-sky-100 to-blue-200' },
  'Egg': { icon: '🥚', color: 'from-amber-100 to-yellow-200' },
  'Cream': { icon: '🥛', color: 'from-slate-100 to-gray-200' },
  'Flour': { icon: '🌾', color: 'from-amber-100 to-yellow-200' },
  'Beverage': { icon: '🥤', color: 'from-purple-100 to-pink-200' },
  'Packaging': { icon: '📦', color: 'from-stone-100 to-amber-200' },
};

export function iconFor(name: string): { icon: string; color: string } {
  return ICON_MAP[name] ?? { icon: '📦', color: 'from-gray-100 to-slate-200' };
}

function mk(name: string, category: string, qty: number, unit: string, daily: number, price: number, daysAgo = 2): InventoryItem {
  const ic = iconFor(name);
  const now = new Date();
  const pd = new Date(now.getTime() - daysAgo * 86400000);
  return {
    id: `seed-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name, category, icon: ic.icon, color: ic.color,
    quantity: qty, unit, dailyConsumption: daily,
    perPersonConsumption: daily / 4 || 0.05, perCustomerConsumption: daily / 100 || 0.03,
    minThreshold: daily * 2 || 1, reorderQty: daily * 7 || 1, price,
    purchaseDate: pd.toISOString().slice(0, 10),
    lastUpdated: pd.toISOString(), notes: '',
  };
}

export function seedHousehold(): InventoryItem[] {
  return [
    mk('Rice', 'Grains & Pulses', 2, 'kg', 0.5, 60),
    mk('Wheat Flour (Atta)', 'Grains & Pulses', 5, 'kg', 0.6, 45),
    mk('Dal', 'Grains & Pulses', 1, 'kg', 0.1, 120),
    mk('Potato', 'Vegetables', 3, 'kg', 0.5, 35),
    mk('Onion', 'Vegetables', 2, 'kg', 0.4, 40),
    mk('Tomato', 'Vegetables', 1.5, 'kg', 0.4, 45),
    mk('Garlic', 'Vegetables', 0.3, 'kg', 0.05, 120),
    mk('Turmeric Powder', 'Spices & Masalas', 0.2, 'kg', 0.02, 180),
    mk('Red Chilli Powder', 'Spices & Masalas', 0.15, 'kg', 0.015, 220),
    mk('Salt', 'Spices & Masalas', 1, 'kg', 0.03, 25),
    mk('Milk', 'Dairy Products', 3, 'litre', 1, 55),
    mk('Cooking Oil', 'Cooking Essentials', 1, 'litre', 0.08, 140),
    mk('Sugar', 'Cooking Essentials', 1, 'kg', 0.1, 45),
    mk('Tea', 'Cooking Essentials', 0.25, 'kg', 0.03, 500),
    mk('LPG Cylinder', 'Kitchen Supplies', 1, 'cylinder', 0.07, 950),
    mk('Banana', 'Fruits', 1, 'dozen', 0.5, 60),
    mk('Apple', 'Fruits', 0.5, 'kg', 0.2, 180),
  ];
}

export function seedRestaurant(): InventoryItem[] {
  return [
    mk('Rice', 'Grains & Pulses', 25, 'kg', 10, 55),
    mk('Wheat Flour (Atta)', 'Grains & Pulses', 20, 'kg', 8, 42),
    mk('Paneer', 'Dairy Products', 5, 'kg', 2, 380),
    mk('Milk', 'Dairy Products', 20, 'litre', 8, 52),
    mk('Tomato', 'Vegetables & Fruits', 15, 'kg', 6, 42),
    mk('Onion', 'Vegetables & Fruits', 20, 'kg', 8, 38),
    mk('Potato', 'Vegetables & Fruits', 30, 'kg', 10, 32),
    mk('Cooking Oil', 'Cooking Oil & Essentials', 15, 'litre', 4, 135),
    mk('Turmeric Powder', 'Spices & Seasonings', 1, 'kg', 0.3, 175),
    mk('Garam Masala', 'Spices & Seasonings', 0.8, 'kg', 0.2, 450),
    mk('LPG Cylinder', 'LPG & Fuel', 4, 'cylinder', 0.5, 950),
    mk('Dishwashing Liquid', 'Cleaning Supplies', 5, 'litre', 0.5, 90),
    mk('Chicken', 'Meat & Seafood', 10, 'kg', 5, 280),
    mk('Cream', 'Dairy Products', 3, 'litre', 1.5, 220),
  ];
}

export function defaultConfig(): AppConfig {
  return {
    mode: 'household', language: 'en', theme: 'light', onboarded: false,
    familyMembers: 4, consumptionLevel: 'medium',
    restaurantName: '', restaurantType: 'Restaurant', dailyCustomers: 100,
    schedules: ['Breakfast', 'Lunch', 'Dinner'],
    lowStockDays: 7, almostDays: 3, soonDays: 1, notificationsEnabled: true,
  };
}
