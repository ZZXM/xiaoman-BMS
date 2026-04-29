import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createClient();

    // 获取按支付方式的收入统计
    let query = supabase
      .from('incomes')
      .select('amount, paymentMethod:payment_methods(name)');

    if (startDate) {
      query = query.gte('income_date', startDate);
    }
    if (endDate) {
      query = query.lte('income_date', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;

    // 按支付方式汇总
    const paymentMap = new Map<string, number>();

    (data || []).forEach((item: { amount?: string; paymentMethod?: { name?: string }[] }) => {
      const name = item.paymentMethod?.[0]?.name || '其他';
      const amount = parseFloat(item.amount || '0');
      paymentMap.set(name, (paymentMap.get(name) || 0) + amount);
    });

    const totalAmount = Array.from(paymentMap.values()).reduce((sum, v) => sum + v, 0);

    const paymentStats = Array.from(paymentMap.entries())
      .map(([name, amount]) => ({
        name,
        amount: amount.toFixed(2),
        percentage: totalAmount > 0 ? (amount / totalAmount * 100) : 0,
      }))
      .sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));

    return NextResponse.json({ success: true, data: paymentStats });
  } catch (error) {
    console.error('Failed to fetch payment statistics:', error);
    return NextResponse.json({ success: false, error: '获取支付方式统计失败' }, { status: 500 });
  }
}
