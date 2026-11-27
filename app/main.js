// App wiring: hash routing between the six sections, the month picker, and
// every control's handler. State is loaded once, saved on each change.

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, sampleState } from './data.js';
import { loadState, saveState, exportJSON, importJSON, newId } from './store.js';
import { money, monthLabel, shiftMonth, latestMonth, goalProgress, goalFinishLabel, monthsBetween } from './calc.js';
import { renderDashboard, renderLedger, renderCategories, renderPlan, renderGoals, renderGuide } from './views.js';

let state = loadState();
let month = latestMonth(state);
let editingId = null;
let extraSavings = 0;
const filters = { query: '', type: 'all', category: 'all' };

const app = document.getElementById('app');
const monthInput = document.getElementById('month-input');

function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  return ['ledger', 'categories', 'plan', 'goals', 'guide'].includes(hash) ? hash : 'dashboard';
}

function render() {
  monthInput.value = month;
  document.querySelectorAll('.site-nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === route());
  });
  const ctx = { state, month, filters, extraSavings, editing: state.transactions.find((t) => t.id === editingId) || null };
  const views = {
    dashboard: renderDashboard, ledger: renderLedger, categories: renderCategories,
    plan: renderPlan, goals: renderGoals, guide: renderGuide,
  };
  app.innerHTML = views[route()](ctx);
  wire();
}

function commit() {
  saveState(state);
  render();
}

function setMonth(next) {
  if (!/^\d{4}-\d{2}$/.test(next)) return;
  month = next;
  editingId = null;
  render();
}

document.getElementById('month-prev').addEventListener('click', () => setMonth(shiftMonth(month, -1)));
document.getElementById('month-next').addEventListener('click', () => setMonth(shiftMonth(month, 1)));
monthInput.addEventListener('change', () => setMonth(monthInput.value));
window.addEventListener('hashchange', () => { editingId = null; render(); });

function readEntryForm(form) {
  const data = new FormData(form);
  const amount = Number(data.get('amount'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    type: data.get('type'),
    category: data.get('category'),
    label: String(data.get('label')).trim(),
    amount: Math.round(amount * 100) / 100,
    date: data.get('date'),
    member: data.get('member'),
  };
}

function wireEntryForm() {
  const form = document.getElementById('entry-form');
  if (!form) return;
  const typeSelect = document.getElementById('entry-type');
  const categorySelect = document.getElementById('entry-category');
  typeSelect.addEventListener('change', () => {
    const names = typeSelect.value === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES.map((c) => c.name);
    categorySelect.innerHTML = names.map((n) => '<option value="' + n + '">' + n + '</option>').join('');
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const entry = readEntryForm(form);
    if (!entry || !entry.label) return;
    if (editingId) {
      const index = state.transactions.findIndex((t) => t.id === editingId);
      if (index >= 0) state.transactions[index] = { ...state.transactions[index], ...entry };
      editingId = null;
    } else {
      state.transactions.push({ id: newId('tx'), ...entry });
    }
    month = entry.date.slice(0, 7);
    commit();
  });
  const cancel = document.getElementById('entry-cancel');
  if (cancel) cancel.addEventListener('click', () => { editingId = null; render(); });
}

function wireLedger() {
  document.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => {
    editingId = btn.dataset.edit;
    render();
    document.getElementById('entry-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  document.querySelectorAll('[data-delete]').forEach((btn) => btn.addEventListener('click', () => {
    const entry = state.transactions.find((t) => t.id === btn.dataset.delete);
    if (entry && confirm('Delete “' + entry.label + '” (' + money(entry.amount) + ')?')) {
      state.transactions = state.transactions.filter((t) => t.id !== entry.id);
      commit();
    }
  }));
  const query = document.getElementById('filter-query');
  if (query) query.addEventListener('input', () => { filters.query = query.value; render(); restoreFocus('filter-query'); });
  const type = document.getElementById('filter-type');
  if (type) type.addEventListener('change', () => { filters.type = type.value; render(); });
  const category = document.getElementById('filter-category');
  if (category) category.addEventListener('change', () => { filters.category = category.value; render(); });
  const clear = document.getElementById('filter-clear');
  if (clear) clear.addEventListener('click', () => { filters.query = ''; filters.type = 'all'; filters.category = 'all'; render(); });
}

function restoreFocus(id) {
  const el = document.getElementById(id);
  if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
}

function wireBills() {
  document.querySelectorAll('[data-pay-bill]').forEach((btn) => btn.addEventListener('click', () => {
    const bill = state.bills.find((b) => b.id === btn.dataset.payBill);
    if (!bill) return;
    bill.paidMonth = month;
    state.transactions.push({
      id: newId('tx'), date: month + '-' + String(bill.dueDay).padStart(2, '0'),
      type: 'expense', category: bill.category, label: bill.name + ' bill', amount: bill.amount,
      member: state.household.members[0],
    });
    commit();
  }));
}

function wireBudgets() {
  const form = document.getElementById('budget-form');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    for (const cat of EXPENSE_CATEGORIES) {
      const input = form.querySelector('[name="budget-' + cat.name + '"]');
      const value = Number(input.value);
      if (Number.isFinite(value) && value >= 0) state.budgets[cat.name] = value;
    }
    saveState(state);
    render();
    const note = document.getElementById('budget-saved');
    if (note) note.textContent = 'Budgets saved.';
  });
}

