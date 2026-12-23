# ABO宇宙人格测试网站

基于 ABO 宇宙人格理论的在线人格测试平台与内容管理系统，严格遵循需求文档（PRD）中的设定概念、分类体系、20 道测试题目、12 种人格子类型完整描述以及 6 组宇宙级配对公式。

## 1. 网站架构设计

```text
abo-personality-test/
├── package.json
├── README.md
├── data/
│   └── abo.db                # 自动创建的 SQLite 数据库（基于 Node 内置 node:sqlite）
├── src/
│   ├── server.js             # 服务启动入口（默认端口 3000）
│   ├── app.js                # Express 应用工厂（支持生产运行与隔离测试）
│   ├── db/
│   │   ├── database.js       # 建表（启用外键级联）与幂等初始化种子数据
│   │   └── seedData.js       # 12 种人格类型、20 道测试题目、6 组配对公式与知识库设定原文
│   ├── services/
│   │   ├── auth.js           # scrypt 加盐哈希密码校验、DB 会话令牌 Cookie 与权限中间件
│   │   └── scoring.js        # 20 题计分、主类型与 12 子类型映射、配对公式匹配逻辑
│   └── routes/
│       ├── public.js         # /api/overview, /api/types, /api/pairings, /api/articles, /api/questions
│       ├── test.js           # /api/test/evaluate, /api/test/records CRUD
│       ├── auth.js           # /api/auth/*, /api/user/profile, /password, /account
│       └── admin.js          # 管理员 CMS：类型、题目（排序+最少20题保护）、文章、配对、用户管理
├── public/
│   ├── index.html            # 响应式单页应用外壳（本地加载 Bootstrap 5）
│   ├── css/theme.css         # 深空科幻主题、毛玻璃卡片、Alpha/Beta/Omega 语义色
│   └── js/
│       ├── api.js            # API 封装、登录态、未保存报告暂存、XSS 转义、Toast/Modal
│       ├── router.js         # History API SPA 路由
│       ├── app.js            # 入口与导航栏状态同步
│       └── views/            # home / knowledge / test / report / auth / user / admin
└── tests/
    └── api.test.js           # 自动化接口与业务规则测试套件
```

## 2. 主要页面布局方案

- **首页 (`/`)**：深空星云 Hero 区（核心定位 + 「开始测试」/「探索理论知识库」CTA + 体系数据概览）、Alpha/Beta/Omega 三大主类型介绍卡片、代表人格样本、测试特色与价值说明、用户登录/注册引导栏。
- **理论知识库 (`/knowledge/*`)**：
  - `ABO宇宙设定介绍` (`/knowledge/intro`)：基本世界观、人格理论框架、三大主类型核心定义、科学性与参考价值。
  - `人格类型解析` (`/knowledge/types`)：按主类型（全部 / Alpha / Beta / Omega）筛选展示 12 种人格类型，内置交互式 **「人格类型对比」** 横向对比面板。
  - `配对公式说明` (`/knowledge/pairings`)：配对底层原则与 6 组宇宙级配对公式（组合、适配逻辑、稳定点、翻车风险、适合类型）。
- **测试页面 (`/test`)**：测试主题「你在宇宙文明中的生存策略人格」与导语、性别选择维度、20 道星际情境选择题（支持进度条、题号导航跳转、返回修改、未答全拦截提示）。
- **结果报告页面 (`/report/preview` 或 `/report/:id`)**：主类型徽章、人格类型名称、信息素名称、性格特征标签、文字倾向摘要（不含图表）、鉴定详情、人生课题、匹配配对建议、保存结果（未登录时引导登录并返回）、复制结果摘要、重新测试。
- **登录/注册页面 (`/auth`)**：支持登录/注册切换与登录后跳回原页面（如未保存报告页）。
- **用户中心 (`/user/*`)**：个人信息编辑、测试历史（空状态提示 / 查看完整报告 / 删除记录）、账户设置（修改密码 / 密码验证注销账户）。
- **后台管理系统 (`/admin/*`)**：人格类型管理、测试题目管理（新增/编辑/上下排序/删除并强制最少保留 20 道）、知识库文章与配对公式管理、用户管理与测试记录查阅。

## 3. 技术实现路径与视觉系统

- **Liquid Glass × 深空科幻 HUD 视觉系统**：参考开源液态玻璃设计方案（多层 `backdrop-filter: blur/saturate/brightness`、伪元素 `::before` 棱镜色散边框、鼠标追踪 `::after` 高光折射、内联 SVG `#liquid-glass-filter` 滤镜定义、深空双层星场/轨道环/流光星云、悬浮液态玻璃导航胶囊及纯 CSS 信息素光球），同时为移动端与低动态偏好（`prefers-reduced-motion`）做了性能优化与优雅降级。
- **前端**：Bootstrap 5（本地托管于 `/vendor/bootstrap` 加快加载并离线可用）+ 自定义主题 CSS + 原生 ES Module 模块化视图，无冗余构建步骤。
- **后端**：Node.js v25 + Express 4 + 内置 `node:sqlite` (`DatabaseSync`)，零原生编译依赖。
- **安全设计**：`crypto.scryptSync` 随机盐哈希存储密码、`crypto.timingSafeEqual` 防时序对比、`HttpOnly; SameSite=Lax` 数据库会话 Cookie、前端全面使用 `escapeHtml()` 防范 XSS、服务端重算测试结果防止伪造。
- **严格遵循范围约束**：未实现 PRD 第 7 节排除项（无结果图表、无 PDF 导出、无海报生成、无社交平台分享/评论/社区、无第三方登录、无多语言、无用户间匹配、无统计报表、无邮件推送与付费功能）。

## 4. 启动与测试

```bash
# 1. 进入项目目录并安装依赖
cd /Users/lihan/Documents/projects/antigravity/abo-personality-test
npm install

# 2. 启动服务（默认 http://localhost:3000）
npm start

# 3. 运行自动化测试套件
npm test
```

### 默认管理员账户
- 用户名：`admin`
- 密码：`admin123`
- 登录后右上角将出现 **「后台管理」** 入口，所有后台修改保存后立即在前台生效。
