'use strict';
const points={'A+':4.3,'A':4,'A-':3.7,'B+':3.3,'B':3,'B-':2.7,'C+':2.3,'C':2,'C-':1.7,'D+':1.3,'D':1,'F':0,'S':0};
const gradeCats={'专业必修':84,'临床实习':35,'通识 GUR':27,'自由选修':6};
function calculate(rows,projected=false) {
 const selected=new Map();
 for(const r of rows.filter(r=>r.kind==='实绩'))selected.set(r.code.trim().toUpperCase(),r);
 if(projected)for(const r of rows.filter(r=>r.kind==='预期'))selected.set(r.code.trim().toUpperCase(),r);
 let weight=0,sum=0,earned=0;const groups=Object.fromEntries(Object.keys(gradeCats).map(x=>[x,0]));
 for(const r of selected.values()){
  const c=Number(r.credits),pt=points[r.grade];if(!c||c<0||!Number.isFinite(c))continue;
  if(Number.isFinite(pt)){weight+=c;sum+=pt*c}
  if(pt>0||r.grade==='通过（不计分）'||r.grade==='已转学分（不计分）'){earned+=c;groups[r.cat]+=c}
 }
 return {score:weight?(sum/weight).toFixed(2):'—',earned,weight,groups}
}
const minuteLabel=n=>n>59?Math.floor(n/60)+' 小时'+(n%60?' '+n%60+' 分':''):n+' 分钟';
function schedule(tasks,limit) {
 const total=tasks.reduce((s,t)=>s+(t.skip?0:t.mins),0),done=tasks.reduce((s,t)=>s+(t.done&&!t.skip?t.mins:0),0);
 return {total,done,free:limit-total}
}
function epoch(today,time=''){return Date.parse(today+'T'+(time?time.split('–')[0].padStart(5,'0'):'23:59')+':00+08:00')}
function upcoming(rows,now){return rows.filter(r=>r.date&&epoch(r.date,r.time)>=now&&!['自报已交','记录已完成','已确认完成','有回执'].includes(r.status)).sort((a,b)=>epoch(a.date,a.time)-epoch(b.date,b.time))}
if(typeof module==='object')module.exports={calculate,schedule,epoch,upcoming};
'use strict';
const groups=['AI 与协作','编程与设计','语言学习','护理与学习','餐厅与食谱','旅行','游戏','生活','待整理'];
const words=[/多\s*(?:agent|智能体)|\bAI\b|人工智能|大模型|Codex|Claude|Gemini|Antigravity|ChatGPT|DeepSeek|提示词|agent|智能体|机器学习|MCP|酒馆/i,/前端|编程|开发|GitHub|UI设计|程序员|代码|网页|设计|Figma|Python|JavaScript|TypeScript/i,/雅思|IELTS|英语|口语|背词|英文|外语/i,/护理|护理学|大学|解剖|生理|nurs|PolyU|理大|学分|学习|溫習|论文|药理|复习|考试|留学|护士/i,/餐厅|食譜|餐廳|咖啡|料理|美食|食谱|甜品|烘焙|好吃|小吃|火锅|探店/i,/旅行|旅遊|旅游|酒店|出行|机票|旅拍|签证|自驾|景点/i,/游戏|遊戲|mod\b|steam|手游|电竞/i,/收纳|生活|化妆|护肤|穿搭|健身|家具|运动|髮型/];
function suggest(t){const i=words.findIndex(r=>r.test(t));return groups[i<0?groups.length-1:i]}
function csvRows(text,sep=','){
 const out=[];let row=[],v='',quote=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quote&&text[i+1]==='"'){v+='"';i++}else if(quote||v==='')quote=!quote;else v+=c}
  else if(!quote&&(c===sep||c==='\n'||c==='\r')){
   row.push(v);v='';
   if(c!==sep){if(row.some(v=>v.trim()))out.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}
  }else v+=c
 }
 if(quote)throw Error('CSV 的引号未闭合。')
 row.push(v);if(row.some(v=>v.trim()))out.push(row);return out
}
const cols={title:['标题','名称','视频标题','笔记标题','原帖标题','视频名称','title','name','display_title','displayTitle','note_title'],
author:['作者','UP主','up主','up','博主','作者名称','作者昵称','author','uploader','nickname','authorName','uname'],
url:['链接','笔记链接','视频链接','原链接','原帖链接','地址','URL','url','href','link','note_url','视频地址','share_url','short_link_v2','原帖'],
folder:['专辑','来源列表','原收藏夹','收藏夹','分组','收藏夹名称','folder','folder_name','收藏专辑'],category:['分类','category'],site:['来源','平台','platform','site'],
memo:['备注','memo','我的备注'],flag:['置顶','标记','flag'],date:['收藏时间','date','fav_time','collected_at'],bv:['BV号','BV','bvid','bv_id','BVID'],noteid:['笔记ID','noteId','note_id']};
function arrayOf(obj){
 if(Array.isArray(obj))return obj;
 if(obj&&typeof obj==='object'){
  for(const key of ['items','medias','data','records','notes','list','entries','videos','收藏']){
   if(obj[key]&&typeof obj[key]==='object'){const a=arrayOf(obj[key]);if(a.length)return a}
  }
  if(Object.keys(obj).some(k=>[...cols.title,...cols.url,...cols.bv].includes(k)))return [obj]
 }
 return []
}
const hostB=h=>h==='b23.tv'||h==='bilibili.com'||h.endsWith('.bilibili.com');
const hostX=h=>['xiaohongshu.com','rednote.com','xhslink.com','xhslink.cn'].some(d=>h===d||h.endsWith('.'+d));
function normalize(raw,fallback='',folder=''){
 if(typeof raw==='string')raw=share(raw)
 if(!raw||typeof raw!=='object')return;
 const obj=raw.note_card?{...raw,...raw.note_card}:raw;
 const val=(key,def='')=>{
  for(const k of cols[key]){
   const a=obj[k];if(a!=null&&typeof a!=='object'&&String(a).trim())return String(a).trim()
  }
  return String(def||'').trim()
 }
 let bv=val('bv').match(/^BV[a-z0-9]{10}$/i)?.[0],note=val('noteid').match(/^[a-f0-9]{24}$/i)?.[0];
 let title=val('title'),author=val('author',obj.upper?.name||obj.owner?.name||obj.user?.nickname||obj.author?.name);
 let platform=val('site',fallback),url=val('url'),key='';
 if(url.startsWith('//'))url='https:'+url;
 if(url&&!/^https?:\/\//i.test(url))return;
 if(url){
  let parsed;try{parsed=new URL(url)}catch{return}
  const h=parsed.hostname.toLowerCase(),path=parsed.pathname;
  if(parsed.username||parsed.password||parsed.port||path.length>420)return;
  if(hostB(h)){
   platform='B 站';bv=path.match(/\/video\/(BV[a-z0-9]{10})(?:\/|$)/i)?.[1]||bv;
   if(!bv&&(h==='b23.tv'?path.length<2:!/^\/video\/av\d+\/?$/i.test(path)))return
  }else if(hostX(h)){
   platform='小红书';note=path.match(/\/(?:explore|discovery\/item|user\/profile\/[^/]+|search_result)\/([a-f0-9]{24})(?:\/|$)/i)?.[1]||note;
   if(!note&&(!h.includes('xhslink.')||path.length<2))return
  }else return;
  url='https://'+h+path.replace(/\/$/,'');
 }
 if(bv)bv='BV'+bv.slice(2);
 if(bv&&!note){platform='B 站';url='https://www.bilibili.com/video/'+bv;key='b:'+bv}
 else if(note&&!bv){platform='小红书';url='https://www.xiaohongshu.com/explore/'+note.toLowerCase();key='x:'+note.toLowerCase()}
 else if(note&&bv)return;
 if(/bilibili|b\s*站|哔哩/i.test(platform))platform='B 站';
 if(/rednote|小红书|小紅書|xhs/i.test(platform))platform='小红书';
 if(!['B 站','小红书'].includes(platform)||!title&&!url)return;
 title=title.slice(0,480);author=author.slice(0,140);
 if(!key)key=url||JSON.stringify([platform,title,author]);
 const category=val('category');
 const date=val('date');let folderName=val('folder',folder);
 if(Array.isArray(obj.folders))folderName=obj.folders.join('、');
 return {key,site:platform,title,author,url,bv:bv||'',
  folders:folderName.split('、').map(t=>t.trim().slice(0,100)).filter(Boolean).slice(0,30),
  date:/^\d{10}$/.test(date)?new Date((Number(date)+28800)*1000).toISOString().slice(0,10):date.slice(0,40),
  category:(category||suggest(title)).slice(0,40),memo:val('memo').slice(0,1600),flag:/^(true|是|1|置顶)$/i.test(val('flag')),manual:obj.manual===true||!!category&&obj.manual!==false}
}
function share(line){
 const m=line.match(/https?:\/\/[^\s<>，。；）】"'、]+/i),bv=line.match(/\bBV[a-z0-9]{10}\b/i)?.[0];
 if(!m&&!bv)return null;
 return {title:line.replace(m?.[0]||'','').replace(bv||'','').replace(/^[\s【]+|[\s】]+$/g,'').trim(),url:m?.[0]||'',bv_id:bv||''}
}
function rows(input,htmlRead){
 const str=input.replace(/^\uFEFF/,'').trim();if(!str)return [];
 if(str.startsWith('<')&&typeof htmlRead==='function')return htmlRead(str);
 if(str.startsWith('[')||str.startsWith('{')){
  try{return arrayOf(JSON.parse(str))}catch{if(!str.includes('https://'))throw Error('JSON 无法识别，请检查文件。')}
 }
 const head=str.split(/\r?\n/,1)[0];
 const sep=head.includes('\t')?'\t':head.includes(';')&&!head.includes(',')?';':',';
 if(head.includes(sep)){
  const table=csvRows(str,sep),headers=table[0].map(h=>h.trim());
  if(headers.some(h=>[...cols.title,...cols.url,...cols.bv,...cols.noteid].includes(h)))
   return table.slice(1).map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]||''])));
 }
 return str.split(/\r?\n/).filter(l=>l.trim()).flatMap(line=>{
  const links=[...line.matchAll(/\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>，。；）】"'、)]+)/gi)];
  if(links.length>1||links[0]?.[2])return links.map(m=>({title:m[1]||'',url:m[2]||m[3]}));
  const ids=line.match(/\bBV[a-z0-9]{10}\b/ig);
  return !links.length&&ids?.length>1?ids.map(bvid=>({bvid})):[share(line)]
 })
}
function combine(old,incoming){
 const map=new Map(old.map(v=>[v.key,v]));let add=0,repeat=0,bad=0,updated=0;
 for(const row of incoming){
  if(!row){bad++;continue}
  const a=map.get(row.key);
  if(!a){map.set(row.key,row);add++;continue}
  repeat++;const n={...a,folders:[...new Set([...a.folders,...row.folders])]};
  for(const k of ['title','author','date','memo','url'])if(!n[k])n[k]=row[k];
  if(!n.manual&&!a.title&&n.title)n.category=suggest(n.title);
  if(JSON.stringify(n)!==JSON.stringify(a))updated++;
  map.set(row.key,n)
 }
 return {items:[...map.values()],add,repeat,bad,updated}
}
function asCsv(items){
 const encode=v=>{let t=String(v??'');if(/^\s*[=@+\-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'};
 return '\uFEFF平台,标题,作者,原收藏夹,BV号,链接,收藏时间,分类,备注,置顶\r\n'+items.map(r=>[r.site,r.title,r.author,r.folders.join('、'),r.bv,r.url,r.date,r.category,r.memo,r.flag?'是':'否'].map(encode).join(',')).join('\r\n')
}
if(typeof module==='object')module.exports={normalize,arrayOf,rows,combine,asCsv,csvRows,suggest};

// Keep the current chapter open across writes and incoming sync updates.
const expandedChapters=new Set();
if(typeof document!=='undefined')document.addEventListener('toggle',e=>{
 const el=e.target;
 if(!el.isConnected||!el.matches('details[data-chapter]'))return;
 const k=el.dataset.chapter;
 if(el.open)expandedChapters.add(k);else expandedChapters.delete(k)
},true);
function chapter(k,name,meta,body){
 return `<details data-chapter="${esc(k)}" ${expandedChapters.has(k)?'open':''}><summary><span class="grow">${esc(name)}</span><small>${esc(meta)}</small></summary>${body}</details>`
}
function guideStatus(grades,course,cat){
 const row=grades.find(g=>g.kind==='实绩'&&g.code.trim().toUpperCase()===course[0]);
 if(!row)return '未录入';
 if(row.cat!==cat||row.credits!==course[2])return '待核对';
 return calculate([row]).earned>0?'已记学分':'未记学分'
}
if(typeof module==='object')module.exports.guideStatus=guideStatus;
function guideHours(k){
 modal('登记时数',field(k+' · 已核实的小时数','hours',state.hours[k]??'','number','min="0" step="0.01" max="10000"')+'<small>填写累计时数。留空代表尚未核实。</small>',v=>{
  const h=Number(v.hours);
  if(!Number.isFinite(h)||h<0||h>10000)err('请输入 0 到 10000 之间的时数。');
  return commit(s=>{if(v.hours==='')delete s.hours[k];else s.hours[k]=h})
 })
}
function gradView(localCard=''){
 const local=!!localCard;
 const g=source.guide;
 if(!g?.version)return panel('毕业要求','<p>暂时没有可用的毕业清单。请在电脑打开更新后的学业手册并同步一次。</p>');
 const grades=state.grades,actual=calculate(grades),recorded=grades.some(x=>x.kind==='实绩');
 const summary=Object.entries(gradeCats).map(([k,max])=>{
  const codes=grades.filter(r=>r.kind==='实绩'&&r.cat===k).map(r=>r.code+' '+r.grade).join(' · ');
  return `<div class="gap"><div class="flex"><strong class="grow">${esc(k)}</strong>${codes?num(actual.groups[k]):'—'} / ${max} ${codes?badge('还差 '+num(Math.max(0,max-actual.groups[k]))):''}</div>${bar(actual.groups[k],max)}<small>${esc(codes||'未录入实绩')}</small></div>`
 }).join('');
 const hours=g.hours.map(([name,max,due,text,ref])=>{
  const h=state.hours[name];
  return `<div class="milestone"><div class="flex"><strong class="grow">${esc(name)}</strong>${b('登记','hours',name,'sm')}</div><b>${esc(due)}</b><p>${esc(text)}</p><small>${h==null?'待确认':num(h)} / ${num(max)} 小时　·　${esc(ref)}</small>${bar(h||0,max)}</div>`
 }).join('');
 const courseList=(arr,cat)=>arr.map(row=>{
  const [code,name,c,y,h]=row,st=guideStatus(grades,row,cat);
  return `<div class="row"><div class="grow"><strong>${esc(code)} · ${esc(name)}</strong><small>${esc(y)}　${num(c)} 学分${h?' · '+num(h)+' 小时':''}</small></div>${badge(st,st==='已记学分'?'':st==='待核对'?'amber':'grey')}</div>`
 }).join('');
 const years=[...new Set(g.core.map(t=>t[3]))].map(y=>{
  const arr=g.core.filter(t=>t[3]===y);
  return chapter(y,y+' · 专业必修',arr.length+' 门 · '+arr.reduce((n,a)=>n+a[2],0)+' 学分',courseList(arr,'专业必修'))
 }).join('');
 const topics=g.sections.map(([label,ref,rows],i)=>{
  const marks=rows.filter(([id])=>id),done=marks.filter(([id])=>state.requirements[id]===true);
  const items=rows.map(([id,title,note])=>{
   const on=state.requirements[id]===true;
   return `<div class="row rule">${id?`<button type="button" class="tick ${on?'yes':''}" data-do="req" data-v="${esc(id)}" aria-pressed="${on}" aria-label="${esc(title)}">${on?ic('check',15):''}</button>`:'<span class="bullet">·</span>'}<div class="grow"><strong>${esc(title)}</strong><p>${esc(note)}</p></div></div>`
  }).join('');
  return chapter('rule'+i,label,done.length+' / '+marks.length+' 自查',`<small>${esc(ref)}</small>`+items)
 }).join('');
 const links=g.links.filter(([,url])=>/^https:\/\/[a-z0-9.-]+\.edu\.hk\//i.test(url)).map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noreferrer noopener">${esc(label)} ↗</a>`).join('');
 return `<div class="hero"><div><div class="eyebrow always">${esc(g.title)}</div><h2>${recorded?num(actual.earned):'—'} / 152 学分</h2><p>${esc(g.scope)}</p>${b('录入成绩',local?'addGrade':'grade','','primary','plus')}</div>${svgPlant}</div>
 <div class="cols"><div class="stack">
 ${panel('时数与期限',hours,local?b('实习记录','card',localCard,'sm'):'','guide')}
 ${panel('逐项核对','<small>点圆圈记录个人确认。不会更改成绩或向学校提交。</small>'+topics,'','guide')}
 </div><div class="stack">
 ${panel('学分分布',summary+'<p class="hint">只计算通过的实绩及认可的转学分。留空表示暂无记录，合计不代表已符合毕业资格。</p>',b('看成绩','nav','gpa','sm'))}
 ${panel('课程与临床实习','<small>2025 手册 · 24、26–27、31 页。按科目代码、学分及类别对照实绩。跨年课程只列一次，排班以学院通知为准。</small>'+years+chapter('clinical','临床 WIE',g.clinical.length+' 门 · 35 学分',courseList(g.clinical,'临床实习')),'','guide')}
 </div></div>
 ${panel('查阅依据',`<div class="flex refs">${links}</div><small>核对日期　${esc(g.version)}　·　标注页码按 PDF 顺序。个人达标情况以学校记录为准。</small>`,local?b('2025 毕业手册','manual','','sm'):'')}`
}
