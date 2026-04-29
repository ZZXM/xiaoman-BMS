import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, code, parent_id, sort_order, is_active } = body;

    const client = getSupabaseClient();

    // 如果修改了编码，检查是否已存在
    if (code) {
      const { data: existing } = await client
        .from('categories')
        .select('id')
        .eq('code', code)
        .neq('id', id)
        .maybeSingle();
      
      if (existing) {
        return NextResponse.json({ error: '分类编码已存在' }, { status: 400 });
      }
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) updateData.name = name;
    if (code !== undefined) updateData.code = code;
    if (parent_id !== undefined) updateData.parent_id = parent_id;
    if (sort_order !== undefined) updateData.sort_order = sort_order;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data, error } = await client
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新分类失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Update category error:', error);
    return NextResponse.json({ error: '更新分类失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    // 检查是否有子分类
    const { data: children } = await client
      .from('categories')
      .select('id')
      .eq('parent_id', id)
      .maybeSingle();

    if (children) {
      return NextResponse.json({ error: '请先删除子分类' }, { status: 400 });
    }

    // 检查是否有商品使用此分类
    const { data: products } = await client
      .from('products')
      .select('id')
      .eq('category_id', id)
      .maybeSingle();

    if (products) {
      return NextResponse.json({ error: '该分类下有商品，无法删除' }, { status: 400 });
    }

    // 软删除
    const { error } = await client
      .from('categories')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(`删除分类失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete category error:', error);
    return NextResponse.json({ error: '删除分类失败' }, { status: 500 });
  }
}
