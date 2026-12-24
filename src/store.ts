import { type State, freshState } from './engine';
const DB='lifelong-learning', STORE='kv', KEY='state-v1';
function db():Promise<IDBDatabase>{return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export async function loadState():Promise<State>{
  try{ const d=await db(); const v=await new Promise<any>((res,rej)=>{const q=d.transaction(STORE).objectStore(STORE).get(KEY);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});
    if(v&&v.v===1) return {...freshState(),...v,settings:{...freshState().settings,...v.settings}};
  }catch{}
  const ls=localStorage.getItem(KEY); if(ls){try{return JSON.parse(ls);}catch{}}
  return freshState();
}
export async function saveState(s:State){ s.updatedAt=new Date().toISOString();
  try{ const d=await db(); await new Promise<void>((res,rej)=>{const tx=d.transaction(STORE,'readwrite');tx.objectStore(STORE).put(JSON.parse(JSON.stringify(s)),KEY);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);}); }catch{}
  try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}
}
export function exportJSON(s:State){ const blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`learning-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href); }
export async function importJSON(file:File):Promise<State>{ const t=await file.text(); const v=JSON.parse(t); if(v.v!==1||!v.cards) throw new Error('不是有效的备份文件'); return {...freshState(),...v}; }
/** 可选 Supabase 同步：用户自己的免费项目，表 learning_sync(id text pk, data jsonb, updated_at timestamptz) */
export async function syncPush(s:State){ const {supabaseUrl,supabaseKey,syncCode}=s.settings; if(!supabaseUrl||!supabaseKey||!syncCode) throw new Error('先填 Supabase 地址、anon key 和同步码');
  const r=await fetch(`${supabaseUrl.replace(/\/$/,'')}/rest/v1/learning_sync`,{method:'POST',headers:{apikey:supabaseKey,Authorization:`Bearer ${supabaseKey}`,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:syncCode,data:s,updated_at:new Date().toISOString()})});
  if(!r.ok) throw new Error(`同步失败 ${r.status}`); }
export async function syncPull(s:State):Promise<State>{ const {supabaseUrl,supabaseKey,syncCode}=s.settings; if(!supabaseUrl||!supabaseKey||!syncCode) throw new Error('先填 Supabase 地址、anon key 和同步码');
  const r=await fetch(`${supabaseUrl.replace(/\/$/,'')}/rest/v1/learning_sync?id=eq.${encodeURIComponent(syncCode)}&select=data`,{headers:{apikey:supabaseKey,Authorization:`Bearer ${supabaseKey}`}});
  if(!r.ok) throw new Error(`拉取失败 ${r.status}`); const rows=await r.json(); if(!rows.length) throw new Error('云端还没有数据，先在另一台设备推送');
  return {...freshState(),...rows[0].data}; }
