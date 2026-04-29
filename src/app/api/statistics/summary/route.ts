import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createClient();

    // 收入统计
    let incomeQuery = supabase
      .from('incomes')
      .select('amount');

    if (startDate) {
      incomeQuery = incomeQuery.gte('income_date', startDate);
    }
    if (endDate) {
      incomeQuery = incomeQuery.lte('income_date', endDate);
    }

    const { data: incomes, error: incomeError } = await incomeQuery;
    if (incomeError) throw incomeError;

    const totalIncome = (incomes || []).reduce((sum: number, item: { amount?: string }) => sum + parseFloat(item.amount || '0'), 0);

    // 支出统计
    let expenseQuery = supabase
      .from('expenses')
      .select('amount');

    if (startDate) {
      expenseQuery = expenseQuery.gte('expense_date', startDate);
    }
    if (endDate) {
      expenseQuery = expenseQuery.lte('expense_date', endDate);
    }

    const { data: expenses, error: expenseError } = await expenseQuery;
    if (expenseError) throw expenseError;

    const totalExpense = (expenses || []).reduce((sum: number, item: { amount?: string }) => sum + parseFloat(item.amount || '0'), 0);

    // 计算环比（与上一个周期相比，简化计算用收入总额的比例）
    const totalAmount = totalIncome + totalExpense;
    const incomeRatio = totalAmount > 0 ? ((totalIncome - totalExpense) / totalAmount * 100).toFixed(1) : '0';
    
    return NextResponse.json({
      success: true,
      data: {
        totalIncome: totalIncome.toFixed(2),
        totalExpense: totalExpense.toFixed(2),
        netProfit: (totalIncome - totalExpense).toFixed(2),
        incomeChange: `${incomeRatio}%`,
        expenseChange: `${(-parseFloat(incomeRatio)).toFixed(1)}%`,
        profitChange: `${incomeRatio}%`,
        incomeTrend: totalIncome >= totalExpense ? 'up' : 'down',
        expenseTrend: totalExpense <= totalIncome ? 'up' : 'down',
        profitTrend: totalIncome >= totalExpense ? 'up' : 'down',
      },
    });
  } catch (error) {
    console.error('Failed to fetch summary:', error);
    return NextResponse.json({ success: false, error: '获取统计数据失败' }, { status: 500 });
  }
}
