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
      .from('incomes')
      .select('*, income_types(name, code), users!operator_id(username, real_name), payment_methods(name)', 
        { count: 'exact' });

    if (keyword) {
      query = query.or(`remark.ilike.%${keyword}%`);
    }
    if (typeId) {
      query = query.eq('income_type_id', typeId);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (startDate) {
      query = query.gte('income_date', startDate);
    }
    if (endDate) {
      query = query.lte('income_date', endDate + 'T23:59:59');
    }

    query = query.order('income_date', { ascending: false }).range(offset, offset + pageSize - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(`查询收入记录失败: ${error.message}`);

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
    console.error('Get incomes error:', error);
    return NextResponse.json({ error: '获取收入记录失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { income_date, amount, income_type_id, payment_method_id, operator_id, product_id, remark } = body;

    if (!income_date || !amount || !income_type_id) {
      return NextResponse.json({ error: '日期、金额和收入类型不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from('incomes')
      .insert({
        income_date,
        amount,
        income_type_id,
        payment_method_id,
        operator_id,
        product_id,
        remark,
        status: 'approved', // 后台直接添加的记录默认审核通过
      })
      .select()
      .single();

    if (error) throw new Error(`创建收入记录失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Create income error:', error);
    return NextResponse.json({ error: '创建收入记录失败' }, { status: 500 });
  }
}
