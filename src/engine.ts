import { DefaultScheduler, Rating } from 'ts-fsrs';
import { WORDS, SENTENCES, type Word } from './data';
import { LESSONS, lessonVocabId } from './lessons';
import { OFFICE_ITEMS, sceneWordId } from './officeData';
export const LESSON_WORDS:Word[]=LESSONS.flatMap(l=>l.vocab.map(v=>({id:lessonVocabId(l.id,v.idn),idn:v.idn,zh:v.zh,emoji:'',scene:'kantor',example:l.dialogue[0].idn,exampleZh:l.dialogue[0].zh,place:`第${l.no}课 · ${l.title}`})));
export const SCENE_WORDS:Word[]=OFFICE_ITEMS.map(i=>({id:sceneWordId(i.key),idn:i.idn,zh:i.zh,emoji:'',scene:'kantor',example:i.example,exampleZh:i.exampleZh,place:`3D办公室 · ${i.zh}的固定位置`}));
export const ALL_WORDS=[...WORDS,...LESSON_WORDS,...SCENE_WORDS];

export type Grade = 1|2|3|4;
export interface CardState {
  fsrs: any; // serialized ts-fsrs card (dates as ISO strings)
  seen:number; correct:number; wrong:number; guessed:number;
  recognition:number; listening:number; production:number; spelling:number;
  lastAt:string|null; firstAt:string|null;
}
export interface LogEntry { at:string; item:string; type:string; ok:boolean; grade:number; guessed:boolean; ms:number }
export interface State {
  v:1; cards:Record<string,CardState>; logs:LogEntry[];
  settings:{ minutes:number; reminder:string; silent:boolean; supabaseUrl:string; supabaseKey:string; syncCode:string };
  sessions:number; totalMs:number; updatedAt:string; lessons?:Record<string,{score:number;at:string;attempts:number}>;
}
export const freshState=():State=>({v:1,cards:{},logs:[],settings:{minutes:8,reminder:'20:30',silent:false,supabaseUrl:'',supabaseKey:'',syncCode:''},sessions:0,totalMs:0,updatedAt:new Date().toISOString()});

let schedulerP:Promise<any>|null=null;
export function scheduler(){ if(!schedulerP) schedulerP=DefaultScheduler({desiredRetention:0.9,enableFuzz:false,learningSteps:['1m','10m'],relearningSteps:['10m']}); return schedulerP; }
function revive(c:any){ const o={...c}; for(const k of Object.keys(o)){ if(typeof o[k]==='string' && /^\d{4}-\d{2}-\d{2}T/.test(o[k])) o[k]=new Date(o[k]); } return o; }
function serialize(c:any){ const o:any={}; for(const [k,v] of Object.entries(c)) o[k]= v instanceof Date? v.toISOString(): v; return o; }

