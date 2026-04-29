import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import crypto from 'crypto';

// 简单的密码哈希函数
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const client = getSupabaseClient();

    // 检查是否已有管理员账户
    const { data: existingAdmin } = await client
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .maybeSingle();

    if (existingAdmin) {
      return NextResponse.json({ success: true, message: '系统已初始化' });
    }

    // 创建管理员账户
    await client.from('users').insert({
      username: 'admin',
      password: hashPassword('admin123'),
      real_name: '管理员',
      role: 'admin',
      is_active: true,
    });

    // 创建收入类型
    const incomeTypes = [
      { name: '商品销售收入', code: 'SALES', sort_order: 1 },
      { name: '服务收入', code: 'SERVICE', sort_order: 2 },
      { name: '补贴收入', code: 'SUBSIDY', sort_order: 3 },
      { name: '其他收入', code: 'OTHER', sort_order: 99 },
    ];

    for (const type of incomeTypes) {
      await client.from('income_types').insert({ ...type, is_active: true });
    }

    // 创建支出类型
    const expenseTypes = [
      { name: '进货成本', code: 'PURCHASE', sort_order: 1 },
      { name: '房租', code: 'RENT', sort_order: 2 },
      { name: '水电费', code: 'UTILITY', sort_order: 3 },
      { name: '工资', code: 'SALARY', sort_order: 4 },
      { name: '物业费', code: 'PROPERTY', sort_order: 5 },
      { name: '其他支出', code: 'OTHER', sort_order: 99 },
    ];

    for (const type of expenseTypes) {
      await client.from('expense_types').insert({ ...type, is_active: true });
    }

    // 创建支付方式
    const paymentMethods = [
      { name: '现金', code: 'CASH', sort_order: 1 },
      { name: '微信', code: 'WECHAT', sort_order: 2 },
      { name: '支付宝', code: 'ALIPAY', sort_order: 3 },
      { name: '银行卡', code: 'BANK', sort_order: 4 },
      { name: '赊账', code: 'CREDIT', sort_order: 5, is_credit: true },
    ];

    for (const method of paymentMethods) {
      await client.from('payment_methods').insert({ ...method, is_active: true });
    }

    // 创建默认商品分类
    const categories = [
      { name: '食品饮料', code: 'FOOD', sort_order: 1 },
      { name: '服装鞋帽', code: 'CLOTHING', sort_order: 2 },
      { name: '日用百货', code: 'DAILY', sort_order: 3 },
      { name: '其他', code: 'OTHER', sort_order: 99 },
    ];

    for (const category of categories) {
      await client.from('categories').insert({ ...category, is_active: true });
    }

    // 创建角色字典
    const roles = [
      { name: '管理员', code: 'admin', type: 'user_roles', sort_order: 1 },
      { name: '员工', code: 'staff', type: 'user_roles', sort_order: 2 },
    ];

    for (const role of roles) {
      await client.from('dictionaries').insert({ ...role, is_active: true });
    }

    return NextResponse.json({ 
      success: true, 
      message: '系统初始化成功',
      data: {
        admin: { username: 'admin', password: 'admin123' }
      }
    });
  } catch (error) {
    console.error('Init system error:', error);
    return NextResponse.json({ error: '系统初始化失败' }, { status: 500 });
  }
}
