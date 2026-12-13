'use strict';
const SageUsage=(()=>{
 const stamp=t=>new Date((t+28800)*1000).toISOString().slice(5,16).replace('-','/').replace('T',' ');
 const money=(n,c)=>({CNY:'¥',USD:'US$',HKD:'HK$'}[c]+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));
 const remaining=(pct)=>'<div class="usage-fill" aria-hidden="true"><i style="width:'+Math.min(100,Math.max(0,pct))+'%"></i></div>';
 const valid=t=>Number.isInteger(t)&&t>=1577836800&&t<4102444800;
 function protection(v,now=Date.now()/1000){
  const end=Date.parse(v?.expires+'T00:00:00+08:00')/1000;
  const day=t=>new Date((t+28800)*1000).toISOString().slice(0,10);
  if(!valid(v?.at)||v.at>now||!Number.isFinite(end)||day(end)!==v.expires||
   !Number.isFinite(v.remaining)||!Number.isFinite(v.initial)||v.initial<=0||v.remaining<0||v.remaining>v.initial)
   return ['stop','暂停使用 · 请核对赠金'];
  const stop=end-3*86400;
  if(now>=stop)return ['stop',now>=end?'到期保护 · 暂停使用':'已进入到期前 3 天 · 暂停使用'];
  if(v.remaining<=300)return ['stop','余额 ≤ HK$300 · 暂停使用'];
  if(now-v.at>=86400)return ['stale','已满 24 小时 · 需重新核对'];
  if(v.remaining<=500)return ['warn','余额提醒 · 剩 HK$300 时暂停'];
  return ['ok','剩 HK$300 或到 '+day(stop).slice(5).replace('-','/')+' 时暂停'];
 }
 function metric(id,data,now=Date.now()/1000){
  const v=data?.[id],known=valid(v?.at);
  const labels={dsh:'DeepSeek API 可用余额',codex:'Codex 剩余额度',cloud:'Google Cloud 赠金'};
  const blank={dsh:'等 DSH 更新余额',codex:'尚未获取额度',cloud:'尚未核对赠金'};
  const start='<div class="usage-block">';
  if(!known)return start+'<div class="usage-label">'+labels[id]+'</div><strong class="usage-empty">'+blank[id]+'</strong></div>';
  const expired=id==='cloud'&&new Date((now+28800)*1000).toISOString().slice(0,10)>v.expires;
  const stale=now-v.at>=(id==='cloud'?86400:900);
  let body='',date=(id==='cloud'?'账单页核对 ':stale?'上次读取 ':'更新于 ')+stamp(v.at);
  if(id==='codex'){
   for(const w of v.windows||[]){
    if(!Number.isFinite(w.used)||!Number.isInteger(w.minutes)||!valid(w.reset))continue;
    const span=w.minutes===10080?'每周':w.minutes%1440===0?w.minutes/1440+' 天':w.minutes%60===0?w.minutes/60+' 小时':w.minutes+' 分钟';
    const left=Number((100-w.used).toFixed(1)),passed=now>=w.reset;
    body+='<div class="usage-label">'+span+'剩余额度</div><strong class="usage-number">'+(passed?'待更新':left+'%')+'</strong>'+
     (passed?'':remaining(left))+'<div class="usage-detail">'+(passed?'已过重置时间':('已用 '+w.used+'% · '+stamp(w.reset)+' 重置'))+'</div>';
   }
  }
  if(id==='dsh'&&['CNY','USD'].includes(v.currency)&&[v.total,v.paid,v.gift].every(Number.isFinite)){
   body='<div class="usage-label">'+labels.dsh+'</div><strong class="usage-number">'+money(v.total,v.currency)+'</strong>'+
    '<div class="usage-detail usage-money">充值 '+money(v.paid,v.currency)+' <span>赠送 '+money(v.gift,v.currency)+'</span></div>';
  }
  if(id==='cloud'&&Number.isFinite(v.remaining)&&Number.isFinite(v.initial)&&v.initial>0&&/^\d{4}-\d{2}-\d{2}$/.test(v.expires)){
   const left=Math.round(v.remaining/v.initial*100);
   const [state,note]=protection(v,now);
   body='<div class="usage-label">'+labels.cloud+' · <span>'+(expired?'已到期':'剩余 '+left+'%')+'</span></div>'+
    '<strong class="usage-number">'+(expired?'已到期':money(v.remaining,'HKD'))+'</strong>'+
    (expired?'':remaining(left))+'<div class="usage-detail"><span>原额 '+money(v.initial,'HKD')+'</span>　<span>'+v.expires+' 到期</span></div>'+
    '<div class="credit-check '+state+'">'+note+'</div>';
  }
  if(!body)return start+'<span class="usage-empty">用量暂不可读</span></div>';
  return start+body+'<div class="usage-stamp'+(stale||expired?' usage-old':'')+'">'+date+(stale?' · 需更新':'')+'</div></div>';
 }
 function mobile(data){
  const others=Array.isArray(data?.reserves)?data.reserves.slice(0,2):[];
  return '<section class="panel usage-panel"><div class="hd"><h2>AI 用量</h2><small>香港时间</small></div><div class="usage-grid">'+
   [['codex','Codex'],['dsh','DSH'],['cloud','Antigravity']].map(([k,label])=>
    '<div class="usage-cell"><strong>'+label+'</strong>'+metric(k,data)+'</div>').join('')+
   '</div>'+(others.length?'<details class="usage-extra"><summary>其他赠金余额</summary>'+
    others.map(cloud=>metric('cloud',{cloud})).join('')+'</details>':'')+
   '<p class="usage-note">上次同步的账单余额可能有延迟。赠金保护只检查电脑赠金版启动和工作台的新请求。切换项目请在电脑操作。</p></section>';
 }
 return {metric,mobile,protection}
})();
if(typeof module==='object')module.exports=SageUsage;
