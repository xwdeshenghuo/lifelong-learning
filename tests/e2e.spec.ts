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
