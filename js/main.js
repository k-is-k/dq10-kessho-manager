// Controller layer
function handleDelete(id) {
  deleteEntry(id);
  renderTable(document.getElementById('searchInput').value.trim(), handleDelete);
  showToast('削除しました', false);
}

function updateAIBtnStatus() {
  const aiBtn = document.getElementById('btnExternalCapture');
  const warning = document.getElementById('aiKeyWarning');
  if (aiBtn) {
    if (settings.geminiApiKey) {
      aiBtn.disabled = false;
      aiBtn.title = "Windowsの他アプリをスクショしてAI解析";
      if (warning) warning.style.display = 'none';
    } else {
      aiBtn.disabled = true;
      aiBtn.removeAttribute('title');
      if (warning) warning.style.display = 'block';
    }
  }
}

async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return;

  try {
    const isPersisted = await navigator.storage.persisted();
    if (isPersisted) return;

    await navigator.storage.persist();
  } catch (err) {
    console.warn('Persistent storage request failed:', err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  requestPersistentStorage();

  // データと設定を読み込む
  loadData();
  loadSettings();

  updateAIBtnStatus();

  // 結晶単価のデフォルト値を設定
  document.getElementById('crystalPrice').value = settings.crystalPrice ?? DEFAULT_CRYSTAL_PRICE;
  document.getElementById('defaultCrystalPrice').value = settings.crystalPrice ?? DEFAULT_CRYSTAL_PRICE;

  // テーブルを初期描画
  renderTable('', handleDelete);

  // --------------------------------------------------
  // 入力フォーム：送信
  // --------------------------------------------------
  document.getElementById('entryForm').addEventListener('submit', e => {
    e.preventDefault();

    const data = {
      itemName: document.getElementById('itemName').value,
      quality: parseInt(document.getElementById('quality').value),
      salePrice: parseFloat(document.getElementById('salePrice').value),
      crystalPrice: parseFloat(document.getElementById('crystalPrice').value),
      crystalCount: parseFloat(document.getElementById('crystalCount').value),
    };

    // バリデーション
    const err = validateForm(data);
    if (err) { showToast(err, true); return; }

    addEntry(data);
    renderTable(document.getElementById('searchInput').value.trim(), handleDelete);

    // フォームをリセット（結晶単価除いて）
    document.getElementById('itemName').value = '';
    document.getElementById('salePrice').value = '';
    document.getElementById('crystalCount').value = '';
    // できのよさをリセット
    document.querySelectorAll('.star-btn').forEach((btn, i) => btn.classList.toggle('active', i === 0));
    document.getElementById('quality').value = '1';

    // プレビューをリセット
    updatePreview();

    showToast('💎 登録しました！');
  });

  // --------------------------------------------------
  // 入力フォーム：リセット
  // --------------------------------------------------
  document.getElementById('entryForm').addEventListener('reset', () => {
    // 少し待ってからプレビューとできのよさをリセット
    setTimeout(() => {
      document.getElementById('crystalPrice').value = settings.crystalPrice ?? DEFAULT_CRYSTAL_PRICE;
      document.querySelectorAll('.star-btn').forEach((btn, i) => btn.classList.toggle('active', i === 0));
      document.getElementById('quality').value = '1';
      updatePreview();
    }, 10);
  });

  // --------------------------------------------------
  // できのよさ：星ボタン
  // --------------------------------------------------
  document.querySelectorAll('.star-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.star-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('quality').value = btn.dataset.value;
    });
  });

  // --------------------------------------------------
  // 数値入力：リアルタイムプレビュー
  // --------------------------------------------------
  ['salePrice', 'crystalPrice', 'crystalCount'].forEach(id => {
    document.getElementById(id).addEventListener('input', updatePreview);
  });

  // --------------------------------------------------
  // 検索フィルタ
  // --------------------------------------------------
  document.getElementById('searchInput').addEventListener('input', e => {
    renderTable(e.target.value.trim(), handleDelete);
  });

  // --------------------------------------------------
  // 全削除ボタン
  // --------------------------------------------------
  document.getElementById('btnClearAll').addEventListener('click', () => {
    if (entries.length === 0) { showToast('データがありません', true); return; }
    if (!confirm(`全${entries.length}件のデータを削除しますか？\nこの操作は取り消せません。`)) return;
    clearEntries();
    renderTable('', handleDelete);
    showToast('🗑️ 全データを削除しました', false);
  });

  // --------------------------------------------------
  // 設定モーダル：開く
  // --------------------------------------------------
  document.getElementById('btnOpenSettings').addEventListener('click', () => {
    document.getElementById('defaultCrystalPrice').value = settings.crystalPrice ?? DEFAULT_CRYSTAL_PRICE;
    document.getElementById('geminiApiKey').value = settings.geminiApiKey || '';
    document.getElementById('settingsModal').classList.add('open');
  });

  // --------------------------------------------------
  // 設定モーダル：キャンセル
  // --------------------------------------------------
  document.getElementById('btnCancelSettings').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.remove('open');
  });

  // モーダル外クリックで閉じる
  document.getElementById('settingsModal').addEventListener('click', e => {
    if (e.target === document.getElementById('settingsModal')) {
      document.getElementById('settingsModal').classList.remove('open');
    }
  });

  // --------------------------------------------------
  // READMEモーダル
  // --------------------------------------------------
  document.getElementById('btnOpenReadme').addEventListener('click', async () => {
    try {
      const res = await fetch('readme.md');
      if (!res.ok) throw new Error('READMEの読み込みに失敗しました');
      const text = await res.text();
      document.getElementById('readmeContent').innerHTML = marked.parse(text);
      document.getElementById('readmeModal').classList.add('open');
    } catch (err) {
      console.error(err);
      showToast('READMEの読み込みに失敗しました', true);
    }
  });

  document.getElementById('btnCloseReadme').addEventListener('click', () => {
    document.getElementById('readmeModal').classList.remove('open');
  });

  document.getElementById('readmeModal').addEventListener('click', e => {
    if (e.target === document.getElementById('readmeModal')) {
      document.getElementById('readmeModal').classList.remove('open');
    }
  });

  // --------------------------------------------------
  // 設定モーダル：保存
  // --------------------------------------------------
  document.getElementById('btnSaveSettings').addEventListener('click', () => {
    const val = parseFloat(document.getElementById('defaultCrystalPrice').value);
    const apiKey = document.getElementById('geminiApiKey').value.trim();

    if (isNaN(val) || val < 0) {
      showToast('正しい金額を入力してください', true);
      return;
    }
    settings.crystalPrice = val;
    settings.geminiApiKey = apiKey;
    saveSettings();

    updateAIBtnStatus();

    // フォームの結晶単価を更新
    document.getElementById('crystalPrice').value = val;

    document.getElementById('settingsModal').classList.remove('open');
    showToast('⚙️ 設定を保存しました');
    updatePreview();
  });

  // --------------------------------------------------
  // 外部アプリキャプチャ機能
  // --------------------------------------------------
  document.getElementById('btnExternalCapture').addEventListener('click', async () => {
    try {
      // 画面キャプチャの開始
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: "always",
          displaySurface: "window"
        },
        audio: false
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();

      // 1フレームをキャプチャするためのキャンバス
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // ストリームの停止
      stream.getTracks().forEach(track => track.stop());
      video.remove();

      // 画像として取得
      canvas.toBlob(async blob => {
        if (!blob) return;

        // AI解析を実行
        await processImageData(blob, settings.geminiApiKey);
      }, 'image/png');

    } catch (err) {
      console.error('External Capture Error:', err);
      if (err.name !== 'NotAllowedError') {
        showToast('❌ 外部キャプチャに失敗しました', true);
      }
    }
  });

  // --------------------------------------------------
  // 画像ペースト監視
  // --------------------------------------------------
  window.addEventListener('paste', async e => {
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    let imageBlob = null;

    for (const item of items) {
      if (item.type.indexOf('image') !== -1) {
        imageBlob = item.getAsFile();
        break;
      }
    }

    if (imageBlob) {
      await processImageData(imageBlob, settings.geminiApiKey);
    }
  });
});
