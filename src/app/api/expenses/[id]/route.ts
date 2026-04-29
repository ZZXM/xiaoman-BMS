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
      .from('expenses')
      .select('*, expense_types(*), users!operator_id(*), payment_methods(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`查询支出记录失败: ${error.message}`);
    if (!data) {
      return NextResponse.json({ error: '记录不存在' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Get expense error:', error);
    return NextResponse.json({ error: '获取支出记录失败' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { expense_date, amount, expense_type_id, payment_method_id, supplier, product_id, remark, status, approved_by } = body;

    const client = getSupabaseClient();

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (expense_date !== undefined) updateData.expense_date = expense_date;
    if (amount !== undefined) updateData.amount = amount;
    if (expense_type_id !== undefined) updateData.expense_type_id = expense_type_id;
    if (payment_method_id !== undefined) updateData.payment_method_id = payment_method_id;
    if (supplier !== undefined) updateData.supplier = supplier;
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
      .from('expenses')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新支出记录失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Update expense error:', error);
    return NextResponse.json({ error: '更新支出记录失败' }, { status: 500 });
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
      .from('expenses')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`删除支出记录失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete expense error:', error);
    return NextResponse.json({ error: '删除支出记录失败' }, { status: 500 });
  }
}
