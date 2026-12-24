import './style.css';
import { WORDS, SENTENCES, MODULES, sceneName } from './data';
import { type State, type Task, ALL_WORDS, buildSession, stats, mastery, gradeOf, applyReview, newCardState, normalize, syllables } from './engine';
import { illustration, dialogueIllustration } from './illustrations';
import { renderCourse } from './course';
import { loadState, saveState, exportJSON, importJSON, syncPush, syncPull } from './store';
let state:State; let view='home'; let queue:Task[]=[]; let qi=0; let taskStart=0; let sessionStart=0;
let sessionResults:{ok:boolean;guessed:boolean}[]=[]; let answered=false; let deferredInstall:any=null;
const app=document.getElementById('app')!;
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
const shuffle=<T,>(a:T[])=>a.map(x=>[Math.random(),x] as const).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
function speak(text:string,manual=false){ if(state.settings.silent&&!manual) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='id-ID'; const v=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('id')); if(v)u.voice=v; u.rate=0.85; speechSynthesis.speak(u);}catch{} }
const persist=()=>saveState(state);
const word=(id:string)=>ALL_WORDS.find(w=>w.id===id)!;
function render(){ document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',(t as HTMLElement).dataset.v===view));
  if(view==='home')home(); else if(view==='course')renderCourse(app,{state,speak,persist,goHome:()=>{view='home';render();}}); else if(view==='scene'){app.innerHTML='<p class="sub">加载 3D 办公室…</p>';import('./scene').then(m=>m.renderScene(app,{state,speak,persist}));} else if(view==='learn')learnView(); else if(view==='library')library(); else if(view==='stats')statsView(); else settingsView(); }
function home(){ const st=stats(state); const tasks=buildSession(state);
  const due=tasks.filter(t=>!t.isNew&&t.type!=='dialogue').length; const nw=tasks.filter(t=>t.type==='learn').length;
  const pct=Math.round((st.mastery.familiar+st.mastery.longterm)/st.total*100);
  app.innerHTML=`<section class="hero"><p class="eyebrow">印尼语 · 今日任务</p>
  <h1>${due>0?`先复习 ${due} 个旧词`:`今天学 ${nw} 个新词`}</h1>
  <p class="sub">${due>0?`复习完再学 ${nw} 个新词`:'没有到期复习，直接学新词'} · 约 ${state.settings.minutes} 分钟 · 静音也能学</p>
  <button class="primary" id="start">${tasks.length?'开始学习':'自由复习'}</button>
  ${deferredInstall?'<button class="ghost" id="install">安装到桌面</button>':''}</section>
  <section class="grid3"><div class="metric"><b>${st.mastery.longterm}</b><span>长期记住</span></div>
  <div class="metric"><b>${st.mastery.familiar}</b><span>基本掌握</span></div>
  <div class="metric"><b>${st.acc===null?'—':st.acc+'%'}</b><span>近期正确率</span></div></section>
  <section class="card"><div class="row"><span>真实掌握进度</span><b>${pct}%</b></div><div class="bar"><i style="width:${pct}%"></i></div>
  <p class="note">只算能主动拼写/回忆出来的词，选对不算掌握。已学 ${st.learned}/${st.total} 词 · 猜对占比 ${st.guessRate}%</p></section>
  <section class="card"><h3>系统课程 · 第一阶段</h3><p class="note">10节递进课：对话→句型→组句→场景，掌握后解锁下一课。</p><button class="primary" id="gocourse">进入课程</button></section>
  <section class="card"><h3>学习模块</h3>${MODULES.map(m=>`<div class="row"><span>${m.name}</span><em class="${m.status==='学习中'?'live':''}">${m.status}</em></div>`).join('')}</section>`;
  document.getElementById('start')!.onclick=()=>startSession(tasks.length?tasks:shuffle(WORDS).slice(0,10).map(w=>({itemId:w.id,kind:'word' as const,type:'recall',isNew:false})));
  document.getElementById('gocourse')!.onclick=()=>{view='course';render();};
  const ins=document.getElementById('install'); if(ins)ins.onclick=()=>deferredInstall.prompt(); }
