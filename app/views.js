// Page views: each returns the HTML for one hash route. main.js wires the
// controls after rendering, so every button and form here has a handler.

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, BUCKETS, categoryColor } from './data.js';
import {
  money, monthLabel, transactionsInMonth, monthTotals, categoryTotals,
  bucketTotals, trendMonths, goalProgress, goalFinishLabel, requiredMonthly, planVerdict,
} from './calc.js';
import { donutSVG, trendSVG, shareBar, progressBar } from './charts.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function categoryOptions(type, selected) {
  const names = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES.map((c) => c.name);
  return names.map((name) => '<option value="' + esc(name) + '"' + (name === selected ? ' selected' : '') + '>' + esc(name) + '</option>').join('');
}

function memberOptions(state, selected) {
  return state.household.members.map((m) => '<option value="' + esc(m) + '"' + (m === selected ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
}

export function entryFormHTML(state, month, editing) {
  const t = editing || { type: 'expense', category: 'Groceries', label: '', amount: '', date: month + '-15', member: state.household.members[0] };
  return '<form id="entry-form" class="entry-form">' +
    '<div class="form-row">' +
    '<label>Type <select name="type" id="entry-type">' +
    '<option value="expense"' + (t.type === 'expense' ? ' selected' : '') + '>Spending</option>' +
    '<option value="income"' + (t.type === 'income' ? ' selected' : '') + '>Income</option></select></label>' +
    '<label>Category <select name="category" id="entry-category">' + categoryOptions(t.type, t.category) + '</select></label>' +
    '<label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" required value="' + esc(t.amount) + '" placeholder="64.00"></label>' +
    '</div><div class="form-row">' +
    '<label class="grow">What was it? <input name="label" type="text" required maxlength="60" value="' + esc(t.label) + '" placeholder="Weekly shop — market"></label>' +
    '<label>Date <input name="date" type="date" required value="' + esc(t.date) + '"></label>' +
    '<label>Who <select name="member">' + memberOptions(state, t.member) + '</select></label>' +
    '</div><div class="form-actions">' +
    '<button type="submit" class="btn btn-primary">' + (editing ? 'Save changes' : 'Add entry') + '</button>' +
    (editing ? '<button type="button" class="btn" id="entry-cancel">Cancel edit</button>' : '') +
    '<span class="form-hint">Saved on this device as you go.</span></div></form>';
}

function kpiCard(label, value, note, tone) {
  return '<div class="kpi kpi-' + tone + '"><p class="kpi-label">' + label + '</p><p class="kpi-value">' + value + '</p><p class="kpi-note">' + note + '</p></div>';
}

export function renderDashboard(ctx) {
  const { state, month } = ctx;
  const totals = monthTotals(state, month);
  const cats = categoryTotals(state, month);
  const buckets = bucketTotals(state, month);
  const recent = transactionsInMonth(state, month).slice(0, 6);
  const billsDue = state.bills.filter((b) => b.paidMonth !== month);
  const legend = cats.slice(0, 6).map((row) =>
    '<li><span class="swatch" style="background:' + categoryColor(row.category) + '"></span>' + esc(row.category) +
    '<strong>' + money(row.total) + '</strong></li>').join('');
  const bucketRows = Object.keys(BUCKETS).map((key) => {
    const b = BUCKETS[key];
    return '<div class="bucket-row"><div class="bucket-head"><span>' + b.label + '</span>' +
      '<strong>' + buckets[key + 'Pct'].toFixed(0) + '% <span class="muted">of ' + b.target + '%</span></strong></div>' +
      shareBar(buckets[key + 'Pct'], b.target, b.color) + '</div>';
  }).join('');
  const goalRows = state.goals.map((g) => {
    const p = goalProgress(g);
    return '<div class="goal-mini"><div class="goal-mini-head"><span>' + esc(g.name) + '</span><strong>' + money(g.saved) + ' / ' + money(g.target) + '</strong></div>' +
      progressBar(p.pct, '#1f8a70') + '<p class="muted small">' + p.pct.toFixed(0) + '% there · ' + goalFinishLabel(g, month) + ' at ' + money(g.monthly) + '/month</p></div>';
  }).join('');
  const billRows = billsDue.length
    ? billsDue.map((b) => '<li class="bill-row"><span>' + esc(b.name) + ' <span class="muted">due ' + b.dueDay + '</span></span><strong>' + money(b.amount) + '</strong>' +
      '<button type="button" class="btn btn-small" data-pay-bill="' + b.id + '">Mark paid</button></li>').join('')
    : '<li class="muted">Every bill is marked paid for ' + monthLabel(month) + '.</li>';
  const recentRows = recent.map((t) =>
    '<li class="recent-row"><span class="recent-main"><strong>' + esc(t.label) + '</strong> <span class="muted">' + esc(t.category) + ' · ' + t.date.slice(8) + ' ' + monthLabel(month).split(' ')[0].slice(0, 3) + '</span></span>' +
    '<strong class="' + (t.type === 'income' ? 'amount-in' : 'amount-out') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</strong></li>').join('');

  return '<section class="page-head"><h1>' + monthLabel(month) + ' at ' + esc(state.household.name.replace(/^The /, '')) + '</h1>' +
    '<p class="lede">Income, spending and savings for the month so far — every figure below comes from the ledger, and every figure can be edited.</p></section>' +
    '<section class="kpi-grid">' +
    kpiCard('Income', money(totals.income), 'salaries & side income', 'income') +
    kpiCard('Spent', money(totals.spending), money(totals.dailySpend) + ' a day on average', 'spend') +
    kpiCard('Saved', money(totals.savings), totals.savingsRate.toFixed(1) + '% of income', 'save') +
    kpiCard('Left to allocate', money(totals.left), totals.left >= 0 ? 'still unassigned this month' : 'over income — see the plan', 'left') +
    '</section>' +
    '<section class="grid-2">' +
    '<div class="card"><h2>Where it went</h2><div class="donut-wrap">' + donutSVG(cats, 190) + '<ul class="legend">' + legend + '</ul></div>' +
    '<p class="card-link"><a href="#/categories">All categories &amp; budgets →</a></p></div>' +
    '<div class="card"><h2>50/30/20 snapshot</h2>' + bucketRows +
    '<p class="verdict">' + esc(planVerdict(state, month)[0]) + '</p>' +
    '<p class="card-link"><a href="#/plan">Full plan &amp; what to move →</a></p></div>' +
    '</section>' +
    '<section class="grid-2">' +
    '<div class="card"><h2>Six-month trend</h2>' + trendSVG(trendMonths(state, month, 6)) + '</div>' +
    '<div class="card"><h2>Add an entry</h2>' + entryFormHTML(state, month, null) + '</div>' +
    '</section>' +
    '<section class="grid-2">' +
    '<div class="card"><h2>Latest entries</h2><ul class="recent-list">' + recentRows + '</ul>' +
    '<p class="card-link"><a href="#/ledger">Open the full ledger →</a></p></div>' +
    '<div class="card"><h2>Goals &amp; bills</h2>' + goalRows +
    '<h3 class="subhead">Bills still to pay</h3><ul class="bill-list">' + billRows + '</ul>' +
    '<p class="card-link"><a href="#/goals">Savings goals &amp; calculator →</a></p></div>' +
    '</section>';
}

export function renderLedger(ctx) {
  const { state, month, filters, editing } = ctx;
  const totals = monthTotals(state, month);
  let rows = transactionsInMonth(state, month);
  if (filters.type !== 'all') rows = rows.filter((t) => t.type === filters.type);
  if (filters.category !== 'all') rows = rows.filter((t) => t.category === filters.category);
  if (filters.query) {
    const q = filters.query.toLowerCase();
    rows = rows.filter((t) => (t.label + ' ' + t.category + ' ' + t.member).toLowerCase().includes(q));
  }
  const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES.map((c) => c.name)];
  const tableRows = rows.map((t) =>
    '<tr><td class="nowrap">' + t.date.slice(8) + ' ' + monthLabel(month).split(' ')[0].slice(0, 3) + '</td>' +
    '<td><strong>' + esc(t.label) + '</strong></td><td>' + esc(t.category) + '</td><td>' + esc(t.member) + '</td>' +
    '<td class="num ' + (t.type === 'income' ? 'amount-in' : 'amount-out') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</td>' +
    '<td class="row-actions"><button type="button" class="btn btn-small" data-edit="' + t.id + '">Edit</button>' +
    '<button type="button" class="btn btn-small btn-danger" data-delete="' + t.id + '">Delete</button></td></tr>').join('');
  return '<section class="page-head"><h1>Ledger — ' + monthLabel(month) + '</h1>' +
    '<p class="lede">Every income and expense for the month. Add, edit or delete entries and the whole budget recalculates. Income ' +
    money(totals.income) + ' · spent ' + money(totals.spending) + ' · saved ' + money(totals.savings) + ' · left ' + money(totals.left) + '.</p></section>' +
    '<section class="card"><h2>' + (editing ? 'Edit entry' : 'Add an entry') + '</h2>' + entryFormHTML(state, month, editing) + '</section>' +
    '<section class="card"><h2>Find entries</h2><div class="filter-row">' +
    '<label class="grow">Search <input type="search" id="filter-query" value="' + esc(filters.query) + '" placeholder="rent, market, Jordan…"></label>' +
    '<label>Type <select id="filter-type"><option value="all"' + (filters.type === 'all' ? ' selected' : '') + '>All</option>' +
    '<option value="income"' + (filters.type === 'income' ? ' selected' : '') + '>Income</option>' +
    '<option value="expense"' + (filters.type === 'expense' ? ' selected' : '') + '>Spending</option></select></label>' +
    '<label>Category <select id="filter-category"><option value="all">All categories</option>' +
    allCategories.map((c) => '<option value="' + esc(c) + '"' + (filters.category === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>' +
    '<button type="button" class="btn" id="filter-clear">Clear filters</button></div>' +
    '<p class="muted small" id="filter-count">Showing ' + rows.length + ' entries.</p></section>' +
    '<section class="card"><div class="table-wrap"><table class="ledger-table"><thead><tr><th>Date</th><th>Entry</th><th>Category</th><th>Who</th><th class="num">Amount</th><th></th></tr></thead>' +
    '<tbody>' + (tableRows || '<tr><td colspan="6" class="muted">No entries match. Clear the filters or add an entry above.</td></tr>') + '</tbody></table></div></section>';
}

export function renderCategories(ctx) {
  const { state, month } = ctx;
  const cats = categoryTotals(state, month);
  const totals = monthTotals(state, month);
  const byCategory = new Map(cats.map((r) => [r.category, r.total]));
  const rows = EXPENSE_CATEGORIES.map((cat) => {
    const spent = byCategory.get(cat.name) || 0;
    const budget = state.budgets[cat.name] || 0;
    const pctOfBudget = budget > 0 ? (spent / budget) * 100 : 0;
    const pctOfIncome = totals.income > 0 ? (spent / totals.income) * 100 : 0;
    const over = budget > 0 && spent > budget;
    return '<div class="cat-row"><div class="cat-head"><span class="swatch" style="background:' + cat.color + '"></span>' +
      '<strong>' + esc(cat.name) + '</strong><span class="tag tag-' + cat.bucket + '">' + BUCKETS[cat.bucket].label + '</span>' +
      '<span class="cat-figures">' + money(spent) + ' <span class="muted">of ' + money(budget) + ' · ' + pctOfIncome.toFixed(1) + '% of income</span></span></div>' +
      progressBar(pctOfBudget, over ? '#c95f4b' : cat.color) +
      '<div class="cat-foot"><span class="' + (over ? 'over-note' : 'muted') + '">' +
      (over ? money(spent - budget) + ' over budget' : money(Math.max(0, budget - spent)) + ' of budget left') + '</span>' +
      '<label class="budget-edit">Monthly budget ($) <input type="number" min="0" step="5" name="budget-' + esc(cat.name) + '" value="' + budget + '"></label></div></div>';
  }).join('');
  const legend = cats.map((row) =>
    '<li><span class="swatch" style="background:' + categoryColor(row.category) + '"></span>' + esc(row.category) +
    '<strong>' + money(row.total) + '</strong></li>').join('');
  return '<section class="page-head"><h1>Categories — ' + monthLabel(month) + '</h1>' +
    '<p class="lede">Spending grouped the way a household thinks about it, each category tagged as a need, a want or savings, and measured against a monthly budget you set.</p></section>' +
    '<section class="grid-2"><div class="card"><h2>Share of the month</h2><div class="donut-wrap">' + donutSVG(cats, 210) +
    '<ul class="legend">' + legend + '</ul></div></div>' +
    '<div class="card"><h2>How to read this</h2><p>Needs keep the household running; wants are the choices that make it enjoyable; savings is money moved out of reach on purpose. The 50/30/20 plan page adds the three groups up against income.</p>' +
    '<p>Budgets are guardrails, not grades. Set each one near what the household really spends in a normal month, then watch the bars: a category over budget two months running is a habit to change or a budget to raise honestly.</p>' +
    '<p class="card-link"><a href="#/plan">See the 50/30/20 balance →</a></p></div></section>' +
    '<section class="card"><h2>Budgets by category</h2><form id="budget-form">' + rows +
    '<div class="form-actions"><button type="submit" class="btn btn-primary">Save budgets</button>' +
    '<span class="form-hint" id="budget-saved"></span></div></form></section>';
}

export function renderPlan(ctx) {
  const { state, month, extraSavings } = ctx;
  const buckets = bucketTotals(state, month);
  const totals = monthTotals(state, month);
  const cats = categoryTotals(state, month);
  const cards = Object.keys(BUCKETS).map((key) => {
    const b = BUCKETS[key];
    const target = totals.income * b.target / 100;
    const diff = buckets[key] - target;
    const diffText = key === 'savings'
      ? (diff >= 0 ? money(diff) + ' ahead of target' : money(-diff) + ' short of target')
      : (diff > 0 ? money(diff) + ' over target' : money(-diff) + ' under target');
    return '<div class="card bucket-card"><h2>' + b.label + ' · ' + b.target + '%</h2>' +
      '<p class="bucket-amount">' + money(buckets[key]) + ' <span class="muted">of ' + money(target) + ' target</span></p>' +
      shareBar(buckets[key + 'Pct'], b.target, b.color) +
      '<p class="muted">' + b.blurb + '</p><p><strong>' + diffText + '</strong></p></div>';
  }).join('');
  const grouped = Object.keys(BUCKETS).map((key) => {
    const rows = cats.filter((r) => r.bucket === key)
      .map((r) => '<li><span>' + esc(r.category) + '</span><strong>' + money(r.total) + '</strong></li>').join('');
    return '<h3 class="subhead">' + BUCKETS[key].label + '</h3><ul class="plain-list">' + (rows || '<li class="muted">Nothing recorded.</li>') + '</ul>';
  }).join('');
  const newRate = totals.income > 0 ? ((totals.savings + extraSavings) / totals.income) * 100 : 0;
  return '<section class="page-head"><h1>The 50/30/20 plan — ' + monthLabel(month) + '</h1>' +
    '<p class="lede">A simple shape for a household month: half of income on needs, a third on wants, a fifth saved. It is a compass, not a rule — the point is seeing the balance and choosing it on purpose.</p></section>' +
    '<section class="grid-3">' + cards + '</section>' +
    '<section class="grid-2"><div class="card"><h2>What the figures say</h2>' +
    planVerdict(state, month).map((n) => '<p class="verdict">' + esc(n) + '</p>').join('') + grouped + '</div>' +
    '<div class="card"><h2>Try moving money to savings</h2>' +
    '<p>Slide to add an extra monthly amount to savings and watch the savings rate move. The fastest honest source is usually the largest wants category.</p>' +
    '<label class="slider-label">Extra to savings each month: <strong id="extra-label">' + money(extraSavings) + '</strong>' +
    '<input type="range" id="extra-savings" min="0" max="1000" step="25" value="' + extraSavings + '"></label>' +
    '<p class="calc-out">Savings rate becomes <strong id="extra-rate">' + newRate.toFixed(1) + '%</strong> of income (' +
    '<span id="extra-total">' + money(totals.savings + extraSavings) + '</span> a month).</p>' +
    '<p class="calc-out" id="extra-goal"></p>' +
    '<p class="muted small">To make it real, add a Savings entry in the <a href="#/ledger">ledger</a> on payday — pay the future first, then spend what is left.</p></div></section>';
}

export function renderGoals(ctx) {
  const { state, month } = ctx;
  const cards = state.goals.map((g) => {
    const p = goalProgress(g);
    const needed = requiredMonthly(g, month);
    return '<div class="card goal-card"><div class="goal-head"><h2>' + esc(g.name) + '</h2>' +
      '<button type="button" class="btn btn-small btn-danger" data-delete-goal="' + g.id + '">Delete</button></div>' +
      '<p class="bucket-amount">' + money(g.saved) + ' <span class="muted">of ' + money(g.target) + ' · ' + money(p.remaining) + ' to go</span></p>' +
      progressBar(p.pct, '#1f8a70') +
      '<p>' + p.pct.toFixed(0) + '% there. At ' + money(g.monthly) + ' a month it lands in <strong>' + goalFinishLabel(g, month) + '</strong>.</p>' +
      '<p class="muted">To hit the deadline of ' + esc(g.deadline) + ', save <strong>' + money(needed) + ' a month</strong>.</p>' +
      '<form class="contribute-form" data-contribute="' + g.id + '"><label>Add ($) <input type="number" min="1" step="1" name="amount" required placeholder="100"></label>' +
      '<button type="submit" class="btn btn-primary">Contribute</button></form>' +
      '<p class="muted small">Contributing also records a Savings entry in this month\'s ledger.</p></div>';
  }).join('');
  return '<section class="page-head"><h1>Savings goals</h1>' +
    '<p class="lede">Named goals turn “save more” into a monthly amount with a finish date. Contribute, adjust, or add a goal of your own.</p></section>' +
    '<section class="grid-3">' + (cards || '<div class="card"><p class="muted">No goals yet — add your first below.</p></div>') + '</section>' +
    '<section class="grid-2"><div class="card"><h2>Goal calculator</h2>' +
    '<form id="calc-form"><div class="form-row">' +
    '<label>Target ($) <input type="number" id="calc-target" min="1" step="1" value="5000"></label>' +
    '<label>Already saved ($) <input type="number" id="calc-saved" min="0" step="1" value="800"></label></div>' +
    '<div class="form-row"><label>I can save monthly ($) <input type="number" id="calc-monthly" min="0" step="1" value="250"></label>' +
    '<label>I want it by <input type="month" id="calc-deadline" value="2027-12"></label></div></form>' +
    '<div id="calc-output" class="calc-output"></div></div>' +
    '<div class="card"><h2>Add a goal</h2><form id="goal-form"><div class="form-row">' +
    '<label class="grow">Goal name <input type="text" name="name" required maxlength="40" placeholder="New roof"></label></div>' +
    '<div class="form-row"><label>Target ($) <input type="number" name="target" min="1" step="1" required placeholder="6000"></label>' +
    '<label>Saved so far ($) <input type="number" name="saved" min="0" step="1" value="0"></label></div>' +
    '<div class="form-row"><label>Monthly ($) <input type="number" name="monthly" min="0" step="1" value="100"></label>' +
    '<label>Deadline <input type="date" name="deadline" required value="2027-12-31"></label></div>' +
    '<div class="form-actions"><button type="submit" class="btn btn-primary">Add goal</button></div></form></div></section>';
}

export function renderGuide(ctx) {
  const { state } = ctx;
  return '<section class="page-head"><h1>Guide &amp; your data</h1>' +
    '<p class="lede">How this budget works, the habits that make it stick, and the controls for your own figures.</p></section>' +
    '<section class="grid-2"><div class="card"><h2>Start in five minutes</h2><ol class="steps">' +
    '<li><strong>Record income first.</strong> Salaries and side income go in the <a href="#/ledger">ledger</a> on the day they land.</li>' +
    '<li><strong>Move savings on payday.</strong> A Savings entry on day one beats good intentions on day twenty.</li>' +
    '<li><strong>Log spending as it happens.</strong> Thirty seconds per entry keeps the categories honest.</li>' +
    '<li><strong>Check the balance weekly.</strong> The <a href="#/plan">50/30/20 plan</a> shows whether the month still has the shape you chose.</li>' +
    '<li><strong>Adjust budgets monthly.</strong> Raise a budget that is honestly too low; trim a habit that is honestly too high.</li></ol></div>' +
    '<div class="card"><h2>The 50/30/20 rule, briefly</h2>' +
    '<p>Divide take-home income three ways: <strong>50% needs</strong> (housing, groceries, utilities, transport, health), <strong>30% wants</strong> (dining out, fun, subscriptions, shopping) and <strong>20% savings</strong> (goals, reserves, extra debt payments).</p>' +
    '<p>High-rent households often run needs above 50% for a while. That is information, not failure: the plan page shows the gap in dollars so the household can close it a little each month.</p>' +
    '<p>An emergency fund of three to six months of needs is the first savings goal most households pick — it turns a broken boiler from a crisis into an errand.</p></div></section>' +
    '<section class="grid-2"><div class="card"><h2>Your household</h2>' +
    '<form id="household-form"><div class="form-row"><label class="grow">Household name <input type="text" name="name" required maxlength="60" value="' + esc(state.household.name) + '"></label></div>' +
    '<div class="form-row"><label class="grow">Members (comma separated) <input type="text" name="members" required value="' + esc(state.household.members.join(', ')) + '"></label></div>' +
    '<div class="form-actions"><button type="submit" class="btn btn-primary">Save household</button><span class="form-hint" id="household-saved"></span></div></form>' +
    '<p class="muted small">Member names appear in the “Who” menu on every entry, so shared spending stays attributable.</p></div>' +
    '<div class="card"><h2>Your data</h2>' +
    '<p>Everything is stored in this browser only. Export a JSON copy before changing devices; import brings a budget back exactly as it was.</p>' +
    '<div class="data-actions"><button type="button" class="btn btn-primary" id="export-btn">Export JSON</button>' +
    '<label class="btn file-btn">Import JSON <input type="file" id="import-input" accept="application/json,.json" hidden></label>' +
    '<button type="button" class="btn" id="reset-btn">Reset to sample household</button>' +
    '<button type="button" class="btn btn-danger" id="clear-btn">Clear all entries</button></div>' +
    '<p class="form-hint" id="data-status" role="status"></p></div></section>' +
    '<section class="card"><h2>The weekly money check</h2>' +
    '<p>Pick ten quiet minutes a week. Open the <a href="#/">dashboard</a>, confirm the latest entries are in, glance at the category bars for anything racing ahead of its budget, and move any “left to allocate” money to a <a href="#/goals">goal</a> while it is still there to move. Budgets fail from neglect, not from arithmetic.</p></section>';
}
