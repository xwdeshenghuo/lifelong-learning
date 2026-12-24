import { LESSONS, STAGES, type Lesson, lessonVocabId } from './lessons';
import { type State, applyReview, newCardState, normalize } from './engine';
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
const shuffle=<T,>(a:T[])=>a.map(x=>[Math.random(),x] as const).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
export interface CourseCtx{ state:State; speak:(t:string,manual?:boolean)=>void; persist:()=>Promise<void>; goHome:()=>void }
export function lessonUnlocked(state:State,idx:number){ if(idx===0)return true; const prev=LESSONS[idx-1]; return (state.lessons?.[prev.id]?.score||0)>=70; }
export function renderCourse(app:HTMLElement,ctx:CourseCtx){
  const {state}=ctx;
  app.innerHTML=`<h1 class="page">课程</h1><p class="sub">系统化递进：先理解语言逻辑，再组句交流。上一课掌握≥70分解锁下一课，忘的自动进复习。</p>
  ${STAGES.map(st=>`<section class="card"><h3>第${st.no}阶段 · ${st.name}</h3><p class="note">${st.status}</p>
    ${st.no===1?LESSONS.map((l,i)=>{const rec=state.lessons?.[l.id];const un=lessonUnlocked(state,i);
      return `<div class="row"><span>第${l.no}课 ${esc(l.title)}<br><span class="note">${esc(l.goal)}</span></span>
      ${un?`<button class="opt small-btn" data-lesson="${i}">${rec?`已学 ${rec.score}分 · 再学`:'开始'}</button>`:'<em>未解锁</em>'}</span></div>`;}).join(''):''}
  </section>`).join('')}`;
  app.querySelectorAll('[data-lesson]').forEach(b=>{(b as HTMLElement).onclick=()=>playLesson(app,ctx,LESSONS[Number((b as HTMLElement).dataset.lesson)]);});
}
function playLesson(app:HTMLElement,ctx:CourseCtx,l:Lesson){
  const {state,speak}=ctx; let step=0; const results:boolean[]=[];
  const steps=['情景对话','核心新词','句型与规律','句型替换','听力理解','主动回忆','独立组句','场景应用','自由组句'];
  function shell(body:string){ app.innerHTML=`<p class="eyebrow">第${l.no}课 ${esc(l.title)} · ${steps[step]}（${step+1}/${steps.length}）</p>
    <div class="bar slim"><i style="width:${Math.round(step/steps.length*100)}%"></i></div>${body}`; }
  function next(){ step++; render(); }
  function graded(ok:boolean,answer:string){
    results.push(ok);
    const fb=document.getElementById('fb')!;
    fb.innerHTML=`<p class="${ok?'right':'wrong'}">${ok?'✓':'✗ 正确答案：'} ${esc(answer)}</p><button class="primary" id="cont">继续</button>`;
    document.getElementById('cont')!.onclick=next;
  }
  function opts(list:string[],answer:string){
    const box=document.getElementById('opts')!;
    box.innerHTML=shuffle(list).map(o=>`<button class="opt" data-v="${esc(o)}">${esc(o)}</button>`).join('');
    box.querySelectorAll('.opt').forEach(b=>{(b as HTMLElement).onclick=()=>graded((b as HTMLElement).dataset.v===answer,answer);});
  }
  async function finish(){
    const score=Math.round(results.filter(Boolean).length/results.length*100);
    state.lessons=state.lessons||{};
    const prev=state.lessons[l.id];
    state.lessons[l.id]={score:Math.max(score,prev?.score||0),at:new Date().toISOString(),attempts:(prev?.attempts||0)+1};
    // 本课词汇接入 FSRS：通过=Good，未通过=Again 自动强化
    for(const v of l.vocab){ const id=lessonVocabId(l.id,v.idn); const cs=state.cards[id]||await newCardState();
      state.cards[id]=await applyReview(cs,score>=70?3:1,'recall',score>=70,false); }
    await ctx.persist();
    const idx=LESSONS.findIndex(x=>x.id===l.id);
    app.innerHTML=`<section class="hero"><p class="eyebrow">第${l.no}课完成</p><h1>${score} 分</h1>
    <p class="sub">${score>=70?`已掌握，下一课「${LESSONS[idx+1]?.title||'第一阶段完成'}」已解锁。本课词汇已排入间隔复习。`:'还没掌握（需≥70分），本课词汇已自动强化复习，再学一遍本课。'}</p>
    <button class="primary" id="back">回课程列表</button></section>`;
    document.getElementById('back')!.onclick=()=>renderCourse(app,ctx);
  }
  function render(){
    if(step>=steps.length) return finish();
    if(step===0){ shell(`<section class="card">${l.dialogue.map(d=>`<div class="dlg"><b>${d.who}</b><div><p class="dlg-idn">${esc(d.idn)} <button class="spk" data-say="${esc(d.idn)}"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button></p><p class="note">${esc(d.zh)}</p></div></div>`).join('')}
      <button class="primary" id="next">听懂了，下一步</button></section>`);
      app.querySelectorAll('[data-say]').forEach(b=>{(b as HTMLElement).onclick=()=>speak((b as HTMLElement).dataset.say!,true);});
      speak(l.dialogue[0].idn);
      document.getElementById('next')!.onclick=next;
    } else if(step===1){ shell(`<section class="card"><h3>核心新词（点词听发音）</h3>
      ${l.vocab.map(v=>`<div class="row"><span><b>${esc(v.idn)}</b> · ${esc(v.zh)}</span><button class="spk" data-say="${esc(v.idn)}"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button></div>`).join('')}
      <button class="primary" id="next">下一步</button></section>`);
      app.querySelectorAll('[data-say]').forEach(b=>{(b as HTMLElement).onclick=()=>speak((b as HTMLElement).dataset.say!,true);});
      document.getElementById('next')!.onclick=next;
    } else if(step===2){ shell(`<section class="card center-card"><p class="eyebrow">核心句型</p><h2 class="mid">${esc(l.pattern)}</h2>
      <div class="structure">${l.structure.map(s=>`<div class="chip"><b>${esc(s.text)}</b><span>${esc(s.role)}</span></div>`).join('<span class="plus">+</span>')}</div>
      <p class="example" style="text-align:left">${esc(l.rule)}</p><button class="primary" id="next">理解了，练一练</button></section>`);
      document.getElementById('next')!.onclick=next;
    } else if(step===3){ const q=l.substitution;
      shell(`<section class="card center-card"><p class="sub">${esc(q.zh)}</p><h2 class="mid">${esc(q.prompt)}</h2><div class="opts" id="opts"></div><div id="fb"></div></section>`);
      opts(q.options,q.answer);
    } else if(step===4){ const q=l.listening;
      shell(`<section class="card center-card"><button class="primary" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg> 播放句子</button><p class="sub">这句话是什么意思？</p><div class="opts" id="opts"></div><div id="fb"></div></section>`);
      document.getElementById('sp')!.onclick=()=>speak(q.idn,true); speak(q.idn); opts(q.options,q.answer);
    } else if(step===5){ const q=l.recall;
      shell(`<section class="card center-card"><p class="sub">用印尼语说：</p><h2 class="mid">${esc(q.zh)}</h2>
      <input id="ans" autocomplete="off" autocapitalize="none" placeholder="输入印尼语"><button class="primary" id="check">检查</button><div id="fb"></div></section>`);
      const input=document.getElementById('ans') as HTMLInputElement; input.focus();
      const go=()=>graded(normalize(input.value)===normalize(q.answer),q.answer);
      document.getElementById('check')!.onclick=go; input.onkeydown=e=>{if(e.key==='Enter')go();};
    } else if(step===6){ const q=l.build; const picked:string[]=[];
      shell(`<section class="card center-card"><p class="sub">把词块排成句子：${esc(q.zh)}</p>
      <div class="picked" id="picked">（点下面的词块）</div><div class="tokens" id="tokens">
      ${shuffle(q.tokens).map(t=>`<button class="token" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <button class="primary" id="check">检查</button><div id="fb"></div></section>`);
      app.querySelectorAll('.token').forEach(b=>{const el=b as HTMLElement; el.onclick=()=>{ if(el.classList.contains('used'))return;
        el.classList.add('used'); picked.push(el.dataset.t!);
        document.getElementById('picked')!.textContent=picked.join(' '); };});
      document.getElementById('check')!.onclick=()=>graded(normalize(picked.join(' '))===normalize(q.answer),q.answer);
    } else if(step===7){ const q=l.scene;
      shell(`<section class="card center-card"><h2 class="mid">${esc(q.prompt)}</h2><p class="sub">${esc(q.zh)}</p><div class="opts" id="opts"></div><div id="fb"></div></section>`);
      opts(q.options,q.answer);
    } else { const line=l.dialogue[l.dialogue.length-1];
      shell(`<section class="card center-card"><p class="sub">不看课文，自己组句说出来：</p><h2 class="mid">${esc(line.zh)}</h2>
      <input id="ans" autocomplete="off" autocapitalize="none" placeholder="输入完整印尼语句子"><button class="primary" id="check">检查</button><div id="fb"></div></section>`);
      const input=document.getElementById('ans') as HTMLInputElement; input.focus();
      const go=()=>graded(normalize(input.value)===normalize(line.idn),line.idn);
      document.getElementById('check')!.onclick=go; input.onkeydown=e=>{if(e.key==='Enter')go();};
    }
  }
  render();
}
