import { describe, it, expect } from 'vitest';
import { WORDS, SENTENCES } from '../src/data';
import { freshState, buildSession, gradeOf, applyReview, newCardState, mastery, adaptiveNewCount, dueAt } from '../src/engine';

describe('词库完整性',()=>{
  it('100词30句，无重复',()=>{ expect(WORDS.length).toBe(100); expect(SENTENCES.length).toBe(30);
    expect(new Set(WORDS.map(w=>w.id)).size).toBe(100);
    for(const w of WORDS){ expect(w.idn&&w.zh&&w.example&&w.place).toBeTruthy(); } });
});
describe('猜对识别',()=>{
  it('答错Again，猜对Hard，产出快Easy',()=>{ expect(gradeOf(false,false,1000,'choice')).toBe(1);
    expect(gradeOf(true,true,1000,'choice')).toBe(2);
    expect(gradeOf(true,false,30000,'choice')).toBe(2);
    expect(gradeOf(true,false,3000,'recall')).toBe(4);
    expect(gradeOf(true,false,3000,'choice')).toBe(3); });
});
describe('FSRS调度',()=>{
  it('答对后到期时间推后，答错更早回来',async()=>{
    const now=new Date('2026-12-24T00:00:00Z'); const cs=await newCardState(now);
    const good=await applyReview(cs,3,'recall',true,false,now);
    const again=await applyReview(cs,1,'choice',false,false,now);
    expect(dueAt(good).getTime()).toBeGreaterThan(now.getTime());
    expect(dueAt(again).getTime()).toBeLessThan(dueAt(good).getTime()); });
  it('光选对不算掌握，必须有产出证据',async()=>{
    let cs=await newCardState(); cs={...cs,fsrs:{...cs.fsrs,stability:40},seen:5,recognition:5};
    expect(mastery(cs)).toBe('learning');
    cs={...cs,production:2}; expect(mastery(cs)).toBe('longterm'); });
});
describe('自适应与会话',()=>{
  it('复习积压时不学新词',()=>{ const s=freshState(); expect(adaptiveNewCount(s,30)).toBe(0); expect(adaptiveNewCount(s,0)).toBe(5); });
  it('新用户会话=学新词+立即测',()=>{ const t=buildSession(freshState());
    expect(t.filter(x=>x.type==='learn').length).toBe(5); expect(t.length).toBe(10); });
  it('到期复习排在新词前面',async()=>{ const s=freshState(); const cs=await newCardState(new Date(Date.now()-86400000));
    s.cards[WORDS[0].id]={...cs,seen:1,fsrs:{...cs.fsrs,dueAt:new Date(Date.now()-3600000).toISOString()}};
    const t=buildSession(s); expect(t[0].itemId).toBe(WORDS[0].id); expect(t[0].isNew).toBe(false); });
});
import { LESSONS, STAGES } from '../src/lessons';
import { lessonUnlocked } from '../src/course';
describe('课程体系',()=>{
  it('四阶段，第一阶段10课，每课结构完整',()=>{ expect(STAGES.length).toBe(4); expect(LESSONS.length).toBe(10);
    for(const l of LESSONS){ expect(l.dialogue.length).toBeGreaterThanOrEqual(4);
      expect(l.vocab.length).toBeGreaterThanOrEqual(6); expect(l.pattern&&l.rule).toBeTruthy();
      expect(l.structure.length).toBeGreaterThanOrEqual(2);
      expect(l.substitution.options).toContain(l.substitution.answer);
      expect(l.listening.options).toContain(l.listening.answer);
      expect(l.scene.options).toContain(l.scene.answer);
      expect(l.build.tokens.join(' ').toLowerCase().split(' ').sort())
        .toEqual(l.build.answer.toLowerCase().split(' ').sort()); } });
  it('掌握门控：未过70分不解锁下一课',()=>{ const s=freshState();
    expect(lessonUnlocked(s,0)).toBe(true); expect(lessonUnlocked(s,1)).toBe(false);
    s.lessons={'l1':{score:60,at:'',attempts:1}}; expect(lessonUnlocked(s,1)).toBe(false);
    s.lessons={'l1':{score:80,at:'',attempts:1}}; expect(lessonUnlocked(s,1)).toBe(true); });
  it('螺旋复用：后课复用前课核心词',()=>{ const early=new Set(LESSONS[0].vocab.map(v=>v.idn));
    const later=LESSONS.slice(1).flatMap(l=>l.dialogue.map(d=>d.idn.toLowerCase())).join(' ');
    expect([...early].filter(w=>later.includes(w)).length).toBeGreaterThanOrEqual(3); });
});
