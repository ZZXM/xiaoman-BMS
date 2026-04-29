import { pgTable, serial, timestamp, varchar, boolean, integer, jsonb, index, text, numeric, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// 店铺信息表
export const shops = pgTable("shops", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 128 }).notNull(),
  type: varchar("type", { length: 64 }),
  address: varchar("address", { length: 255 }),
  contact: varchar("contact", { length: 64 }),
  categories: jsonb("categories"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
});

// 用户表
export const users = pgTable("users", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 64 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  realName: varchar("real_name", { length: 64 }),
  role: varchar("role", { length: 32 }).notNull().default("operator"),
  phone: varchar("phone", { length: 32 }),
  email: varchar("email", { length: 128 }),
  isActive: boolean("is_active").default(true).notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  lastLoginIp: varchar("last_login_ip", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("users_username_idx").on(table.username),
]);

// 收入类型表
export const incomeTypes = pgTable("income_types", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 64 }).notNull(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  description: varchar("description", { length: 255 }),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("income_types_code_idx").on(table.code),
]);

// 支出类型表
export const expenseTypes = pgTable("expense_types", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 64 }).notNull(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  description: varchar("description", { length: 255 }),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("expense_types_code_idx").on(table.code),
]);

// 支付方式表
export const paymentMethods = pgTable("payment_methods", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 64 }).notNull(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  isCredit: boolean("is_credit").default(false),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("payment_methods_code_idx").on(table.code),
]);

// 系统设置表
export const systemSettings = pgTable("system_settings", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key", { length: 64 }).notNull().unique(),
  value: text("value"),
  description: varchar("description", { length: 255 }),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// 收入记录表
export const incomes = pgTable("incomes", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  incomeDate: timestamp("income_date", { withTimezone: true }).notNull(),
  amount: varchar("amount", { length: 20 }).notNull(),
  incomeTypeId: varchar("income_type_id", { length: 36 }).references(() => incomeTypes.id),
  paymentMethodId: varchar("payment_method_id", { length: 36 }).references(() => paymentMethods.id),
  operatorId: varchar("operator_id", { length: 36 }).references(() => users.id),
  productId: varchar("product_id", { length: 36 }).references(() => products.id),
  remark: text("remark"),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  approvedBy: varchar("approved_by", { length: 36 }).references(() => users.id),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("incomes_date_idx").on(table.incomeDate),
]);

// 支出记录表
export const expenses = pgTable("expenses", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  expenseDate: timestamp("expense_date", { withTimezone: true }).notNull(),
  amount: varchar("amount", { length: 20 }).notNull(),
  expenseTypeId: varchar("expense_type_id", { length: 36 }).references(() => expenseTypes.id),
  paymentMethodId: varchar("payment_method_id", { length: 36 }).references(() => paymentMethods.id),
  operatorId: varchar("operator_id", { length: 36 }).references(() => users.id),
  supplier: varchar("supplier", { length: 128 }),
  productId: varchar("product_id", { length: 36 }).references(() => products.id),
  remark: text("remark"),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  approvedBy: varchar("approved_by", { length: 36 }).references(() => users.id),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("expenses_date_idx").on(table.expenseDate),
]);

// 赊账记录表
export const creditRecords = pgTable("credit_records", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  customerName: varchar("customer_name", { length: 64 }).notNull(),
  customerPhone: varchar("customer_phone", { length: 32 }),
  amount: varchar("amount", { length: 20 }).notNull(),
  paidAmount: varchar("paid_amount", { length: 20 }).default("0"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  operatorId: varchar("operator_id", { length: 36 }).references(() => users.id),
  remark: text("remark"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("credit_records_customer_idx").on(table.customerName),
]);

// 赊账还款记录表
export const creditRepayments = pgTable("credit_repayments", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  creditRecordId: varchar("credit_record_id", { length: 36 }).references(() => creditRecords.id),
  amount: varchar("amount", { length: 20 }).notNull(),
  paymentMethodId: varchar("payment_method_id", { length: 36 }).references(() => paymentMethods.id),
  paidDate: timestamp("paid_date", { withTimezone: true }).notNull(),
  operatorId: varchar("operator_id", { length: 36 }).references(() => users.id),
  remark: text("remark"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// 商品分类表
export const categories = pgTable("categories", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 64 }).notNull(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  parentId: varchar("parent_id", { length: 36 }).references((): any => categories.id),
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true).notNull(),
  isExpense: boolean("is_expense").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("categories_code_idx").on(table.code),
]);