function startSession(tasks:Task[]){ queue=[...tasks]; qi=0; sessionResults=[]; sessionStart=Date.now(); view='learn'; render(); }
function learnView(){ if(qi>=queue.length)return finish();
  const t=queue[qi]; taskStart=Date.now(); answered=false;
  const prog=`<div class="bar slim"><i style="width:${Math.round(qi/queue.length*100)}%"></i></div><p class="note center">${qi+1} / ${queue.length}</p>`;
  if(t.kind==='sentence'){ const s=SENTENCES.find(x=>x.id===t.itemId)!;
    app.innerHTML=`${prog}<section class="card center-card"><p class="eyebrow">场景对话 · ${sceneName(s.scene)}</p>${dialogueIllustration(s.scene)}
    <h2 class="big">${esc(s.idn)}</h2><button class="ghost" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg> 听发音</button><p class="sub">对方会怎么回？</p><div class="opts" id="opts"></div><div id="fb"></div></section>`;
    document.getElementById('sp')!.onclick=()=>speak(s.idn,true); speak(s.idn);
    options(shuffle([s,...shuffle(SENTENCES.filter(x=>x.id!==s.id)).slice(0,3)]).map(x=>({label:x.reply,ok:x.id===s.id})),t,`${s.reply}（${s.replyZh}）`); return; }
  const w=word(t.itemId);
  if(t.type==='learn'){ app.innerHTML=`${prog}<section class="card center-card"><p class="eyebrow">新词 · ${sceneName(w.scene)}</p>
    ${illustration(w)}<h2 class="big">${esc(w.idn)}</h2><p class="pron">${syllables(w.idn)} · ${esc(w.zh)}</p>
    <button class="ghost" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg> 听发音</button><p class="example">${esc(w.example)}<br><span>${esc(w.exampleZh)}</span></p>
    <p class="place">记住这个位置：${esc(w.place)}，把「${esc(w.zh)}」这个画面放在那里</p>
    <button class="primary" id="next">记住了，下一个</button></section>`;
    document.getElementById('sp')!.onclick=()=>speak(w.idn,true); speak(w.idn);
    document.getElementById('next')!.onclick=async()=>{ if(!state.cards[w.id]){state.cards[w.id]=await newCardState(); await persist();} qi++; render(); }; return; }
  const head=(title:string,body:string)=>`${prog}<section class="card center-card"><p class="eyebrow">${title} · ${sceneName(w.scene)}</p>${body}<div id="fb"></div></section>`;
  const sameScene=()=>shuffle(WORDS.filter(x=>x.id!==w.id&&x.scene===w.scene)).slice(0,3);
    if(t.type==='choice'){ app.innerHTML=head('选意思',`<h2 class="big">${esc(w.idn)}</h2><button class="ghost" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button><div class="opts" id="opts"></div>`);
    document.getElementById('sp')!.onclick=()=>speak(w.idn,true);
    options(shuffle([w,...sameScene()]).map(x=>({label:x.zh,ok:x.id===w.id})),t,`${w.idn} = ${w.zh}`);
  } else if(t.type==='listening'){ app.innerHTML=head('听音辨义',`<svg class="illus" viewBox="0 0 320 200"><rect width="320" height="200" fill="#eef4fb"/><g fill="none" stroke="#0071e3" stroke-width="9" stroke-linecap="round"><path d="M120 78v44M160 58v84M200 78v44"/></g></svg><button class="primary" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg> 播放发音</button><p class="sub">听到的词是什么意思？</p><div class="opts" id="opts"></div>`);
    document.getElementById('sp')!.onclick=()=>speak(w.idn,true); speak(w.idn);
    options(shuffle([w,...sameScene()]).map(x=>({label:x.zh,ok:x.id===w.id})),t,`${w.idn} = ${w.zh}`);
  } else if(t.type==='image'){ app.innerHTML=head('图片配对',`<h2 class="big">${esc(w.idn)}</h2><p class="sub">哪个画面对应这个词？</p><div class="opts grid2" id="opts"></div>`);
    options(shuffle([w,...sameScene()]).map(x=>({label:x.zh, svg:illustration(x,'illus small'),ok:x.id===w.id})),t,w.zh);
  } else if(t.type==='spelling'||t.type==='recall'){
    const clue=t.type==='spelling'?`${illustration(w)}<p class="pron">${esc(w.zh)} · ${w.idn.replace(/[a-z]/gi,'_ ')}</p>`:`<h2 class="big">${esc(w.zh)}</h2><p class="sub">不看选项，自己写出印尼语</p>`;
    app.innerHTML=head(t.type==='spelling'?'拼写':'主动回忆',`${clue}<input id="ans" autocomplete="off" autocapitalize="none" placeholder="输入印尼语"><button class="primary" id="check">检查</button>`);
    const input=document.getElementById('ans') as HTMLInputElement; input.focus();
    const go=()=>{ if(answered)return; feedback(normalize(input.value)===normalize(w.idn),t,`${w.idn} = ${w.zh}`); };
    document.getElementById('check')!.onclick=go; input.onkeydown=e=>{if(e.key==='Enter')go();};
  } else { const cloze=w.example.replace(new RegExp(w.idn,'i'),'____');
    app.innerHTML=head('场景填空',`${illustration(w)}<h2 class="mid">${esc(cloze)}</h2><p class="sub">${esc(w.exampleZh)}</p><div class="opts" id="opts"></div>`);
    options(shuffle([w,...sameScene()]).map(x=>({label:x.idn,ok:x.id===w.id})),t,w.example); } }
