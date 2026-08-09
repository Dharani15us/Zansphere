// ZanSplit Web Frontend App Script
const API_BASE = ''; // Same origin

let currentGroupId = null;
let currentGroupMembers = [];
let currentSplitType = 'equal';

// Toast Notifications
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✅' : '⚠️'}</span> <div>${message}</div>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// API Helper
async function apiCall(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'API request failed');
    }
    return data.data;
  } catch (err) {
    showToast(err.message, 'error');
    throw err;
  }
}

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();
  await loadGroups();
});

// Event Listeners Setup
function setupEventListeners() {
  // Group Dropdown Change
  document.getElementById('groupSelect').addEventListener('change', (e) => {
    if (e.target.value) {
      switchGroup(parseInt(e.target.value, 10));
    }
  });

  // Tab Buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');

      btn.classList.add('active');
      const tabId = `tab-${btn.dataset.tab}`;
      document.getElementById(tabId).style.display = 'block';

      if (currentGroupId) {
        if (btn.dataset.tab === 'balances') loadBalances();
        if (btn.dataset.tab === 'settlement') loadSettlement();
        if (btn.dataset.tab === 'expenses') loadExpenses();
        if (btn.dataset.tab === 'members') loadMembers();
      }
    });
  });

  // Modals Open / Close
  document.getElementById('btnNewGroup').addEventListener('click', () => openModal('modalGroup'));
  document.getElementById('btnAddMember').addEventListener('click', () => {
    if (!currentGroupId) return showToast('Please select a group first', 'error');
    openModal('modalMember');
  });
  document.getElementById('btnAddExpense').addEventListener('click', () => {
    if (!currentGroupId) return showToast('Please select a group first', 'error');
    if (currentGroupMembers.length === 0) return showToast('Please add members to the group first', 'error');
    openModal('modalExpense');
    renderExpenseParticipantsInputs();
  });

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  // Forms Submissions
  document.getElementById('formCreateGroup').addEventListener('submit', handleCreateGroup);
  document.getElementById('formAddMember').addEventListener('submit', handleAddMember);
  document.getElementById('formAddExpense').addEventListener('submit', handleAddExpense);

  // Split Type Switcher
  document.querySelectorAll('.split-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.split-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentSplitType = btn.dataset.type;
      renderExpenseParticipantsInputs();
    });
  });
}

function openModal(id) {
  document.getElementById(id).classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

// Load Groups List
async function loadGroups() {
  try {
    const groups = await apiCall('/groups');
    const select = document.getElementById('groupSelect');
    select.innerHTML = '<option value="">-- Select Group --</option>';

    groups.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.name;
      select.appendChild(opt);
    });

    if (groups.length > 0) {
      select.value = groups[0].id;
      await switchGroup(groups[0].id);
    } else {
      document.getElementById('groupTitle').textContent = 'No Groups Available';
      document.getElementById('groupDescription').textContent = 'Click "+ New Group" to create one!';
    }
  } catch (err) {
    console.error('Failed to load groups:', err);
  }
}

// Switch Active Group
async function switchGroup(groupId) {
  currentGroupId = groupId;
  try {
    const group = await apiCall(`/groups/${groupId}`);
    currentGroupMembers = group.members || [];

    document.getElementById('groupTitle').textContent = group.name;
    document.getElementById('groupDescription').textContent = group.description || 'Expense splitting group';

    // Populate Payer Select
    const payerSelect = document.getElementById('expensePayerSelect');
    payerSelect.innerHTML = currentGroupMembers.map(m => `<option value="${m.id}">${m.name}</option>`).join('');

    await loadMembers();
    await loadExpenses();
    await loadBalances();
    await loadSettlement();
  } catch (err) {
    console.error('Error switching group:', err);
  }
}

// Load Members
async function loadMembers() {
  if (!currentGroupId) return;
  const members = await apiCall(`/groups/${currentGroupId}/members`);
  currentGroupMembers = members;

  document.getElementById('statMembersCount').textContent = members.length;
  const list = document.getElementById('membersList');

  if (members.length === 0) {
    list.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 2rem;">No members added yet.</div>`;
    return;
  }

  list.innerHTML = members.map(m => `
    <div class="item-card member-card-content">
      <div class="member-info">
        <div class="member-avatar">${m.name.charAt(0).toUpperCase()}</div>
        <div>
          <div class="member-name">${escapeHtml(m.name)}</div>
          <div class="member-email">${escapeHtml(m.email)}</div>
        </div>
      </div>
      <button class="btn btn-danger btn-sm" onclick="deleteMember(${m.id})">Remove</button>
    </div>
  `).join('');
}

// Delete Member
async function deleteMember(memberId) {
  if (!confirm('Are you sure you want to remove this member?')) return;
  try {
    await apiCall(`/groups/${currentGroupId}/members/${memberId}`, { method: 'DELETE' });
    showToast('Member removed successfully');
    await switchGroup(currentGroupId);
  } catch (err) {
    // Error handled in apiCall
  }
}

