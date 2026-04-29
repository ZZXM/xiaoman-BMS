import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw new Error(`查询分类失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data: data || []
    });
  } catch (error) {
    console.error('Get categories error:', error);
    return NextResponse.json({ error: '获取分类列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, code, parent_id, sort_order, is_expense } = body;

    if (!name) {
      return NextResponse.json({ error: '分类名称不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();
    
    // 如果没有提供编码，自动生成一个
    const categoryCode = code || 'CAT_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6).toUpperCase();

    // 检查编码是否已存在
    const { data: existing } = await client
      .from('categories')
      .select('id')
      .eq('code', categoryCode)
      .maybeSingle();
    
    if (existing) {
      return NextResponse.json({ error: '分类编码已存在' }, { status: 400 });
    }

    const { data, error } = await client
      .from('categories')
      .insert({
        name,
        code: categoryCode,
        parent_id,
        sort_order: sort_order || 0,
        is_active: true,
        is_expense: is_expense || false,
      })
      .select()
      .single();

    if (error) throw new Error(`创建分类失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json({ error: '创建分类失败' }, { status: 500 });
  }
}