function options(opts:{label:string;ok:boolean;svg?:string}[],t:Task,answer:string){ const box=document.getElementById('opts')!;
  box.innerHTML=opts.map((o,i)=>`<button class="opt" data-i="${i}">${o.svg||''}<span>${esc(o.label)}</span></button>`).join('');
  box.querySelectorAll('.opt').forEach(b=>{(b as HTMLElement).onclick=()=>{ if(answered)return; const o=opts[Number((b as HTMLElement).dataset.i)]; b.classList.add(o.ok?'ok':'bad'); feedback(o.ok,t,answer); };}); }
function feedback(ok:boolean,t:Task,answer:string){ answered=true; const ms=Date.now()-taskStart; const fb=document.getElementById('fb')!;
  if(!ok){ fb.innerHTML=`<p class="wrong">✗ 正确答案：${esc(answer)}</p><button class="primary" id="cont">继续</button>`;
    document.getElementById('cont')!.onclick=()=>commit(ok,false,ms,t); return; }
  fb.innerHTML=`<p class="right">✓ ${esc(answer)}</p><p class="note">刚才你是真想起来，还是有点猜？</p>
  <div class="row2"><button class="opt" id="sure">确定想起来</button><button class="opt" id="guess">有点猜</button></div>`;
  document.getElementById('sure')!.onclick=()=>commit(ok,false,ms,t);
  document.getElementById('guess')!.onclick=()=>commit(ok,true,ms,t); }
async function commit(ok:boolean,guessed:boolean,ms:number,t:Task){ const grade=gradeOf(ok,guessed,ms,t.type);
  if(t.kind==='word'){ const cs=state.cards[t.itemId]||await newCardState(); state.cards[t.itemId]=await applyReview(cs,grade,t.type,ok,guessed); }
  state.logs.push({at:new Date().toISOString(),item:t.itemId,type:t.type,ok,grade,guessed,ms}); if(state.logs.length>5000)state.logs=state.logs.slice(-5000);
  sessionResults.push({ok,guessed});
  if(!ok) queue.splice(Math.min(qi+3,queue.length),0,{...t,type:'choice'});
  await persist(); qi++; render(); }
