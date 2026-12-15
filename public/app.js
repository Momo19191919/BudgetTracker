// app.js

//helpers 
async function request(method, url, data) {
  const options = { method, headers: { 'Content-Type': 'application/json' } };
  if (data) options.body = JSON.stringify(data);
  const res = await fetch(url, options);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

function formatMoney(value) {
  return Number(value).toLocaleString('de-AT', { style: 'currency', currency: 'EUR' });
}

function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}


function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function today() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

//HTML elements 
const form = document.getElementById('transaction-form');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const dateInput = document.getElementById('date');
const descriptionInput = document.getElementById('description');
const formError = document.getElementById('form-error');
const list = document.getElementById('transaction-list');
const emptyText = document.getElementById('empty-text');

let categories = [];

function selectedType() {
  return form.querySelector('input[name="type"]:checked').value;
}

//categories 
async function loadCategories() {
  categories = await request('GET', '/api/categories');
  // all categories, grouped by income and expense
  categorySelect.innerHTML = '';
  ['expense', 'income'].forEach(type => {
    const group = document.createElement('optgroup');
    group.label = type === 'income' ? 'Income' : 'Expense';
    categories.filter(c => c.type === type).forEach(c => {
      group.innerHTML += `<option value="${c.id}">${escapeHtml(c.name)}</option>`;
    });
    categorySelect.appendChild(group);
  });
}

//transactions 
async function loadTransactions() {
  const transactions = await request('GET', '/api/transactions');
  renderTransactions(transactions);
}

function renderTransactions(items) {
  list.innerHTML = '';
  emptyText.classList.toggle('hidden', items.length > 0);

  items.forEach(t => {
    const sign = t.type === 'income' ? '+' : '−';
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="t-info">
        <div class="t-title">${escapeHtml(t.description || t.category)}</div>
        <div class="t-meta">${formatDate(t.date)} · ${escapeHtml(t.category)}</div>
      </div>
      <span class="t-amount ${t.type}">${sign} ${formatMoney(t.amount)}</span>
    `;
    list.appendChild(li);
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.textContent = '';

  const data = {
    type: selectedType(),
    amount: Number(amountInput.value),
    category_id: Number(categorySelect.value),
    date: dateInput.value,
    description: descriptionInput.value.trim()
  };

  try {
    await request('POST', '/api/transactions', data);
    resetForm();
    refresh();
  } catch (err) {
    formError.textContent = err.message;
  }
});

function resetForm() {
  form.reset();
  dateInput.value = today();
}

//start
function refresh() {
  loadTransactions().catch(err => alert(err.message));
}

async function init() {
  dateInput.value = today();
  await loadCategories();
  refresh();
}

init();