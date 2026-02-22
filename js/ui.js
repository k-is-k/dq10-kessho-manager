/** 数値（1〜3）を星文字列に変換 */
function toStars(n) {
  return '★'.repeat(Number(n) || 1);
}

function formatDate(isoStr) {
  const d = new Date(isoStr);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTable(filter = '', onDelete) {
  const tbody = document.getElementById('tableBody');
  const emptyState = document.getElementById('emptyState');

  const filtered = filter
    ? entries.filter(e => e.itemName.includes(filter))
    : [...entries];

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.add('show');
    return;
  }
  emptyState.classList.remove('show');

  [...filtered].reverse().forEach(entry => {
    const tr = document.createElement('tr');
    const profitClass = entry.profit >= 0 ? 'positive' : 'negative';

    tr.innerHTML = `
      <td>${escapeHtml(entry.itemName)}</td>
      <td class="td-stars">${toStars(entry.quality)}</td>
      <td>${Number(entry.salePrice).toLocaleString()} G</td>
      <td>${Number(entry.crystalPrice).toLocaleString()} G</td>
      <td>${Number(entry.crystalCount).toLocaleString()} 個</td>
      <td class="td-profit ${profitClass}">${Number(entry.profit).toLocaleString()} G</td>
      <td class="td-date">${formatDate(entry.createdAt)}</td>
      <td>
        <button class="btn-icon" data-id="${entry.id}" title="削除">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.btn-icon[data-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (onDelete) onDelete(btn.dataset.id);
    });
  });
}

function validateForm(data) {
  if (!data.itemName.trim()) return '商品名を入力してください';
  if (isNaN(data.salePrice) || data.salePrice < 0) return '販売金額を正しく入力してください';
  if (isNaN(data.crystalCount) || data.crystalCount < 0) return '結晶の個数を正しく入力してください';
  if (isNaN(data.crystalPrice) || data.crystalPrice < 0) return '結晶の販売金額を正しく入力してください';
  return null;
}

let toastTimer = null;
function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

function updatePreview() {
  const salePrice = parseFloat(document.getElementById('salePrice').value) || 0;
  const crystalPrice = parseFloat(document.getElementById('crystalPrice').value) || 0;
  const crystalCount = parseFloat(document.getElementById('crystalCount').value) || 0;

  const previewBox = document.getElementById('previewBox');
  const previewProfit = document.getElementById('previewProfit');

  if (!salePrice && !crystalPrice && !crystalCount) {
    previewProfit.textContent = '—';
    previewBox.classList.remove('positive', 'negative');
    previewProfit.classList.remove('negative');
    return;
  }

  const profit = calcProfit(salePrice, crystalPrice, crystalCount);
  previewProfit.textContent = profit.toLocaleString();

  if (profit >= 0) {
    previewBox.classList.add('positive');
    previewBox.classList.remove('negative');
    previewProfit.classList.remove('negative');
  } else {
    previewBox.classList.add('negative');
    previewBox.classList.remove('positive');
    previewProfit.classList.add('negative');
  }
}
