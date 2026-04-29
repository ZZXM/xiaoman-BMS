import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const supabase = createClient();

    let query = supabase
      .from('stock_in')
      .select(`
        *,
        products(name, sku, image_url),
        users(real_name, username)
      `, { count: 'exact' });

    if (keyword) {
      query = query.or(`supplier.ilike.%${keyword}%,products.name.ilike.%${keyword}%`);
    }

    if (startDate) {
      query = query.gte('stock_in_date', startDate);
    }
    if (endDate) {
      query = query.lte('stock_in_date', endDate);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await query
      .order('stock_in_date', { ascending: false })
      .range(from, to);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data: {
        list: data || [],
        total: count || 0,
      },
    });
  } catch (error) {
    console.error('Failed to fetch stock in records:', error);
    return NextResponse.json({ success: false, error: '获取进货记录失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      product_id,
      quantity,
      unit_cost,
      supplier,
      operator_id,
      remark,
    } = body;

    if (!product_id || !quantity) {
      return NextResponse.json(
        { success: false, error: '商品和数量不能为空' },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const total_amount = (parseFloat(quantity) * parseFloat(unit_cost || 0)).toFixed(2);

    // 1. 添加进货记录
    const { data: stockIn, error: stockInError } = await supabase
      .from('stock_in')
      .insert({
        product_id,
        quantity,
        unit_cost,
        total_amount,
        supplier,
        stock_in_date: new Date().toISOString(),
        operator_id,
        remark,
      })
      .select()
      .single();

    if (stockInError) throw stockInError;

    // 2. 更新商品库存
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('stock_quantity')
      .eq('id', product_id)
      .single();

    if (productError) throw productError;

    const currentStock = parseFloat(product.stock_quantity || 0);
    const newStock = currentStock + parseFloat(quantity);

    const { error: updateError } = await supabase
      .from('products')
      .update({ stock_quantity: newStock.toString() })
      .eq('id', product_id);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true, data: stockIn });
  } catch (error) {
    console.error('Failed to create stock in record:', error);
    return NextResponse.json({ success: false, error: '添加进货记录失败' }, { status: 500 });
  }
}
