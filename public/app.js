//app.js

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
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');

let categories = [];
let transactions = [];
let editingId = null;   // id of the transaction that is edited, null = new transaction

function selectedType() {
  return form.querySelector('input[name="type"]:checked').value;
}

//categories
async function loadCategories() {
  categories = await request('GET', '/api/categories');
  fillCategorySelect();
}

// only show the categories that fit the chosen type (income or expense)
function fillCategorySelect(selectedId) {
  const type = selectedType();
  categorySelect.innerHTML = categories
    .filter(c => c.type === type)
    .map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('');
  if (selectedId) categorySelect.value = selectedId;
}

//transactions
async function loadTransactions() {
  transactions = await request('GET', '/api/transactions');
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
      <div class="t-actions">
        <button class="icon-btn" data-action="edit" data-id="${t.id}" title="Edit">Edit</button>
        <button class="icon-btn delete" data-action="delete" data-id="${t.id}" title="Delete">Delete</button>
      </div>
    `;
    list.appendChild(li);
  });
}

function validateForm(data) {
  if (!(data.amount > 0)) return 'Please enter an amount greater than 0.';
  if (data.amount > 1000000) return 'The amount is too high.';
  if (!data.category_id) return 'Please choose a category.';
  if (!data.date) return 'Please choose a date.';
  return null;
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

  const error = validateForm(data);
  if (error) {
    formError.textContent = error;
    return;
  }

  try {
    if (editingId) {
      await request('PUT', `/api/transactions/${editingId}`, data);
    } else {
      await request('POST', '/api/transactions', data);
    }
    resetForm();
    refresh();
  } catch (err) {
    formError.textContent = err.message;
  }
});

function resetForm() {
  form.reset();
  dateInput.value = today();
  editingId = null;
  formTitle.textContent = 'Add transaction';
  submitBtn.textContent = 'Add';
  cancelBtn.classList.add('hidden');
  fillCategorySelect();
}

function startEdit(id) {
  const t = transactions.find(item => item.id === id);
  if (!t) return;
  editingId = id;
  form.querySelector(`input[name="type"][value="${t.type}"]`).checked = true;
  fillCategorySelect(t.category_id);
  amountInput.value = t.amount;
  dateInput.value = t.date;
  descriptionInput.value = t.description;
  formTitle.textContent = 'Edit transaction';
  submitBtn.textContent = 'Save changes';
  cancelBtn.classList.remove('hidden');
  formError.textContent = '';
  form.scrollIntoView({ behavior: 'smooth' });
}

async function deleteTransaction(id) {
  if (!confirm('Do you really want to delete this transaction?')) return;
  try {
    await request('DELETE', `/api/transactions/${id}`);
    if (editingId === id) resetForm();
    refresh();
  } catch (err) {
    alert(err.message);
  }
}

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.dataset.id);
  if (button.dataset.action === 'edit') startEdit(id);
  if (button.dataset.action === 'delete') deleteTransaction(id);
});

cancelBtn.addEventListener('click', resetForm);

// change the categories when the type changes
form.querySelectorAll('input[name="type"]').forEach(radio => {
  radio.addEventListener('change', () => fillCategorySelect());
});

//start 
function refresh() {
  loadTransactions().catch(err => alert(err.message));
}

async function init() {
  dateInput.value = today();
  await loadCategories();
  refresh();
}

init().catch(err => alert("Error: " + err.message));