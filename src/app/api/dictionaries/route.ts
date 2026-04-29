import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    const supabase = createClient();
    let query = supabase
      .from('dictionaries')
      .select('*')
      .order('sort_order', { ascending: true });

    if (type) {
      query = query.eq('type', type);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Failed to fetch dictionaries:', error);
    return NextResponse.json({ success: false, error: '获取数据失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, code, type, sort_order } = body;

    if (!name) {
      return NextResponse.json({ success: false, error: '名称不能为空' }, { status: 400 });
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from('dictionaries')
      .insert({ name, code, type, sort_order: sort_order || 0 })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Failed to create dictionary:', error);
    return NextResponse.json({ success: false, error: '创建失败' }, { status: 500 });
  }
}
