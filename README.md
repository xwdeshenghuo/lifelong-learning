# 个人终身学习系统

独立运行的 PWA：印尼语优先，后续英语/监理工程师/一建机电/注册安全工程师模块。
不依赖 Muse、不依赖实时大模型、零新增费用。源码与学习数据归用户掌控。

## 已实现（基础版 v1）
- 100 个高频印尼语词（问候/办公室/工地/宿舍食堂/出行/时间数字）+ 30 个场景对话句，例句原创
- FSRS 间隔重复（ts-fsrs，MIT），到期复习优先，自适应新词量，错题自动强化
- 题型：场景图学词、选意思、听音辨义、图片配对、拼写、主动回忆、场景填空、场景对话
- 真记住 vs 猜对：答对后自报确定/猜，猜对按 Hard 排更早复习；掌握判定必须有拼写/主动回忆证据，选对不算
- 纯代码 SVG 插画（场景底图+词义物件），无 AI 生图、无第三方素材
- 发音：系统 TTS（id-ID），静音模式支持办公室学习，不强制麦克风
- 数据：IndexedDB 本地持久化，离线可用（Service Worker），导出/导入 JSON 备份
- 同步（可选）：Supabase 免费项目 REST 同步，见下
- 深色/浅色、手机/平板/电脑适配、PWA 安装

## 设计规范
字体层级 34/30/24/17/15/13；色彩 Apple 蓝 #0071e3、绿 #248a3d、红 #d70015；
间距 8pt 体系；圆角 12/14/20；动效 240ms ease-out，尊重 prefers-reduced-motion。
拒绝大面积渐变、玻璃拟态、卡片堆砌。插画统一线条与色板，场景固定位置助空间记忆。

## 本地运行
```bash
npm install
npm run dev      # 开发
npm test         # 单元测试（词库/猜对识别/FSRS/自适应）
npm run build    # 构建到 dist/，136KB
npm run preview  # 预览构建产物
```

## 部署
静态站，任意免费静态托管：GitHub Pages / Cloudflare Pages。
构建命令 `npm run build`，输出目录 `dist`。

## Supabase 同步（可选，一次设置）
在自己的 Supabase 免费项目 SQL Editor 执行：
```sql
create table learning_sync(id text primary key, data jsonb, updated_at timestamptz);
alter table learning_sync enable row level security;
create policy "anon rw" on learning_sync for all using (true) with check (true);
```
然后在应用「设置」填项目地址、anon key、自设同步码（相当于密码，别外泄）。
注意：同步码知道的人能读写该行数据，请设长随机串。

## 路线图
1. 基础版验收（本版）：100词/30句/FSRS/持久化/离线/移动+桌面视觉验收
2. ✅ 三维办公室场景已上线（Three.js 纯代码建模，25 个可学习物品固定位置，
   探索/找物品/听音找物/回忆名称四模式，接入同一 FSRS 记录，WebGL 不可用时二维列表替代，低帧率自动降分辨率）
   课程主线：四阶段体系，第一阶段10节原创课已上线（70分门控解锁）
3. 验收通过后复用架构扩展：宿舍、食堂、超市、施工现场、会议室、街道、机场
4. 词库扩充、英语等模块（场景与词库解耦，换语言不重建模）
5. 按真实学习数据优化教学（保留率、猜对率、错题分布）
