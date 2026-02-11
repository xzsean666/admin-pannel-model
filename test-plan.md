Claude’s Plan
全面测试计划 - Trade Dashboard
Context
项目当前没有任何测试框架和测试用例。需要为整个 Nuxt 4 全栈项目（Vue 3 前端 + Nitro 后端）建立完整的测试体系，包括单元测试和集成测试。

1. 测试框架搭建
安装依赖

pnpm add -D vitest @vue/test-utils @nuxt/test-utils happy-dom
配置文件
新建 vitest.config.ts（项目根目录）:

使用 happy-dom 作为前端测试环境
配置路径别名 ~, @, @services, @helpers 与 nuxt.config.ts 一致
设置环境变量 mock（解决 config.ts 导入时抛错问题）
coverage 配置
新建 tests/setup.ts:

设置测试所需的环境变量（JWT_SECRET, DATABASE_URL, ADMIN_AUTH_CODE 等）
必须在所有测试之前加载，避免 config.ts 在 import 时抛错
修改 package.json:

添加 "test": "vitest", "test:run": "vitest run", "test:coverage": "vitest run --coverage" 脚本
测试文件结构

tests/
├── setup.ts                          # 全局环境变量设置
├── helpers/                          # 后端 helpers 单元测试
│   ├── cryptoHelper.test.ts
│   ├── jwtHelper.test.ts
│   ├── otpUtils.test.ts
│   ├── riskMetrics.test.ts
│   ├── riskMetricsHelper.test.ts
│   ├── metricsHelper.test.ts
│   ├── scriptAnalysis.test.ts
│   ├── binanceConfig.test.ts
│   └── config.test.ts
├── services/                         # 后端 services 单元测试（需 mock）
│   ├── otpService.test.ts
│   ├── userService.test.ts
│   ├── riskService.test.ts
│   ├── redisService.test.ts
│   └── quantScriptService.test.ts
├── server/                           # 后端 API 端点测试
│   ├── utils/
│   │   └── adminAuth.test.ts
│   └── api/
│       ├── auth.test.ts              # login, register-otp, verify-otp, invite-code
│       └── admin.test.ts             # users, user-role, user-privileges
├── composables/                      # 前端 composables 测试
│   └── useUserPermissions.test.ts
├── middleware/                       # 前端中间件测试
│   └── auth.test.ts
└── components/                       # 前端组件测试
    ├── RiskMetricCard.test.ts
    ├── BadgeGroup.test.ts
    ├── PrivilegeGroup.test.ts
    └── TheHeader.test.ts