// 商品表
export const products = pgTable("products", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 128 }).notNull(),
  sku: varchar("sku", { length: 64 }).unique(),
  barcode: varchar("barcode", { length: 64 }),
  categoryId: varchar("category_id", { length: 36 }).references(() => categories.id),
  unit: varchar("unit", { length: 32 }),
  costPrice: varchar("cost_price", { length: 20 }),
  salePrice: varchar("sale_price", { length: 20 }),
  stockQuantity: varchar("stock_quantity", { length: 20 }).default("0"),
  minStock: varchar("min_stock", { length: 20 }).default("0"),
  imageUrl: varchar("image_url", { length: 255 }),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("products_sku_idx").on(table.sku),
  index("products_name_idx").on(table.name),
]);

// 进货记录表
export const stockIn = pgTable("stock_in", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id", { length: 36 }).references(() => products.id),
  quantity: varchar("quantity", { length: 20 }).notNull(),
  unitCost: varchar("unit_cost", { length: 20 }),
  totalAmount: varchar("total_amount", { length: 20 }).notNull(),
  supplier: varchar("supplier", { length: 128 }),
  stockInDate: timestamp("stock_in_date", { withTimezone: true }).notNull(),
  operatorId: varchar("operator_id", { length: 36 }).references(() => users.id),
  remark: text("remark"),
  status: varchar("status", { length: 32 }).default("approved").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("stock_in_product_idx").on(table.productId),
  index("stock_in_date_idx").on(table.stockInDate),
]);

// 出货记录表
export const stockOut = pgTable("stock_out", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id", { length: 36 }).references(() => products.id),
  quantity: varchar("quantity", { length: 20 }).notNull(),
  unitPrice: varchar("unit_price", { length: 20 }),
  totalAmount: varchar("total_amount", { length: 20 }).notNull(),
  paymentMethodId: varchar("payment_method_id", { length: 36 }).references(() => paymentMethods.id),
  stockOutDate: timestamp("stock_out_date", { withTimezone: true }).notNull(),
  operatorId: varchar("operator_id", { length: 36 }).references(() => users.id),
  customer: varchar("customer", { length: 64 }),
  remark: text("remark"),
  status: varchar("status", { length: 32 }).default("approved").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
}, (table) => [
  index("stock_out_product_idx").on(table.productId),
  index("stock_out_date_idx").on(table.stockOutDate),
]);

// 操作日志表
export const operationLogs = pgTable("operation_logs", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 36 }).references(() => users.id),
  action: varchar("action", { length: 64 }).notNull(),
  targetTable: varchar("target_table", { length: 64 }),
  targetId: varchar("target_id", { length: 36 }),
  beforeValue: jsonb("before_value"),
  afterValue: jsonb("after_value"),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("operation_logs_user_idx").on(table.userId),
]);

// 登录日志表
export const loginLogs = pgTable("login_logs", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 36 }).references(() => users.id),
  username: varchar("username", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: text("user_agent"),
  failReason: varchar("fail_reason", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("login_logs_user_idx").on(table.userId),
]);

// 数据字典表
export const dictionaries = pgTable("dictionaries", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 64 }).notNull(),
  code: varchar("code", { length: 32 }),
  type: varchar("type", { length: 64 }).notNull(),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// 健康检查表
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});
