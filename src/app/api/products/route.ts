import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword') || '';
    const categoryId = searchParams.get('categoryId') || '';
    const lowStock = searchParams.get('lowStock') === 'true';
    const offset = (page - 1) * pageSize;

    let query = client
      .from('products')
      .select('*, categories(name, code)', { count: 'exact' });

    if (keyword) {
      query = query.or(`name.ilike.%${keyword}%,sku.ilike.%${keyword}%,barcode.ilike.%${keyword}%`);
    }
    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }
    if (lowStock) {
      query = query.lt('stock_quantity', '1');
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + pageSize - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(`查询商品失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data: {
        list: data || [],
        total: count || 0,
        page,
        pageSize
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json({ error: '获取商品列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, sku, barcode, category_id, unit, cost_price, sale_price, stock_quantity, min_stock, image_url, description } = body;

    if (!name) {
      return NextResponse.json({ error: '商品名称不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from('products')
      .insert({
        name,
        sku,
        barcode,
        category_id,
        unit,
        cost_price,
        sale_price,
        stock_quantity: stock_quantity || 0,
        min_stock: min_stock || 0,
        image_url,
        description,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw new Error(`创建商品失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ error: '创建商品失败' }, { status: 500 });
  }
}
