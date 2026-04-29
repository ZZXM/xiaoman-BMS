import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createClient();

    // 获取月度收入
    let incomeQuery = supabase
      .from('incomes')
      .select('amount, income_date');

    if (startDate) {
      incomeQuery = incomeQuery.gte('income_date', startDate);
    }
    if (endDate) {
      incomeQuery = incomeQuery.lte('income_date', endDate);
    }

    const { data: incomes, error: incomeError } = await incomeQuery;
    if (incomeError) throw incomeError;

    // 获取月度支出
    let expenseQuery = supabase
      .from('expenses')
      .select('amount, expense_date');

    if (startDate) {
      expenseQuery = expenseQuery.gte('expense_date', startDate);
    }
    if (endDate) {
      expenseQuery = expenseQuery.lte('expense_date', endDate);
    }

    const { data: expenses, error: expenseError } = await expenseQuery;
    if (expenseError) throw expenseError;

    // 按月汇总
    const monthlyMap = new Map<string, { income: number; expense: number }>();

    (incomes || []).forEach((item: { income_date?: string; amount?: string }) => {
      const month = item.income_date?.substring(0, 7) || 'Unknown';
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { income: 0, expense: 0 });
      }
      const current = monthlyMap.get(month)!;
      current.income += parseFloat(item.amount || '0');
    });

    (expenses || []).forEach((item: { expense_date?: string; amount?: string }) => {
      const month = item.expense_date?.substring(0, 7) || 'Unknown';
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { income: 0, expense: 0 });
      }
      const current = monthlyMap.get(month)!;
      current.expense += parseFloat(item.amount || '0');
    });

    const monthlyStats = Array.from(monthlyMap.entries())
      .map(([month, data]) => ({
        month,
        income: Math.round(data.income * 100) / 100,
        expense: Math.round(data.expense * 100) / 100,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return NextResponse.json({ success: true, data: monthlyStats });
  } catch (error) {
    console.error('Failed to fetch monthly statistics:', error);
    return NextResponse.json({ success: false, error: '获取月度统计失败' }, { status: 500 });
  }
}
