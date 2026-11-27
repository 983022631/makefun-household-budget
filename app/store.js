// Persistence: the budget lives in localStorage on this device only.
// Export downloads it as JSON; import reads a JSON file back in.

import { sampleState } from './data.js';

const KEY = 'hearth-ledger-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return sampleState();
    const parsed = JSON.parse(raw);
    return isValidState(parsed) ? parsed : sampleState();
  } catch {
    return sampleState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode); the budget still works
    // for the session, it just will not survive a reload.
  }
}

export function isValidState(value) {
  return Boolean(
    value &&
    Array.isArray(value.transactions) &&
    Array.isArray(value.goals) &&
    Array.isArray(value.bills) &&
    value.budgets &&
    typeof value.budgets === 'object' &&
    value.household &&
    typeof value.household.name === 'string'
  );
}

export function exportJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'hearth-ledger-budget.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function importJSON(file) {
  return file.text().then((text) => {
    const parsed = JSON.parse(text);
    if (!isValidState(parsed)) throw new Error('That file is not a Hearth & Ledger budget.');
    return parsed;
  });
}

export function newId(prefix) {
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}
