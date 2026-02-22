const STORAGE_KEY_DATA = 'dq10_crystal_entries';
const STORAGE_KEY_SETTINGS = 'dq10_crystal_settings';
const DEFAULT_CRYSTAL_PRICE = 3400;

let entries = [];
let settings = {};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DATA);
    entries = raw ? JSON.parse(raw) : [];
  } catch {
    entries = [];
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(entries));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    settings = raw ? JSON.parse(raw) : { crystalPrice: DEFAULT_CRYSTAL_PRICE, geminiApiKey: '' };
    // 後方互換性のため、足りないキーを補完
    if (settings.crystalPrice === undefined) settings.crystalPrice = DEFAULT_CRYSTAL_PRICE;
    if (settings.geminiApiKey === undefined) settings.geminiApiKey = '';
  } catch {
    settings = { crystalPrice: DEFAULT_CRYSTAL_PRICE, geminiApiKey: '' };
  }
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
}

function addEntry(data) {
  const profit = calcProfit(data.salePrice, data.crystalPrice, data.crystalCount);
  const entry = {
    id: crypto.randomUUID(),
    itemName: data.itemName,
    quality: data.quality,
    salePrice: data.salePrice,
    crystalPrice: data.crystalPrice,
    crystalCount: data.crystalCount,
    profit: profit,
    createdAt: new Date().toISOString(),
  };
  entries.push(entry);
  saveData();
}

function deleteEntry(id) {
  entries = entries.filter(e => e.id !== id);
  saveData();
}

function clearEntries() {
  entries = [];
  saveData();
}
