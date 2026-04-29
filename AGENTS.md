# 店铺记账后台管理系统

## 项目概述
这是一个功能完整的店铺记账后台管理系统，采用 Next.js 16 + Supabase 技术栈开发。

## 技术栈
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **数据库**: Supabase (PostgreSQL)

## 功能模块

### 1. 用户认证
- 登录/退出系统
- 用户管理（管理员可添加、编辑、删除用户）
- 密码修改

### 2. 收支管理
- **收入记录**: 记录店铺各项收入，支持分类管理
- **支出记录**: 记录店铺各项支出，支持分类管理
- 支持多种支付方式（现金、支付宝、微信、银行转账）
- 状态管理（待确认、已确认、已取消）

### 3. 商品管理
- 商品列表（支持分类、关键词搜索）
- 低库存预警
- 商品信息管理（名称、SKU、条码、单价、库存等）

### 4. 库存管理
- 进货记录管理
- 出货记录管理
- 库存变动追踪

### 5. 赊账管理
- 赊账客户管理
- 赊账记录（客户名称、电话、金额、到期日）
- 还款记录追踪
- 状态管理（未还清、部分还款、已还清）

### 6. 统计报表
- 收支汇总统计
- 分类统计（按收入/支出类型）
- 月度趋势分析
- 支付方式统计
- 商品销售排行

### 7. 系统设置
- 基础信息设置（店铺名称、联系方式等）
- 收入/支出类型管理
- 支付方式管理
- 字典数据管理

## 数据库表结构
- `users` - 用户表
- `income_types` - 收入类型表
- `expense_types` - 支出类型表
- `payment_methods` - 支付方式表
- `incomes` - 收入记录表
- `expenses` - 支出记录表
- `products` - 商品表
- `categories` - 商品分类表
- `stock_in` - 进货记录表
- `stock_out` - 出货记录表
- `credit_customers` - 赊账客户表
- `credit_records` - 赊账记录表
- `repayment_records` - 还款记录表
- `dictionaries` - 字典表
- `operation_logs` - 操作日志表
- `login_logs` - 登录日志表

## 开发命令
```bash
# 安装依赖
pnpm install

# 开发环境
pnpm dev

# 构建生产版本
pnpm build

# 生产环境
pnpm start
```

## 初始化
首次使用系统时，访问 `/api/init` 端点初始化系统数据（创建管理员账户、基础分类、支付方式等）。

默认管理员账户：
- 用户名: `admin`
- 密码: `admin123`

## API 路由
- `/api/auth/login` - 用户登录
- `/api/users` - 用户CRUD
- `/api/categories` - 商品分类CRUD
- `/api/products` - 商品CRUD
- `/api/incomes` - 收入记录CRUD
- `/api/expenses` - 支出记录CRUD
- `/api/stock/in` - 进货记录
- `/api/stock/out` - 出货记录
- `/api/credit-records` - 赊账记录CRUD
- `/api/statistics` - 统计数据
- `/api/statistics/summary` - 收支汇总
- `/api/statistics/categories` - 分类统计
- `/api/statistics/monthly` - 月度趋势
- `/api/statistics/products` - 商品统计
- `/api/statistics/payments` - 支付方式统计
- `/api/dictionaries` - 字典数据CRUD
- `/api/init` - 系统初始化