export async function newCardState(now=new Date()):Promise<CardState>{
  const s=await scheduler(); const card=s.newCard({now});
  return {fsrs:serialize(card),seen:0,correct:0,wrong:0,guessed:0,recognition:0,listening:0,production:0,spelling:0,lastAt:null,firstAt:null};
}
/** 真记住 vs 猜对：答错=Again；猜对/很慢=Hard；正常答对=Good；主动产出且快且确定=Easy */
export function gradeOf(ok:boolean, guessed:boolean, ms:number, type:string):Grade{
  if(!ok) return 1;
  if(guessed || ms>20000) return 2;
  if((type==='recall'||type==='spelling'||type==='dialogue') && ms<8000) return 4;
  return 3;
}
export async function applyReview(cs:CardState, grade:Grade, type:string, ok:boolean, guessed:boolean, now=new Date()):Promise<CardState>{
  const s=await scheduler();
  const rating=[Rating.Again,Rating.Hard,Rating.Good,Rating.Easy][grade-1];
  const res=s.review({card:revive(cs.fsrs),grade:rating,now});
  const n:CardState={...cs,fsrs:serialize(res.card),seen:cs.seen+1,correct:cs.correct+(ok?1:0),wrong:cs.wrong+(ok?0:1),guessed:cs.guessed+(guessed&&ok?1:0),lastAt:now.toISOString(),firstAt:cs.firstAt||now.toISOString()};
  if(ok){ if(type==='choice'||type==='image')n.recognition++; if(type==='listening')n.listening++; if(type==='recall'||type==='dialogue')n.production++; if(type==='spelling')n.spelling++; }
  return n;
}
export function dueAt(cs:CardState):Date{ return new Date(cs.fsrs.dueAt||cs.fsrs.due||Date.now()); }
export function stability(cs:CardState):number{ return Number(cs.fsrs.stability||0); }
export async function retrievability(cs:CardState, now=new Date()):Promise<number>{
  if(!cs.lastAt) return 0; const s=await scheduler();
  const elapsed=Math.max(0,(now.getTime()-new Date(cs.lastAt).getTime())/86400000);
  try{ return s.model.forgettingCurve(revive(cs.fsrs),elapsed); }catch{ const st=stability(cs)||1; return Math.exp(-elapsed/(st*9)); }
}
export type Mastery='new'|'learning'|'familiar'|'longterm';
export function mastery(cs?:CardState):Mastery{
  if(!cs||cs.seen===0) return 'new';
  const prod=cs.production+cs.spelling;
  if(stability(cs)>=30 && prod>=2) return 'longterm';       // 长期记住必须有主动产出证据，光选对不算
  if(stability(cs)>=7 && prod>=1) return 'familiar';
  return 'learning';
}
/** 自适应新词量：复习积压多/近期正确率低 → 少学新词；状态好 → 多学 */
export function adaptiveNewCount(state:State, dueCount:number):number{
  const recent=state.logs.slice(-30);
  if(dueCount>25) return 0;
  if(!recent.length) return dueCount>15?2:5;
  const acc=recent.filter(l=>l.ok).length/recent.length;
  if(dueCount>15||acc<0.6) return 2;
  if(acc<0.75) return 3;
  if(acc>0.9&&dueCount<5) return 8;
  return 5;
}
export interface Task{ itemId:string; kind:'word'|'sentence'; type:string; isNew:boolean }
const TYPES=['choice','listening','image','spelling','recall','dialogue'];
export function buildSession(state:State, now=new Date()):Task[]{
  const due=ALL_WORDS.filter(w=>{const c=state.cards[w.id];return c&&c.seen>0&&dueAt(c)<=now;})
    .sort((a,b)=>dueAt(state.cards[a.id]).getTime()-dueAt(state.cards[b.id]).getTime());
  const fresh=WORDS.filter(w=>!state.cards[w.id]||state.cards[w.id].seen===0);
  const nNew=Math.min(adaptiveNewCount(state,due.length),fresh.length);
  const tasks:Task[]=[];
  // 优先复习旧知识
  for(const w of due.slice(0,30)){ const c=state.cards[w.id]; tasks.push({itemId:w.id,kind:'word',type:TYPES[c.seen%TYPES.length],isNew:false}); }
  // 新词：先学（场景图+发音+例句）再立即测一次
  for(const w of fresh.slice(0,nNew)){ tasks.push({itemId:w.id,kind:'word',type:'learn',isNew:true}); tasks.push({itemId:w.id,kind:'word',type:'choice',isNew:true}); }
  // 场景对话：轮换句子，已学词过半后加入
  const learned=WORDS.length-fresh.length;
  if(learned>=10){ const idx=state.sessions%SENTENCES.length; tasks.push({itemId:SENTENCES[idx].id,kind:'sentence',type:'dialogue',isNew:false}); }
  return tasks;
}
export function stats(state:State){
  const cards=Object.values(state.cards);
  const m={new:0,learning:0,familiar:0,longterm:0};
  for(const w of WORDS) m[mastery(state.cards[w.id])]++;
  const due=ALL_WORDS.filter(w=>{const c=state.cards[w.id];return c&&c.seen>0&&dueAt(c)<=new Date();}).length;
  const future=ALL_WORDS.map(w=>state.cards[w.id]).filter(c=>c&&c.seen>0).map(c=>dueAt(c).getTime()).filter(t=>t>Date.now());
  const nextDue=future.length?new Date(Math.min(...future)):null;
  const recent=state.logs.slice(-50);
  const acc=recent.length?Math.round(recent.filter(l=>l.ok).length/recent.length*100):null;
  const guessRate=recent.length?Math.round(recent.filter(l=>l.guessed).length/recent.length*100):0;
  return {mastery:m,due,nextDue,acc,guessRate,learned:cards.filter(c=>c.seen>0).length,total:WORDS.length,sessions:state.sessions,minutes:Math.round(state.totalMs/60000)};
}
export function normalize(s:string){return s.toLowerCase().trim().replace(/[.!?,]/g,'').replace(/\s+/g,' ');}
export function syllables(w:string){return w.replace(/([aeiou])([^aeiou\s])/gi,'$1-$2').replace(/--/g,'-');}
