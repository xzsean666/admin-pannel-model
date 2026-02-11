# ChangeLog

## [Unreleased] - 2026-02-11

### Fixed
- **网络选择器权限过滤**: 修复了非管理员用户在 Futures Strategies 页面可以看到并选择所有网络的问题。现在网络下拉框只显示用户被授权的网络（`privileges.networks`），管理员用户不受限制。
  - `FuturesStrategies.vue`: 引入 `useUserPermissions`，在 `fetchNetworks` 中根据用户权限过滤网络列表。
- **API 权限过滤漏洞**: 修复了无权限用户可以看到所有 Binance 账户数据的安全漏洞。
  - `futures-accounts.get.ts`: 根据 JWT 中的 `privileges.futureAccounts` 过滤返回的账户数据，非管理员用户只能看到被授权的账户。
  - `combined_orders/[userId].get.ts`: 添加权限检查，非管理员用户只能查看被授权账户的订单。
  - `account-stats/[userId].get.ts`: 添加权限检查，非管理员用户只能查看被授权账户的风险数据。
- **客户端路由权限绕过**: 修复了用户通过直接输入 URL 绕过导航栏权限检查的问题。
  - `auth.global.ts`: 新增页面级权限校验，根据路由映射检查用户的权限，无权限用户重定向到 `/no-access` 页面。
- **backtest-reports API 无认证漏洞**: `/api/backtest-reports/` 全部接口之前完全无需认证即可访问，任何人可以查看回测报告列表、详情、下载策略代码和日志。
  - `server/middleware/auth.ts`: 扩大 JWT 认证保护范围，从只保护 `/api/v1/` 扩大到所有 `/api/` 路由（排除 `/api/auth/` 和 `/api/admin/`）。
  - `backtest-reports/index.get.ts`、`[id].get.ts`、`[id]/code.get.ts`、`[id]/logs.get.ts`: 全部添加用户认证和 `privileges.backtest` 权限检查。
- **all-quant-stats 权限缺失**: `/api/v1/risk/all-quant-stats` 任何已登录用户都能查看所有量化策略统计数据，现在需要 `networks` 或 `futureAccounts` 权限。
- **quant-scripts 执行权限缺失**: `/api/v1/quant-scripts/proxy` 和 `/api/v1/quant-scripts/run-strategy` 任何已登录用户都能代理请求和运行策略，现在仅限管理员。
  - 移除了 `username` 回退到 `'admin'` 的不安全默认值。
- **SQL 注入漏洞**: `KVPostgresql.ts` 的 `putMany` 方法使用字符串拼接构建 SQL，改为使用参数化查询（`$1, $2, ...`），防止 SQL 注入攻击。
- **SSRF 风险**: `quantScriptService.ts` 的 `proxyRequest` 方法对用户提供的 `endpoint` 参数添加路径遍历和协议切换防护。

### Added
- **无权限提示页**: 新增 `no-access.vue` 页面，当用户尝试访问无权限页面时显示友好提示。

## [Unreleased] - 2026-02-10

### Changed
- **Admin 密钥不再持久化**: 移除 admin 页面中 `localStorage` 对 `adminSecret` 的存储和读取逻辑，改为使用 Nuxt `useState` 仅在内存中共享。每次刷新页面或重新访问都需要重新输入管理员密码，提升安全性。
  - `admin/index.vue`: 移除 `localStorage.setItem` 和 `localStorage.getItem`。
  - `admin/access-control.vue`: 移除 `localStorage.getItem`，未认证时自动跳转回 `/admin` 输入密码。

### Fixed
- **requireAdminSecret 未定义**: 创建 `app/server/utils/requireAdminSecret.ts` 工具函数，校验 `x-admin-secret` 请求头。在 `nuxt.config.ts` 中添加 `nitro.imports.dirs` 配置，使 Nitro 自动扫描 `app/server/utils` 目录进行 auto-import，解决自定义 `serverDir` 导致的自动导入失效问题。
- **数据持久化**: 将用户数据存储从 SQLite 迁移到 PostgreSQL，解决 Docker 重新部署后用户数据丢失的问题。
  - `user_otp`（OTP 密钥）、`invite_code`（邀请码）、`user_admin`（管理员标识）、`user_admin_privileges`（管理员权限）现在全部存储在 PostgreSQL 中。
  - SQLite 仅保留用于临时缓存数据。
  - `otpService.ts`: 从 `sqliteDBService` 切换到 `pgDBService`，`findByCondition` 替换为 PG 的 `searchJson`。
  - `userService.ts`: 从 `sqliteDBService` 切换到 `pgDBService`。
  - `dbService.ts`: 新增 `pgDBService` 便捷实例导出。

### Fixed
- **API 认证保护**: 新增服务端中间件 `app/server/middleware/auth.ts`，对所有 `/api/v1/` 路由强制 JWT 认证，未登录用户无法获取任何数据。
- **客户端路由守卫**: 移除 `auth.global.ts` 中开发模式跳过认证的逻辑，确保任何环境下未登录用户都会被重定向到登录页，无法访问 `/BinanceAccounts` 等受保护页面。

