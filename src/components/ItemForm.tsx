import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Modal, Field, inputCls, btnPrimary, btnGhost, btnDanger } from './ui';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import type { InventoryItem } from '../types';
import { HOUSEHOLD_CATEGORIES, RESTAURANT_CATEGORIES, iconFor } from '../lib/seed';
import { defaultPerPerson, defaultPerCustomer } from '../lib/prediction';
import { todayISO } from '../lib/storage';

export const UNITS = ['kg', 'grams', 'litre', 'ml', 'pieces', 'packets', 'bottles', 'dozen', 'cylinder'];

export interface FormValues {
  name: string; category: string; quantity: string; unit: string; dailyConsumption: string;
  minThreshold: string; reorderQty: string; price: string; purchaseDate: string; expiryDate: string; notes: string;
  perPerson: string; perCustomer: string;
}

export function validate(v: FormValues, t: (k: string) => string): { ok: boolean; errors: Partial<Record<keyof FormValues, string>> } {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  if (!v.name.trim()) errors.name = t('required');
  const nums: (keyof FormValues)[] = ['quantity', 'dailyConsumption', 'minThreshold', 'reorderQty', 'price'];
  nums.forEach(k => {
    const s = v[k].trim();
    if (s === '') return;
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) errors[k] = t('invalidQty');
  });
  if (v.quantity.trim() === '') errors.quantity = t('required');
  return { ok: Object.keys(errors).length === 0, errors };
}

export function toItem(v: FormValues, existing?: InventoryItem): Omit<InventoryItem, 'id' | 'lastUpdated'> {
  const n = (s: string) => (s.trim() === '' ? 0 : Number(s));
  const iconInfo = iconFor(v.name.trim());
  return {
    ...(existing ?? {}),
    name: v.name.trim(),
    category: v.category,
    icon: existing?.icon && existing.name === v.name.trim() ? existing.icon : iconInfo.icon,
    color: existing?.color && existing.name === v.name.trim() ? existing.color : iconInfo.color,
    quantity: n(v.quantity),
    unit: v.unit,
    dailyConsumption: n(v.dailyConsumption),
    perPersonConsumption: v.perPerson.trim() === '' ? undefined : n(v.perPerson),
    perCustomerConsumption: v.perCustomer.trim() === '' ? undefined : n(v.perCustomer),
    minThreshold: n(v.minThreshold),
    reorderQty: n(v.reorderQty),
    price: n(v.price),
    purchaseDate: v.purchaseDate || todayISO(),
    expiryDate: v.expiryDate || undefined,
    notes: v.notes,
  } as Omit<InventoryItem, 'id' | 'lastUpdated'>;
}

