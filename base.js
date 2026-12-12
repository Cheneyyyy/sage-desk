'use strict';
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>Array.from(c.querySelectorAll(s));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('zh-Hans',{maximumFractionDigits:2});
const dayHK=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const longDate=d=>!d?'待确认':new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Hong_Kong'}).format(new Date(d+'T12:00:00+08:00'));
const icons={
 home:'M3 11l9-8 9 8v10H3z M9 21v-8h6v8',
 book:'M12 6Q6 2 2 5v15q4-3 10 0 6-3 10 0V5q-4-3-10 1v14',
 grad:'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v8',
 gpa:'M4 20V9m8 11V4m8 16v-7',
 plan:'M3 4h18v17H3zM7 2v5m10-5v5M3 10h18M7 14h2m3 0h1m3 0h1m-10 3h2',
 world:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
 plus:'M12 4v16M4 12h16',right:'M6 12h12m-5-5 5 5-5 5',reload:'M20 9a8.5 8.5 0 1 0 0 6 M20 4v5h-5',
 close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',clock:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M12 6v6l4 2',
 project:'M2 6a2 2 0 0 1 2-2h6l2 3h8a2 2 0 0 1 2 2v10H2z M2 10h20',
 chat:'M3 17V5q0-2 2-2h14q2 0 2 2v11q0 2-2 2H9l-6 4z M8 9h8M8 13h5',
 chip:'M4 4h16v16H4zM9 9h6v6H9zM9 2v2m6-2v2M9 20v2m6-2v2M2 9h2m-2 6h2m16-6h2m-2 6h2',
 skill:'M12 2 2 7l10 5 10-5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 cut:'M4 16v5h16v-5M12 3v12m-5-5 5 5 5-5',
 arrow:'M4 16v5h16v-5M12 15V3M7 8l5-5 5 5',edit:'M5 15 16 4l4 4L9 19l-6 2z M14 6l4 4',
 heart:'M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6z',search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',copy:'M8 8h13v13H8zM16 5V3H3v13h2',flag:'M4 22V4Q8 1 12 4t8 0v10q-4 3-8 0t-8 0'
};
const ic=(id,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="${icons[id]||icons.right}"/></svg>`;
const b=(label,act='',v='',cl='',ico='')=>`<button class="btn ${cl}" data-do="${act}" data-v="${esc(v)}" type="button">${ico?ic(ico,16):''}${esc(label)}</button>`;
const badge=(v,cl='')=>`<span class="tag ${cl}">${esc(v)}</span>`;
const field=(l,n,v='',type='text',extra='')=>`<label>${esc(l)}<input name="${n}" value="${esc(v)}" type="${type}" ${extra}></label>`;
const select=(l,n,ls,v)=>`<label>${esc(l)}<select name="${n}">${ls.map(o=>{const [k,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(k)}" ${String(v)===String(k)?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
const area=(l,n,v='',extra='')=>`<label class="span">${esc(l)}<textarea name="${n}" rows="4" ${extra}>${esc(v)}</textarea></label>`;
const empty=s=>`<p class="empty">${esc(s)}</p>`;
const bar=(v,total)=>`<div class="bar"><i style="width:${Math.min(100,Math.max(0,100*v/(total||1)))}%"></i></div>`;
const hd=(name,act='')=>`<div class="hd"><h2>${esc(name)}</h2>${act}</div>`;
const panel=(name,stuff,act='',cl='')=>`<section class="panel ${cl}">${hd(name,act)}${stuff}</section>`;
const filter=(id,opts,val)=>`<div class="switch">${opts.map(([k,t])=>b(t,id,k,k===val?'chosen':'')).join('')}</div>`;
const svgPlant=`<svg class="botany" aria-hidden="true" viewBox="0 0 240 160" fill="none"><g transform="translate(8,-8) rotate(13 125 90)" stroke="#577e68" stroke-linecap="round" stroke-width="1.4">
<path d="M79 177Q101 96 173 15M99 122l-31-39m43 14 39-13m-23-12-8-35m24 17 39-12m-40 12 13-12M93 139l56-18"/>
${[[156,35,32,28],[127,76,-15,33],[151,55,70,37],[107,107,-43,44],[108,104,68,38],[83,145,-39,39],[94,140,70,47],[124,78,-57,29],[136,67,103,29]].map(([x,y,r,h],i)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${h/38})"><path d="M0 0C-12 -7 -10 -30 2 -45C14 -32 14 -11 0 0" fill="${['#b6cbb6','#95b49e','#dddfb9','#d5dfcd'][i%4]}"/><path d="M0 1Q-1 -16 2 -41M0 -12l6-8m-6 2-5-8m6 0 4-6" stroke-width=".9"/></g>`).join('')}</g></svg>`;
const err=s=>{throw Error(s)};
let state={},source={},version='',page='',app,dialog=$('#dialog'),timer,writing=false;
function notify(t){let n=$('#notice');if(dialog.open){let o=$('.form-msg',dialog);if(!o){o=document.createElement('p');o.className='form-msg warn';dialog.appendChild(o)}o.textContent=t;o.scrollIntoView({block:'nearest'})}n.textContent=t;n.className='on';clearTimeout(timer);timer=setTimeout(()=>n.className='',4250)}
function modal(title,html,fn,submit='保存'){
 if(dialog.open)dialog.close();
 dialog.innerHTML=`<div class="hd"><h2>${esc(title)}</h2><button aria-label="关闭" data-do="close" type="button" class="icon">${ic('close')}</button></div>${fn?`<form><div class="grid2">${html}</div><footer>${b('取消','close')}<button type="submit" class="btn primary">${esc(submit)}</button></footer></form>`:html}`;
 if(fn)$('form',dialog).onsubmit=async e=>{e.preventDefault();if(writing)return;const vals=Object.fromEntries(new FormData(e.target));try{const res=await fn(vals);if(res!==false)dialog.close()}catch(ex){notify(ex.message)}};
 dialog.showModal();dialog.scrollTop=0
}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('已复制')}catch{modal('复制内容',area('可全选复制','copy',t,'readonly'))}}
function download(name,txt,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function call(url,payload){return cloudCall(url,payload)}
async function commit(f,msg='已同步到云端'){
 if(writing)err('请等上次保存结束');const next=structuredClone(state);f(next);writing=true;
 try{const r=await call('/save',{state:next,rev:version});state=next;version=r.rev;draw();if(msg)notify(msg)}
 finally{writing=false}
}
function navigate(p){page=p;draw();window.scrollTo(0,0)}
function draw(){
 const nav=app.nav;const curr=nav.find(n=>n[0]===page)||nav[0];page=curr[0];
 const active=document.activeElement;let aid=active?.id,pos=active?.selectionStart;
 $('#root').innerHTML=`<aside><div class="identity"><img alt="" src="./mark.svg" width="40" height="40"><div>${app.name}<small>${app.sub}</small></div></div>
 <nav>${nav.map(([id,lab,icon])=>`<button data-do="nav" data-v="${id}" ${id===page?'aria-current="page"':''}>${ic(icon,19)}${lab}</button>`).join('')}</nav>
 <div class="aside-note">${app.note||''}<div class="local"><i></i>设备已配对 · 香港时间</div></div></aside>
 <main><div class="flex cloudtop"><a href="./">‹ 工作台</a><small>已同步 · ${esc(lastSync)}</small></div><div class="top"><div><div class="eyebrow">${app.name}　/　${curr[3]}</div><h1>${curr[1]}</h1></div><div class="actions"><span class="date">${longDate(dayHK())}</span>${b('刷新','reload','','lite','reload')}${app.action?.()||''}</div></div>
 ${(source.warnings||[]).map(w=>`<p class="warn">${esc(w)}</p>`).join('')}<div class="screen">${app.views[page]()}</div></main>`;
 const activeTab=$('nav button[aria-current]');if(activeTab)activeTab.parentElement.scrollLeft=activeTab.offsetLeft-100;
 if(aid&&document.getElementById(aid)){const el=document.getElementById(aid);el.focus({preventScroll:true});if(pos!=null&&el.type==='text')el.setSelectionRange(pos,pos)}
}
async function reload(){
 try{const r=await call('/api');source=r.source;state={...structuredClone(app.defaults),...r.state};version=r.rev;draw()}
 catch(e){if(version)notify(e.message);else $('#root').innerHTML=`<div class="wait">${esc(e.message)} ${b('重试','reload')}</div>`}
}
function start(config){app=config;reload()}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-do]');if(!el||el.disabled)return;
 const a=el.dataset.do,v=el.dataset.v;
 try{if(a==='nav')navigate(v);else if(a==='close')dialog.close();else if(a==='reload'){if(!writing)await reload()}else if(app.ops[a])await app.ops[a](v,el)}catch(ex){notify(ex.message)}
});
