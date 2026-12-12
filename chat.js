'use strict';
(()=>{
const pc=typeof chatLocal==='function';
const names={group:'三方群聊',codex:'Codex',dsh:'DSH',anti:'Antigravity'};
const art={
 group:'<path d="M14 22c0-8 6-13 14-13s14 5 14 13-6 13-14 13h-3l-9 5 2-8q-4-4-4-10Z" fill="#f9fcf1"/><path d="M14 24c-6 0-10 4-10 10s5 10 11 10h4l6 3-1-6" fill="#cadecb"/><path d="M21 22h.5m6 0h.5m6 0h.5" stroke-width="4"/>',
 codex:'<path d="M24 42V24M24 33Q7 33 7 19q15-2 17 14Z" fill="#eff8df"/><path d="M24 26Q23 9 40 8q1 16-16 18Z" fill="#f9fff2"/><path d="m24 26 8-9M17 42h14"/>',
 dsh:'<path d="M39 21q3-9 7-10 0 9-4 13-6 16-22 14Q6 37 4 24q5-10 19-9 7 1 14 9-5-9-2-13 5 2 4 10Z" fill="#f4fcff"/><path d="M4 25q8 6 16 2m-7-5h.1" stroke-width="3"/><path d="M15 11q-1-4-5-4m8 3q1-6 5-6"/>',
 anti:'<ellipse cx="24" cy="25" rx="22" ry="8" transform="rotate(-33 24 25)"/><path d="M24 5C25 18 30 22 40 24 28 26 26 31 24 43 22 30 19 26 8 24 20 21 22 17 24 5Z" fill="#fff9e9"/><path d="M37 6v6m-3-3h6"/>'};
const face=k=>{k=Object.hasOwn(art,k)?k:'group';return `<span class="portrait ${k}" aria-hidden="true"><svg viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${art[k]}</svg></span>`};
const sensitive=/(?:[a-z]:[\\/](?!\/)|\\\\[^ ]|file:\/\/|sk-[\w-]{10,}|sb_secret_|bearer\s|eyJ[\w.-]{22,}|(?:password|api[_ -]?key|token|secret|cookie|密钥|密码|口令|验证码)\s*[=:：]|-----BEGIN [A-Z ]*PRIVATE\s+KEY|[?&](?:xsec_token|access_token|auth|key)=)/i;
const shortTime=at=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Hong_Kong',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(at);
const fullDate=at=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Hong_Kong',month:'long',day:'numeric',year:'numeric'}).format(at);
let rev=-1,room='group',data={items:[],paused:{}},online=false,locked=false,checking=false,exited=false,test=false,sign=0,lastLine=0;
const drafts={},rooms=Object.keys(names),open=j=>j.status==='queued'||j.status==='active';
async function api(op,v,doc){
 if(pc)return chatLocal(op,v,doc);
 const part=op==='line'?'chat-line':'chat';
 if(op==='write'){
  const packet=await encrypt(device,part,doc);
  return requestCloud(device,'put',{section:part,rev:v,packet})
 }
 const r=await requestCloud(device,'get',{section:part,rev:v??-1});
 const value=r.cipher?JSON.parse(td.decode(await decrypt(device,part,r.cipher))):null;
 if(op==='line')return value||{};
 return {v:r.v,doc:value||(!r.v?{items:[],paused:{}}:null)}
}
document.title='AI 聊天 · 鼠尾草工作台';
msg.className='sageChat';
msg.innerHTML=`<div class="talkShell"><section class="rail">
 <div class="railHead"><div class="railName">${pc?'<img src="./mark.svg" width="34" height="34" alt="">':'<a class="backDesk" href="./" aria-label="回到工作台">‹</a>'}<h1>AI 聊天</h1></div><button class="wire" id="wire" title="刷新连接状态"><i></i><span>正在连接</span></button></div>
 <div class="roomNav" role="group" aria-label="切换对话">${rooms.map(k=>`<button class="roomTab" data-room="${k}" aria-label="${names[k]}">${face(k)}<span><strong>${names[k]}</strong><small></small></span></button>`).join('')}</div>
 <div class="railFoot">${pc?'<p>接收程序在后台运行，关闭网页后仍可回复。</p><button id="exitChat">退出接收程序</button>':'<p>电脑运行接收程序时，AI 才能回复。</p><a href="./">回到工作台</a>'}</div>
 </section>
 <section class="talkMain"><canvas id="garden" aria-hidden="true"></canvas>
 <div class="talkTop lens"><div class="grow"><h2 id="talkTitle"></h2><span id="talkSub"></span></div><button class="stopChat" id="pauseChat">暂停</button><button id="endChat" class="stopChat" hidden>结束</button></div>
 <div id="roomLog" role="log" aria-live="polite" aria-label="聊天记录"></div>
 <div class="compose lens"><div class="pickers"><select id="recipient" aria-label="点名"><option value="all">全员讨论</option><option value="codex">@Codex</option><option value="dsh">@DSH</option><option value="anti">@Antigravity</option></select><select id="roundCount" aria-label="最多讨论轮数"><option value="1">一轮</option><option value="2">最多两轮</option></select><span id="cost"></span></div>
 <div class="entry"><textarea placeholder="说点什么…" id="draft" aria-label="消息内容" maxlength="3000" rows="1"></textarea><button id="sendChat" aria-label="发送消息" title="发送消息">${ic('arrow',21)}</button></div></div>
 <div id="hintLine" role="status"></div></section></div>`;
const log=$('#roomLog'),input=$('#draft'),to=$('#recipient'),rounds=$('#roundCount'),send=$('#sendChat');
const say=(s,kind='')=>{const el=$('#hintLine');el.textContent=s;el.className=kind};
const mention=/^[@＠]([^\s，,：:]+)(?:[\s，,：:]+|$)/;
function recipient(){
 if(room!=='group')return room;
 const who=input.value.trim().match(mention);
 if(!who)return to.value;
 const alias=who[1].toLowerCase();
 if(['anti','agy','antigravity'].includes(alias))return 'anti';
 if(['dsh','codex'].includes(alias))return alias;
 return ''
}
function controls(){
 const paused=!!data.paused[room],dest=recipient(),ag=dest==='anti'||dest==='all';
 const running=data.items.find(j=>j.room===room&&open(j));
 $('#talkTitle').textContent=names[room]+(test?' · 演示':'');
 $('#talkSub').textContent=paused?'已暂停 · 继续后再接下一条':running?.active?names[running.active]+' 正在回复…':running?'等待电脑接收':room==='group'?'DSH、Antigravity 和 Codex':'只有 '+names[room]+' 接收此处消息';
 $('#pauseChat').textContent=paused?'继续':'暂停';
 $('#endChat').hidden=!running;
 to.hidden=room!=='group';rounds.hidden=dest!=='all';
 $('#cost').textContent=!dest?'请检查点名':ag?'含赠金项目 · 可能计费':'使用所选 AI 的额度';
 input.placeholder=paused?'已暂停，请先点继续':running?'插话会结束上一条讨论…':room==='group'?'发给大家，或 @ 一位 AI…':'发给 '+names[room]+'…';
 const inUse=locked||exited||rev<0;
 send.disabled=inUse||paused||!input.value.trim();input.disabled=locked||exited;
 for(const el of [to,rounds,$('#pauseChat'),$('#endChat'),...$$('.roomTab')])el.disabled=inUse;
 const el=$('#wire');
 el.classList.toggle('online',online);
 $('span',el).textContent=exited?'已退出':rev<0?'点击重连':online?'电脑已连接':'电脑未连接';
}
function hint(){
 if(exited)return say('接收程序已退出。双击桌面入口可以重新启动。');
 if(rev<0)return say('正在加载聊天…');
 say(!online?'可查看记录。新问题等电脑上线，超过 10 分钟需重新确认。':data.paused[room]?'已发出的调用可能完成，后续发言暂停。':pc?'Enter 发送 · Shift + Enter 换行 · 只讨论，不操作电脑':'只讨论，不操作电脑 · 聊天加密同步')
}
function bubble(a){
 const label=names[a.who]||'AI';
 return `<div class="lineBot">${face(a.who)}<div class="speech"><div class="byline"><strong>${esc(label)}</strong><time>${shortTime(a.at)}</time>${a.round>1?'<em>第 2 轮</em>':''}</div><div class="words${a.failed?' failed':''}">${esc(a.text)}</div></div></div>`
}
function drawChat(force=false){
 const atEnd=log.scrollHeight-log.clientHeight-log.scrollTop<72,prevTop=log.scrollTop;
 for(const el of $$('.roomTab')){
  const key=el.dataset.room;
  el.setAttribute('aria-pressed',String(room===key));
  const last=data.items.findLast(t=>t.room===key);
  $('small',el).textContent=last?(last.answers.at(-1)?.text||last.text):(key==='group'?'三位 AI 一起参与':'单独聊聊')
 }
 const rows=data.items.filter(t=>t.room===room);
 let date='';
 log.innerHTML=rows.map(t=>{
  const day=fullDate(t.at),first=day!==date;date=day;
  const dest=t.room==='group'&&t.to!=='all'?'@'+names[t.to]+' · ':'';
  const status={queued:'等待接收',active:'正在讨论',stopped:'已结束',stale:'等待超过 10 分钟，未调用',interrupted:'接收程序中断，未自动重试',invalid:'这条消息未通过检查'}[t.status]||'';
  return `${first?'<div class="dayLine">'+day+'</div>':''}<div class="lineMe"><div class="speech"><div class="words">${esc(t.text)}</div><div class="byline">${esc(dest)}${shortTime(t.at)}${status?' · '+status:''}</div></div></div>${t.answers.map(bubble).join('')}${t.status==='stale'?`<button class="restore" data-restore="${esc(t.id)}">重新填入</button>`:''}`
 }).join('')||`<div class="noTalk"><div class="bouquet">${(room==='group'?['dsh','codex','anti']:[room]).map(face).join('')}</div><h3>${room==='group'?'想听听谁的意见？':'和 '+names[room]+' 单独聊聊'}</h3><p>${room==='group'?'全员讨论时，两位先提想法，Codex 最后总结。<br>也可以在下方点名。':'这段对话与群聊分开，其他 AI 看不到。'}</p></div>`;
 log.scrollTop=force||atEnd?log.scrollHeight:prevTop;
 controls()
}
function resize(){input.style.height='auto';input.style.height=Math.min(126,input.scrollHeight)+'px';controls()}
function switchRoom(k){
 drafts[room]=input.value;
 room=k;input.value=drafts[k]||'';
 drawChat(true);resize();hint()
}
async function sync(force=false){
 if(exited||checking||locked||(!force&&document.hidden))return;
 checking=true;
 try{
  const generation=sign;
  const r=await api('read',rev);
  if(generation!==sign||locked||exited)return;
  if(r.doc&&r.v>=rev){rev=r.v;data=r.doc;drawChat()}
  if(force||Date.now()-lastLine>20000){
   const h=await api('line');
   if(generation!==sign||exited)return;
   lastLine=Date.now();online=!!h.online&&Math.abs(Date.now()-h.at)<95000;test=!!h.test
  }
  controls();hint()
 }catch(e){online=false;controls();say(e.message||'暂时无法同步，稍后重试。','problem')}
 finally{checking=false}
}
async function change(edit){
 if(locked||exited||rev<0)return false;
 locked=true;sign++;controls();
 try{
  for(let i=0;i<4;i++){
   const r=await api('read',-1);
   const doc=r.doc;
   const altered=edit(doc);
   if(altered===false){rev=r.v;data=doc;drawChat();hint();return true}
   const saved=await api('write',r.v,doc);
   if(!saved)continue;
   rev=saved.v;data=doc;drawChat(true);hint();return true
  }
  throw Error('另一端正在更新，输入已保留。请稍后再试。')
 }catch(e){say(e.message,'problem');return false}
 finally{locked=false;controls()}
}
let retry;
async function submit(){
 if(send.disabled)return;
 const dest=recipient();
 if(!dest)return notify('没有识别出点名对象，请检查名称或移除 @ 后用菜单点名。');
 const text=room==='group'?input.value.trim().replace(mention,'').trim():input.value.trim();
 if(!text)return notify('请写下要讨论的内容。');
 if(sensitive.test(text))return notify('请移除疑似密码、密钥或本机路径。');
 const n=dest==='all'?Number(rounds.value):1;
 if(!retry||retry.room!==room||retry.text!==text||retry.to!==dest||retry.rounds!==n)
  retry={id:crypto.randomUUID(),room,to:dest,text,rounds:n,at:Date.now(),status:'queued',answers:[]};
 const job=retry,shown=data.items.findLast(x=>x.room===room&&open(x))?.id;
 const ok=await change(doc=>{
  if(doc.items.some(x=>x.id===job.id))return false;
  if(doc.paused[room])throw Error('另一端已经暂停，请先继续。');
  if(doc.items.some(x=>x.room===room&&open(x)&&x.id!==shown)){throw Error('另一端刚刚发起了讨论，输入已保留，请刷新后再发。')}
  for(const x of doc.items)if(x.room===room&&open(x))x.status='stopped';
  doc.items.push(job)
 });
 if(ok){retry=null;input.value='';delete drafts[room];resize();if(pc)input.focus()}
}
$('#sendChat').onclick=submit;
input.oninput=resize;
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(!matchMedia('(pointer:coarse)').matches||e.ctrlKey||e.metaKey)){e.preventDefault();submit()}};
to.onchange=controls;
for(const el of $$('.roomTab'))el.onclick=()=>switchRoom(el.dataset.room);
$('#wire').onclick=()=>sync(true);
$('#pauseChat').onclick=()=>{
 const target=!data.paused[room];
 change(doc=>{doc.paused[room]=target})
};
$('#endChat').onclick=()=>{const id=data.items.find(j=>j.room===room&&open(j))?.id;change(doc=>{for(const j of doc.items)if(j.id===id&&open(j))j.status='stopped';doc.paused[room]=false})};
log.onclick=e=>{const id=e.target.closest('[data-restore]')?.dataset.restore;if(!id)return;
 if(input.value.trim())return notify('先保留或清空当前输入。');
 input.value=data.items.find(j=>j.id===id&&j.room===room).text;resize();input.focus()};
