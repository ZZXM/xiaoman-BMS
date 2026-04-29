import { createClient } from '@/storage/database/supabase-client';
import { NextRequest, NextResponse } from 'next/server';

// 获取支出类型列表
export async function GET() {
  try {
    const client = await createClient();
    
    const { data, error } = await client
      .from('expense_types')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// 创建支出类型
export async function POST(request: NextRequest) {
  try {
    const client = await createClient();
    const body = await request.json();
    
    const { name, code, description } = body;
    
    if (!name || !code) {
      return NextResponse.json({ success: false, error: '名称和编码不能为空' }, { status: 400 });
    }

    // 获取最大排序号
    const { data: maxData } = await client
      .from('expense_types')
      .select('sort_order')
      .order('sort_order', { ascending: false })
      .limit(1);
    
    const sortOrder = maxData && maxData.length > 0 ? (maxData[0].sort_order || 0) + 1 : 1;

    const { data, error } = await client
      .from('expense_types')
      .insert({ name, code, description, sort_order: sortOrder, is_active: true })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
