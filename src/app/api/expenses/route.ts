import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword') || '';
    const typeId = searchParams.get('typeId') || '';
    const status = searchParams.get('status') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const offset = (page - 1) * pageSize;

    let query = client
      .from('expenses')
      .select('*, expense_types(name, code), users!operator_id(username, real_name), payment_methods(name)', 
        { count: 'exact' });

    if (keyword) {
      query = query.or(`remark.ilike.%${keyword}%,supplier.ilike.%${keyword}%`);
    }
    if (typeId) {
      query = query.eq('expense_type_id', typeId);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (startDate) {
      query = query.gte('expense_date', startDate);
    }
    if (endDate) {
      query = query.lte('expense_date', endDate + 'T23:59:59');
    }

    query = query.order('expense_date', { ascending: false }).range(offset, offset + pageSize - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(`查询支出记录失败: ${error.message}`);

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
    console.error('Get expenses error:', error);
    return NextResponse.json({ error: '获取支出记录失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { expense_date, amount, expense_type_id, payment_method_id, operator_id, supplier, product_id, remark } = body;

    if (!expense_date || !amount || !expense_type_id) {
      return NextResponse.json({ error: '日期、金额和支出类型不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from('expenses')
      .insert({
        expense_date,
        amount,
        expense_type_id,
        payment_method_id,
        operator_id,
        supplier,
        product_id,
        remark,
        status: 'approved',
      })
      .select()
      .single();

    if (error) throw new Error(`创建支出记录失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json({ error: '创建支出记录失败' }, { status: 500 });
  }
}
