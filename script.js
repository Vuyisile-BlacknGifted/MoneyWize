// MoneyWize — Vanilla JS logic

let transactions = []; // { id, description, amount, category, date }
let budget = 0;

// DOM refs
const totalBudgetEl = document.getElementById('totalBudget');
const totalSpentEl = document.getElementById('totalSpent');
const remainingBalanceEl = document.getElementById('remainingBalance');
const progressBarEl = document.getElementById('progressBar');
const usagePercentEl = document.getElementById('usagePercent');
const transactionsListEl = document.getElementById('transactionsList');
const categoryBreakdownEl = document.getElementById('categoryBreakdown');
const yearEl = document.getElementById('year');

const budgetInputEl = document.getElementById('budgetInput');
const setBudgetBtn = document.getElementById('setBudgetBtn');
const expenseForm = document.getElementById('expenseForm');
const descriptionEl = document.getElementById('description');
const amountEl = document.getElementById('amount');
const categoryEl = document.getElementById('category');
const dateEl = document.getElementById('date');
const clearDataBtn = document.getElementById('clearDataBtn');

// Utils
const currencyFmt = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' });
const dateFmt = new Intl.DateTimeFormat('en-ZA');
const formatCurrency = (value) => {
  const num = Number(value || 0);
  return currencyFmt.format(num);
};

const saveState = () => {
  localStorage.setItem('moneywize_transactions', JSON.stringify(transactions));
  localStorage.setItem('moneywize_budget', String(budget));
};

const loadState = () => {
  try {
    const tx = JSON.parse(localStorage.getItem('moneywize_transactions') || '[]');
    const b = Number(localStorage.getItem('moneywize_budget') || '0');
    if (Array.isArray(tx)) transactions = tx;
    if (!Number.isNaN(b)) budget = b;
  } catch (_) {
    transactions = [];
    budget = 0;
  }
};

// Core functions
function addTransaction(description, amount, category, date) {
  const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
  const tx = { id, description, amount: Number(amount), category, date };
  transactions.push(tx);
  saveState();
  renderTransactions();
  updateTotals();
  updateCategoryBreakdown();
}

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveState();
  renderTransactions();
  updateTotals();
  updateCategoryBreakdown();
}

function updateTotals() {
  const totalSpent = transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const remaining = Math.max(0, budget - totalSpent);

  totalBudgetEl.textContent = formatCurrency(budget);
  totalSpentEl.textContent = formatCurrency(totalSpent);
  remainingBalanceEl.textContent = formatCurrency(remaining);

  const usedPct = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;
  usagePercentEl.textContent = `${usedPct}% used`;
  progressBarEl.style.width = `${usedPct}%`;

  // Color logic: green (<60%), orange (60-85%), red (>85%)
  let color = getComputedStyle(document.documentElement).getPropertyValue('--green').trim();
  if (usedPct >= 85) {
    color = getComputedStyle(document.documentElement).getPropertyValue('--red').trim();
  } else if (usedPct >= 60) {
    color = getComputedStyle(document.documentElement).getPropertyValue('--orange').trim();
  }
  progressBarEl.style.background = color;
}

function updateCategoryBreakdown() {
  const byCategory = {};
  for (const t of transactions) {
    const amt = Number(t.amount) || 0;
    byCategory[t.category] = (byCategory[t.category] || 0) + amt;
  }

  categoryBreakdownEl.innerHTML = '';
  const categories = Object.keys(byCategory);
  if (categories.length === 0) {
    categoryBreakdownEl.innerHTML = '<p class="label">No category data yet.</p>';
    return;
  }

  for (const cat of categories) {
    const spent = byCategory[cat];
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;

    const item = document.createElement('div');
    item.className = 'category-item';
    item.innerHTML = `
      <div class="category-top">
        <span>${cat}</span>
        <span>${formatCurrency(spent)} (${pct}%)</span>
      </div>
      <div class="category-bar-bg">
        <div class="category-bar-fill" style="width:${pct}%"></div>
      </div>
    `;
    categoryBreakdownEl.appendChild(item);
  }
}

function renderTransactions() {
  transactionsListEl.innerHTML = '';
  if (transactions.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'label';
    empty.textContent = 'No transactions yet.';
    transactionsListEl.appendChild(empty);
    return;
  }

  for (const t of transactions) {
    const row = document.createElement('div');
    row.className = 'table-row';
    row.innerHTML = `
      <div>${escapeHtml(t.description)}</div>
      <div>${escapeHtml(t.category)}</div>
      <div>${formatCurrency(t.amount)}</div>
      <div>${escapeHtml(dateFmt.format(new Date(t.date)))}</div>
      <div>
        <button class="delete-btn" aria-label="Delete" data-id="${t.id}">✕</button>
      </div>
    `;
    transactionsListEl.appendChild(row);
  }

  transactionsListEl.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      const ok = confirm('Delete this transaction?');
      if (!ok) return;
      deleteTransaction(id);
    });
  });
}

// Escape basic HTML to avoid injection in vanilla rendering
function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

// Initialization
function init() {
  yearEl.textContent = new Date().getFullYear();
  dateEl.value = new Date().toISOString().slice(0, 10);
  loadState();
  if (budget > 0) budgetInputEl.value = String(budget);
  renderTransactions();
  updateTotals();
  updateCategoryBreakdown();
}

// Events
setBudgetBtn.addEventListener('click', () => {
  const val = Number(budgetInputEl.value);
  if (Number.isFinite(val) && val >= 0) {
    budget = val;
    saveState();
    updateTotals();
    updateCategoryBreakdown();
  }
});

expenseForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const description = descriptionEl.value.trim();
  const amount = Number(amountEl.value);
  const category = categoryEl.value;
  const date = dateEl.value;

  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) return;
  addTransaction(description, amount, category, date);

  // Reset minimal fields
  descriptionEl.value = '';
  amountEl.value = '';
  categoryEl.value = 'Food';
  dateEl.value = new Date().toISOString().slice(0, 10);
});

document.addEventListener('DOMContentLoaded', init);

// Clear all local data
function clearAllData() {
  localStorage.removeItem('moneywize_transactions');
  localStorage.removeItem('moneywize_budget');
  transactions = [];
  budget = 0;
  saveState();
  renderTransactions();
  updateTotals();
  updateCategoryBreakdown();
  if (budgetInputEl) budgetInputEl.value = '';
}

if (clearDataBtn) {
  clearDataBtn.addEventListener('click', () => {
    const ok = confirm('Clear all data (budget and transactions)?');
    if (!ok) return;
    clearAllData();
  });
}

// Export / Import
const exportBtn = document.getElementById('exportDataBtn');
const importBtn = document.getElementById('importDataBtn');
const importFileInput = document.getElementById('importFileInput');

function exportData() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    budget,
    transactions,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `moneywize-backup-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importDataFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || '{}'));
      if (typeof data !== 'object') return;
      if (Array.isArray(data.transactions)) transactions = data.transactions;
      if (typeof data.budget === 'number') budget = data.budget;
      saveState();
      renderTransactions();
      updateTotals();
      updateCategoryBreakdown();
      if (budgetInputEl) budgetInputEl.value = String(budget || '');
      alert('Import successful.');
    } catch (err) {
      alert('Import failed: invalid JSON.');
    }
  };
  reader.readAsText(file);
}

if (exportBtn) exportBtn.addEventListener('click', exportData);
if (importBtn && importFileInput) {
  importBtn.addEventListener('click', () => importFileInput.click());
  importFileInput.addEventListener('change', (e) => importDataFile(e.target.files?.[0]));
}

// Service Worker registration
document.addEventListener('DOMContentLoaded', () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});