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
      .from('incomes')
      .select('*, income_types(*), users!operator_id(*), payment_methods(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`查询收入记录失败: ${error.message}`);
    if (!data) {
      return NextResponse.json({ error: '记录不存在' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Get income error:', error);
    return NextResponse.json({ error: '获取收入记录失败' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { income_date, amount, income_type_id, payment_method_id, product_id, remark, status, approved_by } = body;

    const client = getSupabaseClient();

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (income_date !== undefined) updateData.income_date = income_date;
    if (amount !== undefined) updateData.amount = amount;
    if (income_type_id !== undefined) updateData.income_type_id = income_type_id;
    if (payment_method_id !== undefined) updateData.payment_method_id = payment_method_id;
    if (product_id !== undefined) updateData.product_id = product_id;
    if (remark !== undefined) updateData.remark = remark;
    if (status !== undefined) {
      updateData.status = status;
      if (status === 'approved') {
        updateData.approved_at = new Date().toISOString();
        if (approved_by) updateData.approved_by = approved_by;
      }
    }

    const { data, error } = await client
      .from('incomes')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新收入记录失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Update income error:', error);
    return NextResponse.json({ error: '更新收入记录失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    const { error } = await client
      .from('incomes')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`删除收入记录失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete income error:', error);
    return NextResponse.json({ error: '删除收入记录失败' }, { status: 500 });
  }
}