function wirePlan() {
  const slider = document.getElementById('extra-savings');
  if (!slider) return;
  const update = () => {
    extraSavings = Number(slider.value);
    render();
    const fresh = document.getElementById('extra-savings');
    if (fresh) fresh.focus();
    updateGoalNote();
  };
  slider.addEventListener('input', update);
  updateGoalNote();
}

function updateGoalNote() {
  const note = document.getElementById('extra-goal');
  if (!note) return;
  const goal = state.goals[0];
  if (!goal) { note.textContent = ''; return; }
  const boosted = { ...goal, monthly: goal.monthly + extraSavings };
  note.textContent = extraSavings > 0
    ? 'Put it all toward “' + goal.name + '” and it finishes in ' + goalFinishLabel(boosted, month) + ' instead of ' + goalFinishLabel(goal, month) + '.'
    : 'Slide right to see what extra saving does to “' + goal.name + '”.';
}

function wireGoals() {
  document.querySelectorAll('[data-contribute]').forEach((form) => form.addEventListener('submit', (event) => {
    event.preventDefault();
    const goal = state.goals.find((g) => g.id === form.dataset.contribute);
    const amount = Number(new FormData(form).get('amount'));
    if (!goal || !Number.isFinite(amount) || amount <= 0) return;
    goal.saved += amount;
    state.transactions.push({
      id: newId('tx'), date: month + '-15', type: 'expense', category: 'Savings',
      label: goal.name + ' contribution', amount, member: state.household.members[0],
    });
    commit();
  }));
  document.querySelectorAll('[data-delete-goal]').forEach((btn) => btn.addEventListener('click', () => {
    const goal = state.goals.find((g) => g.id === btn.dataset.deleteGoal);
    if (goal && confirm('Delete the goal “' + goal.name + '”? Its ledger entries stay.')) {
      state.goals = state.goals.filter((g) => g.id !== goal.id);
      commit();
    }
  }));
  const goalForm = document.getElementById('goal-form');
  if (goalForm) goalForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(goalForm);
    state.goals.push({
      id: newId('goal'), name: String(data.get('name')).trim(),
      target: Number(data.get('target')), saved: Number(data.get('saved')) || 0,
      monthly: Number(data.get('monthly')) || 0, deadline: data.get('deadline'),
    });
    commit();
  });
  const calcIds = ['calc-target', 'calc-saved', 'calc-monthly', 'calc-deadline'];
  if (document.getElementById('calc-form')) {
    calcIds.forEach((id) => document.getElementById(id).addEventListener('input', updateCalculator));
    updateCalculator();
  }
}

function updateCalculator() {
  const out = document.getElementById('calc-output');
  if (!out) return;
  const target = Number(document.getElementById('calc-target').value);
  const saved = Number(document.getElementById('calc-saved').value) || 0;
  const monthly = Number(document.getElementById('calc-monthly').value) || 0;
  const deadline = document.getElementById('calc-deadline').value;
  const goal = { target, saved, monthly, deadline: deadline + '-28' };
  const p = goalProgress(goal);
  const monthsToDeadline = deadline ? monthsBetween(month, deadline) : 0;
  const needed = monthsToDeadline > 0 ? Math.ceil(p.remaining / monthsToDeadline) : p.remaining;
  out.innerHTML =
    '<p class="calc-out">At ' + money(monthly) + ' a month: <strong>' +
    (p.months === 0 ? 'already reached' : Number.isFinite(p.months) ? p.months + ' months, finishing ' + goalFinishLabel(goal, month) : 'never — add a monthly amount') + '</strong>.</p>' +
    '<p class="calc-out">To finish by ' + (deadline ? monthLabel(deadline) : 'your date') + ': save <strong>' + money(needed) + ' a month</strong> (' + money(p.remaining) + ' still to find).</p>';
}

function wireGuide() {
  const householdForm = document.getElementById('household-form');
  if (householdForm) householdForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(householdForm);
    const members = String(data.get('members')).split(',').map((m) => m.trim()).filter(Boolean);
    state.household.name = String(data.get('name')).trim();
    if (members.length) state.household.members = members;
    saveState(state);
    render();
    const note = document.getElementById('household-saved');
    if (note) note.textContent = 'Household saved.';
  });
  const status = document.getElementById('data-status');
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.addEventListener('click', () => {
    exportJSON(state);
    if (status) status.textContent = 'Exported hearth-ledger-budget.json.';
  });
  const importInput = document.getElementById('import-input');
  if (importInput) importInput.addEventListener('change', () => {
    const file = importInput.files[0];
    if (!file) return;
    importJSON(file).then((parsed) => {
      state = parsed;
      month = latestMonth(state);
      commit();
      const fresh = document.getElementById('data-status');
      if (fresh) fresh.textContent = 'Imported ' + state.transactions.length + ' entries for ' + state.household.name + '.';
    }).catch((error) => {
      if (status) status.textContent = 'Import failed: ' + error.message;
    });
  });
  const resetBtn = document.getElementById('reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    if (confirm('Replace the current budget with the sample household? Export first if you want to keep it.')) {
      state = sampleState();
      month = latestMonth(state);
      commit();
    }
  });
  const clearBtn = document.getElementById('clear-btn');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    if (confirm('Delete every entry, goal and bill? Budgets and household details stay.')) {
      state.transactions = [];
      state.goals = [];
      state.bills = [];
      commit();
    }
  });
}

function wire() {
  wireEntryForm();
  wireLedger();
  wireBills();
  wireBudgets();
  wirePlan();
  wireGoals();
  wireGuide();
}

render();