export default function ItemForm({ open, onClose, existing, defaultCategory, onDelete }: { open: boolean; onClose: () => void; existing?: InventoryItem; defaultCategory?: string; onDelete?: () => void }) {
  const { config, addItem, updateItem, customCategories, addCategory } = useApp();
  const t = useT();
  const base = config.mode === 'household' ? HOUSEHOLD_CATEGORIES : RESTAURANT_CATEGORIES;
  const categories = [...base, ...customCategories.filter(c => !base.includes(c))];

  const [v, setV] = useState<FormValues>(() => initial(existing, defaultCategory ?? categories[0]));
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [newCat, setNewCat] = useState('');

  // reset whenever opened
  const [lastKey, setLastKey] = useState('');
  const key = `${open}-${existing?.id ?? 'new'}`;
  if (key !== lastKey) { setLastKey(key); setV(initial(existing, defaultCategory ?? categories[0])); setErrors({}); }

  const set = (k: keyof FormValues, val: string) => setV(p => ({ ...p, [k]: val }));

  const submit = () => {
    const res = validate(v, t);
    setErrors(res.errors);
    if (!res.ok) return;
    const payload = toItem(v, existing as InventoryItem | undefined);
    if (existing) updateItem(existing.id, payload as Partial<InventoryItem>);
    else addItem(payload);
    onClose();
  };

  const addCat = () => { if (newCat.trim()) { addCategory(newCat); set('category', newCat.trim()); setNewCat(''); } };

  return (
    <Modal open={open} onClose={onClose} title={existing ? t('editItem') : t('addItem')} wide>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Field label={t('itemName')}>
            <input className={inputCls} value={v.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Rice" />
          </Field>
          {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
        </div>
        <Field label={t('category')}>
          <select className={inputCls} value={v.category} onChange={e => set('category', e.target.value)}>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex gap-2 mt-2">
            <input className={inputCls} placeholder={t('customCategory')} value={newCat} onChange={e => setNewCat(e.target.value)} />
            <button type="button" onClick={addCat} className={btnGhost}>+</button>
          </div>
        </Field>
        <Field label={t('unit')}>
          <select className={inputCls} value={v.unit} onChange={e => set('unit', e.target.value)}>
            {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </Field>
        <Field label={t('quantity')}>
          <input type="number" step="any" min="0" className={inputCls} value={v.quantity} onChange={e => set('quantity', e.target.value)} />
          {errors.quantity && <p className="text-xs text-red-600 mt-1">{errors.quantity}</p>}
        </Field>
        <Field label={`${t('dailyConsumption')} (${v.unit})`}>
          <input type="number" step="any" min="0" className={inputCls} value={v.dailyConsumption} onChange={e => set('dailyConsumption', e.target.value)} placeholder="0 = unknown" />
          {errors.dailyConsumption && <p className="text-xs text-red-600 mt-1">{errors.dailyConsumption}</p>}
        </Field>
        {config.mode === 'household' ? (
          <Field label={t('perPerson')}>
            <input type="number" step="any" min="0" className={inputCls} value={v.perPerson} onChange={e => set('perPerson', e.target.value)} placeholder={String(defaultPerPerson(v.name))} />
          </Field>
        ) : (
          <Field label={t('perCustomer')}>
            <input type="number" step="any" min="0" className={inputCls} value={v.perCustomer} onChange={e => set('perCustomer', e.target.value)} placeholder={String(defaultPerCustomer(v.name))} />
          </Field>
        )}
        <Field label={t('minThreshold')}>
          <input type="number" step="any" min="0" className={inputCls} value={v.minThreshold} onChange={e => set('minThreshold', e.target.value)} />
        </Field>
        <Field label={t('reorderQty')}>
          <input type="number" step="any" min="0" className={inputCls} value={v.reorderQty} onChange={e => set('reorderQty', e.target.value)} />
        </Field>
        <Field label={t('price')}>
          <input type="number" step="any" min="0" className={inputCls} value={v.price} onChange={e => set('price', e.target.value)} />
          {errors.price && <p className="text-xs text-red-600 mt-1">{errors.price}</p>}
        </Field>
        <Field label={t('purchaseDate')}>
          <input type="date" className={inputCls} value={v.purchaseDate} onChange={e => set('purchaseDate', e.target.value)} />
        </Field>
        <Field label={t('expiryDate')}>
          <input type="date" className={inputCls} value={v.expiryDate} onChange={e => set('expiryDate', e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t('notes')}>
            <textarea rows={2} className={inputCls} value={v.notes} onChange={e => set('notes', e.target.value)} />
          </Field>
        </div>
      </div>
      <div className="flex justify-between gap-3 mt-6">
        {existing && onDelete ? <button className={btnDanger} onClick={onDelete}><Trash2 size={16} /> {t('deleteItem')}</button> : <span />}
        <div className="flex gap-3">
          <button className={btnGhost} onClick={onClose}>{t('cancel')}</button>
          <button className={btnPrimary} onClick={submit}>{t('save')}</button>
        </div>
      </div>
    </Modal>
  );
}

function initial(item: InventoryItem | undefined, category: string): FormValues {
  if (!item) return { name: '', category, quantity: '', unit: 'kg', dailyConsumption: '', minThreshold: '', reorderQty: '', price: '', purchaseDate: todayISO(), expiryDate: '', notes: '', perPerson: '', perCustomer: '' };
  return {
    name: item.name, category: item.category, quantity: String(item.quantity), unit: item.unit,
    dailyConsumption: String(item.dailyConsumption ?? ''), minThreshold: String(item.minThreshold ?? ''), reorderQty: String(item.reorderQty ?? ''),
    price: String(item.price ?? ''), purchaseDate: item.purchaseDate ?? todayISO(), expiryDate: item.expiryDate ?? '', notes: item.notes ?? '',
    perPerson: item.perPersonConsumption !== undefined ? String(item.perPersonConsumption) : '',
    perCustomer: item.perCustomerConsumption !== undefined ? String(item.perCustomerConsumption) : '',
  };
}

export function QuantityModal({ open, onClose, title, label, confirmLabel, onConfirm, max }: { open: boolean; onClose: () => void; title: string; label: string; confirmLabel: string; onConfirm: (qty: number) => void; max?: number }) {
  const t = useT();
  const [val, setVal] = useState('1');
  const [err, setErr] = useState('');
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) { setLastOpen(open); if (open) { setVal('1'); setErr(''); } }
  const submit = () => {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0 || (max !== undefined && n > max)) { setErr(t('invalidQty')); return; }
    onConfirm(n); onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <Field label={label}>
        <input type="number" step="any" min="0" autoFocus className={inputCls} value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
      </Field>
      {err && <p className="text-xs text-red-600 mt-2">{err}</p>}
      <div className="flex justify-end gap-3 mt-5">
        <button className={btnGhost} onClick={onClose}>{t('cancel')}</button>
        <button className={btnPrimary} onClick={submit}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
