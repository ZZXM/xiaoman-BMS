import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createClient();

    // 获取收入按分类统计
    let incomeQuery = supabase
      .from('incomes')
      .select('amount, incomeType:income_types(name)');

    if (startDate) {
      incomeQuery = incomeQuery.gte('income_date', startDate);
    }
    if (endDate) {
      incomeQuery = incomeQuery.lte('income_date', endDate);
    }

    const { data: incomes, error: incomeError } = await incomeQuery;
    if (incomeError) throw incomeError;

    // 获取支出按分类统计
    let expenseQuery = supabase
      .from('expenses')
      .select('amount, expenseType:expense_types(name)');

    if (startDate) {
      expenseQuery = expenseQuery.gte('expense_date', startDate);
    }
    if (endDate) {
      expenseQuery = expenseQuery.lte('expense_date', endDate);
    }

    const { data: expenses, error: expenseError } = await expenseQuery;
    if (expenseError) throw expenseError;

    // 汇总分类数据
    const categoryMap = new Map<string, number>();

    (incomes || []).forEach((item: { amount?: string; incomeType?: { name?: string }[] }) => {
      const name = item.incomeType?.[0]?.name || '其他收入';
      const amount = parseFloat(item.amount || '0');
      categoryMap.set(name, (categoryMap.get(name) || 0) + amount);
    });

    (expenses || []).forEach((item: { amount?: string; expenseType?: { name?: string }[] }) => {
      const name = item.expenseType?.[0]?.name || '其他支出';
      const amount = parseFloat(item.amount || '0');
      categoryMap.set(name, (categoryMap.get(name) || 0) + amount);
    });

    const totalAmount = Array.from(categoryMap.values()).reduce((sum, v) => sum + v, 0);

    const categoryStats = Array.from(categoryMap.entries())
      .map(([name, amount]) => ({
        name,
        amount: amount.toFixed(2),
        percentage: totalAmount > 0 ? (amount / totalAmount * 100) : 0,
      }))
      .sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));

    return NextResponse.json({ success: true, data: categoryStats });
  } catch (error) {
    console.error('Failed to fetch category statistics:', error);
    return NextResponse.json({ success: false, error: '获取分类统计失败' }, { status: 500 });
  }
}
