export type Mode = 'household' | 'restaurant';
export type Lang = 'en' | 'hi';
export type Theme = 'light' | 'dark';
export type ConsumptionLevel = 'low' | 'medium' | 'high';
export type RestaurantType = 'Restaurant' | 'Hotel' | 'Café' | 'Bakery' | 'Catering Service' | 'Other';
export type StockStatus = 'sufficient' | 'low' | 'almost' | 'soon' | 'likelyFinished' | 'out' | 'noData';

export interface AppConfig {
  mode: Mode;
  language: Lang;
  theme: Theme;
  onboarded: boolean;
  familyMembers: number;
  consumptionLevel: ConsumptionLevel;
  restaurantName: string;
  restaurantType: RestaurantType;
  dailyCustomers: number;
  schedules: string[];
  lowStockDays: number;
  almostDays: number;
  soonDays: number;
  notificationsEnabled: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  nameHi?: string;
  category: string;
  icon: string;
  color: string;
  quantity: number;
  unit: string;
  dailyConsumption: number;
  perPersonConsumption?: number;
  perCustomerConsumption?: number;
  minThreshold: number;
  reorderQty: number;
  price: number;
  purchaseDate: string;
  expiryDate?: string;
  lastUpdated: string;
  notes?: string;
  isFinished?: boolean;
  lastVerified?: string;
}

export interface ConsumptionEvent {
  id: string;
  itemId: string;
  itemName: string;
  previousQty: number;
  consumedQty: number;
  remainingQty: number;
  timestamp: string;
  type: 'consumption' | 'purchase' | 'adjustment' | 'finished' | 'recipe';
  notes?: string;
}

export interface ShoppingEntry {
  itemId: string;
  qty: number;
  price: number;
  addedAt: string;
}

export interface RecipeIngredient { itemId: string; itemName: string; qty: number; unit: string; }
export interface Recipe { id: string; name: string; ingredients: RecipeIngredient[]; }

export interface Prediction {
  item: InventoryItem;
  daysRemaining: number | null;
  status: StockStatus;
  statusLabel: string;
  message: string;
  priorityScore: number;
  urgencyRank: number;
}

export interface UndoAction {
  label: string;
  before: InventoryItem[];
  after: InventoryItem[];
  historyBefore: ConsumptionEvent[];
  historyAfter: ConsumptionEvent[];
}
