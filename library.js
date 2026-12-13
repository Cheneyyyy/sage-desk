'use strict';
let q='',site='all',cat='',folder='',offset=0,pins=false,prepared=null,sel=new Set();
const per=40;
const opts=()=>[...new Set([...groups,...state.items.map(r=>r.category)])];
const byKey=id=>state.items.find(r=>r.key===id);
function htmlRead(s) {
 // Template contents remain inert. Never insert imported markup in the live document.
 const t=document.createElement('template');t.innerHTML=s;const root=t.content,records=[];
 for(const a of $$('a[href]',root)){
  let url=a.getAttribute('href').trim();
  if(/^\/(?:explore|discovery\/item|search_result)\//.test(url))url='https://www.xiaohongshu.com'+url;
  if(/^\/video\//.test(url))url='https://www.bilibili.com'+url;
  const card=a.closest('.note-item,.bili-video-card,.small-item,.video-item,.fav-video,article,li,section')||a;
  const title=a.getAttribute('title')||$('.title,.bili-video-card__info--tit,.video-title,.bili-cover-card__title',card)?.textContent||a.textContent.trim()||$('img[alt]',a)?.getAttribute('alt')||'';
  const author=$('.author-name,.author-wrapper .name,.up-name,.bili-video-card__info--author,.bili-video-card__info--owner,.bili-video-card__info--author span',card)?.textContent||'';
  if(/b23\.tv\/|\/video\/|\/explore\/|\/discovery\/item\/|xhslink\.|\/search_result\//i.test(url))records.push({url,title,author})
 }
 return records
}
// Only handle a paste that the user initiated in this one input.
document.addEventListener('paste',e=>{
 const box=e.target;if(box.id!=='paste'||!e.clipboardData)return;
 const html=e.clipboardData.getData('text/html');
 if(!html||!/<a\s/i.test(html)||/<table\b/i.test(html))return;
 const list=combine([],htmlRead(html).map(r=>normalize(r))).items;
 if(!list.length)return;
 const existing=box.value.slice(0,box.selectionStart)+box.value.slice(box.selectionEnd);
 if(existing.trim())return;
 e.preventDefault();
 box.value=JSON.stringify(list.map(({title,author,url})=>({title,author,url})),null,2);
 box.dispatchEvent(new Event('input',{bubbles:true}));
 notify('已从粘贴内容识别 '+list.length+' 条链接，请预览后再保存。')
});
function subset(){
 return state.items.filter(v=>(site==='all'||v.site===site)&&(!cat||v.category===cat)&&(!pins||v.flag)&&(!folder||v.folders.includes(folder))&&
 [v.title,v.author,v.memo,v.bv,v.url,...v.folders,v.category].join(' ').toLowerCase().includes(q.toLowerCase())).sort((a,b)=>Number(b.flag)-Number(a.flag))
}
function queryMenu(key,values,chosen,name){
 return `<select aria-label="${name}" id="${key}"><option value="">${name}</option>${values.map(s=>`<option ${s===chosen?'selected':''} value="${esc(s)}">${kbText(s)}</option>`).join('')}</select>`
}
function library(){
 if(!state.items.length&&state.candidates?.length)return panel('还没有保留的笔记','<p class="dim">先在筛选清单勾选笔记，再点「确认保留」。</p><div class="pad">'+b('去筛选清单','nav','review','primary','list')+'</div>');
 if(!state.items.length)return `<div class="hero"><div><div class="eyebrow always">小红书　/　BILIBILI</div><h2>把收藏整理成可以查找的清单</h2><p>从已有文件或一组分享链接开始。不登录账号，也不会改动原收藏。</p>${b('选择本地清单','nav','import','primary','arrow')}</div>${svgPlant}</div>`+
 panel('适合导入的内容',`<div class="row">${ic('heart',23)}<div class="grow"><b>小红书笔记</b><p class="dim">标题、作者、笔记链接、专辑与收藏日期</p></div></div><div class="row">${ic('book',23)}<div class="grow"><b>B 站视频</b><p class="dim">视频标题、UP 主、BV 号、收藏夹与原链接</p></div></div><div class="row"><div class="grow">可以先用示例模板确认列名，模板只含表头。</div>${b('下载 CSV 模板','template','','','cut')}</div>`)
 const list=subset(),gs=[...new Set(state.items.flatMap(r=>r.folders))].sort(),count=state.items.length;
 if(offset>=list.length)offset=0;
 const visible=list.slice(offset,offset+per);
 return panel('全部收藏 · '+num(count),`<div class="actions">${filter('site',[['all','全部'],['小红书','小红书'],['B 站','B 站']],site)}${b('只看置顶','pins','',pins?'chosen':'','flag')}</div>
 <div class="actions pad"><input class="wide" id="collectSearch" aria-label="搜索收藏" placeholder="找标题、作者、BV 号或备注" value="${esc(q)}">${queryMenu('group',opts(),cat,'全部分类')}${queryMenu('folders',gs,folder,'全部收藏夹')}${b('重置筛选','clear','','lite')}</div>
 <div class="flex pad"><span class="grow dim">筛选后 ${num(list.length)} 条　·　已选 ${sel.size} 条</span>${b('选取本页','choose','','sm')}${sel.size?b('批量改分类','multi','','sm primary')+b('取消选择','deselect','','sm lite'):''}</div>
 <div>${visible.map(r=>`<div class="row"><button data-do="pick" class="pick ${sel.has(r.key)?'active':''}" aria-label="选取 ${esc(r.title||r.key)}" aria-pressed="${sel.has(r.key)}" data-v="${esc(r.key)}">${sel.has(r.key)?ic('check',14):''}</button><div class="grow"><div class="flex">${badge(r.site,'grey')}${badge(Knowledge.plain(r.category),r.category==='待整理'?'amber':'')} <small>${kbText(r.folders.join(' / '))}</small></div>
 <strong class="gap">${kbText(r.title||r.bv||'只有链接 · 待补标题')}</strong>
 <small>${kbText([r.author,r.bv,r.date].filter(Boolean).join('  ·  ')||'作者或日期未提供')}</small>${r.memo?`<p>${kbText(r.memo)}</p>`:''}</div>
 <div class="flex">${b(r.flag?'已置顶':'置顶','pin',r.key,r.flag?'sm chosen':'sm lite')}${b('整理','edit',r.key,'sm')}${r.url?`<a class="btn sm" target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">原帖 ${ic('right',15)}</a>`:''}</div></div>`).join('')||empty('没有找到匹配的收藏。')}</div>
 <div class="flex pad">${offset?b('上一页','previous','','sm'):''}<span class="grow dim">${list.length?offset+1:0} – ${Math.min(offset+per,list.length)} / ${list.length}</span>${offset+per<list.length?b('下一页','next','','sm'):''}</div>`,
 `<div class="actions">${b('导出筛选结果','csv','','sm','cut')}${b('备份全部','json','','sm','cut')}</div>`)
}
function inputView(){
 return panel('载入一批收藏',`<p class="info">可在收藏页选中一组视频或笔记，复制后粘贴到下方空白框。复制内容需带链接。也支持 CSV、TSV、JSON、HTML 或 TXT。请先核对预览，确认后才写入云端。</p>
 <div class="grid2">${select('缺少来源时','inputSite',[['','按链接判断'],['小红书','小红书'],['B 站','B 站']],'')}${field('缺少收藏夹时','bucket','','text','placeholder="可选，例如 视频教程"')}</div>
 <label class="pad">本地文件（可多选）<input id="file" type="file" accept=".html,.htm,.json,.txt,.csv,.tsv" multiple></label>
 <label class="pad">粘贴列表、表格、分享链接或 BV 号<textarea rows="6" id="paste" placeholder="每行一条，或粘贴带表头的表格"></textarea></label>
 <div class="flex pad">${b('预览这批内容','preview','','primary','search')}${b('下载空模板','template','','lite','cut')}</div><div id="result" aria-live="polite"></div>`)+
 panel('如何识别和保存',`<p>同一 BV 号或笔记 ID 只记一次，并合并来源收藏夹。没有链接时按平台、标题和作者比对。短链不联网展开，可能与完整链接重复。</p><p class="hint">已保存网页只能解析实际包含的可见条目。保留原帖地址的路径，过滤所有查询参数，部分小红书链接可能需要重新在平台查找。没有标题的链接不会自动补全。</p>
 <p class="hint">按标题关键词初分，可手动改分类。导入不会覆盖个人备注和已改分类。可导出 CSV 做分析，或用 JSON 备份再合并。确认后只同步整理好的清单，原始文件、视频不会上传。</p>`)
}
function historyView(){return panel('云端导入历史',state.history.map(h=>`<div class="row"><div class="grow"><strong>${esc(h.date)}</strong>新增 ${h.add}　重复 ${h.repeat}　补全 ${h.updated}　跳过 ${h.bad}</div></div>`).join('')||empty('还没有确认导入的数据。'),b('备份 JSON','json','','sm','cut'))}
async function preview(){
 const result=$('#result'),btn=$('[data-do=preview]');prepared=null;
 result.innerHTML='';btn.disabled=true;
 try{
 const sourceSite=$('[name=inputSite]').value,group=$('[name=bucket]').value;
 const inputs=[$('#paste').value],files=Array.from($('#file').files);
 if(files.reduce((n,f)=>n+f.size,0)>45000000)err('一次请选择不超过 45 MB 的文件。');
 for(const f of files){const buf=await f.arrayBuffer();let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{text=new TextDecoder('gb18030').decode(buf)}inputs.push(text)}
 const data=inputs.flatMap(t=>rows(t,htmlRead)).map(v=>normalize(v,sourceSite,group));
 const summary=combine(state.items,data);
 const previewItems=data.filter(Boolean);
 if(!previewItems.length)err('未找到可导入条目。请检查表头、来源或文件是否真正包含笔记链接。');
 if(!result.isConnected||$('#paste').value!==inputs[0]||$('#file').files.length!==files.length||files.some((f,i)=>f!==$('#file').files[i])||$('[name=inputSite]').value!==sourceSite||$('[name=bucket]').value!==group)return;
 prepared=summary;
 result.innerHTML=`<div class="pad info">新增 <b>${summary.add}</b> · 重复 ${summary.repeat} · 其中补全 ${summary.updated} · 跳过 ${summary.bad} · 合并后全库缺少标题 ${summary.items.filter(v=>!v.title).length}</div>
 <h3>预览前 5 条</h3>${previewItems.slice(0,5).map(r=>`<div class="row">${badge(r.site)}<span class="grow">${esc(r.title||r.bv||r.url)}</span>${badge(r.category)}</div>`).join('')}<div class="pad">${b('确认合并到云端','accept','','primary','check')}</div>`;
 result.scrollIntoView({block:'nearest'})
 }catch(e){result.innerHTML=`<p class="warn pad">${esc(e.message)}</p>`}finally{btn.disabled=false}
}
function resetFilters(){site='all';pins=false;offset=0;cat=folder=q='';sel.clear()}
function edit(id){
 const r=byKey(id);
 modal('编辑云端收藏',field('标题','title',r.title,'text','maxlength="480"')+field('作者 / UP 主','author',r.author,'text','maxlength="140"')+
 select('分类','category',opts(),r.category)+field('或新增分类','custom','','text','maxlength="40"')+
 area('我的备注','memo',r.memo,'maxlength="1600"')+`<p class="span dim">${esc(r.url||'无原链接')}</p>`,v=>commit(s=>{const t=s.items.find(t=>t.key===id);Object.assign(t,{title:v.title,author:v.author,category:v.custom.trim()||v.category,manual:true,memo:v.memo})}))
}
const ops={edit,preview,template:()=>download('收藏清单模板.csv',asCsv([]),'text/csv'),
 async accept(){
  if(!prepared||page!=='import')return;
  const {add,repeat,updated,bad,items}=prepared;
  await commit(s=>{s.items=items;s.history.unshift({date:dayHK(),add,repeat,updated,bad})},'云端已合并，新增 '+add+' 条');
  prepared=null;resetFilters();navigate('list')
 },
 pick:id=>{if(sel.has(id))sel.delete(id);else sel.add(id);draw()},
 choose:()=>{subset().slice(offset,offset+per).forEach(x=>sel.add(x.key));draw()},
 deselect:()=>{sel.clear();draw()},
 multi:()=>modal('修改选中的 '+sel.size+' 条',select('分类','cat',opts(),cat)+field('或新增分类','custom','','text','maxlength="40"'),async v=>{await commit(s=>{for(const item of s.items)if(sel.has(item.key)){item.manual=true;item.category=v.custom.trim()||v.cat}});sel.clear();draw()}),
 site:v=>{site=v;offset=0;draw()},pins:()=>{pins=!pins;offset=0;draw()},clear:()=>{resetFilters();draw()},
 pin:key=>commit(s=>{const r=s.items.find(r=>r.key===key);r.flag=!r.flag}),
 next:()=>{offset+=per;navigate('list')},previous:()=>{offset=Math.max(0,offset-per);navigate('list')},
 csv:()=>download('收藏筛选-'+dayHK()+'.csv',asCsv(subset()),'text/csv'),
 json:()=>download('收藏清单-'+dayHK()+'.json',JSON.stringify({items:state.items},null,2),'application/json')
};
document.addEventListener('input',e=>{
 if(page==='import'&&$('#result')){prepared=null;$('#result').innerHTML=''}
 if(e.target.id==='collectSearch'){q=e.target.value;offset=0;if(!e.isComposing)draw()}
});
document.addEventListener('change',e=>{
 if(e.target.id==='group')cat=e.target.value;else if(e.target.id==='folders')folder=e.target.value;else return;
 offset=0;draw();
});
if(new URLSearchParams(location.search).get('view')==='review')page='review';
start({name:'收藏整理',sub:'SAGE   /   LIBRARY',note:'按问题找方法<br>按场景回看原帖',nav:[['knowledge','知识库','book','Knowledge'],['review','筛选清单','list','Selection'],['list','我的收藏','heart','Library'],['import','批量导入','arrow','Import'],['history','导入记录','list','History']],
 defaults:{items:[],history:[]},views:{knowledge:knowledgeView,review:reviewView,list:library,import:inputView,history:historyView},ops:{...ops,...reviewOps,...knowledgeOps}});
