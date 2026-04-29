import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { oldPassword, newPassword } = body;

    if (!oldPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: '原密码和新密码不能为空' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: '新密码长度至少6位' },
        { status: 400 }
      );
    }

    const supabase = createClient();

    // 获取用户信息
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('password')
      .eq('id', id)
      .single();

    if (userError) throw userError;

    // 验证原密码（简单验证，实际生产环境应加密验证）
    if (user.password !== oldPassword) {
      return NextResponse.json(
        { success: false, error: '原密码错误' },
        { status: 400 }
      );
    }

    // 更新密码
    const { error: updateError } = await supabase
      .from('users')
      .update({ password: newPassword })
      .eq('id', id);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to change password:', error);
    return NextResponse.json({ success: false, error: '修改密码失败' }, { status: 500 });
  }
}
