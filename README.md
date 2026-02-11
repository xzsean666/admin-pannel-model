# Trade Dashboard (Nuxt Rebuild)

这是一个使用 Nuxt.js V4.3 重构的交易面板项目。

## 项目结构

- `/app`: 源码目录 (srcDir)
    - `/pages`: 前端页面
    - `/server`: 后端 API 路由与中间件 (serverDir)
    - `/services`: 核心业务逻辑实现
    - `/helpers`: 重用工具类与 SDK
    - `/public`: 静态资源 (图片, 图标等)

## 已实现功能

- **通用 DB 服务 (Postgres)**: 提供 `PGDBService` 单例管理多个 PostgreSQL KV 表，支持自动前缀和连接管理。
- **Sqlite DB 服务**: 提供 `SqliteDBService` 单例管理多个 SQLite KV 表，支持自动初始化和连接各表实例。
- **自定义 KV 存储**: 基于 TypeORM 的通用 KV 存储实现，支持 Postgres 和 SQLite。
- **停止任务 (Stop)**: 点击 "Stop" 按钮可远程停止该策略运行任务。
## Background Tasks
### Binance Accounts Snapshot
The system automatically takes snapshots of all configured Binance futures accounts every **5 minutes**.
- **Service**: `app/services/binanceSnapshotService.ts`
- **Plugin**: `app/server/plugins/binanceSnapshot.ts`
- **Database**: Stored in PostgreSQL KV tables named `{userId}_binance_snapshot`.
- **Purpose**: These snapshots are used for historical performance analysis and risk metrics calculation.

### Backtest Report Collector
系统每 **1 分钟** 自动从 Backtest Hub API 收集最近 3 天的回测报告。
- **Service**: `app/services/backtestHubService.ts`
- **Plugin**: `app/server/plugins/backtestReport.ts`
- **Database**: 存储在 PostgreSQL KV 表 `backtest_reports` 中，以 `backtest_id` 为 key。
- **流程**:
    1. 调用 `GET /runs/backtest/ids?submitted_after=...` 获取最近 3 天的回测 IDs
    2. 过滤数据库中已收集的 IDs
    3. 调用 `POST /runs/backtest/reports` 批量获取报告
    4. 将 `report_available=true` 的报告存入数据库
- **调度方式**: 使用 `setTimeout` 确保上一次任务完成后才调度下一次（非 setInterval）。
- **认证系统 (Auth)**:
    - 集成 Google Authenticator (OTP) 进行双因素认证。
    - 支持邀请码注册机制。
    - JWT Token 管理用户会话。
- **管理面板 (Admin Dashboard)**:
    - 用户列表查看。
    - 管理员权限切换。
    - **细粒度权限控制 (ACL)**: 为不同用户分配特定的账户、策略或功能访问权限。
    - 邀请码生成与管理。
- **权限系统 (ACL & Permissions)**:
    - **前端权限校验**: 实现 `useUserPermissions` composable，根据用户 Token 动态渲染 UI 和控制路由访问。
    - **动态导航**: 导航栏基于用户权限自动过滤可见模块（如 Accounts, Scripts, Risk 等）。
    - **后端权限验证**: JWT Token 中加密存储用户权限信息，确保服务端调用的安全性。
- **币安账户管理 (Binance Account Management)**:
    - 通过环境变量动态加载多个币安账户.
    - 仪表盘实时查看期货账户权益、余额、未实现盈亏等核心指标。
    - 持仓与订单历史查看（Vanilla CSS 深色主题）。
- **策略脚本管理 (QuantTrade Scripts)**:
    - **多网络支持**: 灵活切换本地或远程节点。
    - **脚本执行**: 支持 runner 脚本与策略文件包上传并执行。
    - **实时监控**: 活跃任务追踪、停止及完成状态记录。
    - **增强型日志**: 终端风格日志查看器，支持多路流切换 (stdout/stderr)、自动滚动及日志下载。
    - **多部分代理**: 全新的 `proxyMultipart` 机制，确保跨网络文件传输的极速与稳定。
- **策略实时监控**:
    - [x] 重构 Futures Strategies 页面
    - [x] 实现 `RedisService` 处理 MsgPack 编解码
    - [x] 实现 `MetricsHelper` 计算量化指标 (Sharpe, MDD, etc.)
    - [x] 重构 `tradeLiveService` 实现原生 Redis 数据获取
    - [x] 开发 `FuturesStrategies.vue` 前端页面 (专业暗色主题)
    - [x] 移除冗余 GraphQL 代理，实现 100% 原生数据流
- **Binance Snapshot**: 实现了币安账户自动快照服务。
    - [x] 开发 `binanceSnapshotService.ts` 处理数据清洗与持久化。
    - [x] 兼容旧版 Python `binance_stats_service.py` 所需的数据结构。
    - [x] 实现 Nitro 插件进行每 5 分钟一次的后台自动检测与数据落库。
- **风险状态管理 (Risk Status)**:
    - [x] 实时分析币安账户与量化策略的风险暴露。
    - [x] 补全高级风险指标：最大回撤 (Drawdown)、波动率爆发 (Vol Explosion)、尾部风险 (VaR/CVaR)。
    - [x] 深度量化指标支持：夏普率 (Sharpe)、索提诺率 (Sortino)、卡尔玛率 (Calmar) 以及年化收益。
    - [x] 交易分布分析：胜率 (Win Rate)、盈亏比 (Profit Factor)、平均盈亏等。

## Docker Deployment

This project includes Docker support for easy deployment.

### Prerequisites

- Docker
- Docker Compose

### Building and Running

1. **Configure Environment Variables**:
   Ensure you have a `.env` file in the root directory.

2. **Start the Application**:
   ```bash
   docker-compose up -d --build
   ```

   This will:
   - Build the base image with dependencies.
   - Mount your local source code into the container.
   - Install dependencies.
   - Start the development server (`pnpm dev`).

   The application will be available at `http://localhost:3000`.

3. **Data Persistence**:
   The SQLite database is stored in the `./data` directory, which is volume-mounted into the container.

4. **Stop the Application**:
   ```bash
   docker-compose down
   ```

## 开发指南

### 依赖安装

```bash
pnpm install
```

### 启动开发服务器

```bash
pnpm dev
```

### 环境变量

项目需要 `.env` 文件，包含以下变量：

- `DATABASE_URL`: PostgreSQL 连接字符串
- `DATABASE_PREFIX`: (可选) 数据库表名前缀
- `AUTH_SECRET`: 认证密钥
- `JWT_SECRET`: JWT 密钥
- `REDIS_URL`: Redis 连接字符串 (例如: `redis://:password@host:port`)
- `BACKTEST_HUB_API`: Backtest Hub API 地址 (例如: `http://198.50.126.194:10033/`)
- `NET_WORK__[ID]__[TYPE]`: 动态网络配置 (例如: `NET_WORK__LOCAL_NET__API`, `NET_WORK__LOCAL_NET__REDIS_URL`)。`ID` 将作为网络标识，`TYPE` 为 `API` 或 `REDIS_URL`。
- `NODE_ENV`: 运行环境
    - 设置为 `dev` 或 `development` 时：**禁用** ACL 权限管理（无需登录）。
    - 注释掉或设置为 `production` 时：**开启** 全站 ACL 权限管理及正式环境配置。
- `PORT`: (可选) 服务启动端口，默认为 3000。

## 重构进程

请参考 [Rebuild-Progress.md](./Rebuild-Progress.md) 查看详细的重构进度。
