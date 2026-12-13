'use strict';
const card=txt=>`<p class="info">${esc(txt)}</p>`;
function today(){
 const d=dayHK(),auto=source.day===d?source.tasks:[],tasks=[...auto,...state.tasks].sort((a,b)=>(a.date||d).localeCompare(b.date||d));
 const times=schedule(tasks.filter(t=>(!t.date||t.date<=d)&&(!t.date||t.date===d||!state.checks[t.id])).map(t=>({...t,skip:state.checks[t.id]==='skip'})),source.budget);
 const next=upcoming(source.evaluations,Date.now());
 return `<div class="hero"><div><small>今日可安排</small><h2>${times.free<0?'已超出 '+minuteLabel(-times.free):minuteLabel(times.free)}</h2><p>计划 ${times.total} / ${source.budget} 分钟</p></div>${svgPlant}</div>`+
 panel('学习任务',tasks.map(t=>{
  const done=state.checks[t.id]==='done',skip=state.checks[t.id]==='skip';
  return `<div class="row"><div class="grow"><strong class="${done||skip?'done-text':''}">${esc(t.title)}</strong><small>${esc(t.date||d)} · ${num(t.mins)} 分钟</small></div>${b(done?'撤销':skip?'恢复':'完成','check',t.id,'sm')}${t.date?b('调整','task',t.id,'sm lite'):''}</div>`
 }).join('')||empty('没有新的计划，可手动添加。'),b('新任务','task','','primary','plus'))+
 panel('临近评核',next.map(t=>`<div class="row"><div class="grow"><strong>${esc(t.course)} · ${esc(t.title)}</strong><small>${esc(t.date)} ${esc(t.time)} · ${esc(t.weight)}</small></div>${badge(t.status)}</div>`).join('')||empty('还没有新的明确日期。'))+
 card('按香港时间显示。勾选任务只更新个人进度，提交情况请在学校平台核对。电脑关机时仅显示上次同步的课程摘要。')
}
function longPlan(){
 return panel('学期安排',state.plans.slice().sort((a,b)=>a.yr-b.yr||a.i-b.i).map(p=>`<div class="row"><div class="grow">${badge(p.kind)}　Y${num(p.yr)} · ${['第一学期','第二学期','暑期'][p.i]}<p>${esc(p.text)}</p></div>${b('调整','plan',p.id,'sm')}${b('移除','removePlan',p.id,'sm lite')}</div>`).join('')||empty('添加一条选课、实习或交流计划。'),b('登记安排','plan','','primary','plus'))+
 panel('已登记时数',Object.entries(state.hours).map(([k,v])=>`<div class="row"><strong class="grow">${esc(k)}</strong>${num(v)} 小时</div>`).join('')||empty('还没有登记时数。'))+
 panel('交流与交换',state.schools.map(s=>`<div class="row"><div class="grow"><strong>${esc(s.name)}</strong><p>${esc(s.course)}</p><small>${esc(s.due||'')} ${esc(s.fund)}</small></div>${badge(s.stage)}</div>`).join('')||empty('暂无记录。'))
}
function grades(){
 const real=calculate(state.grades),plan=calculate(state.grades,true);
 return `<div class="tri">${panel('已录实绩',`<b class="large">${real.score}</b><small>${num(real.weight)} 计分学分</small>`)}${panel('加入预期后',`<b class="large">${plan.score}</b><small>${num(plan.weight)} 计分学分</small>`,'','tint')}${panel('实际已获学分',`<b class="large">${num(real.earned)}</b>`)}</div>`+
 panel('课程与成绩',state.grades.map(g=>`<div class="row"><div class="grow"><strong>${esc(g.code)} · ${esc(g.grade)}</strong><small>${num(g.credits)} 学分 · ${esc(g.kind)}</small></div>${b('修改','grade',g.id,'sm')}${b('移除','removeGrade',g.id,'sm lite')}</div>`).join('')||empty('还没有成绩，可以试填一门预期。'),b('添加课程','grade','','primary','plus'))+
 card('预测阶段用同代码预期替换实绩。按学分加权的模拟结果仅供规划。')
}
let yr=1;
const byCode=()=>null;
function gradeForm(id='',code=''){
 const g=state.grades.find(g=>g.id===id)||{},def=byCode(code);
 modal(id?'修改这一条成绩':'录入成绩或预期',
  field('科目代码','code',g.code||code,'text','required maxlength="48"')+field('学分','credits',g.credits||def?.[2]||'','number','required min="0.01" max="200" step="0.01"')+
  select('所属类别','cat',Object.keys(gradeCats),g.cat||def?.[3])+select('记录类型','kind',['预期','实绩'],g.kind||'预期')+
  select('成绩','grade',[['','选择成绩'],...Object.keys(points),'通过（不计分）','已转学分（不计分）','未完成','W','豁免'],g.grade||'')+
  '<p class="hint">课程类别与学分请按本人记录核对。预期不会计入毕业实绩。</p>',v=>{
   v.credits=Number(v.credits);v.code=v.code.trim().toUpperCase();
   if(!v.code||!v.grade||!(v.credits>0))err('请完整填写科目、成绩与学分。')
   if(state.grades.some(s=>s.id!==id&&s.code===v.code&&s.kind===v.kind))err('该课程已有同类型记录，请修改原记录。')
   return upsert('grades',id,v)
 })
}
function planForm(i,id=''){
 const p=state.plans.find(p=>p.id===id)||{};
 modal('学期安排',select('学年','yr',[1,2,3,4,5],p.yr||yr)+select('时段','i',[[0,'第一学期'],[1,'第二学期'],[2,'暑期']],p.i??i)+select('事项','kind',['选课','实习','交换','暑期','其他'],p.kind)+area('记录','text',p.text,'required maxlength="600"'),v=>{
 if(!v.text.trim())err('请填入安排。');v.yr=+v.yr;v.i=+v.i;yr=v.yr;return upsert('plans',id,v)})
}
function upsert(k,id,v){
 return commit(s=>{if(id){const i=s[k].findIndex(x=>x.id===id);if(i<0)err('记录已变化，请刷新');s[k][i]={id,...v}}else s[k].push({...v,id:crypto.randomUUID()})})
}
function remove(k,id){modal('移除两端记录','<p class="span">将从同步清单移除这条个人记录，课程源文件保持原样。</p>',()=>commit(s=>s[k]=s[k].filter(r=>r.id!==id)),'确认移除')}
function taskForm(id){
 const t=state.tasks.find(r=>r.id===id)||{};
 modal('学习任务',field('日期','date',t.date||dayHK(),'date','required')+field('预留分钟','mins',t.mins||30,'number','required min="1" max="1440"')+area('需要做什么','title',t.title,'required maxlength="600"')+(id?b('移除任务','removeTask',id,'neg'):''),v=>{if(!v.title.trim())err('请填写任务');v.mins=+v.mins;return upsert('tasks',id,v)})
}
if(section==='study'&&url.searchParams.get('view')==='grad')page='grad';
if(section==='study')start({name:tabs.study,sub:'SAGE / STUDY',nav:[['today','今日学习','home','Today'],['grad','毕业要求','grad','Requirements'],['plan','修读规划','plan','Plan'],['gpa','成绩模拟','gpa','Grades']],defaults:{},views:{today,grad:()=>gradView(false),plan:longPlan,gpa:grades},ops:{
 hours:guideHours,req:k=>commit(s=>s.requirements[k]=!s.requirements[k]),
 task:taskForm,check:id=>commit(s=>s.checks[id]=s.checks[id]?'':'done'),grade:id=>gradeForm(id),plan:id=>planForm(0,id),
 removePlan:id=>remove('plans',id),removeTask:id=>remove('tasks',id),removeGrade:id=>remove('grades',id)
}});
let term='';
function projectView(){
 const usage=typeof SageUsage==='undefined'?'':SageUsage.mobile(source.usage);
 const arr=source.projects.filter(p=>[p.name,p.owner,state.owners[p.id],state.progress[p.id]].join(' ').toLowerCase().includes(term.toLowerCase()));
 return usage+card('拟接手和下一步会同步回电脑，保存后不会发消息或调用模型。')+panel('项目 · '+arr.length,`<input placeholder="查找项目或负责人" aria-label="搜索项目" value="${esc(term)}" id="filterProjects">${arr.map(p=>`<div class="row"><div class="grow"><strong>${esc(p.name)}</strong>　${badge(p.status||'待核实')}<p>${esc(state.progress[p.id]||'')}</p><small>${esc(p.date)}　${esc(p.owner||'未记录')} ${esc(p.issues.join(' · '))}</small>${state.owners[p.id]?badge('拟交给 '+state.owners[p.id]):''}</div>${b('安排','person',p.id,'sm')}</div>`).join('')}`)
}
document.addEventListener('input',e=>{if(e.target.id==='filterProjects'){term=e.target.value;if(!e.isComposing)draw()}});
if(section==='projects')start({name:tabs.projects,sub:'SAGE / DESK',nav:[['projects','项目与接力','project','Projects']],views:{projects:projectView},defaults:{},ops:{
 person(id){const p=source.projects.find(p=>p.id===id);modal(p.name,select('拟接手方','who',[['','暂不指定'],'Codex','DSH','Antigravity','我自己'],state.owners[id])+area('请下一位优先处理','next',state.progress[id],'maxlength="600"')+'<small>只更新个人安排，未发送。</small>',v=>commit(s=>{s.owners[id]=v.who;s.progress[id]=v.next.trim()}))}
}});