if(pc)$('#exitChat').onclick=async()=>{
 if(locked||exited)return;
 try{await api('exit');exited=true;online=false;controls();hint();$('#exitChat').disabled=true}
 catch(e){notify(e.message)}
};
drawChat();hint();sync(true);
document.addEventListener('visibilitychange',()=>sync(!document.hidden));
async function poll(){await sync();if(!exited)setTimeout(poll,data.items.some(open)?2200:8500)}
setTimeout(poll,2500);

// Use only the locally painted landscape as the lens background. No chat text is captured.
const paper=$('#garden');
function paint(){
 const w=paper.clientWidth,h=paper.clientHeight,scale=Math.min(devicePixelRatio||1,2);
 if(w<2||h<2)return;
 paper.width=w*scale;paper.height=h*scale;
 const p=paper.getContext('2d');
 p.scale(scale,scale);
 const sky=p.createLinearGradient(0,0,w*.36,h);
 sky.addColorStop(0,'#cadfce');sky.addColorStop(.4,'#f2f3e7');sky.addColorStop(.72,'#f8f2dd');sky.addColorStop(1,'#c6dbcd');
 p.fillStyle=sky;p.fillRect(0,0,w,h);
 const sun=p.createRadialGradient(.77*w,.25*h,0,.77*w,.25*h,.18*h);
 sun.addColorStop(0,'#fff1c1');sun.addColorStop(1,'#fff9e000');
 p.fillStyle=sun;p.fillRect(0,0,w,h);p.beginPath();p.arc(.77*w,.25*h,Math.min(w*.08,h*.062),0,7);p.fillStyle='#fffdf1cb';p.fill();
 for(let i=0;i<6;i++){
  p.beginPath();p.moveTo(0,h);
  for(let x=0;x<=w+3;x+=2){
   const z=6.2*x/w+1.7*i;
   const y=(.59+.077*i+.065*Math.sin(z)+.025*Math.sin(1.9*z+1)+.004*Math.cos(13*z)+.002*Math.sin(34*z))*h;
   p.lineTo(x,y)
  }
  p.lineTo(w,h);p.closePath();p.fillStyle=['#cfdece9c','#cadfceab','#aecbc0ab','#91b6aaab','#7da395b8','#668e83b0'][i];p.fill()
 }
 p.lineCap='round';
 for(const [x,y,f] of [[.098,.23,1],[.932,.16,-.74],[.85,.55,-.72]]){
  p.save();p.translate(x*w,y*h);p.scale(f,f);p.rotate(.3);
  p.strokeStyle='#51846b54';p.lineWidth=1.1;
  p.beginPath();p.moveTo(-150,-64);p.quadraticCurveTo(-30,-62,44,36);p.stroke();
  for(let i=0;i<9;i++){
   const n=i*.103+.13;
   p.save();p.translate(-150+240*n-46*n*n,-64+4*n+96*n*n);p.rotate((i%2?-.95:1.1)+n*.59);
   p.beginPath();p.moveTo(0,0);p.bezierCurveTo(9,-13,29,-7,41,0);p.bezierCurveTo(19,9,9,11,0,0);p.fillStyle=i%2?'#5b8c7140':'#739a6738';p.fill();p.restore()
  }
  p.restore()
 }
}
paint();
let glass;
try{if(!matchMedia('(prefers-reduced-transparency: reduce)').matches)glass=window.__liquidGlassEngine?.getGlassEngine()}catch{}
const surfaces=[];
if(glass)for(const host of $$('.lens')){
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
 const ctx=canvas.getContext('2d');
 if(!ctx)continue;
 const view={canvas,ctx,visible:true,dirty:true,button:false,pull:false,grow:1,step:()=>false,
  lens(){
   const r=host.getBoundingClientRect(),land=paper.getBoundingClientRect(),w=r.width,h=r.height,pad=14;
   return {left:-pad,top:-pad,width:w+pad*2,height:h+pad*2,unit:Math.max(.35,h/128),cx:pad+w/2,cy:pad+h/2,hx:w/2,hy:h/2,
    radius:Math.min(h/2,parseFloat(getComputedStyle(host).borderTopLeftRadius)),bodyX:0,bevel:56,shadow:.13,shadowSoftness:30,shadowOffset:15,strength:1,
    color:[.9,.97,.92],surface:[.98,1,.96],border:[1,1,1],borderAlpha:.7,borderWidth:1,edgeClear:.25,cursorLight:true,pointerLight:true,
    screenX:r.left+w/2,screenY:r.top+h/2,
    refraction:{paint(back){back.drawImage(paper,land.left-r.left+pad,land.top-r.top+pad,land.width,land.height)},
     refract:40,magnify:0,dispersion:.12,blurCenter:.45,blurEdge:2.2,frost:.14}}
  }};
 surfaces.push(view);glass.add(view)
}
const size=new ResizeObserver(entries=>{
 if(entries.some(e=>e.target===paper))paint();
 for(const v of surfaces)v.dirty=true;
 glass?.wake()
});
size.observe(paper);for(const el of $$('.lens'))size.observe(el);
})();
