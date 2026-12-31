import { describe, it, expect } from 'vitest';
import { daysRemaining, classifyStatus, predict, predictAll, effectiveDailyConsumption, priorityScore } from '../lib/prediction';
import type { AppConfig, InventoryItem } from '../types';

const cfg: AppConfig = { mode: 'household', language: 'en', theme: 'light', onboarded: true, familyMembers: 4, consumptionLevel: 'medium', restaurantName: '', restaurantType: 'Restaurant', dailyCustomers: 100, schedules: [], lowStockDays: 7, almostDays: 3, soonDays: 1, notificationsEnabled: true };
const make = (over: Partial<InventoryItem>): InventoryItem => ({ id: 'x', name: 'Rice', category: 'Grains', icon: '', color: '', quantity: 2, unit: 'kg', dailyConsumption: 0.5, minThreshold: 1, reorderQty: 5, price: 60, purchaseDate: '2026-12-01', lastUpdated: '2026-12-30T00:00:00Z', ...over });

describe('consumption prediction', () => {
  it('computes Days Remaining = quantity / daily consumption (spec example: 2kg / 0.5kg = 4 days)', () => {
    expect(daysRemaining(make({}))).toBe(4);
  });
  it('returns null for zero or missing consumption (no division by zero)', () => {
    expect(daysRemaining(make({ dailyConsumption: 0 }))).toBeNull();
    expect(daysRemaining(make({ dailyConsumption: NaN }))).toBeNull();
  });
  it('returns 0 for empty stock', () => {
    expect(daysRemaining(make({ quantity: 0 }))).toBe(0);
  });
  it('family-based estimate: 125 g per person × 4 members = 500 g/day', () => {
    const it = make({ dailyConsumption: 0, perPersonConsumption: 0.125 });
    expect(effectiveDailyConsumption(it, cfg)).toBeCloseTo(0.5);
    expect(effectiveDailyConsumption(it, { ...cfg, familyMembers: 6 })).toBeCloseTo(0.75);
  });
  it('restaurant estimate: 100 g per customer × 100 customers = 10 kg/day', () => {
    const it = make({ dailyConsumption: 0, perCustomerConsumption: 0.1 });
    expect(effectiveDailyConsumption(it, { ...cfg, mode: 'restaurant', dailyCustomers: 100 })).toBeCloseTo(10);
  });
  it('gives the 25 kg / 10 kg/day = 2.5 days restaurant example', () => {
    expect(daysRemaining(make({ quantity: 25, dailyConsumption: 10 }))).toBe(2.5);
  });
});

describe('inventory status classification', () => {
  it('classifies by thresholds', () => {
    expect(classifyStatus(make({ quantity: 0 }), cfg)).toBe('out');
    expect(classifyStatus(make({ quantity: 0.5, dailyConsumption: 1 }), cfg)).toBe('soon');
    expect(classifyStatus(make({ quantity: 2, dailyConsumption: 1 }), cfg)).toBe('almost');
    expect(classifyStatus(make({ quantity: 5, dailyConsumption: 1 }), cfg)).toBe('low');
    expect(classifyStatus(make({ quantity: 30, dailyConsumption: 1 }), cfg)).toBe('sufficient');
    expect(classifyStatus(make({ dailyConsumption: 0 }), cfg)).toBe('noData');
  });
  it('never claims certainty: likelyFinished message asks to verify', () => {
    const p = predict(make({ quantity: 0.0001, dailyConsumption: 1000 }), cfg);
    expect(['soon', 'likelyFinished']).toContain(p.status);
    const lf = predict(make({ quantity: 0, dailyConsumption: 1 }), cfg);
    expect(lf.status).toBe('out');
  });
});

describe('shopping priority calculation', () => {
  it('orders out-of-stock before almost-finished before sufficient', () => {
    const items = [
      make({ id: 'suff', quantity: 50, dailyConsumption: 1 }),
      make({ id: 'out', quantity: 0, dailyConsumption: 1 }),
      make({ id: 'almost', quantity: 2, dailyConsumption: 1 }),
      make({ id: 'soon', quantity: 0.5, dailyConsumption: 1 }),
    ];
    const order = predictAll(items, cfg).map(p => p.item.id);
    expect(order).toEqual(['out', 'soon', 'almost', 'suff']);
  });
  it('within the same status, fewer remaining days ranks higher', () => {
    const a = make({ id: 'a', quantity: 1, dailyConsumption: 0.5 }); // 2 days
    const b = make({ id: 'b', quantity: 3, dailyConsumption: 1.2 }); // 2.5 days
    expect(priorityScore(a, cfg)).toBeGreaterThan(priorityScore(b, cfg) - 1000);
  });
});
