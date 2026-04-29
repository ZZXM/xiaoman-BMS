import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { customer_name, customer_phone, due_date, remark } = body;

    const supabase = createClient();

    const { data, error } = await supabase
      .from('credit_records')
      .update({ customer_name, customer_phone, due_date, remark })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Failed to update credit record:', error);
    return NextResponse.json({ success: false, error: '更新赊账记录失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const supabase = createClient();

    // 先删除关联的还款记录
    await supabase
      .from('credit_repayments')
      .delete()
      .eq('credit_record_id', id);

    // 再删除赊账记录
    const { error } = await supabase
      .from('credit_records')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete credit record:', error);
    return NextResponse.json({ success: false, error: '删除赊账记录失败' }, { status: 500 });
  }
}
