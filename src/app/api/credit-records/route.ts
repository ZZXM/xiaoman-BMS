import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword');
    const status = searchParams.get('status');

    const supabase = createClient();

    let query = supabase
      .from('credit_records')
      .select(`
        *,
        records:credit_repayments(*),
        users:operators(real_name, username)
      `, { count: 'exact' });

    if (keyword) {
      query = query.or(`customer_name.ilike.%${keyword}%,customer_phone.ilike.%${keyword}%`);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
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
    console.error('Failed to fetch credit records:', error);
    return NextResponse.json({ success: false, error: '获取赊账记录失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customer_name,
      customer_phone,
      total_amount,
      due_date,
      remark,
      operator_id,
    } = body;

    if (!customer_name || !total_amount) {
      return NextResponse.json(
        { success: false, error: '客户名称和金额不能为空' },
        { status: 400 }
      );
    }

    const supabase = createClient();

    const { data, error } = await supabase
      .from('credit_records')
      .insert({
        customer_name,
        customer_phone,
        total_amount,
        paid_amount: 0,
        status: 'pending',
        due_date,
        remark,
        operator_id,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Failed to create credit record:', error);
    return NextResponse.json({ success: false, error: '创建赊账记录失败' }, { status: 500 });
  }
}