2. 后端 Helpers 测试（纯函数，优先级最高）
tests/helpers/cryptoHelper.test.ts
文件: app/helpers/encodeUtils/cryptoHelper.ts
测试用例:
calculateMD5: 验证已知字符串的 MD5 值
calculateObjectMD5: 验证对象 MD5 一致性（键排序）
calculateBufferMD5: 验证 Buffer MD5
generateRandomString: 验证长度正确、每次生成不同
encryptAES / decryptAES: 加密后解密还原、不同密钥解密失败
calculateSHA256: 验证已知 SHA256 值
tests/helpers/jwtHelper.test.ts
文件: app/helpers/encodeUtils/jwtHelper.ts
测试用例:
generateToken: 生成 token 并验证包含 payload
verifyToken: 验证有效 token 返回 payload
verifyToken: 过期 token 抛出错误
verifyToken: 无效 token 抛出错误
decodeToken: 不验证签名解码
isTokenExpired: 未过期返回 false、过期返回 true
encode / decode: 无过期时间的编解码
tests/helpers/otpUtils.test.ts
文件: app/helpers/encodeUtils/OTPUtils.ts
测试用例:
newSecret: 生成 secret, otpauth, imageUrl
getToken: 根据 secret 生成 6 位 token
verifyToken: 正确 token 验证通过
verifyToken: 错误 token 验证失败
verifyTokenWithDetail: 返回 isValid 和 delta
tests/helpers/riskMetrics.test.ts
文件: app/helpers/riskMetrics.ts
测试用例:
safeNumber: 数字/字符串/null/undefined/NaN/Infinity 处理
formatNumber: 数字格式化、null 返回 '-'
formatCurrency: 货币格式化
formatPercent: 百分比格式化
formatDuration: 秒/分/时/天格式化
formatTimestamp: 时间戳格式化
latestValue: 取列表最后一项的字段值
classifyLowerIsBetter: good/warn/bad 分类
classifyHigherIsBetter: good/warn/bad 分类
classifyMagnitude: 绝对值分类
classifySkewness / classifyKurtosis: 统计分类
tests/helpers/riskMetricsHelper.test.ts
文件: app/helpers/riskMetricsHelper.ts
测试用例:
calculateRiskMetrics: 空数组处理
回撤计算: 单调递增无回撤、有回撤时 max_drawdown 正确
波动率计算: 返回 realized_vol_5m 和 daily_vol
尾部风险: VaR 95/99, CVaR 95, skew 计算
辅助方法: mean, std, quantile, skew 边界情况
tests/helpers/metricsHelper.test.ts
文件: app/helpers/metricsHelper.ts
测试用例:
calculateAccountMetrics: 空数组返回空对象
calculateAccountMetrics: 正常数据计算 PnL、return、drawdown、sharpe、sortino
calculateTradeMetrics: 空数组返回零值对象
calculateTradeMetrics: 混合盈亏交易的 win_rate, profit_factor, avg_trade_pnl
calculateTradeMetrics: 全盈利 profit_factor 为 Infinity
tests/helpers/scriptAnalysis.test.ts
文件: app/helpers/scriptAnalysis.ts
测试用例:
提取 TraderId("TESTER-001:JOE_TEST") → traderUser = "JOE_TEST"
提取 os.getenv("VAR_NAME") 变量列表
用户作用域变量与 TraderId 匹配验证
无 TraderId 时 isValid = false（若有用户作用域变量）
无 os.getenv 调用返回空变量列表
tests/helpers/binanceConfig.test.ts
文件: app/helpers/binanceConfig.ts
测试用例:
解析 USER__BINANCE_FUTURE__API_KEY 格式的环境变量
正确识别 FUTURE/SPOT 账户类型
_TEST 后缀识别为 testnet
无匹配环境变量返回空对象
tests/helpers/config.test.ts
文件: app/helpers/config.ts
测试用例:
extractQuantNetworks: 解析 NET_WORK__NAME__API 格式环境变量
缺少 API 或 REDIS_URL 的 network 被过滤
无 network 环境变量时返回 fallback
缺少必需环境变量时抛出错误
3. 后端 Services 测试（需要 mock DB）
Mock 策略
使用 vi.mock() mock @helpers/dbUtils/dbService 的 sqliteDBService
mock 返回内存中的 Map 模拟 KV 操作（get, put, merge, delete, getAll, findByCondition）
使用 vi.mock() mock Redis、Binance API 等外部依赖
tests/services/otpService.test.ts
文件: app/services/otpService.ts
Mock: sqliteDBService (user_otp, invite_code 表)
测试用例:
createInviteCode: 生成 6 位邀请码并存入 DB
verifyInviteCode: 有效码返回 true、无效码返回 false
generateOTP: 无效邀请码抛错、已有 OTP 抛错、正常生成返回 secret/otpauth/imageUrl
registerOTP: 用户不存在抛错、无效 OTP 抛错、成功设置 isActive
loginOTP: 用户不存在抛错、用户未激活抛错、无效 OTP 抛错、成功返回 JWT token
verifyAccessToken: 有效 token 返回 payload、无效 token 返回 null
tests/services/userService.test.ts
文件: app/services/userService.ts
Mock: sqliteDBService (user_admin, user_admin_privileges 表) + OTPService 父类
测试用例:
listAllUsers: 返回所有用户名列表
isAdmin: admin 用户返回 true、普通用户返回 false
login: 调用 loginOTP 并附加 admin/privileges 信息到 JWT
checkCurentUserIsAdmin: 非 admin 抛错
updateUserAdminPrivileges: admin 验证 + 更新权限
getUserPrivileges / getAllUserAdminPrivileges: 权限查询
generateQuantReadAccessToken / generateQuantAccessToken: 非 admin 抛错、成功生成 token
tests/services/riskService.test.ts
文件: app/services/riskService.ts
Mock: binanceSnapshotService, tradeLiveService
测试用例:
getBinanceAccountStats: 无快照返回空结构
getBinanceAccountStats: 有快照计算 margin_safety, risk_exposure, drawdown 等
safeRatio: 分母为 0 返回 null、正常计算
tests/services/redisService.test.ts
文件: app/services/redisService.ts
Mock: ioredis
测试用例:
decodeMsg: null 返回 null、有效 Buffer 解码
normalizeStrategyKey: 有 "trader-" 前缀不变、无前缀添加
getData: string 类型、list 类型(latestOnly)、set 类型处理
tests/services/quantScriptService.test.ts
文件: app/services/quantScriptService.ts
Mock: axios, config
测试用例:
getNetworks: 返回 id/name 列表
getNetworkById: 找到返回 network、找不到返回 undefined
proxyRequest: 网络不存在抛错、成功代理请求、axios 错误处理
4. 后端 Server 测试
tests/server/utils/adminAuth.test.ts
文件: app/server/utils/adminAuth.ts
测试用例:
无 ADMIN_AUTH_CODE 配置抛 500
header 不匹配抛 401
header 匹配通过
tests/server/api/auth.test.ts
Mock: UserService
测试用例:
POST /api/auth/login: 缺少参数返回 400、login 失败返回 401、成功返回 accessToken
POST /api/auth/register-otp: 缺少参数返回 400、成功返回 OTP 数据
POST /api/auth/verify-otp: 缺少参数返回 400、成功返回 true
POST /api/auth/invite-code: 无 admin secret 返回 401、成功返回 inviteCode
tests/server/api/admin.test.ts
Mock: UserService, requireAdminSecret
测试用例:
GET /api/admin/users: 无 admin secret 返回 401、成功返回用户列表
PUT /api/admin/user-role: 缺少 username 返回 400、成功更新
PUT /api/admin/user-privileges: 成功更新权限
5. 前端测试
tests/composables/useUserPermissions.test.ts
文件: app/composables/useUserPermissions.ts
Mock: useCookie
测试用例:
无 token 时 isAdmin = false, username = ''
有效 admin token: isAdmin = true, 所有 hasXxxAccess 返回 true
普通用户有 networks 权限: hasStrategiesAccess = true
普通用户有 futureAccounts: hasAccountsAccess = true, hasPositionsAccess = true
普通用户无权限: 所有 access 方法返回 false
tests/middleware/auth.test.ts
文件: app/middleware/auth.global.ts
Mock: useCookie, navigateTo
测试用例:
dev 模式直接通过
未登录访问受保护路由 → 跳转 /auth/login
未登录访问公开路由 → 通过
已登录访问公开路由 → 跳转 /BinanceAccounts
tests/components/RiskMetricCard.test.ts
文件: app/components/RiskMetricCard.vue
测试: props 渲染、不同 tone 样式
tests/components/BadgeGroup.test.ts
文件: app/components/BadgeGroup.vue
测试: badge 列表渲染
tests/components/PrivilegeGroup.test.ts
文件: app/components/PrivilegeGroup.vue
测试: 权限项渲染
tests/components/TheHeader.test.ts
文件: app/components/TheHeader.vue
测试: 导航渲染、用户信息显示
6. 关键文件清单
新建文件
vitest.config.ts
tests/setup.ts
tests/helpers/*.test.ts (9 个文件)
tests/services/*.test.ts (5 个文件)
tests/server/**/*.test.ts (3 个文件)
tests/composables/*.test.ts (1 个文件)
tests/middleware/*.test.ts (1 个文件)
tests/components/*.test.ts (4 个文件)
修改文件
package.json - 添加 test 脚本和 devDependencies
总计: 约 23 个测试文件, ~150+ 测试用例

7. 验证步骤
pnpm install 安装测试依赖
pnpm test:run 运行全部测试
确认所有测试通过
pnpm test:coverage 查看覆盖率报告
User approved the plan
<thinking> The plan is approved. Let me start implementing. I'll set up the todo list and begin working through it systematically. </thinking>
计划已批准，开始实施。

Update Todos

安装测试依赖并配置 vitest

编写 helpers 单元测试 (9 个文件)

编写 services 单元测试 (5 个文件)

编写 server API 测试 (3 个文件)

编写前端测试 (composables + middleware + components)

运行全部测试并修复问题

更新 README.md 和 ChangeLog.md