// デモサンプル：インボイス制度（適格請求書）対応の請求書作成アプリ
// 完全自己完結の単一HTML。Tsukuru の日本ローカライズの強みを示すフラッグシップ。
export const invoiceHtml = String.raw`<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>請求書作成（インボイス対応）</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, "Hiragino Kaku Gothic ProN", Meiryo, sans-serif; margin: 0; background: #f4f5f7; color: #1f2430; }
  .wrap { max-width: 800px; margin: 0 auto; padding: 24px 16px 64px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .sub { color: #6b7280; font-size: 13px; margin: 0 0 20px; }
  .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
  .card h2 { font-size: 14px; margin: 0 0 12px; color: #374151; border-left: 3px solid #e2452f; padding-left: 8px; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  label { display: block; font-size: 12px; color: #6b7280; margin-bottom: 4px; }
  input, select { width: 100%; padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; font-family: inherit; }
  input:focus, select:focus { outline: none; border-color: #e2452f; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { padding: 8px; font-size: 13px; text-align: right; border-bottom: 1px solid #eef0f2; }
  th:first-child, td:first-child { text-align: left; }
  th { color: #6b7280; font-weight: 600; }
  .item-name { min-width: 140px; }
  .totals { margin-top: 12px; margin-left: auto; width: 280px; }
  .totals .line { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
  .totals .grand { border-top: 2px solid #1f2430; margin-top: 6px; padding-top: 10px; font-size: 18px; font-weight: 700; }
  .btn { background: #e2452f; color: #fff; border: none; border-radius: 8px; padding: 10px 16px; font-size: 14px; font-weight: 700; cursor: pointer; }
  .btn.ghost { background: #fff; color: #374151; border: 1px solid #d1d5db; }
  .toolbar { display: flex; gap: 8px; margin-bottom: 16px; }
  .badge { display: inline-block; background: #fdece9; color: #e2452f; font-size: 11px; padding: 2px 8px; border-radius: 999px; margin-left: 8px; }
  .muted { color: #9ca3af; font-size: 11px; }
  @media print { .toolbar, .add-row, .del { display: none !important; } body { background: #fff; } .card { border: none; } }
</style>
</head>
<body>
<div class="wrap">
  <h1>請求書作成<span class="badge">インボイス制度対応</span></h1>
  <p class="sub">適格請求書（登録番号・税率区分・税率別消費税額）に対応したサンプルです。</p>

  <div class="toolbar">
    <button class="btn" onclick="window.print()">印刷 / PDF保存</button>
    <button class="btn ghost" onclick="save()">下書きを保存</button>
    <button class="btn ghost" onclick="addRow()">＋ 明細を追加</button>
  </div>

  <div class="card">
    <h2>請求元（自社）</h2>
    <div class="row">
      <div><label>会社名</label><input id="from_name" value="株式会社つくる商会" /></div>
      <div><label>登録番号（適格請求書発行事業者）</label><input id="from_reg" value="T1234567890123" /></div>
    </div>
    <div class="row" style="margin-top:10px">
      <div><label>住所</label><input id="from_addr" value="〒150-0001 東京都渋谷区神宮前1-2-3" /></div>
      <div><label>請求日</label><input id="date" type="date" /></div>
    </div>
  </div>

  <div class="card">
    <h2>請求先</h2>
    <div class="row">
      <div><label>宛名</label><input id="to_name" value="サンプル株式会社 御中" /></div>
      <div><label>請求書番号</label><input id="inv_no" value="INV-2026-0042" /></div>
    </div>
  </div>

  <div class="card">
    <h2>明細</h2>
    <table>
      <thead><tr><th class="item-name">品目</th><th>数量</th><th>単価</th><th>税率</th><th>金額</th><th></th></tr></thead>
      <tbody id="items"></tbody>
    </table>
    <div class="totals">
      <div class="line"><span>小計</span><span id="subtotal">¥0</span></div>
      <div class="line"><span>消費税（10%対象）</span><span id="tax10">¥0</span></div>
      <div class="line"><span>消費税（8%軽減対象）</span><span id="tax8">¥0</span></div>
      <div class="line grand"><span>合計</span><span id="grand">¥0</span></div>
    </div>
    <p class="muted">※ 軽減税率（8%）対象には「※」が付きます。税率ごとに区分して消費税額を表示しています。</p>
  </div>
</div>

<script>
  // localStorage が使えない環境（サンドボックス等）でも動くようにガード
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const yen = n => "¥" + Math.round(n).toLocaleString("ja-JP");
  let items = [];

  function defaultItems() {
    return [
      { name: "Webサイト制作費", qty: 1, price: 300000, rate: 10 },
      { name: "保守サポート（月額）", qty: 3, price: 20000, rate: 10 },
      { name: "書籍（参考資料）※", qty: 2, price: 1500, rate: 8 },
    ];
  }

  function render() {
    const tbody = document.getElementById("items");
    tbody.innerHTML = "";
    items.forEach((it, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td><input class="item-name" value="' + it.name + '" oninput="upd(' + i + ',\'name\',this.value)"></td>' +
        '<td><input type="number" value="' + it.qty + '" style="width:64px;text-align:right" oninput="upd(' + i + ',\'qty\',+this.value)"></td>' +
        '<td><input type="number" value="' + it.price + '" style="width:96px;text-align:right" oninput="upd(' + i + ',\'price\',+this.value)"></td>' +
        '<td><select onchange="upd(' + i + ',\'rate\',+this.value)"><option value="10"' + (it.rate===10?" selected":"") + '>10%</option><option value="8"' + (it.rate===8?" selected":"") + '>8%</option></select></td>' +
        '<td>' + yen(it.qty * it.price) + '</td>' +
        '<td class="del"><button class="btn ghost" style="padding:4px 8px" onclick="rm(' + i + ')">×</button></td>';
      tbody.appendChild(tr);
    });
    calc();
  }

  function calc() {
    let sub = 0, base10 = 0, base8 = 0;
    items.forEach(it => {
      const amt = it.qty * it.price;
      sub += amt;
      if (it.rate === 8) base8 += amt; else base10 += amt;
    });
    const tax10 = base10 * 0.10, tax8 = base8 * 0.08;
    document.getElementById("subtotal").textContent = yen(sub);
    document.getElementById("tax10").textContent = yen(tax10);
    document.getElementById("tax8").textContent = yen(tax8);
    document.getElementById("grand").textContent = yen(sub + tax10 + tax8);
  }

  window.upd = (i, k, v) => { items[i][k] = v; render(); };
  window.rm = (i) => { items.splice(i, 1); render(); };
  window.addRow = () => { items.push({ name: "新しい品目", qty: 1, price: 0, rate: 10 }); render(); };
  window.save = () => { store.set("tsukuru_invoice", JSON.stringify(items)); alert("下書きを保存しました。"); };

  const saved = store.get("tsukuru_invoice", null);
  items = saved ? JSON.parse(saved) : defaultItems();
  document.getElementById("date").valueAsDate = new Date();
  render();
</script>
</body>
</html>`;