async function finish(){ state.sessions++; state.totalMs+=Date.now()-sessionStart; await persist();
  if(state.settings.supabaseUrl&&state.settings.syncCode){ try{await syncPush(state);}catch{} }
  const ok=sessionResults.filter(r=>r.ok).length, g=sessionResults.filter(r=>r.guessed).length; const st=stats(state);
  app.innerHTML=`<section class="hero"><p class="eyebrow">本轮完成</p><h1>${ok}/${sessionResults.length} 答对</h1>
  <p class="sub">其中猜对 ${g} 个，系统已按「没真记住」安排更早复习。长期记住 ${st.mastery.longterm} 词，基本掌握 ${st.mastery.familiar} 词。</p>
  <button class="primary" id="home">回首页</button></section>`;
  document.getElementById('home')!.onclick=()=>{view='home';render();};
  view='home'; document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',(t as HTMLElement).dataset.v==='home')); }
function library(){ app.innerHTML=`<h1 class="page">词库</h1><input id="q" placeholder="搜索印尼语或中文"><div id="list"></div>`;
  const draw=(q='')=>{ const list=WORDS.filter(w=>!q||w.idn.includes(q.toLowerCase())||w.zh.includes(q));
    document.getElementById('list')!.innerHTML=list.map(w=>{const m=mastery(state.cards[w.id]);
    const label={new:'未学',learning:'学习中',familiar:'基本掌握',longterm:'长期记住'}[m];
    return `<div class="wordrow">${illustration(w,'thumb')}<div><b>${esc(w.idn)}</b><span>${esc(w.zh)} · ${sceneName(w.scene)}</span></div><em class="${m}">${label}</em><button class="spk" data-w="${esc(w.idn)}"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button></div>`;}).join('')||'<p class="note">没有匹配的词</p>';
    document.querySelectorAll('.spk').forEach(b=>{(b as HTMLElement).onclick=()=>speak((b as HTMLElement).dataset.w!,true);}); };
  draw(); (document.getElementById('q') as HTMLInputElement).oninput=e=>draw((e.target as HTMLInputElement).value.trim()); }
function statsView(){ const st=stats(state);
  const weak=WORDS.filter(w=>(state.cards[w.id]?.wrong||0)>0).sort((a,b)=>state.cards[b.id].wrong-state.cards[a.id].wrong).slice(0,8);
  app.innerHTML=`<h1 class="page">掌握程度</h1>
  <section class="grid3"><div class="metric"><b>${st.mastery.longterm}</b><span>长期记住</span></div><div class="metric"><b>${st.mastery.familiar}</b><span>基本掌握</span></div><div class="metric"><b>${st.mastery.learning}</b><span>学习中</span></div></section>
  <section class="card"><div class="row"><span>近期正确率</span><b>${st.acc===null?'—':st.acc+'%'}</b></div>
  <div class="row"><span>猜对占比</span><b>${st.guessRate}%</b></div><div class="row"><span>现在到期复习</span><b>${st.due} 词</b></div><div class="row"><span>下次复习</span><b>${st.nextDue?st.nextDue.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—'}</b></div>
  <div class="row"><span>累计学习</span><b>${st.sessions} 轮 · ${st.minutes} 分钟</b></div>
  <p class="note">核心成绩是长期保留和能主动用出来，不是打卡天数。中断多久回来进度都在，自动从到期复习接着排，不补课。</p></section>
  <section class="card"><h3>最容易忘的词</h3>${weak.length?weak.map(w=>`<div class="row"><span>${esc(w.idn)} · ${esc(w.zh)}</span><b>错 ${state.cards[w.id].wrong} 次</b></div>`).join(''):'<p class="note">还没有错题记录</p>'}</section>`; }
function settingsView(){ const s=state.settings;
  app.innerHTML=`<h1 class="page">设置</h1>
  <section class="card"><h3>每日学习</h3>
  <label>每轮时长（分钟）<select id="minutes">${[5,8,10,15,20,30].map(m=>`<option ${m===s.minutes?'selected':''}>${m}</option>`).join('')}</select></label>
  <label>提醒时间<input type="time" id="reminder" value="${s.reminder}"></label>
  <label class="check"><input type="checkbox" id="silent" ${s.silent?'checked':''}> 静音模式（办公室学习，不自动发音）</label>
  <div class="row2"><button class="opt" id="notify">开启浏览器提醒</button><button class="opt" id="ics">下载每日提醒日历</button></div><p class="note" id="msg"></p></section>
  <section class="card"><h3>数据备份</h3><div class="row2"><button class="opt" id="export">导出备份</button>
  <label class="opt file">导入备份<input type="file" id="import" accept=".json" hidden></label></div>
  <p class="note">数据存在这台设备的浏览器里（IndexedDB），离线可用。换设备用导出/导入，或下面的云同步。</p></section>
  <section class="card"><h3>手机电脑同步（可选，免费）</h3>
  <label>Supabase 项目地址<input id="sburl" placeholder="https://xxx.supabase.co" value="${esc(s.supabaseUrl)}"></label>
  <label>anon key<input id="sbkey" placeholder="eyJ..." value="${esc(s.supabaseKey)}"></label>
  <label>同步码（自己设一串，别告诉别人）<input id="sbcode" placeholder="例如 wang-learn-2026-xxxx" value="${esc(s.syncCode)}"></label>
  <div class="row2"><button class="opt" id="push">推送到云端</button><button class="opt" id="pull">从云端拉取</button></div>
  <p class="note">建表 SQL 在项目 README 里，一次设置。填好后每轮学完自动推送。</p></section>
  <section class="card"><h3>安装</h3><p class="note">安卓 Chrome：菜单 → 安装应用。苹果 Safari：分享 → 添加到主屏幕。Windows Chrome/Edge：地址栏右侧安装图标。</p>
  ${deferredInstall?'<button class="primary" id="install2">现在安装</button>':''}</section>`;
  const msg=(t:string)=>{document.getElementById('msg')!.textContent=t;};
  const save=async()=>{ s.minutes=Number((document.getElementById('minutes') as HTMLSelectElement).value);
    s.reminder=(document.getElementById('reminder') as HTMLInputElement).value;
    s.silent=(document.getElementById('silent') as HTMLInputElement).checked;
    s.supabaseUrl=(document.getElementById('sburl') as HTMLInputElement).value.trim();
    s.supabaseKey=(document.getElementById('sbkey') as HTMLInputElement).value.trim();
    s.syncCode=(document.getElementById('sbcode') as HTMLInputElement).value.trim(); await persist(); };
  app.querySelectorAll('input:not([type=file]),select').forEach(el=>el.addEventListener('change',save));
  document.getElementById('export')!.onclick=()=>exportJSON(state);
  (document.getElementById('import') as HTMLInputElement).onchange=async e=>{ const f=(e.target as HTMLInputElement).files?.[0]; if(!f)return;
    try{ state=await importJSON(f); await persist(); view='home'; render(); }catch(err:any){ msg(err.message);} };
  document.getElementById('push')!.onclick=async()=>{ await save(); try{await syncPush(state); msg('已推送到云端');}catch(err:any){msg(err.message);} };
  document.getElementById('pull')!.onclick=async()=>{ await save(); try{ state=await syncPull(state); await persist(); view='home'; render(); }catch(err:any){msg(err.message);} };
  document.getElementById('notify')!.onclick=async()=>{ if(!('Notification' in window)){msg('这个浏览器不支持通知');return;}
    const p=await Notification.requestPermission(); msg(p==='granted'?'提醒已开启，应用打开时到点会提醒':'通知未授权，可用日历提醒'); };
  document.getElementById('ics')!.onclick=()=>{ const [h,m]=s.reminder.split(':');
    const ics=['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT',`DTSTART:20260101T${h.padStart(2,'0')}${m.padStart(2,'0')}00`,'RRULE:FREQ=DAILY','SUMMARY:印尼语学习 5-10 分钟','END:VEVENT','END:VCALENDAR'].join('\r\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})); a.download='learning-reminder.ics'; a.click(); };
  const i2=document.getElementById('install2'); if(i2)i2.onclick=()=>deferredInstall.prompt(); }
async function boot(){ state=await loadState();
  document.querySelectorAll('.tab').forEach(t=>{(t as HTMLElement).onclick=()=>{view=(t as HTMLElement).dataset.v!; render();};});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault(); deferredInstall=e; if(view==='home'||view==='settings')render();});
  if('serviceWorker' in navigator){ try{ await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);}catch{} }
  setInterval(()=>{ const now=new Date(); const hhmm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    if(hhmm===state.settings.reminder&&'Notification' in window&&Notification.permission==='granted'&&stats(state).due>0)
      new Notification('印尼语复习时间',{body:`有 ${stats(state).due} 个词到期，5 分钟搞定`}); },60000);
  render(); }
boot();
