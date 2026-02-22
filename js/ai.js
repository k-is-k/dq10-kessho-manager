function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function analyzeImageWithGemini(base64Image, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const prompt = `
この画像は「ドラゴンクエスト10」の装備品（武器・防具）のステータス画面です。
画像から以下の情報を抽出し、純粋な JSON オブジェクトとして返してください。

抽出項目:
- itemName: アイテム名（末尾の「+3」などの数値は除外してください）
- quality: 「できのよさ」の星の数 (1, 2, or 3)
- salePrice: 「価格」の数値 (Gなどの単位は除外)
- crystalCount: 「結晶の個数」の数値

注意:
- JSON以外のテキスト（説明文など）は一切含めないでください。
- markdownの記法（\`\`\`jsonなど）も不要です。 { ... } の形式で返してください。
- 解析に失敗した項目は null にしてください。
`;

  const payload = {
    contents: [{
      parts: [
        { text: prompt },
        {
          inline_data: {
            mime_type: "image/png",
            data: base64Image
          }
        }
      ]
    }]
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'APIリクエストエラー');
  }

  const result = await response.json();
  console.log('Gemini API Result:', result);
  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) throw new Error('APIから応答が得られませんでした');

  try {
    const cleanJson = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error('JSON Parse Error:', text);
    throw new Error('解析データのパースに失敗しました');
  }
}

function fillFormWithAiData(data) {
  if (data.itemName) document.getElementById('itemName').value = data.itemName;

  if (data.quality) {
    const quality = parseInt(data.quality);
    document.getElementById('quality').value = quality;
    document.querySelectorAll('.star-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.value) === quality);
    });
  }

  if (data.salePrice) document.getElementById('salePrice').value = data.salePrice;
  if (data.crystalCount) document.getElementById('crystalCount').value = data.crystalCount;

  updatePreview();
}

async function processImageData(imageBlob, apiKey) {
  if (!apiKey) {
    showToast('⚠️ 設定からGemini APIキーを入力してください', true);
    return;
  }

  const aiBtn = document.getElementById('btnExternalCapture');
  const originalBtnHtml = aiBtn.innerHTML;

  aiBtn.disabled = true;
  aiBtn.innerHTML = '<span class="ai-spinner"></span> 解析中...';
  showToast('🔍 AIで画像を解析中...', false);

  try {
    const base64Image = await blobToBase64(imageBlob);
    const data = await analyzeImageWithGemini(base64Image, apiKey);

    if (data) {
      fillFormWithAiData(data);
      showToast('✨ 解析が完了しました！');
    }
  } catch (err) {
    console.error('AI Analysis Error:', err);
    showToast('❌ 解析に失敗しました: ' + err.message, true);
  } finally {
    aiBtn.disabled = false;
    aiBtn.innerHTML = originalBtnHtml;
  }
}
