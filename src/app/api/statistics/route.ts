import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'daily'; // daily, monthly, yearly, custom
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const incomeTypeId = searchParams.get('incomeTypeId') || '';
    const expenseTypeId = searchParams.get('expenseTypeId') || '';

    // 根据类型设置日期范围
    let start: string, end: string;
    const now = new Date();
    
    if (type === 'daily') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString().split('T')[0];
      end = start;
    } else if (type === 'monthly') {
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    } else if (type === 'yearly') {
      start = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
      end = new Date(now.getFullYear(), 11, 31).toISOString().split('T')[0];
    } else {
      start = startDate;
      end = endDate;
    }

    // 查询收入
    let incomeQuery = client
      .from('incomes')
      .select('amount')
      .eq('status', 'approved')
      .gte('income_date', start)
      .lte('income_date', end + 'T23:59:59');

    if (incomeTypeId) {
      incomeQuery = incomeQuery.eq('income_type_id', incomeTypeId);
    }

    const { data: incomes, error: incomeError } = await incomeQuery;
    if (incomeError) throw new Error(`查询收入失败: ${incomeError.message}`);

    // 查询支出
    let expenseQuery = client
      .from('expenses')
      .select('amount')
      .eq('status', 'approved')
      .gte('expense_date', start)
      .lte('expense_date', end + 'T23:59:59');

    if (expenseTypeId) {
      expenseQuery = expenseQuery.eq('expense_type_id', expenseTypeId);
    }

    const { data: expenses, error: expenseError } = await expenseQuery;
    if (expenseError) throw new Error(`查询支出失败: ${expenseError.message}`);

    // 计算汇总
    const totalIncome = incomes?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
    const totalExpense = expenses?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
    const profit = totalIncome - totalExpense;

    // 按类型分组统计
    const { data: incomeTypes } = await client
      .from('income_types')
      .select('id, name')
      .eq('is_active', true);

    const { data: expenseTypes } = await client
      .from('expense_types')
      .select('id, name')
      .eq('is_active', true);

    // 按收入类型分组
    const incomeByType: Record<string, number> = {};
    for (const income of incomes || []) {
      // 需要单独查询每条记录的类型（简化处理，实际可优化）
    }

    // 单独查询按类型分组的收入
    const { data: incomeByTypeData } = await client
      .from('incomes')
      .select('income_type_id, amount, income_types(name)')
      .eq('status', 'approved')
      .gte('income_date', start)
      .lte('income_date', end + 'T23:59:59');

    // 单独查询按类型分组的支出
    const { data: expenseByTypeData } = await client
      .from('expenses')
      .select('expense_type_id, amount, expense_types(name)')
      .eq('status', 'approved')
      .gte('expense_date', start)
      .lte('expense_date', end + 'T23:59:59');

    // 收入类型汇总
    const incomeTypeSummary: { name: string; amount: number; percentage: number }[] = [];
    const incomeTypeMap = new Map<string, { name: string; amount: number }>();
    
    for (const item of incomeByTypeData || []) {
      const name = (item as any).income_types?.name || '未知';
      const current = incomeTypeMap.get(name) || { name, amount: 0 };
      current.amount += parseFloat(item.amount || 0);
      incomeTypeMap.set(name, current);
    }

    for (const [, value] of incomeTypeMap) {
      incomeTypeSummary.push({
        ...value,
        percentage: totalIncome > 0 ? (value.amount / totalIncome) * 100 : 0
      });
    }

    // 支出类型汇总
    const expenseTypeSummary: { name: string; amount: number; percentage: number }[] = [];
    const expenseTypeMap = new Map<string, { name: string; amount: number }>();
    
    for (const item of expenseByTypeData || []) {
      const name = (item as any).expense_types?.name || '未知';
      const current = expenseTypeMap.get(name) || { name, amount: 0 };
      current.amount += parseFloat(item.amount || 0);
      expenseTypeMap.set(name, current);
    }

    for (const [, value] of expenseTypeMap) {
      expenseTypeSummary.push({
        ...value,
        percentage: totalExpense > 0 ? (value.amount / totalExpense) * 100 : 0
      });
    }

    // 每日收支趋势
    const { data: dailyIncomes } = await client
      .from('incomes')
      .select('income_date, amount')
      .eq('status', 'approved')
      .gte('income_date', start)
      .lte('income_date', end + 'T23:59:59')
      .order('income_date', { ascending: true });

    const { data: dailyExpenses } = await client
      .from('expenses')
      .select('expense_date, amount')
      .eq('status', 'approved')
      .gte('expense_date', start)
      .lte('expense_date', end + 'T23:59:59')
      .order('expense_date', { ascending: true });

    // 汇总每日数据
    const dailyMap = new Map<string, { date: string; income: number; expense: number }>();
    
    for (const item of dailyIncomes || []) {
      const date = String(item.income_date).split('T')[0];
      const current = dailyMap.get(date) || { date, income: 0, expense: 0 };
      current.income += parseFloat(item.amount || 0);
      dailyMap.set(date, current);
    }
    
    for (const item of dailyExpenses || []) {
      const date = String(item.expense_date).split('T')[0];
      const current = dailyMap.get(date) || { date, income: 0, expense: 0 };
      current.expense += parseFloat(item.amount || 0);
      dailyMap.set(date, current);
    }

    const dailyTrend = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalIncome,
          totalExpense,
          profit,
          profitRate: totalIncome > 0 ? ((profit / totalIncome) * 100) : 0,
          startDate: start,
          endDate: end,
        },
        incomeByType: incomeTypeSummary.sort((a, b) => b.amount - a.amount),
        expenseByType: expenseTypeSummary.sort((a, b) => b.amount - a.amount),
        dailyTrend
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    return NextResponse.json({ error: '获取统计数据失败' }, { status: 500 });
  }
}