### Changed
- **Access Control - Networks**: 将 Access Control 页面中的 "Strategy IDs" 权限组替换为 "Networks" 权限组，用户现在可以控制对哪些交易网络（QuantNetwork）的访问权限，而不再是单独的策略 ID。
  - `UserPrivileges.strategyIds` 改为 `UserPrivileges.networks`
  - Access Control 页面自动从 `/api/v1/quant-scripts/networks` 获取可用网络列表
  - 更新了 `useUserPermissions.ts` 中的权限检查逻辑
- **Network Configuration**: `QUANT_NETWORKS` 现在会根据环境变量中的 `NET_WORK__[ID]__[TYPE]` 模式自动动态提取，不再需要手动在代码中维护网络列表。
- **Environment Configuration**: `NODE_ENV` 默认为 `production`，只有在显式设置为 `dev` 或 `development` 时才进入开发模式。
- **ACL Authorization**: 修改了 `auth.global.ts` 中件，只有在开发模式下才会跳过权限校验。
    - 现在可以通过注释掉 `.env` 中的 `NODE_ENV=dev` 来快速启用全站 ACL 权限管理。

### Removed
- **Overview Page**: 被删除了。删除了 `app/pages/index.vue` 以及关联的 API `app/server/api/v1/binance/dashboard/overview.get.ts`。
- **Service Cleanup**: 移除了 `BinanceService` 中不再使用的 `getAllFuturesPositionsStrategyOverview` 方法。

### Added
- **Docker Support**: Added `Dockerfile` (runtime environment) and `docker-compose.yml` configured for source code mounting and hot-reload development.
- **User Header Info & Logout**: 在顶部导航栏显示当前登录用户名（Admin用户显示 "Admin"），并添加了注销（Logout）按钮，支持清除会话并重定向至登录页。
- **Manually Add Admin**: Admin Dashboard 新增 "Manually Add Admin" 卡片，支持输入用户名直接授予 Admin 权限，调用 `/api/admin/user-role` 接口，操作成功后自动刷新用户列表。
- **Root Redirect**: 新增 `app/pages/index.vue`，将根目录 `/` 自动重定向到 `BinanceAccounts.vue` 页面。
- **Backtest Report Downloads**: 回测报告列表页新增日志下载和代码下载功能。
    - 新增 API 路由 `app/server/api/backtest-reports/[id]/logs.get.ts`: 代理下载回测日志文件（.log）。
    - 新增 API 路由 `app/server/api/backtest-reports/[id]/code.get.ts`: 代理下载回测代码包（.zip）。
    - 列表页 Actions 列新增 Download Logs 和 Download Code 按钮。
- **Backtest Report Collector**: 新增后台定时任务，每分钟从 Backtest Hub API 自动收集回测报告。
    - `BacktestHubService` (`app/services/backtestHubService.ts`): 获取最近 3 天回测 IDs → 过滤已收集 → 批量获取报告 → 存储可用报告。
    - Nitro 插件 (`app/server/plugins/backtestReport.ts`): 使用 `setTimeout` 调度，确保上一次执行完成后再调度下一次。
    - 配置 `BACKTEST_HUB_API` 环境变量 (`app/helpers/config.ts`)。
    - 新增 `backtest_reports` 数据表 (`app/helpers/dbUtils/dbService.ts`)。
- **Backtest Report Display**: 新增回测报告展示功能。
    - 后端 API (`app/server/api/backtest-reports/`): 支持分页、搜索和排序（按收集时间或 Backtest ID）。
    - 前端列表页 (`app/pages/backtest-report/index.vue`): 使用 PrimeVue DataTable 展示报告列表，支持查看详情。
    - 前端详情页 (`app/pages/backtest-report/[id].vue`): 展示回测报告的详细统计数据（Venues Statistics）和元数据（Metadata），并提供原始 JSON 数据的查看功能。
    - 导航栏 (`TheHeader.vue`): 新增 "Reports" 链接，方便快速访问。

## [Unreleased] - 2026-02-09

### Added
- **Admin & ACL Migration**: Migrated legacy admin and permission logic to the new project.
- **Admin Privileges API**: Added endpoints to manage user-specific privileges (`/api/admin/user-privileges`).
- **useUserPermissions Composable**: New frontend tool to handle permission-based UI rendering.
- **Dynamic Navigation**: Updated `TheHeader.vue` to show/hide links based on user privileges (Accounts, Overview, Scripts, etc.).

## [Unreleased] - 2026-02-08

### Added
- **Risk Status Page**: New native page to monitor real-time risk factors for Binance accounts and quant strategies.
- **Risk Calculation Engine**: Ported sophisticated risk metrics from Python including Drawdown, Volatility (5m/Daily), and Tail Risk (VaR/CVaR).
- **RiskService**: Centralized service in Nuxt to aggregate and calculate risk data.
- **RiskMetricCard Component**: Reusable UI component with color-coded risk levels and tooltips.

### Fixed
- Fixed MsgPack decoding and path handling in `RedisService` proxying.
- Corrected several TypeScript lint errors in calculation helpers.
- Refactored `BinanceSnapshotService` to support history retrieval for risk analysis.

- Migrated legacy React `RiskStatus.tsx` to Vue `RiskStatus.vue` with native Vanilla CSS.
- Integrated Risk page into the main navigation header.
- **Enhanced Strategy Metrics**: Added Sortino, Calmar, Tail Risk, and Volatility Monitoring to all quant strategies.
