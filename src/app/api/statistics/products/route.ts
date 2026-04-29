import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createClient();

    // 获取出货记录中的商品销售统计
    let query = supabase
      .from('stock_out')
      .select(`
        quantity,
        unit_price,
        total_amount,
        product:products(name)
      `);

    if (startDate) {
      query = query.gte('stock_out_date', startDate);
    }
    if (endDate) {
      query = query.lte('stock_out_date', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;

    // 按商品汇总
    const productMap = new Map<string, { quantity: number; amount: number; name: string }>();

    (data || []).forEach((item: { quantity?: string; total_amount?: string; product?: { name?: string }[] }) => {
      const productName = item.product?.[0]?.name || 'Unknown';
      if (!productMap.has(productName)) {
        productMap.set(productName, { quantity: 0, amount: 0, name: productName });
      }
      const current = productMap.get(productName)!;
      current.quantity += parseFloat(item.quantity || '0');
      current.amount += parseFloat(item.total_amount || '0');
    });

    const productStats = Array.from(productMap.values())
      .map((item) => ({
        name: item.name,
        quantity: Math.round(item.quantity * 100) / 100,
        amount: item.amount.toFixed(2),
      }))
      .sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount))
      .slice(0, 20);

    return NextResponse.json({ success: true, data: productStats });
  } catch (error) {
    console.error('Failed to fetch product statistics:', error);
    return NextResponse.json({ success: false, error: '获取商品统计失败' }, { status: 500 });
  }
}
