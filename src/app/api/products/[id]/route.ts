import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('products')
      .select('*, categories(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`查询商品失败: ${error.message}`);
    if (!data) {
      return NextResponse.json({ error: '商品不存在' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Get product error:', error);
    return NextResponse.json({ error: '获取商品信息失败' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, sku, barcode, category_id, unit, cost_price, sale_price, stock_quantity, min_stock, image_url, description, is_active } = body;

    const client = getSupabaseClient();

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) updateData.name = name;
    if (sku !== undefined) updateData.sku = sku;
    if (barcode !== undefined) updateData.barcode = barcode;
    if (category_id !== undefined) updateData.category_id = category_id;
    if (unit !== undefined) updateData.unit = unit;
    if (cost_price !== undefined) updateData.cost_price = cost_price;
    if (sale_price !== undefined) updateData.sale_price = sale_price;
    if (stock_quantity !== undefined) updateData.stock_quantity = stock_quantity;
    if (min_stock !== undefined) updateData.min_stock = min_stock;
    if (image_url !== undefined) updateData.image_url = image_url;
    if (description !== undefined) updateData.description = description;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data, error } = await client
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新商品失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ error: '更新商品失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    // 软删除：禁用商品
    const { error } = await client
      .from('products')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(`删除商品失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json({ error: '删除商品失败' }, { status: 500 });
  }
}
