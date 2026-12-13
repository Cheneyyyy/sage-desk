'use strict';
// Shared by the two dashboards and the read-only command line search.
const Knowledge=(()=>{
 const plain=value=>String(value??'').replace(/[#*0-9]\uFE0F?\u20E3|[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D]/gu,'').trim();
 const han=Object.fromEntries([...'匯報講詞試習複檔機遷記憶學說腦麼頁換歸類總結寫體場開頭問經歷專業會話場後緊張達備間聽聲變還麼們錄項現過導圖點談結構團隊體電腦裡煩發線時這個順邊轉讓關鍵語幫補準讀難題課術寫組圖灣師簡漢購價劃遊線間劃獨備錄裡體總臨導選訂時練緊聽醫圖遺緊殼異數濟讓點儲還應溫彙舊'].map((v,i)=>[v,[...'汇报讲词试习复档机迁记忆学说脑么页换归类总结写体场开头问经历专业会话场后紧张达备间听声变还么们录项现过导图点谈结构团队体电脑里烦发线时这个顺边转让关键语帮补准读难题课术写组图湾师简汉购价划游线间划独备录里体总临导选订时练紧听医图遗紧壳异数济让点储还应温汇旧'][i]]));
 const norm=x=>plain(x).normalize('NFKC').toLowerCase().replace(/[\u3400-\u9fff]/g,c=>han[c]||c).replace(/[^a-z0-9\u3400-\u9fff]+/g,' ').trim();
 const contains=(text,word)=>{
  if(!word||!text.includes(word))return false;
  if(/^[\u3400-\u9fff]+$/.test(word))return text.includes(word);
  return new RegExp((/^[a-z0-9]/.test(word)?'(^|[^a-z0-9])':'')+word+(/[a-z0-9]$/.test(word)?'($|[^a-z0-9])':'')).test(text)
 };
 // Saves replace card objects. Cached text stays valid until the next edit.
 const index=new WeakMap();
 function searchable(card,src){
  if(!index.has(card)){
   const refs=card.refs.map(r=>src.get(r.id)).filter(Boolean);
   const fields=[[card.title,13],[card.problem,9],...[...card.terms,...card.scenes].map(t=>[t,10]),[card.topic,6],
    ...refs.flatMap(s=>[[s.title,5],[s.author,5]]),[card.steps,3],[card.memo,4],[card.example,2]];
   index.set(card,fields.map(([v,w])=>[norm(v?.replace(/https?:\/\/\S+/g,'')),w]))
  }
  return index.get(card)
 }
 function rank(db,query,cards=db.cards.filter(c=>!c.archived)){
  const q=norm(query),words=[...new Set(q.split(' ').filter(w=>w.length>1&&!/^(a|an|is|it|we|my|in|and|at|the|want|to|of|for|you|am|can|on|how|with|do|are|me|will|or|this|that|what)$/.test(w)))];
  const src=new Map(db.sources.map(s=>[s.id,s]));
  const hits=[];
  for(const card of cards){
   if(!query.trim()){hits.push({card,score:0,match:''});continue}
   if(!q)continue;
   const found=new Map();
   let direct=false;
   const add=(term,points)=>{if(points>(found.get(term)||0))found.set(term,points)};
   for(const [t,weight] of searchable(card,src)){
    if(!t)continue;
    if(t.length>1&&contains(q,t))add(t,weight+Math.min(8,t.length));
    if(contains(t,q)){
     add(q,weight+8);
     if(weight>=5)direct=true
    }
    for(const word of words)if(contains(t,word))add(word,weight+2);
   }
   const matches=[...found].sort((a,b)=>b[1]-a[1]);
   if(matches.length)hits.push({card,direct,match:matches[0][0],score:matches.slice(0,3).reduce((sum,m)=>sum+m[1],0)})
  }
  // Keep exact codes and named frameworks separate from secondary references.
  const results=/^[a-z0-9 ]+$/.test(q)&&hits.some(h=>h.direct)?hits.filter(h=>h.direct):hits;
  return results.sort((a,b)=>b.score-a.score||Number(b.card.rating==='有效')-Number(a.card.rating==='有效'))
 }
 function stamp(days,today){
  const last=days.at(-1),done=last===today;
  const diff=d=>(Date.parse(today)-Date.parse(d))/86400000;
  return {done,last,elapsed:last?diff(last):null,interval:done&&days.length>1?diff(days.at(-2)):null}
 }
 function mark(days,today,undo){
  const next=new Set(days);
  if(undo)next.delete(today);else next.add(today);
  return [...next].sort()
 }
 function practice(c,day,undo){
  if(undo){
   if(c.uses.at(-1)!==day)return;
   c.uses.pop();
   if(!c.uses.length){c.rating='';if(c.stage==='已实践')c.stage='待实践'}
  }else{
   c.uses.push(day);
   if(c.stage!=='长期保留')c.stage='已实践'
  }
 }
 function sourceLink(s){
  if(s.id.startsWith('gh:')){
   const repo=/^https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,99})$/.exec(s.url);
   return !!repo&&s.id==='gh:'+repo[1].toLowerCase()
  }
  return /^https:\/\/(?:xhslink\.com\/o\/[a-zA-Z0-9]+|www\.xiaohongshu\.com\/explore\/[a-f0-9]{24}|www\.bilibili\.com\/video\/BV[A-Za-z0-9]{10}|b23\.tv\/[a-zA-Z0-9]+)$/.test(s.url);
 }
 return {plain,rank,stamp,mark,practice,sourceLink}
})();
if(typeof module==='object')module.exports=Knowledge;

