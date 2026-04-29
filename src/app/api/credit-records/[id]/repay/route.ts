import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { amount, payment_method_id, operator_id, remark } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: '还款金额必须大于0' },
        { status: 400 }
      );
    }

    const supabase = createClient();

    // 获取赊账记录
    const { data: record, error: recordError } = await supabase
      .from('credit_records')
      .select('*')
      .eq('id', id)
      .single();

    if (recordError) throw recordError;

    const currentPaid = parseFloat(record.paid_amount || 0);
    const totalAmount = parseFloat(record.total_amount || 0);
    const newPaidAmount = currentPaid + amount;

    // 更新状态
    let newStatus = 'partial';
    if (newPaidAmount >= totalAmount) {
      newStatus = 'paid';
    }

    // 开启事务
    // 1. 添加还款记录
    const { error: repayError } = await supabase
      .from('credit_repayments')
      .insert({
        credit_record_id: id,
        amount,
        payment_method_id,
        paid_date: new Date().toISOString(),
        operator_id,
        remark,
      });

    if (repayError) throw repayError;

    // 2. 更新赊账记录
    const { error: updateError } = await supabase
      .from('credit_records')
      .update({
        paid_amount: newPaidAmount.toFixed(2),
        status: newStatus,
      })
      .eq('id', id);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to repay:', error);
    return NextResponse.json({ success: false, error: '还款失败' }, { status: 500 });
  }
}
