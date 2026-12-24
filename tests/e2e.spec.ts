import { test, expect } from '@playwright/test';
const BASE='http://localhost:4173/';
test('首页今日任务与开始学习', async ({page})=>{
  await page.goto(BASE);
  await expect(page.locator('h1')).toContainText('新词');
  await page.click('#start');
  await expect(page.locator('.illus')).toBeVisible();
  await expect(page.locator('h2.big')).toBeVisible();
});
test('学完一词并答题，进度持久化', async ({page})=>{
  await page.goto(BASE); await page.click('#start');
  // 5 个新词：学词页点下一个，中间穿插选择题时点第一个选项并确认
  for(let i=0;i<14;i++){
    if(await page.locator('#next').count()){ await page.click('#next'); }
    else if(await page.locator('.opt').count()){ await page.locator('.opt').first().click();
      if(await page.locator('#sure').count()) await page.click('#sure');
      else if(await page.locator('#cont').count()) await page.click('#cont'); }
    else break;
    await page.waitForTimeout(150);
  }
  await page.reload();
  await expect(page.locator('body')).toContainText('已学');
  const learned=await page.evaluate(()=>new Promise(res=>{
    const r=indexedDB.open('lifelong-learning',1);
    r.onsuccess=()=>{ const q=r.result.transaction('kv').objectStore('kv').get('state-v1');
      q.onsuccess=()=>res(Object.keys(q.result.cards).length); q.onerror=()=>res(-1); };
    r.onerror=()=>res(-1); }));
  expect(Number(learned)).toBeGreaterThan(0);
});
test('离线可用', async ({page,context})=>{
  await page.goto(BASE); await page.waitForTimeout(1200);
  await context.setOffline(true); await page.reload();
  await expect(page.locator('h1')).toBeVisible();
  await context.setOffline(false);
});
test('词库与设置页', async ({page})=>{
  await page.goto(BASE);
  await page.click('[data-v="library"]'); await expect(page.locator('.wordrow').first()).toBeVisible();
  expect(await page.locator('.wordrow').count()).toBe(100);
  await page.click('[data-v="settings"]'); await expect(page.locator('#export')).toBeVisible();
  await page.click('[data-v="stats"]'); await expect(page.locator('h1')).toContainText('掌握程度');
});
test('课程第1课完整闭环与解锁', async ({page})=>{
  await page.goto(BASE);
  await page.click('[data-v="course"]');
  await expect(page.locator('body')).toContainText('第1课 你好，我是王');
  await expect(page.locator('body')).toContainText('未解锁');
  await page.locator('[data-lesson="0"]').click();
  await expect(page.locator('body')).toContainText('Selamat pagi');
  await page.click('#next'); // 新词
  await page.click('#next'); // 句型
  await expect(page.locator('.structure')).toBeVisible();
  await page.click('#next'); // 替换
  await page.locator('.opt[data-v="Li"]').click(); await page.click('#cont');
  await page.locator('.opt[data-v="我来自中国"]').click(); await page.click('#cont'); // 听力
  await page.fill('#ans','Nama saya Wang'); await page.click('#check'); await page.click('#cont'); // 回忆
  for(const t of ['Anda','dari','mana']) await page.locator(`.token[data-t="${t}"]`).click();
  await page.click('#check'); await page.click('#cont'); // 组句
  await page.locator('.opt').first().click(); await page.click('#cont'); // 场景（任选）
  await page.fill('#ans','Saya dari Tiongkok. Senang bertemu Anda.'); await page.click('#check'); await page.click('#cont'); // 自由组句
  await expect(page.locator('h1')).toContainText('分');
  await page.click('#back');
  await expect(page.locator('body')).toContainText('已学');
});
test('3D办公室场景与找物品模式', async ({page})=>{ test.setTimeout(150000);
  await page.goto(BASE);
  await page.click('[data-v="scene"]');
  await expect(page.locator('.stage canvas')).toBeVisible({timeout:20000});
  await page.click('[data-mode="find"]');
  await expect(page.locator('#panel')).toContainText('找到这个物品');
  await page.click('[data-mode="recall"]');
  await expect(page.locator('#panel')).toContainText('隐藏名称');
});
test('导出导入与到期复习', async ({page})=>{
  await page.goto(BASE);
  await page.click('[data-v="settings"]');
  const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  const path=await dl.path(); expect(path).toBeTruthy();
  await page.setInputFiles('#import',path!);
  await page.waitForTimeout(800);
  await expect(page.locator('body')).toContainText('今日任务');
  // 注入一张已到期卡片，首页应出现复习
  await page.evaluate(async()=>{
    const state=await new Promise<any>(res=>{const r=indexedDB.open('lifelong-learning',1);
      r.onsuccess=()=>{const q=r.result.transaction('kv').objectStore('kv').get('state-v1');q.onsuccess=()=>res(q.result);};});
    const id=Object.keys(state.cards)[0]||'halo';
    state.cards[id]={fsrs:{dueAt:new Date(Date.now()-864e5).toISOString(),lastReviewAt:new Date(Date.now()-2*864e5).toISOString(),stability:2,difficulty:5},seen:3,correct:2,wrong:1,guessed:0,recognition:2,listening:0,production:0,spelling:0,lastAt:null,firstAt:null};
    await new Promise<void>(res=>{const r=indexedDB.open('lifelong-learning',1);
      r.onsuccess=()=>{const tx=r.result.transaction('kv','readwrite');tx.objectStore('kv').put(state,'state-v1');tx.oncomplete=()=>res();};});
    localStorage.setItem('state-v1',JSON.stringify(state));
  });
  await page.reload(); await page.waitForTimeout(900);
  await expect(page.locator('body')).toContainText('复习');
});
