# Project Actions

## Development

### Setup
```bash
pnpm install
```
This project uses `pnpm`. The `sqlite3` and `esbuild` packages are configured to automatically build during installation.

### Run Development Server
```bash
pnpm dev
```
starts the Nuxt development server at `http://localhost:3000` (or 3001 if 3000 is busy).

### Environment Modes and ACL (Access Control List)
The application behavior depends on the `NODE_ENV` environment variable in your `.env` file:

- **Development Mode**: Set `NODE_ENV=dev` or `NODE_ENV=development`. 
  - ACL/Authentication middleware is **disabled**.
  - No login is required to access pages.
- **Production Mode**: Comment out `NODE_ENV` or set it to anything else (e.g., `production`).
  - ACL/Authentication middleware is **enabled**.
  - All protected routes require a valid session/token.
  - To switch to production mode, simply comment out the line in `.env`: `# NODE_ENV=dev`.

### Build for Production
```bash
pnpm build
```

## Database
The project supports both PostgreSQL and SQLite.
- **SQLite**: requires `sqlite3` (automatically built).
- **PostgreSQL**: requires `pg`.

## Authentication
Authentication APIs are available at `/api/auth/`.
- `POST /api/auth/register-otp`: Register with OTP.
- `POST /api/auth/login`: Login with password.

### Admin Access
To access the Admin Dashboard:
1. Navigate to `/admin` in your browser.
2. Enter the **Admin Secret** (configured as `AUTH_SECRET` in `.env`).
3. This secret allows you to manage users and generate invite codes.

#### Admin API
Admin API endpoints require the `x-admin-secret` header:
- `GET /api/admin/users`: List all users.
- `PUT /api/admin/user-role`: Toggle admin status for a user.
- `GET /api/admin/user-privileges?username=xxx`: Get privileges for a specific user.
- `PUT /api/admin/user-privileges`: Update privileges for a user.
- `GET /api/admin/all-user-privileges`: Get privileges for all users.

Example:
```bash
curl -H "x-admin-secret: YOUR_SECRET" http://localhost:3000/api/admin/users
```

## Binance Binance Features
### Configuration
To add Binance accounts, add environment variables to `.env` using the following format:
- `USER_ID__BINANCE_FUTURE__API_KEY=your_api_key`
- `USER_ID__BINANCE_FUTURE__SECRET=your_secret`

Example:
- `SEAN_TEST__BINANCE_FUTURE__API_KEY=xxx`
- `SEAN_TEST__BINANCE_FUTURE__SECRET=yyy`

*Note: If the `USER_ID` ends with `_TEST`, the account will be treated as Testnet.*

### Usage
1. **币安账户管理 (Binance Accounts)**: 直接访问 `/BinanceAccounts` 即可查看各账户聚合数据与持仓。
2. **刷新数据**: 点击页面顶部的 "Refresh" 按钮刷新实时数据。
## QuantTrade Scripts Features
### Configuration
QuantTrade networks are configured in `app/helpers/config.ts`. You can add new networks to the `QUANT_NETWORKS` array.
- **apiUrl**: Target API base URL.
- **apiPrefix**: (Optional) API version prefix, e.g., `/v1`.
- **redisUrl**: Redis connection string for live monitor.

### Usage
1. **网络切换**: 在 "QuantTrade Scripts" 页面顶部选择不同的网络，系统会自动刷新当前任务列表及历史记录。
2. **运行策略 (Run Strategy)**:
    - 点击 "Run Strategy" 按钮。
    - 上传 `runer` 启动脚本及 `strategies` 策略文件。
    - 系统会自动分析脚本中的 `TraderId` 及 `os.getenv` 变量并提示确认。
3. **查看详情 (Details)**: 点击任务行的 "Details" 可查看实时日志、下载日志及查看运行参数。
4. **停止任务 (Stop)**: 点击 "Stop" 按钮可远程停止该策略运行任务。
## Background Tasks
### Binance Accounts Snapshot
The system automatically takes snapshots of all configured Binance futures accounts every **5 minutes**.
- **Service**: `app/services/binanceSnapshotService.ts`
- **Plugin**: `app/server/plugins/binanceSnapshot.ts`
- **Database**: Stored in PostgreSQL KV tables named `{userId}_binance_snapshot`.
- **Purpose**: These snapshots are used for historical performance analysis and risk metrics calculation.

## Backtest Reports
### Overview
The system collects backtest reports from the configured Backtest Hub API.
- **Collection**: A background task (`app/server/plugins/backtestReport.ts`) runs periodically to fetch new reports.
- **Storage**: Reports are stored in the `backtest_reports` table (Postgres).
- **Display**: Reports can be viewed at `/backtest-report`. The list supports searching by Backtest ID and sorting by collected time.

## Docker Operations

### Build and Start Container
Build the image and start the container. The source code is mounted, so changes will be reflected immediately (hot reload).
```bash
docker-compose up -d --build
```

### View Logs
Follow the logs of the running container.
```bash
docker-compose logs -f trade-dashboard
```

### Stop Container
Stop and remove the container.
```bash
docker-compose down
```

### Access Container Shell
Open a shell inside the running container for debugging.
```bash
docker-compose exec trade-dashboard /bin/bash
```
