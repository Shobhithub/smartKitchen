import type { AppConfig, InventoryItem, Prediction, StockStatus } from '../types';
import { PriorityQueue } from '../dsa/PriorityQueue';

export function daysRemaining(item: InventoryItem): number | null {
  if (!item.dailyConsumption || item.dailyConsumption <= 0) return null;
  if (item.quantity <= 0) return 0;
  return item.quantity / item.dailyConsumption;
}

export function classifyStatus(item: InventoryItem, config: AppConfig): StockStatus {
  if (item.quantity <= 0) return 'out';
  const days = daysRemaining(item);
  if (days === null) return 'noData';
  if (days <= 0) return 'likelyFinished';
  if (days <= 1) return 'soon';
  if (days <= config.almostDays) return 'almost';
  if (days <= config.lowStockDays) return 'low';
  return 'sufficient';
}

export function statusLabel(status: StockStatus, lang: 'en' | 'hi'): string {
  const map: Record<StockStatus, [string, string]> = {
    sufficient: ['Sufficient Stock', 'पर्याप्त स्टॉक'],
    low: ['Low Stock', 'कम सामान'],
    almost: ['Almost Finished', 'लगभग समाप्त'],
    soon: ['Expected to Finish Soon', 'जल्द खत्म होगा'],
    likelyFinished: ['May Already Be Finished', 'शायद खत्म हो गया'],
    out: ['Out of Stock', 'सामान समाप्त'],
    noData: ['Insufficient Data', 'डेटा अपर्याप्त'],
  };
  return map[status][lang === 'hi' ? 1 : 0];
}

export function statusColor(status: StockStatus): string {
  switch (status) {
    case 'sufficient': return 'bg-emerald-500';
    case 'low': return 'bg-yellow-500';
    case 'almost': return 'bg-orange-500';
    case 'soon': return 'bg-orange-600';
    case 'likelyFinished': return 'bg-red-500';
    case 'out': return 'bg-red-600';
    case 'noData': return 'bg-gray-400';
  }
}

export function statusBadgeClass(status: StockStatus): string {
  switch (status) {
    case 'sufficient': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200';
    case 'low': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200';
    case 'almost': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200';
    case 'soon': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200';
    case 'likelyFinished': return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200';
    case 'out': return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200';
    case 'noData': return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

export function urgencyRank(status: StockStatus): number {
  switch (status) {
    case 'out': return 1;
    case 'likelyFinished': return 2;
    case 'soon': return 3;
    case 'almost': return 4;
    case 'low': return 5;
    case 'noData': return 6;
    case 'sufficient': return 7;
  }
}

export function priorityScore(item: InventoryItem, config: AppConfig): number {
  const status = classifyStatus(item, config);
  const rank = urgencyRank(status);
  const days = daysRemaining(item);
  const dayFactor = days === null ? 0 : Math.max(0, 30 - days);
  const importance = item.dailyConsumption > 0 ? 5 : 0;
  return (8 - rank) * 100 + dayFactor * 2 + importance;
}

export function predict(item: InventoryItem, config: AppConfig): Prediction {
  const status = classifyStatus(item, config);
  const days = daysRemaining(item);
  const label = statusLabel(status, config.language);
  let message = '';
  if (status === 'out') message = config.language === 'hi' ? `${item.name} समाप्त है। अभी खरीदें।` : `${item.name} is out of stock. Restock now.`;
  else if (status === 'likelyFinished') message = config.language === 'hi' ? 'आखिरी दर्ज स्टॉक के आधार पर यह सामान खत्म हो सकता है। कृपया वास्तविक मात्रा जाँचें।' : 'Based on the last recorded stock, this item may have finished. Please verify the actual quantity.';
  else if (days !== null) message = config.language === 'hi' ? `${item.name} लगभग ${Math.ceil(days)} दिन में खत्म हो सकता है।` : `${item.name} may finish in approximately ${Math.ceil(days)} days.`;
  else message = config.language === 'hi' ? `${item.name} के लिए खपत डेटा अपर्याप्त है।` : `Insufficient consumption data for ${item.name}.`;
  return { item, daysRemaining: days, status, statusLabel: label, message, priorityScore: priorityScore(item, config), urgencyRank: urgencyRank(status) };
}

export function predictAll(items: InventoryItem[], config: AppConfig): Prediction[] {
  const pq = new PriorityQueue<Prediction>();
  items.forEach(it => { const p = predict(it, config); pq.enqueue(p, p.priorityScore); });
  return pq.sorted();
}

export function effectiveDailyConsumption(item: InventoryItem, config: AppConfig): number {
  if (item.dailyConsumption && item.dailyConsumption > 0) return item.dailyConsumption;
  if (config.mode === 'household' && item.perPersonConsumption) {
    const levelMult = config.consumptionLevel === 'low' ? 0.7 : config.consumptionLevel === 'high' ? 1.4 : 1;
    return item.perPersonConsumption * config.familyMembers * levelMult;
  }
  if (config.mode === 'restaurant' && item.perCustomerConsumption) {
    return item.perCustomerConsumption * config.dailyCustomers;
  }
  return 0;
}

export function applyEstimates(item: InventoryItem, config: AppConfig): InventoryItem {
  const daily = effectiveDailyConsumption(item, config);
  return { ...item, dailyConsumption: daily };
}

export function defaultPerPerson(itemName: string): number {
  const n = itemName.toLowerCase();
  if (n.includes('rice') || n.includes('चावल')) return 0.125;
  if (n.includes('milk') || n.includes('दूध')) return 0.25;
  if (n.includes('oil') || n.includes('तेल')) return 0.03;
  if (n.includes('atta') || n.includes('flour') || n.includes('आटा')) return 0.15;
  if (n.includes('sugar') || n.includes('चीनी')) return 0.04;
  if (n.includes('potato') || n.includes('आलू')) return 0.15;
  if (n.includes('onion') || n.includes('प्याज')) return 0.1;
  if (n.includes('tomato') || n.includes('टमाटर')) return 0.1;
  return 0.05;
}

export function defaultPerCustomer(itemName: string): number {
  const n = itemName.toLowerCase();
  if (n.includes('rice') || n.includes('चावल')) return 0.1;
  if (n.includes('oil') || n.includes('तेल')) return 0.02;
  if (n.includes('paneer') || n.includes('पनीर')) return 0.05;
  if (n.includes('milk') || n.includes('दूध')) return 0.1;
  if (n.includes('atta') || n.includes('flour') || n.includes('आटा')) return 0.08;
  return 0.03;
}
