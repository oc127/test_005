// デモサンプル：来店予約・顧客管理アプリ（LINE風通知のモック付き）
export const reservationHtml = String.raw`<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>予約・顧客管理</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, "Hiragino Kaku Gothic ProN", Meiryo, sans-serif; margin: 0; background: #f4f5f7; color: #1f2430; }
  .wrap { max-width: 760px; margin: 0 auto; padding: 24px 16px 64px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .sub { color: #6b7280; font-size: 13px; margin: 0 0 20px; }
  .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 18px; margin-bottom: 16px; }
  .card h2 { font-size: 14px; margin: 0 0 12px; color: #374151; border-left: 3px solid #06c755; padding-left: 8px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  label { display: block; font-size: 12px; color: #6b7280; margin-bottom: 4px; }
  input, select { width: 100%; padding: 8px 10px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; font-family: inherit; }
  input:focus, select:focus { outline: none; border-color: #06c755; }
  .btn { background: #06c755; color: #fff; border: none; border-radius: 8px; padding: 10px 16px; font-size: 14px; font-weight: 700; cursor: pointer; }
  .btn.ghost { background: #fff; color: #374151; border: 1px solid #d1d5db; }
  .list { list-style: none; padding: 0; margin: 0; }
  .res { display: flex; justify-content: space-between; align-items: center; padding: 12px; border: 1px solid #eef0f2; border-radius: 10px; margin-bottom: 8px; }
  .res .when { font-weight: 700; }
  .res .who { color: #6b7280; font-size: 13px; }
  .empty { color: #9ca3af; text-align: center; padding: 24px; font-size: 13px; }
  /* LINE風トースト */
  .toast { position: fixed; right: 16px; bottom: 16px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.12); padding: 12px 14px; max-width: 300px; transform: translateY(20px); opacity: 0; transition: .25s; }
  .toast.show { transform: translateY(0); opacity: 1; }
  .toast .head { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #06c755; font-weight: 700; margin-bottom: 4px; }
  .toast .dot { width: 18px; height: 18px; background: #06c755; border-radius: 5px; color: #fff; display: grid; place-items: center; font-size: 11px; }
  .toast .body { font-size: 13px; line-height: 1.5; }
</style>
</head>
<body>
<div class="wrap">
  <h1>予約・顧客管理</h1>
  <p class="sub">予約を登録すると、LINE風の確認通知が届きます（デモ）。</p>

  <div class="card">
    <h2>新規予約</h2>
    <div class="grid">
      <div><label>お客様の氏名（姓 名）</label><input id="name" placeholder="山田 太郎" /></div>
      <div><label>電話番号</label><input id="tel" placeholder="090-1234-5678" /></div>
    </div>
    <div class="grid" style="margin-top:10px">
      <div><label>来店日</label><input id="date" type="date" /></div>
      <div><label>時間</label>
        <select id="time"></select>
      </div>
    </div>
    <div style="margin-top:10px"><label>メニュー</label>
      <select id="menu">
        <option>カット</option><option>カラー</option><option>パーマ</option><option>トリートメント</option>
      </select>
    </div>
    <div style="margin-top:14px"><button class="btn" onclick="addRes()">予約を確定する</button></div>
  </div>

  <div class="card">
    <h2>予約一覧</h2>
    <ul class="list" id="list"></ul>
    <div class="empty" id="empty">まだ予約がありません。</div>
  </div>
</div>

<div class="toast" id="toast">
  <div class="head"><span class="dot">L</span> つくる美容室</div>
  <div class="body" id="toast-body"></div>
</div>

<script>
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const wareki = d => d.getFullYear() + "年" + (d.getMonth()+1) + "月" + d.getDate() + "日";
  let list = JSON.parse(store.get("tsukuru_res", "[]"));

  // 時間の選択肢（10:00〜19:00）
  const sel = document.getElementById("time");
  for (let h = 10; h <= 19; h++) { ["00","30"].forEach(m => { const o=document.createElement("option"); o.textContent=h+":"+m; sel.appendChild(o); }); }
  document.getElementById("date").valueAsDate = new Date();

  function render() {
    const ul = document.getElementById("list");
    ul.innerHTML = "";
    document.getElementById("empty").style.display = list.length ? "none" : "block";
    list.forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "res";
      const d = new Date(r.date);
      li.innerHTML = '<div><div class="when">' + wareki(d) + ' ' + r.time + '</div>' +
        '<div class="who">' + r.name + ' 様 ／ ' + r.menu + ' ／ ' + (r.tel||"-") + '</div></div>' +
        '<button class="btn ghost" style="padding:6px 10px" onclick="rm(' + i + ')">取消</button>';
      ul.appendChild(li);
    });
  }

  function toast(msg) {
    document.getElementById("toast-body").innerHTML = msg;
    const t = document.getElementById("toast");
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 4000);
  }

  window.addRes = () => {
    const name = document.getElementById("name").value.trim() || "ゲスト";
    const r = {
      name,
      tel: document.getElementById("tel").value.trim(),
      date: document.getElementById("date").value,
      time: document.getElementById("time").value,
      menu: document.getElementById("menu").value,
    };
    list.push(r);
    list.sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time));
    store.set("tsukuru_res", JSON.stringify(list));
    render();
    const d = new Date(r.date);
    toast(name + " 様<br>" + wareki(d) + " " + r.time + " のご予約を承りました。<br>ご来店をお待ちしております。");
    document.getElementById("name").value = ""; document.getElementById("tel").value = "";
  };
  window.rm = (i) => { list.splice(i,1); store.set("tsukuru_res", JSON.stringify(list)); render(); };

  render();
</script>
</body>
</html>`;
