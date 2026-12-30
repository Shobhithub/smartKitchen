import { useMemo, useState } from 'react';
import { Plus, Trash2, ChefHat, Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { EmptyState, Field, Modal, inputCls, btnPrimary, btnGhost, Confirm } from '../components/ui';
import { uid } from '../lib/storage';
import type { Recipe } from '../types';
import { useToast } from '../hooks/useToast';
import { fmtQty } from '../lib/storage';

export default function Recipes() {
  const { recipes, addRecipe, deleteRecipe, applyRecipe, items } = useApp();
  const t = useT();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [rows, setRows] = useState<{ itemId: string; qty: string }[]>([{ itemId: '', qty: '' }]);
  const [errors, setErrors] = useState<string>('');
  const [servings, setServings] = useState<Record<string, string>>({});
  const [confirmRecipe, setConfirmRecipe] = useState<{ recipe: Recipe; n: number } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const usage = (r: Recipe, n: number) => r.ingredients.map(ing => {
    const it = items.find(x => x.id === ing.itemId);
    const need = ing.qty * n;
    return { name: ing.itemName, need, unit: ing.unit, have: it?.quantity ?? 0, short: (it?.quantity ?? 0) < need };
  });

  const save = () => {
    const ings = rows.filter(r => r.itemId && r.qty.trim() !== '');
    if (!name.trim()) { setErrors(t('required')); return; }
    if (ings.length === 0) { setErrors(t('required')); return; }
    if (ings.some(r => !Number.isFinite(Number(r.qty)) || Number(r.qty) <= 0)) { setErrors(t('invalidQty')); return; }
    const recipe: Recipe = {
      id: uid(), name: name.trim(),
      ingredients: ings.map(r => {
        const it = items.find(x => x.id === r.itemId)!;
        return { itemId: it.id, itemName: it.name, qty: Number(r.qty), unit: it.unit };
      }),
    };
    addRecipe(recipe); setCreating(false); setName(''); setRows([{ itemId: '', qty: '' }]); setErrors('');
    toast(t('saved'));
  };

  const pendingUsage = useMemo(() => confirmRecipe ? usage(confirmRecipe.recipe, confirmRecipe.n) : [], [confirmRecipe, items]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><ChefHat className="text-orange-500" />{t('recipes')}</h1>
          <p className="text-sm text-slate-500">{t('estimatedUsage')} · {t('deductStock')}</p>
        </div>
        <button className={btnPrimary} onClick={() => setCreating(true)} disabled={items.length === 0}><Plus size={16} />{t('addRecipe')}</button>
      </div>

      {recipes.length === 0 ? <EmptyState icon="🍛" title={t('noRecipes')} hint={t('noItemsHint')} /> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {recipes.map(r => {
            const n = Math.max(1, Number(servings[r.id] ?? 1) || 1);
            return (
              <div key={r.id} className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <p className="font-extrabold text-lg">{r.name}</p>
                  <button onClick={() => setDeleteId(r.id)} className="p-2 text-slate-400 hover:text-red-600" title={t('deleteRecipe')}><Trash2 size={16} /></button>
                </div>
                <ul className="text-sm space-y-1">
                  {r.ingredients.map(i => <li key={i.itemId} className="flex justify-between"><span>{i.itemName}</span><span className="text-slate-500">{fmtQty(i.qty)} {i.unit}</span></li>)}
                </ul>
                <div className="flex items-center gap-2 mt-auto">
                  <Field label={t('servingsLabel')}><input className={`${inputCls} w-28`} type="number" min={1} value={servings[r.id] ?? '1'} onChange={e => setServings({ ...servings, [r.id]: e.target.value })} /></Field>
                  <button className={`${btnGhost} mt-5`} onClick={() => setConfirmRecipe({ recipe: r, n })}><Calculator size={16} />{t('calculate')}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title={t('newRecipe')} wide>
        <div className="space-y-4">
          <Field label={t('dishName')}><input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="Paneer Butter Masala" /></Field>
          <p className="text-xs font-bold uppercase text-slate-500">{t('ingredient')} ({t('quantity')} / {t('servings')} = 1)</p>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-12 gap-2">
              <select className={`${inputCls} col-span-7`} value={r.itemId} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, itemId: e.target.value } : x))}>
                <option value="">—</option>
                {items.map(it => <option key={it.id} value={it.id}>{it.name} ({it.unit})</option>)}
              </select>
              <input className={`${inputCls} col-span-4`} type="number" step="any" min={0} placeholder="0" value={r.qty} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))} />
              <button className="col-span-1 text-slate-400 hover:text-red-600" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button className={btnGhost} onClick={() => setRows([...rows, { itemId: '', qty: '' }])}><Plus size={14} />{t('addIngredient')}</button>
          {errors && <p className="text-sm text-red-600">{errors}</p>}
          <div className="flex justify-end gap-3"><button className={btnGhost} onClick={() => setCreating(false)}>{t('cancel')}</button><button className={btnPrimary} onClick={save}>{t('save')}</button></div>
        </div>
      </Modal>

      <Modal open={!!confirmRecipe} onClose={() => setConfirmRecipe(null)} title={t('estimatedUsage')}>
        {confirmRecipe && (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{confirmRecipe.recipe.name} × {confirmRecipe.n} {t('servings')}</p>
            <ul className="text-sm divide-y divide-slate-100 dark:divide-slate-800">
              {pendingUsage.map(u => (
                <li key={u.name} className="flex justify-between py-2">
                  <span>{u.name}</span>
                  <span className={u.short ? 'text-red-600 font-semibold' : 'text-slate-600 dark:text-slate-300'}>{fmtQty(u.need)} {u.unit} / {fmtQty(u.have)} {u.unit}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-slate-500">{t('confirmDeduct')}</p>
            <div className="flex justify-end gap-3">
              <button className={btnGhost} onClick={() => setConfirmRecipe(null)}>{t('cancel')}</button>
              <button className={btnPrimary} onClick={() => { applyRecipe(confirmRecipe.recipe.id, confirmRecipe.n); toast(t('stockUsed')); setConfirmRecipe(null); }}>{t('deductStock')}</button>
            </div>
          </div>
        )}
      </Modal>

      <Confirm open={!!deleteId} onClose={() => setDeleteId(null)} title={t('deleteRecipe')} message={t('confirmDelete')} confirmLabel={t('deleteItem')}
        onConfirm={() => { if (deleteId) { deleteRecipe(deleteId); toast(t('deleted')); } }} />
    </div>
  );
}
