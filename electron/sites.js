import { readFileSync } from 'node:fs'
const layout = (
  title,
  theme,
  body,
  script,
) => `<!doctype html><html lang="uk"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:"><style>
*{box-sizing:border-box}body{--accent:${theme};margin:0;color:#202622;background:#faf9f6;font:14px system-ui}main{max-width:660px;padding:17px;margin:auto}
header,li,section{display:flex;align-items:center;gap:10px}header,li{justify-content:space-between}h1{font-size:20px;margin:0}h1:before{content:"✦";color:var(--accent);margin-right:6px}
button,input,select{font:inherit;border:1px solid #d3d5d2;background:white;padding:8px 11px;border-radius:8px;min-width:0}input:not([type=checkbox]),select{width:100%;margin:5px 0 9px}button{background:var(--accent);color:white;font-weight:600;cursor:pointer;border:none;white-space:nowrap}button:disabled{opacity:.45}button:hover{filter:brightness(1.17)}input[type=checkbox]{accent-color:var(--accent)}label{font-size:13px;flex:1}ul{padding:0;margin:9px 0}li,article{background:white;border:1px solid #e6e4df;border-radius:10px;padding:8px 11px;margin:6px 0}strong{margin-right:auto}small{font-size:12px;color:#636960}output{display:block;background:color-mix(in srgb,var(--accent) 10%,white);color:var(--accent);font-weight:600;padding:9px;border-radius:8px;margin-top:10px}p{margin:10px 0} [hidden]{display:none}*:focus{outline:2px solid #f39d27;outline-offset:1px}
</style><title>${title}</title><main><header><h1 id="title">${title}</h1></header>${body}</main><script>const el=id=>document.getElementById(id), say=text=>el('status').textContent=text;${script}</script></html>`
export const sites = {
  orders: readFileSync(new URL('./sites/orders.html', import.meta.url), 'utf8'),
  shop: layout(
    'Зерно',
    '#8b4829',
    `<p><input id="search" placeholder="Знайти напій" aria-label="Пошук"></p><ul>${['Лате', 'Еспресо', 'Какао'].map((x, i) => `<li id="row${i}"><strong id="item${i}">${x}</strong><small>${[70, 45, 60][i]} ₴</small><button id="buy${i}" data-testid="buy-${i}" title="Додати ${x}">Додати</button></li>`).join('')}</ul><section><button id="clear">Очистити</button><button id="order" disabled>Замовити</button><b id="sum" data-testid="sum">0 ₴</b></section><output id="status">Кошик порожній</output>`,
    `let total=0;function update(){el("sum").textContent=total+" ₴";el("order").disabled=!total}
;['Лате','Еспресо','Какао'].forEach((x,i)=>el('buy'+i).onclick=()=>{total+=[70,45,60][i];update();say("Додано: "+x)})
el("clear").onclick=()=>{total=0;update();say("Кошик порожній")}
el("order").onclick=()=>{say("Готуємо…");el("order").disabled=true;setTimeout(()=>say("Замовлення прийнято"),450)}
el("search").oninput=e=>{for(const li of document.querySelectorAll("li"))li.hidden=!li.innerText.toLowerCase().includes(e.target.value.toLowerCase())}`,
  ),
  profile: layout(
    'Мій профіль',
    '#4950ad',
    `<article><section><label>Ім’я<input id="name" placeholder="Ваше ім’я"></label><label>Пошта<input id="email" placeholder="mail@example.com"></label></section>
<label>Місто<select id="city"><option value="kyiv">Київ</option><option value="lviv">Львів</option><option value="odesa">Одеса</option></select></label>
<p><label><input id="news" type="checkbox"> Новини</label>　<label><input id="tips" type="checkbox" checked> Підказки</label></p>
<section><button id="save">Зберегти</button><button id="reset">Скинути</button></section></article><output id="status">Заповни профіль</output>`,
    `el("save").onclick=()=>say(!el("name").value?"Вкажи ім’я":!el("email").value.includes("@")?"Перевір пошту":"Збережено: "+el("name").value)
el("reset").onclick=()=>{el("name").value=el("email").value="";el("news").checked=false;el("tips").checked=true;el("city").value="kyiv";say("Скинуто")}
el("email").onkeydown=e=>{if(e.key==="Enter")el("save").click()}`,
  ),
  board: layout(
    'Мої справи',
    '#226653',
    `<p>Додай справу або познач виконану.</p><section><input id="task" placeholder="Нова справа"><button id="add">Створити</button></section>
<ul id="list"></ul><section><button id="sync">Синхронізувати</button><button id="help">Довідка</button></section>
<article id="note" hidden>Натисни Enter, щоб додати справу</article><output id="status">Готово до роботи</output>`,
    `let i=0;function add(s){const row=document.createElement('li');row.id='row'+i;const box=document.createElement('input');box.type='checkbox';box.id='box'+i++;box.setAttribute("aria-label",s);row.append(box,document.createTextNode(s));box.onchange=()=>{row.style.textDecoration=box.checked?"line-through":"";say(box.checked?"Виконано: "+s:"В роботі")};el('list').append(row)}
add('Код');add('Тести');el('add').onclick=()=>{const s=el('task').value.trim();if(!s)return say("Порожня справа");add(s);el("task").value="";say("Додано: "+s)}
el('task').onkeydown=e=>{if(e.key==='Enter')el('add').click()}
el('sync').onclick=()=>{say('Синхронізація…');el('sync').disabled=true;setTimeout(()=>{say('Оновлено');el('sync').disabled=false},650)}
el("help").onclick=()=>el("note").hidden=!el("note").hidden
el("help").onmouseenter=()=>say("Відкрити інструкцію")`,
  ),
}
