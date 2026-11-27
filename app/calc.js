// Budget arithmetic: month totals, category sums, the 50/30/20 split and
// savings-goal maths. Pure functions over the state, no DOM.

import { categoryBucket } from './data.js';

export function money(value) {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(Math.round(value));
  return sign + '$' + abs.toLocaleString('en-US');
}

export function moneyExact(value) {
  return '$' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function monthOf(date) {
  return String(date).slice(0, 7);
}

export function monthLabel(month) {
  const [year, m] = month.split('-').map(Number);
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return names[m - 1] + ' ' + year;
}

export function shiftMonth(month, delta) {
  const [year, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function latestMonth(state) {
  let latest = '';
  for (const t of state.transactions) {
    const m = monthOf(t.date);
    if (m > latest) latest = m;
  }
  return latest || new Date().toISOString().slice(0, 7);
}

export function transactionsInMonth(state, month) {
  return state.transactions
    .filter((t) => monthOf(t.date) === month)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function monthTotals(state, month) {
  let income = 0;
  let spending = 0;
  let savings = 0;
  for (const t of transactionsInMonth(state, month)) {
    if (t.type === 'income') income += t.amount;
    else if (t.category === 'Savings') savings += t.amount;
    else spending += t.amount;
  }
  const out = spending + savings;
  return {
    income,
    spending,
    savings,
    out,
    left: income - out,
    savingsRate: income > 0 ? (savings / income) * 100 : 0,
    dailySpend: spending / daysInMonth(month),
  };
}

export function daysInMonth(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

export function categoryTotals(state, month) {
  const totals = new Map();
  for (const t of transactionsInMonth(state, month)) {
    if (t.type !== 'expense') continue;
    totals.set(t.category, (totals.get(t.category) || 0) + t.amount);
  }
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total, bucket: categoryBucket(category) }))
    .sort((a, b) => b.total - a.total);
}

export function bucketTotals(state, month) {
  const buckets = { needs: 0, wants: 0, savings: 0 };
  for (const row of categoryTotals(state, month)) buckets[row.bucket] += row.total;
  const { income } = monthTotals(state, month);
  for (const key of Object.keys(buckets)) {
    buckets[key + 'Pct'] = income > 0 ? (buckets[key] / income) * 100 : 0;
  }
  return buckets;
}

export function trendMonths(state, endMonth, count) {
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const month = shiftMonth(endMonth, -i);
    const totals = monthTotals(state, month);
    months.push({ month, income: totals.income, out: totals.out, left: totals.left });
  }
  return months;
}

export function goalProgress(goal) {
  const pct = goal.target > 0 ? Math.min(100, (goal.saved / goal.target) * 100) : 0;
  const remaining = Math.max(0, goal.target - goal.saved);
  const months = remaining === 0 ? 0 : goal.monthly > 0 ? Math.ceil(remaining / goal.monthly) : Infinity;
  return { pct, remaining, months };
}

export function goalFinishLabel(goal, fromMonth) {
  const { months } = goalProgress(goal);
  if (months === 0) return 'Reached';
  if (!Number.isFinite(months)) return 'Add a monthly amount';
  return monthLabel(shiftMonth(fromMonth, months));
}

export function requiredMonthly(goal, fromMonth) {
  const remaining = Math.max(0, goal.target - goal.saved);
  if (remaining === 0) return 0;
  const months = monthsBetween(fromMonth, monthOf(goal.deadline));
  if (months <= 0) return remaining;
  return Math.ceil(remaining / months);
}

export function monthsBetween(fromMonth, toMonth) {
  const [fy, fm] = fromMonth.split('-').map(Number);
  const [ty, tm] = toMonth.split('-').map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

export function planVerdict(state, month) {
  const buckets = bucketTotals(state, month);
  const { income } = monthTotals(state, month);
  const needsOver = buckets.needs - income * 0.5;
  const savingsShort = income * 0.2 - buckets.savings;
  const notes = [];
  if (income === 0) return ['No income recorded this month yet — add a salary or other income in the Ledger and the plan will fill in.'];
  if (needsOver > 0) notes.push('Needs run ' + money(needsOver) + ' over the 50% line. Housing and groceries are usually the two levers big enough to move it.');
  else notes.push('Needs sit inside the 50% line, with ' + money(-needsOver) + ' to spare.');
  if (savingsShort > 0) notes.push('Savings are ' + money(savingsShort) + ' short of 20%. Moving that amount from wants on payday closes the gap.');
  else notes.push('Savings clear the 20% line by ' + money(-savingsShort) + '.');
  if (buckets.wantsPct > 30) notes.push('Wants take ' + buckets.wantsPct.toFixed(0) + '% of income — trim the largest wants category first, it is the fastest win.');
  else notes.push('Wants take ' + buckets.wantsPct.toFixed(0) + '% of income, inside the 30% guide.');
  return notes;
}
