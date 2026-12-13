'use strict';
const SageUsage=(()=>{
 const stamp=t=>new Date((t+28800)*1000).toISOString().slice(5,16).replace('-','/').replace('T',' ');
 const money=(n,c)=>({CNY:'¥',USD:'US$',HKD:'HK$'}[c]+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));
 const remaining=(pct)=>'<div class="usage-fill" aria-hidden="true"><i style="width:'+Math.min(100,Math.max(0,pct))+'%"></i></div>';
 const valid=t=>Number.isInteger(t)&&t>=1577836800&&t<4102444800;
 function metric(id,data,now=Date.now()/1000){
  const v=data?.[id],known=valid(v?.at);
  const labels={dsh:'DeepSeek API 可用余额',codex:'Codex 剩余额度',cloud:'Google Cloud 赠金'};
  const blank={dsh:'等 DSH 更新余额',codex:'尚未获取额度',cloud:'尚未核对赠金'};
  const start='<div class="usage-block">';
  if(!known)return start+'<div class="usage-label">'+labels[id]+'</div><strong class="usage-empty">'+blank[id]+'</strong></div>';
  const expired=id==='cloud'&&new Date((now+28800)*1000).toISOString().slice(0,10)>v.expires;
  const stale=now-v.at>(id==='cloud'?86400:900);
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
   body='<div class="usage-label">'+labels.cloud+' · <span>'+(expired?'已到期':'剩余 '+left+'%')+'</span></div>'+
    '<strong class="usage-number">'+(expired?'已到期':money(v.remaining,'HKD'))+'</strong>'+
    (expired?'':remaining(left))+'<div class="usage-detail"><span>原额 '+money(v.initial,'HKD')+'</span>　<span>'+v.expires+' 到期</span></div>';
  }
  if(!body)return start+'<span class="usage-empty">用量暂不可读</span></div>';
  return start+body+'<div class="usage-stamp'+(stale||expired?' usage-old':'')+'">'+date+(stale?' · 需更新':'')+'</div></div>';
 }
 function mobile(data){
  return '<section class="panel usage-panel"><div class="hd"><h2>AI 用量</h2><small>香港时间</small></div><div class="usage-grid">'+
   [['codex','Codex'],['dsh','DSH'],['cloud','Antigravity']].map(([k,label])=>
    '<div class="usage-cell"><strong>'+label+'</strong>'+metric(k,data)+'</div>').join('')+
   '</div><p class="usage-note">显示电脑上次同步的数字。赠金按 Google 账单账户统计，需单独核对。</p></section>';
 }
 return {metric,mobile}
})();
if(typeof module==='object')module.exports=SageUsage;
