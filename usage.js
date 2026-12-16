'use strict';
const SageUsage=(()=>{
 const stamp=t=>new Date((t+28800)*1000).toISOString().slice(5,16).replace('-','/').replace('T',' ');
 const money=(n,c)=>({CNY:'¥',USD:'US$',HKD:'HK$'}[c]+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));
 const remaining=(pct)=>'<div class="usage-fill" aria-hidden="true"><i style="width:'+Math.min(100,Math.max(0,pct))+'%"></i></div>';
 const valid=t=>Number.isInteger(t)&&t>=1577836800&&t<4102444800;
 function validCredit(v,now){
  const end=Date.parse(v.expires+'T00:00:00+08:00');
  return v.at<=now&&Number.isFinite(end)&&new Date(end+28800000).toISOString().slice(0,10)===v.expires&&
   Number.isFinite(v.remaining)&&Number.isFinite(v.initial)&&v.initial>0&&v.remaining>=0&&v.remaining<=v.initial;
 }
 function outlook(v,stats,now){
  const today=Math.floor((now+28800)/86400);
  const days=Date.parse(v.expires+'T00:00:00Z')/86400000-today;
  const rate=v.remaining/days, hkd=n=>money(n,'HKD');
  const current=stats?.at===v.at;
  const avg=current&&Number.isFinite(stats.average)&&stats.average>=0?stats.average:null;
  const drop=current&&Number.isFinite(stats.recent)&&stats.recent>=0?stats.recent:0;
  let forecast='满 7 天核对记录后显示消耗趋势';
  if(avg!==null){
   const end=avg>0?Math.ceil(v.remaining/avg):Infinity;
   const date=d=>new Date((today+d)*86400000).toISOString().slice(5,10).replace('-','/');
   forecast='近 7 天日均 '+hkd(avg)+' · '+(avg===0?'余额未下降':
    end<=days?'按此速度约 '+date(end)+' 用完':'到期时可能有结余');
  }
  let alert='';
  if(drop>2*Math.max((v.remaining+drop)/days,avg||0))alert='24 小时内余额下降 '+hkd(drop)+'，可能包含延迟入账';
  else if(avg!==null&&avg>rate)alert='近 7 天日均消耗已高于参考值';
  return '<div class="credit-plan"><div><span>距到期</span><b>'+days+' 天</b></div>'+
   '<div><span>日均参考</span><b>'+hkd(rate)+'</b></div></div>'+
   '<div class="credit-forecast">'+forecast+'</div>'+(alert?'<div class="credit-check warn">'+alert+'</div>':'');
 }
 function metric(id,data,now=Date.now()/1000){
  const v=data?.[id],known=valid(v?.at);
  const labels={dsh:'DeepSeek API 可用余额',codex:'Codex 剩余额度',cloud:'Google Cloud 赠金'};
  const blank={dsh:'等 DSH 更新余额',codex:'尚未获取额度',cloud:'尚未核对赠金'};
  const start='<div class="usage-block">';
  if(!known)return start+'<div class="usage-label">'+labels[id]+'</div><strong class="usage-empty">'+blank[id]+'</strong></div>';
  const expired=id==='cloud'&&new Date((now+28800)*1000).toISOString().slice(0,10)>=v.expires;
  const stale=now-v.at>=(id==='cloud'?86400:900);
  let body='',date=(id==='cloud'?'上次核对 ':stale?'上次读取 ':'更新于 ')+stamp(v.at);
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
  if(id==='cloud'&&validCredit(v,now)){
   const left=Math.round(v.remaining/v.initial*100);
   body='<div class="usage-label">'+labels.cloud+' · <span>'+(expired?'已到期':'剩余 '+left+'%')+'</span></div>'+
    '<strong class="usage-number">'+(expired?'已到期':money(v.remaining,'HKD'))+'</strong>'+
    (expired?'':remaining(left))+'<div class="usage-detail"><span>原额 '+money(v.initial,'HKD')+'</span>　<span>'+v.expires+' 到期</span></div>'+
    (expired||stale||!v.remaining?'':outlook(v,data.cloudUse,now));
  }
  if(!body)return start+'<span class="usage-empty">用量暂不可读</span></div>';
  return start+body+'<div class="usage-stamp'+(stale||expired?' usage-old':'')+'">'+date+(stale&&id!=='cloud'?' · 需更新':'')+'</div></div>';
 }
 function mobile(data){
  const others=Array.isArray(data?.reserves)?data.reserves.slice(0,2):[];
  return '<section class="panel usage-panel"><div class="hd"><h2>AI 用量</h2><small>香港时间</small></div><div class="usage-grid">'+
   [['codex','Codex'],['dsh','DSH'],['cloud','Antigravity']].map(([k,label])=>
    '<div class="usage-cell"><strong>'+label+'</strong>'+metric(k,data)+'</div>').join('')+
   '</div>'+(others.length?'<details class="usage-extra"><summary>其他赠金余额</summary>'+
    others.map(cloud=>metric('cloud',{cloud})).join('')+'</details>':'')+
   '<p class="usage-note">赠金显示上次核对的账户余额，可能延迟入账。需要更新时，告诉 Codex「查一下赠金」。用完或到期后继续使用可能收费。</p></section>';
 }
 return {metric,mobile}
})();
if(typeof module==='object')module.exports=SageUsage;
