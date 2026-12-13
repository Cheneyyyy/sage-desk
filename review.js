'use strict';
// The review queue and confirmed library share a revision, never a selection.
const reviewFilters={g:'',s:'',album:'',text:'',mode:'all',start:0};
const reviewNumber=n=>String(n).padStart(3,'0');
const reviewKey=r=>'x:'+r.id;
function reviewRows(){
 const saved=new Set(state.items.map(r=>r.key));
 const all=state.candidates||[],pending=all.filter(r=>!saved.has(reviewKey(r)));
 const selected=pending.filter(r=>r.picked),f=reviewFilters;
 const words=f.text.trim().toLowerCase().split(/\s+/);
 const base=all.filter(r=>(!f.g||r.g===f.g)&&(!f.s||r.s===f.s)&&(!f.album||r.album===f.album)&&
  words.every(w=>[reviewNumber(r.n),r.title,r.author,r.g,r.s,r.album,r.note].join(' ').toLowerCase().includes(w)));
 const sets={all:base,video:base.filter(r=>r.v),check:base.filter(r=>r.review),picked:base.filter(r=>r.picked&&!saved.has(reviewKey(r)))};
 const matches=sets[f.mode],available=matches.filter(r=>!saved.has(reviewKey(r)));
 return {all,selected,saved,sets,matches,available}
}
function reviewMenu(key,name,rows){
 const counts=new Map();
 for(const r of rows)if(r[key])counts.set(r[key],(counts.get(r[key])||0)+1);
 return `<select id="rv-${key}" aria-label="${name}"><option value="">${name}</option>${[...counts].map(([v,n])=>`<option value="${esc(v)}" ${reviewFilters[key]===v?'selected':''}>${kbText(v)} · ${n}</option>`).join('')}</select>`
}
function reviewView(){
 const {all,selected,saved,sets,matches,available}=reviewRows(),f=reviewFilters;
 if(!all.length)return panel('筛选清单',empty('暂时没有待挑选的内容。整理好的清单会显示在这里。'),b('我的收藏','nav','list','','heart'));
 if(f.start>=matches.length)f.start=Math.max(0,Math.floor((matches.length-1)/per)*per);
 const shown=matches.slice(f.start,f.start+per);
 const cards=shown.map(r=>{
  const done=saved.has(reviewKey(r)),n=reviewNumber(r.n);
  return `<article class="rv-note ${r.picked&&!done?'marked':''}">
  <div class="rv-top"><span class="rv-num">${n}</span><span class="rv-path">${kbText(r.g)} <span> / </span> ${kbText(r.s)}</span>${r.v?badge('视频','grey'):''}${r.review?badge('复核','amber'):''}</div>
  <h3>${kbText(r.title)}</h3>
  <small>${kbText(r.author)}${r.album?'　·　'+kbText(r.album):''}</small>
  ${r.note?`<p class="rv-hint">${kbText(r.note)}</p>`:''}
  <div class="rv-foot"><a href="https://www.xiaohongshu.com/explore/${esc(r.id)}" target="_blank" rel="noopener noreferrer">原帖 ${ic('right',15)}</a>
  ${b('复制标题','rvCopy',r.id,'lite')}
  ${done?badge('已保留'):`<button class="btn ${r.picked?'chosen':''}" data-do="rvToggle" data-v="${esc(r.id)}" aria-label="勾选 ${n}" aria-pressed="${r.picked}">${ic(r.picked?'check':'plus',16)}${r.picked?'已选':'选中'}</button>`}</div></article>`
 }).join('');
 return `<div class="rv">
 <section class="rv-controls"><div class="rv-line"><h2>小红书 · ${all.length} 篇</h2>${b('重置筛选','rvReset','','sm lite','reload')}</div>
 <p>先勾选，确认保留后才加入「我的收藏」。</p>
 <input id="rv-search" aria-label="搜索筛选清单" placeholder="搜标题、作者、主题或编号" value="${esc(f.text)}">
 <div class="rv-selects">${reviewMenu('g','全部主题',all)}${reviewMenu('s','细分主题',all.filter(r=>!f.g||f.g===r.g))}${reviewMenu('album','原专辑',all)}</div>
 <div class="rv-chips">${Object.entries({all:'全部',video:'视频',check:'复核',picked:f.g||f.s||f.album||f.text?'组内已选':'已选'}).map(([k,t])=>b(t+' '+sets[k].length,'rvMode',k,k===f.mode?'chosen':'')).join('')}</div></section>
 <div class="rv-line rv-range"><small>${shown.length?f.start+1:0}–${f.start+shown.length} / ${matches.length} 篇</small>
 ${available.length?b((available.every(r=>r.picked)?'取消选中这 ':'选中筛选结果 ')+available.length+' 篇','rvBatch','','sm'):''}</div>
 <section class="rv-list">${cards||empty('没有符合条件的笔记，试试重置筛选。')}</section>
 <div class="rv-pager">${f.start?b('上一页','rvPage','-1'):''}${matches.length>per?`<span>${f.start/per+1} / ${Math.ceil(matches.length/per)}</span>`:''}${matches.length>f.start+per?b('下一页','rvPage','1'):''}</div>
 ${selected.length?`<div class="rv-dock">${b('共选 '+selected.length+' 篇','rvReset','picked','lite','check')}${b('复制编号','rvCodes','','lite')}${b('确认保留','rvKeep','','primary','heart')}</div>`:''}</div>`
}
async function markReview(rows,value,button){
 const ids=new Set(rows.map(r=>r.id));
 if(writing)return notify('上一笔还在保存，请稍后再选。');
 if(!ids.size)return;
 const label=button.innerHTML;
 button.disabled=true;button.textContent='保存中…';
 try{await commit(s=>{for(const r of s.candidates)if(ids.has(r.id))r.picked=value},'')}
 finally{if(button.isConnected){button.disabled=false;button.innerHTML=label}}
}
function keepReview(){
 if(writing)return notify('正在保存勾选，请稍后再确认。');
 const {selected,matches}=reviewRows();
 if(!selected.length)return;
 const ids=new Set(selected.map(r=>r.id));
 const visible=new Set(matches.map(r=>r.id));
 const hidden=selected.filter(r=>!visible.has(r.id)).length;
 modal('保留已选的 '+ids.size+' 篇',`<div class="span"><p>将全部已选笔记加入「我的收藏」。其他笔记仍可继续筛选，小红书收藏保持原样。</p>${hidden?`<p class="warn pad">包含当前筛选之外的 ${hidden} 篇。</p>`:''}
 <div class="rv-confirm">${selected.map(r=>`<p>${reviewNumber(r.n)}　${esc(r.title)}</p>`).join('')}</div></div>`,async()=>{
  const input=selected.map(r=>normalize({noteId:r.id,title:r.title,author:r.author,category:r.g,folders:[r.s,r.album].filter(Boolean)}));
  if(input.some(r=>!r))err('有无法识别的笔记，请先核对。');
  await commit(s=>{
   s.items=combine(s.items,input).items;
   for(const r of s.candidates)if(ids.has(r.id))r.picked=false
  },'已保留到「我的收藏」');
  resetFilters();reviewFilters.mode='all';navigate('list')
 },'加入我的收藏')
}
const reviewOps={
 rvMode:v=>{reviewFilters.mode=v;reviewFilters.start=0;draw()},
 rvReset:v=>{Object.assign(reviewFilters,{g:'',s:'',album:'',text:'',mode:v||'all',start:0});navigate('review')},
 rvPage:v=>{reviewFilters.start+=Number(v)*per;navigate('review')},
 rvCopy:id=>copy(state.candidates.find(r=>r.id===id).title),
 rvCodes:()=>copy('小红书收藏，想再看这些编号　'+reviewRows().selected.map(r=>reviewNumber(r.n)).join('、')),
 rvToggle:(id,el)=>{const r=reviewRows().available.find(r=>r.id===id);if(r)return markReview([r],!r.picked,el)},
 rvBatch:(_,el)=>{const {available}=reviewRows();return markReview(available,!available.every(r=>r.picked),el)},
 rvKeep:keepReview
};
document.addEventListener('change',e=>{
 const key={'rv-g':'g','rv-s':'s','rv-album':'album'}[e.target.id];
 if(!key)return;
 reviewFilters[key]=e.target.value;if(key==='g')reviewFilters.s='';
 reviewFilters.start=0;draw()
});
function reviewSearch(e){
 if(e.target.id!=='rv-search'||e.isComposing)return;
 reviewFilters.text=e.target.value;reviewFilters.start=0;draw()
}
document.addEventListener('input',reviewSearch);
document.addEventListener('compositionend',reviewSearch);