// Load Expenses
async function loadExpenses() {
  if (!currentGroupId) return;
  const expenses = await apiCall(`/groups/${currentGroupId}/expenses`);

  document.getElementById('statExpensesCount').textContent = expenses.length;
  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
  document.getElementById('statTotalAmount').textContent = `₹${totalAmount.toFixed(2)}`;

  const list = document.getElementById('expensesList');
  if (expenses.length === 0) {
    list.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 3rem;">No expenses recorded yet. Click "+ Add Expense" to get started!</div>`;
    return;
  }

  list.innerHTML = expenses.map(e => `
    <div class="expense-item">
      <div>
        <div class="expense-title">${escapeHtml(e.description)}</div>
        <div class="expense-meta">
          <span>Paid by <strong>${escapeHtml(e.payerName)}</strong></span>
          <span>•</span>
          <span class="badge badge-${e.splitType}">${e.splitType} split</span>
        </div>
        <div class="splits-detail">
          ${e.splits.map(s => `<span class="split-pill">${escapeHtml(s.memberName)}: ₹${s.amount.toFixed(2)}</span>`).join('')}
        </div>
      </div>
      <div class="expense-amount">₹${e.amount.toFixed(2)}</div>
    </div>
  `).join('');
}

// Load Balances
async function loadBalances() {
  if (!currentGroupId) return;
  const data = await apiCall(`/groups/${currentGroupId}/balances`);

  // Net Balances
  const netList = document.getElementById('netBalancesList');
  netList.innerHTML = data.members.map(m => {
    let balanceClass = 'balance-zero';
    let balanceText = `₹${m.netBalance.toFixed(2)}`;
    if (m.netBalance > 0) {
      balanceClass = 'balance-positive';
      balanceText = `+₹${m.netBalance.toFixed(2)} (gets back)`;
    } else if (m.netBalance < 0) {
      balanceClass = 'balance-negative';
      balanceText = `-₹${Math.abs(m.netBalance).toFixed(2)} (owes)`;
    }

    return `
      <div class="balance-card">
        <div>
          <div style="font-weight: 600;">${escapeHtml(m.name)}</div>
        </div>
        <div class="balance-amount ${balanceClass}">${balanceText}</div>
      </div>
    `;
  }).join('');

  // Pairwise Balances
  const pairList = document.getElementById('pairwiseBalancesList');
  if (data.balances.length === 0) {
    pairList.innerHTML = `<div style="grid-column: 1/-1; color: var(--text-muted);">Everyone is settled up!</div>`;
  } else {
    pairList.innerHTML = data.balances.map(b => `
      <div class="balance-card">
        <div>
          <strong>${escapeHtml(b.fromName)}</strong> owes <strong>${escapeHtml(b.toName)}</strong>
        </div>
        <div class="balance-amount balance-negative">₹${b.amount.toFixed(2)}</div>
      </div>
    `).join('');
  }
}

