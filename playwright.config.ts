import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir:'tests', testMatch:'e2e.spec.ts', timeout:60000,
  use:{ baseURL:'http://localhost:4173' },
  projects:[
    {name:'mobile', use:{...devices['Pixel 7']}},
    {name:'desktop', use:{...devices['Desktop Chrome'], viewport:{width:1280,height:800}}},
  ],
  webServer:{ command:'npm run preview -- --port 4173', port:4173, reuseExistingServer:true },
});
