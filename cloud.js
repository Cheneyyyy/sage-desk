'use strict';
const te=new TextEncoder(),td=new TextDecoder();
const stringify=JSON.stringify;
const url=new URL(location.href), section=url.searchParams.get('tool');
const tabs={study:'学业手册',library:'收藏整理',projects:'AI 协作中心',chat:'AI 聊天'};
const msg=document.getElementById('root');
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
function b64(arr){let s='';for(let i=0;i<arr.length;i+=8192)s+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(s)}
async function derive(k,s){
 const prefix=te.encode(s+'\0'),v=new Uint8Array(prefix.length+k.length);
 v.set(prefix);v.set(k,prefix.length);
 return new Uint8Array(await crypto.subtle.digest('SHA-256',v))
}
async function material(seed){
 const auth=await derive(seed,'access'),proof=Array.from(auth,x=>x.toString(16).padStart(2,'0')).join('');
 const key=await crypto.subtle.importKey('raw',await derive(seed,'encrypt'),'AES-GCM',false,['encrypt','decrypt']);
 return {proof,key}
}
async function decrypt(k,scope,packet){
 const raw=bytes(packet);
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12),additionalData:te.encode(scope)},k.key,raw.slice(12)))
}
async function encrypt(k,scope,obj){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const encoded=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(scope)},k.key,te.encode(stringify(obj)));
 const out=new Uint8Array(12+encoded.byteLength);out.set(iv);out.set(new Uint8Array(encoded),12);return b64(out)
}
async function remember(mode,value){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('sage-pair-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('devices');req.onerror=()=>reject(Error('此浏览器不支持保存配对'));req.onsuccess=()=>resolve(req.result)
 });
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('devices',mode==='get'?'readonly':'readwrite');
  const obj=tx.objectStore('devices'),op=mode==='get'?obj.get('desk'):mode==='set'?obj.put(value,'desk'):obj.delete('desk');
  tx.oncomplete=()=>resolve(op.result);tx.onabort=()=>reject(Error('无法保存配对，请退出无痕模式后重试。'))
 })}finally{db.close()}
}
async function requestCloud(key,action,body={}){
 const r=await fetch(URL_API+'sage_sync',{method:'POST',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',credentials:'omit',headers:{apikey:PUBLISHABLE,'Content-Type':'application/json'},body:stringify({proof:key.proof,action,...body})}).catch(()=>{throw Error('暂时无法连接，请检查网络后再试。')});
 if(!r.ok)throw Error('本次同步没有完成，请稍后重试。');
 const out=await r.json();
 if(out.error==='conflict'&&section==='chat')return null;
 if(out.error==='conflict')throw Error('另一端已更新，本次没有覆盖。请保留刚才的内容，刷新后再编辑。');
 if(out.error==='denied')throw Error('配对码失效或已使用，请在电脑上重新生成。');
 if(out.error)throw Error('未保存，请检查数据大小或稍后再试。');
 return out
}
function banner(text){
 const el=document.getElementById('state');if(el)el.textContent=text
}
function box(html){msg.innerHTML='<article class="welcome"><div class="identity"><img src="./mark.svg" width="40" height="40" alt="">鼠尾草工作台</div>'+html+'<p id="state" role="status" class="dim pad"></p></article>'}
function pairing(){
 box('<div class="hero"><div><h1>连接你的电脑</h1><p>在电脑的任一工具中点「配对手机」，生成配对码。可以直接用手机相机扫码，或在下方手动输入。</p></div></div><form id="join" class="panel pad"><label>一次性配对码<input name="code" spellcheck="false" autocapitalize="characters" autocomplete="off" required placeholder="20 位字母和数字"></label><button class="btn primary pad">连接设备</button><small class="pad">仅在自己的设备上配对。配对成功后，请用同一个浏览器打开。</small></form>');
 document.querySelector('#join').onsubmit=e=>{e.preventDefault();pair(new FormData(e.target).get('code'))}
}
async function pair(raw){
 const code=raw.toUpperCase().replace(/[\s-]/g,'');
 if(!/^[A-Z2-7]{20}$/.test(code)){banner('请输入完整的 20 位配对码。');return}
 const btn=document.querySelector('#join button');if(btn?.disabled)return;if(btn)btn.disabled=true;
 try{
  banner('正在验证此设备…');
  const ticket=await material(te.encode(code)),answer=await requestCloud(ticket,'take');
  const k=await material(await decrypt(ticket,'invite',answer.cipher));
  await remember('set',k);location.replace(section==='chat'?'./?tool=chat':section==='library'?'./?tool=library&view='+(url.searchParams.get('view')==='review'?'review':'knowledge'):section==='study'&&url.searchParams.get('view')==='grad'?'./?tool=study&view=grad':'./')
 }catch(e){banner(e.message)}finally{if(btn)btn.disabled=false}
}
function landing(){
 box('<section class="hero"><div><h1>今天从哪里开始？</h1><p>此浏览器已配对。打开工具查看最新记录。</p></div>'+svgPlant+'</section><section class="panel pad">'+Object.entries(tabs).map(([k,title],i)=>'<a class="row tool" href="./?tool='+k+(k==='library'?'&view=knowledge':'')+'">'+ic(['book','heart','chip','chat'][i],23)+'<div class="grow"><strong>'+title+'</strong><small>'+['每日计划、成绩与学期安排','知识库 · 筛选清单 · 我的收藏','项目摘要与接手安排','三方群聊、私聊和点名'][i]+'</small></div>'+ic('right')+'</a>').join('')+'</section><button id="forget" class="btn lite pad">解除此浏览器配对</button>');
 document.querySelector('#forget').onclick=async()=>{if(confirm('只解除这个浏览器的配对，云端资料将保留。')){await remember('delete');location.replace('./')}}
}
let device,lastSync='',checking=false;
function timeLabel(){return new Intl.DateTimeFormat('zh-Hans',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Hong_Kong'}).format(new Date())}
async function cloudCall(path,payload){
 if(payload){
  if(/(?:[a-z]:(?:\\|\/(?!\/))|\\\\|file:\/\/|sk-[\w-]{10,}|sb_secret_|bearer\s|eyJ[\w\-.]{22,}|(?:password|api[_ -]?key|token|secret|cookie|密钥|密码|口令)\s*[=:：])/i.test(stringify(payload.state)))throw Error('请先移除电脑路径或疑似密钥。');
  const packet=await encrypt(device,section,{source,state:payload.state});
  const r=await requestCloud(device,'put',{section,rev:payload.rev,packet});lastSync=timeLabel();return {rev:r.v}
 }
 const r=await requestCloud(device,'get',{section});
 if(!r.v)throw Error('电脑还没同步这部分，请先打开电脑端的对应入口。');
 const data=JSON.parse(td.decode(await decrypt(device,section,r.cipher)));
 lastSync=timeLabel();return {...data,rev:r.v}
}
async function receive(){
 if(!app||!version||writing||checking||document.hidden||dialog.open||page==='import')return;
 checking=true;
 try{
  const r=await requestCloud(device,'get',{section,rev:version});
  if(r.v!==version&&!writing&&!dialog.open&&page!=='import'&&r.v>version){
   const d=JSON.parse(td.decode(await decrypt(device,section,r.cipher)));
   if(r.v>version&&!writing&&!dialog.open&&page!=='import'){version=r.v;state=d.state;source=d.source;lastSync=timeLabel();draw();notify('已载入另一端的更改')}
  }
 }catch(e){notify(e.message)}finally{checking=false}
}
async function boot(){
 const token=new URLSearchParams(location.hash.slice(1)).get('pair');
 if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 try{
  device=await remember('get');
  if(!device){pairing();if(token)await pair(token);return}
  if(!Object.hasOwn(tabs,section)){landing();return}
  if(section==='chat'){
   const css=document.createElement('link');css.rel='stylesheet';css.href='./chat.css?v=1';document.head.append(css);
   for(const file of ['glass-engine.js','chat.js']){
    const s=document.createElement('script');s.async=false;s.src='./'+file+'?v=1';
    if(file==='chat.js')s.onerror=()=>box('<p>聊天界面加载失败，请刷新再试。</p>');
    document.body.append(s)
   }
   return
  }
  if(section==='projects'){
   const css=document.createElement('link');css.rel='stylesheet';css.href='./usage.css?v=4';document.head.append(css);
   const meter=document.createElement('script');meter.async=false;meter.src='./usage.js?v=4';document.body.append(meter)
  }
  if(section==='library'){
   for(const file of ['knowledge','review']){
    const css=document.createElement('link');css.rel='stylesheet';css.href='./'+file+'.css?v=2';document.head.append(css);
    const part=document.createElement('script');part.src='./'+file+'.js?v=4';part.async=false;
    part.onerror=()=>box('<p>收藏整理加载失败，请刷新重试。</p>');
    document.body.append(part)
   }
  }
  const script=document.createElement('script');
  script.async=false;
  script.src=section==='library'?'./library.js?v=4':'./organizer.js?v=3';
  if(section==='library')script.onerror=()=>box('<p>收藏整理加载失败，请刷新重试。</p>');
  document.body.append(script);
  document.addEventListener('visibilitychange',receive);setInterval(receive,90000)
 }catch{box('<p>未能启动。请使用支持安全存储的普通浏览器。</p>')}
}
boot();