// Load Optimized Settlement
async function loadSettlement() {
  if (!currentGroupId) return;
  const data = await apiCall(`/groups/${currentGroupId}/settlement`);
  const list = document.getElementById('settlementList');

  if (!data.settlements || data.settlements.length === 0) {
    list.innerHTML = `
      <div class="glass-panel" style="text-align: center; padding: 3rem;">
        <div style="font-size: 3rem; margin-bottom: 1rem;">🎉</div>
        <h3>All Debts Settled!</h3>
        <p style="color: var(--text-secondary); margin-top: 0.5rem;">No transactions are needed in this group right now.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = `
    <div style="margin-bottom: 1rem; color: var(--text-secondary); font-size: 0.9rem;">
      Simplified into <strong>${data.totalTransactions}</strong> transaction(s) using Min Cash Flow optimization:
    </div>
    ${data.settlements.map(s => `
      <div class="settlement-card">
        <div class="transfer-flow">
          <span>${escapeHtml(s.fromName)}</span>
          <span class="arrow-icon">➔</span>
          <span style="color: var(--success);">₹${s.amount.toFixed(2)}</span>
          <span class="arrow-icon">➔</span>
          <span>${escapeHtml(s.toName)}</span>
        </div>
        <button class="btn btn-primary btn-sm" onclick="settleTransaction(${s.fromMemberId}, ${s.toMemberId}, ${s.amount}, '${escapeHtml(s.fromName)}', '${escapeHtml(s.toName)}')">Mark Settled</button>
      </div>
    `).join('')}
  `;
}

// Record Settlement Expense
async function settleTransaction(fromId, toId, amount, fromName, toName) {
  try {
    await apiCall(`/groups/${currentGroupId}/expenses`, {
      method: 'POST',
      body: JSON.stringify({
        description: `Settlement payment: ${fromName} -> ${toName}`,
        amount,
        payerId: fromId,
        splitType: 'exact',
        splitData: [{ memberId: toId, amount }]
      })
    });

    showToast(`Settlement recorded! ${fromName} paid ₹${amount.toFixed(2)} to ${toName}`);
    await switchGroup(currentGroupId);
  } catch (err) {
    // Handled in apiCall
  }
}

// Render Dynamic Split Inputs
function renderExpenseParticipantsInputs() {
  const container = document.getElementById('splitParticipantsContainer');
  if (currentGroupMembers.length === 0) {
    container.innerHTML = `<div style="color: var(--text-muted);">No members in group</div>`;
    return;
  }

  container.innerHTML = currentGroupMembers.map(m => {
    let inputField = '';
    if (currentSplitType === 'equal') {
      inputField = `<input type="checkbox" class="split-checkbox" value="${m.id}" checked style="width:20px; height:20px;">`;
    } else if (currentSplitType === 'percentage') {
      const defaultPct = (100 / currentGroupMembers.length).toFixed(2);
      inputField = `<input type="number" step="0.01" min="0" max="100" class="form-control participant-input split-pct" data-member="${m.id}" value="${defaultPct}"> %`;
    } else if (currentSplitType === 'exact') {
      inputField = `<input type="number" step="0.01" min="0" class="form-control participant-input split-exact" data-member="${m.id}" value="0.00"> ₹`;
    }

    return `
      <div class="participant-row">
        <span>${escapeHtml(m.name)}</span>
        <div>${inputField}</div>
      </div>
    `;
  }).join('');
}

// Event Handlers
async function handleCreateGroup(e) {
  e.preventDefault();
  const name = document.getElementById('groupNameInput').value.trim();
  const description = document.getElementById('groupDescInput').value.trim();

  try {
    const newGroup = await apiCall('/groups', {
      method: 'POST',
      body: JSON.stringify({ name, description })
    });

    showToast('Group created successfully!');
    closeModal('modalGroup');
    document.getElementById('formCreateGroup').reset();

    await loadGroups();
    document.getElementById('groupSelect').value = newGroup.id;
    await switchGroup(newGroup.id);
  } catch (err) {}
}

async function handleAddMember(e) {
  e.preventDefault();
  const name = document.getElementById('memberNameInput').value.trim();
  const email = document.getElementById('memberEmailInput').value.trim();

  try {
    await apiCall(`/groups/${currentGroupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ name, email })
    });

    showToast('Member added successfully!');
    closeModal('modalMember');
    document.getElementById('formAddMember').reset();

    await switchGroup(currentGroupId);
  } catch (err) {}
}

async function handleAddExpense(e) {
  e.preventDefault();
  const description = document.getElementById('expenseDescInput').value.trim();
  const amount = parseFloat(document.getElementById('expenseAmountInput').value);
  const payerId = parseInt(document.getElementById('expensePayerSelect').value, 10);

  let splitData = [];

  if (currentSplitType === 'equal') {
    const checked = Array.from(document.querySelectorAll('.split-checkbox:checked')).map(cb => parseInt(cb.value, 10));
    if (checked.length === 0) return showToast('Select at least one participant', 'error');
    splitData = checked;
  } else if (currentSplitType === 'percentage') {
    const pctInputs = document.querySelectorAll('.split-pct');
    let totalPct = 0;
    pctInputs.forEach(input => {
      const pct = parseFloat(input.value) || 0;
      if (pct > 0) {
        totalPct += pct;
        splitData.push({ memberId: parseInt(input.dataset.member, 10), percentage: pct });
      }
    });
    totalPct = Math.round(totalPct * 100) / 100;
    if (totalPct !== 100) {
      return showToast(`Percentages must sum to 100%. Current sum: ${totalPct}%`, 'error');
    }
  } else if (currentSplitType === 'exact') {
    const exactInputs = document.querySelectorAll('.split-exact');
    let totalExact = 0;
    exactInputs.forEach(input => {
      const amt = parseFloat(input.value) || 0;
      if (amt > 0) {
        totalExact += amt;
        splitData.push({ memberId: parseInt(input.dataset.member, 10), amount: amt });
      }
    });
    totalExact = Math.round(totalExact * 100) / 100;
    if (totalExact !== amount) {
      return showToast(`Exact split total (₹${totalExact}) must equal expense amount (₹${amount})`, 'error');
    }
  }

  try {
    await apiCall(`/groups/${currentGroupId}/expenses`, {
      method: 'POST',
      body: JSON.stringify({
        description,
        amount,
        payerId,
        splitType: currentSplitType,
        splitData
      })
    });

    showToast('Expense created successfully!');
    closeModal('modalExpense');
    document.getElementById('formAddExpense').reset();

    await switchGroup(currentGroupId);
  } catch (err) {}
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