const kbText=v=>esc(Knowledge.plain(v));
const kbState=()=>state.knowledge||{sources:[],cards:[],organized:[]};
const kbFilter={q:'',scene:'',topic:'',mode:'all',project:null,limit:18};
const kbFind=id=>kbState().cards.find(c=>c.id===id);
const kbUnique=ls=>[...new Set(ls)];
function kbDate(){
 const stamp=Knowledge.stamp(kbState().organized,dayHK());
 const {done,last,elapsed,interval}=stamp;
 const note=elapsed===null?'还没有整理记录':elapsed<0?'请核对设备日期':'距上次整理 '+elapsed+' 天';
 return `<div class="kb-date" data-day="${dayHK()}" aria-live="polite">
  <div class="grow"><strong>${ic('plan',17)} ${note}</strong>
   <small>${done?(interval===null?'首次记录':('与前一次相隔 '+interval+' 天')):last?'上次记录于 '+esc(last):'整理完再点一下'}</small></div>
  ${done?`<span class="kb-done">${ic('check',17)} 今天已整理</span>${b('撤销','kbUndoDate',last,'lite sm')}`:b('今天已整理','kbDate',dayHK(),'primary','check')}
 </div>`
}
function kbLink(s,at=''){
 if(!s)return '';
 const safe=Knowledge.sourceLink(s);
 return `<div class="kb-ref"><small>${kbText(s.author)}${s.duration?' · '+kbText(s.duration):''}${at?'　/　从 '+esc(at)+' 看起':''}</small>
 ${safe?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${kbText(s.title)} ${ic('right',15)}</a>`:kbText(s.title)}</div>`
}
function kbStep(line){
 const link=line.match(/ \[([^\]\n]{1,40})\]\((https:\/\/[a-z0-9.-]+\.edu\.hk\/[a-zA-Z0-9%._/-]+)\)$/);
 if(!link)return kbText(line);
 return kbText(line.slice(0,link.index))+` <a href="${esc(link[2])}" target="_blank" rel="noopener noreferrer">${kbText(link[1])} ${ic('right',14)}</a>`
}
function kbStatus(c){
 return badge(c.archived?'已归档':c.stage,c.archived||c.stage==='待实践'?'grey':'')+(c.rating?badge(c.rating==='有效'?'已验证有效':c.rating,c.rating==='有效'?'':'amber'):'')
}
function kbDetail(id){
 const c=kbFind(id);
 if(!c)return;
 const sources=kbState().sources;
 modal(Knowledge.plain(c.title),`<div class="kb-detail">
 <div class="flex">${kbStatus(c)}<small>${kbText(c.topic)}</small></div>
 <p>${kbText(c.problem)}</p>
 <h3>要点与做法</h3><ol>${c.steps.split('\n').filter(Boolean).map(s=>`<li>${kbStep(s)}</li>`).join('')}</ol>
 ${c.example?`<div class="kb-example"><strong>应用示例</strong><p>${kbText(c.example)}</p></div>`:''}
 <div class="flex">${c.scenes.map(s=>b(Knowledge.plain(s),'kbScene',s,'sm')).join('')}</div>
 <h3>原帖出处</h3>${c.refs.map(r=>kbLink(sources.find(s=>s.id===r.id),r.at)).join('')}
 <h3>我的实践</h3><p>${c.uses.length?'已用 '+c.uses.length+' 次　·　上次 '+esc(c.uses.at(-1)):'还没有实践记录'}</p>
 ${c.memo?'<p class="pre">'+kbText(c.memo)+'</p>':''}
 <div class="flex">${!c.archived?b('记一次实践','kbUse',id,'primary','check'):''}${c.uses.at(-1)===dayHK()?b('撤销本次实践','kbUndoUse',id,'sm lite'):''}
 ${b('评价与编辑','kbEdit',id,'','edit')}${b(c.archived?'恢复':'归档','kbArchive',id,'lite')}</div></div>`)
}
function kbEdit(id){
 const c=kbFind(id);
 const stages=c.uses.length?['已实践','长期保留']:['待整理','待实践','长期保留'];
 const rating=c.uses.length?select('实践效果','rating',[['','还没评价'],'有效','一般','不适合我'],c.rating):'<small>记一次实践后可评价效果。</small>';
 modal('评价与编辑',select('进度','stage',stages,c.stage)+rating+area('我的体会','memo',c.memo,'maxlength="1000"')+
 field('卡片标题','title',c.title,'text','required maxlength="120"')+field('主题','topic',c.topic,'text','required maxlength="80"')+
 field('使用场景，用逗号分隔','scenes',c.scenes.join('，'))+field('搜索别名，用逗号分隔','terms',c.terms.join('，'))+
 area('遇到什么问题','problem',c.problem,'required')+area('具体做法，每行一步','steps',c.steps,'required')+area('应用示例','example',c.example),async vals=>{
  for(const k of Object.keys(vals))vals[k]=Knowledge.plain(vals[k]);
  for(const k of ['title','topic','problem','steps'])if(!vals[k])err('请填写卡片标题、主题、问题和做法。');
  for(const k of ['scenes','terms'])vals[k]=kbUnique(vals[k].split(/[,，、\n]/).map(v=>v.trim()).filter(Boolean));
  await commit(d=>Object.assign(d.knowledge.cards.find(r=>r.id===id),vals),'');
  return true
 })
}
function kbCard(c,match){
 return `<article class="kb-card"><div class="kb-line"><small>${kbText(c.topic)}</small><div class="flex">${kbStatus(c)}</div></div>
 <button class="kb-open" data-do="kbDetail" data-v="${esc(c.id)}"><strong>${kbText(c.title)}</strong><span>${kbText(c.problem)}</span></button>
 <div class="kb-line kb-foot"><small>${match?'匹配「'+kbText(match)+'」':c.uses.length?'用过 '+c.uses.length+' 次 · '+esc(c.uses.at(-1)):kbText(c.scenes.slice(0,2).join(' · '))}</small>
 ${b('查看','kbDetail',c.id,'sm lite','right')}</div></article>`
}
function kbSelect(id,label,items,val){
 return `<select id="${id}" aria-label="${label}"><option value="">${label}</option>${kbUnique(items).map(v=>`<option value="${esc(v)}" ${val===v?'selected':''}>${kbText(v)}</option>`).join('')}</select>`
}
function knowledgeView(){
 const db=kbState(),f=kbFilter,all=db.cards;
 const showSources=f.mode==='sources';
 const stages={all:'全部卡片',sources:'原帖存档',waiting:'待实践',useful:'已验证有效',used:'已实践',keep:'长期保留',todo:'待整理',archive:'已归档'};
 const selected=all.filter(c=>{
  if(!showSources&&(f.mode==='archive')!==c.archived)return false;
  if(f.scene&&!c.scenes.includes(f.scene)||f.topic&&f.topic!==c.topic)return false;
  if(f.mode==='useful')return c.rating==='有效'&&c.uses.length;
  if(f.mode==='used')return c.uses.length;
  return ['all','archive','sources'].includes(f.mode)||stages[f.mode]===c.stage
 });
 const active=f.project?Knowledge.rank(db,f.project.name+' '+f.project.task,selected):null;
 const found=f.q.trim()?Knowledge.rank(db,f.q,active?active.map(h=>h.card):selected):active||Knowledge.rank(db,'',selected);
 const bySource=new Map();
 if(showSources)for(const {card} of found)for(const ref of card.refs){
  if(!bySource.has(ref.id))bySource.set(ref.id,[]);
  bySource.get(ref.id).push(card)
 }
 const sources=db.sources.filter(s=>bySource.has(s.id)||(!f.q.trim()&&!f.topic&&!f.scene&&!active));
 const total=showSources?sources.length:found.length;
 const rows=showSources?sources.slice(0,f.limit).map(s=>`<article class="kb-card">${kbLink(s)}<div class="kb-links">${(bySource.get(s.id)||[]).map(c=>b(Knowledge.plain(c.title)+(c.archived?' · 已归档':''),'kbDetail',c.id,'sm lite','right')).join('')}</div></article>`).join(''):
  found.slice(0,f.limit).map(h=>kbCard(h.card,h.match)).join('');
 const available=all.filter(c=>!c.archived);
 const leading=new Map();
 for(const c of available)if(!leading.has(c.topic)&&c.scenes.length)leading.set(c.topic,c.scenes[0]);
 const examples=kbUnique([...leading.values(),...available.flatMap(c=>c.scenes)]).slice(0,5);
 return `<div class="kb">
 <section class="kb-top"><div class="kb-line"><div class="kb-count"><b>${all.filter(c=>!c.archived).length}</b> 张卡片　/　${db.sources.length} 篇原帖</div>${kbDate()}</div>
 <div class="kb-search">${ic('search',21)}<input type="text" id="kb-query" maxlength="240" aria-label="搜索知识库" placeholder="说说你遇到的问题，或搜方法、作者" value="${esc(f.q)}" enterkeyhint="search" autocomplete="off">${f.q?`<button class="icon" data-do="kbClear" aria-label="清空搜索">${ic('close')}</button>`:''}</div>
 <div class="kb-quick">${examples.map(s=>b(Knowledge.plain(s),'kbScene',s,s===f.scene?'sm chosen':'sm')).join('')}</div>
 </section>
 <div class="kb-modes">${Object.entries(stages).map(([m,lab])=>`<button type="button" aria-pressed="${f.mode===m}" data-do="kbMode" data-v="${m}">${lab}</button>`).join('')}</div>
 <div class="kb-tools">${kbSelect('kb-topic','全部主题',all.map(c=>c.topic),f.topic)}${kbSelect('kb-scene','全部场景',all.flatMap(c=>c.scenes),f.scene)}
 ${b('项目相关','kbProjects','',f.project?'chosen':'','project')}<small class="grow" role="status">${total} ${showSources?'篇原帖':'张卡片'}</small>${b('重置','kbReset','','lite sm','reload')}</div>
 ${f.project?`<div class="kb-context">按项目名称和进度匹配　${kbText(f.project.name)} ${b('取消项目','kbNoProject','','sm lite','close')}</div>`:''}
 <section class="kb-grid">${rows||empty(all.length?'没有匹配的内容。可以换个说法，或重置筛选。':'在聊天里发来想留下的帖子，整理好的卡片会显示在这里。')}</section>
 ${total>f.limit?b('再看一些','kbMore'):''}</div>`
}
async function kbProjects(){
 let items;
 if(typeof requestCloud==='function'){
  const p=await requestCloud(device,'get',{section:'projects'});
  if(p.v){
   const d=JSON.parse(td.decode(await decrypt(device,'projects',p.cipher)));
   items=d.source.projects.map(r=>({name:r.name,task:d.state.progress[r.id]||''}))
  }
 }else items=await call('/kb-projects');
 if(page!=='knowledge'||dialog.open)return;
 if(!items?.length){notify('还没有同步项目，可以直接搜索任务。');return}
 modal('选择当前项目','<p class="dim">按项目名和已同步的进度查找。可以再输入具体困难缩小范围。</p><div class="kb-links pad">'+items.map((p,i)=>b(Knowledge.plain(p.name),'kbChoose',String(i),'lite','project')).join('')+'</div>');
 dialog.querySelectorAll('[data-do="kbChoose"]').forEach((el,i)=>el.onclick=()=>{
  dialog.close();kbReset();kbFilter.project=items[i];draw()
 })
}
function kbReset(){Object.assign(kbFilter,{q:'',mode:'all',scene:'',topic:'',project:null,limit:18})}
async function kbMark(day,undo){
 const today=dayHK();
 if(day!==today){draw();notify('日期已变化，请重新确认。');return}
 if(kbState().organized.includes(day)!==undo||writing)return;
 await commit(d=>{
  d.knowledge??={cards:[],sources:[],organized:[]};
  d.knowledge.organized=Knowledge.mark(d.knowledge.organized,day,undo)
 },undo?'已撤销今天的整理记录':'已记录今天的整理')
}
async function kbPractice(id,undo){
 if(writing)return;
 await commit(d=>Knowledge.practice(d.knowledge.cards.find(c=>c.id===id),dayHK(),undo),'');
 kbDetail(id)
}
const knowledgeOps={
 kbDetail,kbEdit,kbProjects,
 kbMore:()=>{kbFilter.limit+=18;draw()},
 kbReset:()=>{kbReset();draw()},
 kbClear:()=>{kbFilter.q='';kbFilter.limit=18;draw();$('#kb-query').focus()},
 kbNoProject:()=>{kbFilter.project=null;draw()},
 kbScene:s=>{if(dialog.open)dialog.close();const before=kbFilter.scene;kbReset();kbFilter.scene=s===before?'':s;draw();window.scrollTo(0,0)},
 kbMode:m=>{kbFilter.mode=m;kbFilter.limit=18;draw()},
 kbDate:day=>kbMark(day,false),kbUndoDate:day=>kbMark(day,true),
 kbUse:id=>kbPractice(id,false),kbUndoUse:id=>kbPractice(id,true),
 kbArchive:async id=>{await commit(d=>{const c=d.knowledge.cards.find(r=>r.id===id);c.archived=!c.archived},'');dialog.close()}
};
if(typeof document!=='undefined'){
 const onSearch=e=>{
  if(e.target.id!=='kb-query'||e.isComposing)return;
  kbFilter.q=e.target.value;kbFilter.limit=18;draw()
 };
 document.addEventListener('input',onSearch);
 document.addEventListener('compositionend',onSearch);
 document.addEventListener('change',e=>{
  if(!['kb-topic','kb-scene'].includes(e.target.id))return;
  kbFilter[e.target.id.slice(3)]=e.target.value;kbFilter.limit=18;draw()
 });
 function refreshDate(){
  const slot=$('.kb-date');
  if(slot&&slot.dataset.day!==dayHK())slot.outerHTML=kbDate()
 }
 document.addEventListener('visibilitychange',refreshDate);
 setInterval(refreshDate,30000)
}
