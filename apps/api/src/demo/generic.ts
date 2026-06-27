// デモサンプル（フォールバック）：シンプルなタスク管理アプリ
export const genericHtml = String.raw`<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>タスク管理</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, "Hiragino Kaku Gothic ProN", Meiryo, sans-serif; margin: 0; background: #f4f5f7; color: #1f2430; }
  .wrap { max-width: 560px; margin: 0 auto; padding: 32px 16px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .sub { color: #6b7280; font-size: 13px; margin: 0 0 20px; }
  .bar { display: flex; gap: 8px; margin-bottom: 16px; }
  input { flex: 1; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; font-family: inherit; }
  input:focus { outline: none; border-color: #e2452f; }
  .btn { background: #e2452f; color: #fff; border: none; border-radius: 8px; padding: 10px 16px; font-weight: 700; cursor: pointer; }
  ul { list-style: none; padding: 0; margin: 0; }
  li { display: flex; align-items: center; gap: 10px; background: #fff; border: 1px solid #eef0f2; border-radius: 10px; padding: 12px; margin-bottom: 8px; }
  li.done span { text-decoration: line-through; color: #9ca3af; }
  li span { flex: 1; font-size: 14px; }
  .del { background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 16px; }
  .empty { color: #9ca3af; text-align: center; padding: 24px; font-size: 13px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>タスク管理</h1>
  <p class="sub">やることを登録して、完了をチェックできます。</p>
  <div class="bar">
    <input id="input" placeholder="新しいタスクを入力…" onkeydown="if(event.key==='Enter')add()" />
    <button class="btn" onclick="add()">追加</button>
  </div>
  <ul id="list"></ul>
  <div class="empty" id="empty">タスクはまだありません。</div>
</div>
<script>
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let tasks = JSON.parse(store.get("tsukuru_tasks", "[]"));
  function save(){ store.set("tsukuru_tasks", JSON.stringify(tasks)); }
  function render(){
    const ul=document.getElementById("list"); ul.innerHTML="";
    document.getElementById("empty").style.display = tasks.length ? "none":"block";
    tasks.forEach((t,i)=>{
      const li=document.createElement("li"); if(t.done) li.className="done";
      li.innerHTML='<input type="checkbox" '+(t.done?"checked":"")+' onchange="toggle('+i+')">'+
        '<span>'+t.text+'</span><button class="del" onclick="rm('+i+')">×</button>';
      ul.appendChild(li);
    });
  }
  window.add=()=>{const el=document.getElementById("input");const v=el.value.trim();if(!v)return;tasks.push({text:v,done:false});el.value="";save();render();};
  window.toggle=(i)=>{tasks[i].done=!tasks[i].done;save();render();};
  window.rm=(i)=>{tasks.splice(i,1);save();render();};
  render();
</script>
</body>
</html>`;
