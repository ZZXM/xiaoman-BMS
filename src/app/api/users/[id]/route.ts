import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import crypto from 'crypto';

// 简单的密码哈希函数
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('users')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`查询用户失败: ${error.message}`);
    if (!data) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    const { password: _, ...userWithoutPassword } = data;

    return NextResponse.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json({ error: '获取用户信息失败' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { real_name, role, phone, email, is_active, password, new_password } = body;

    const client = getSupabaseClient();

    // 如果要修改密码
    if (password && new_password) {
      // 验证旧密码
      const { data: user } = await client
        .from('users')
        .select('password')
        .eq('id', id)
        .maybeSingle();

      if (!user) {
        return NextResponse.json({ error: '用户不存在' }, { status: 404 });
      }

      if (hashPassword(password) !== user.password) {
        return NextResponse.json({ error: '原密码错误' }, { status: 400 });
      }
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (real_name !== undefined) updateData.real_name = real_name;
    if (role !== undefined) updateData.role = role;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (new_password) updateData.password = hashPassword(new_password);

    const { data, error } = await client
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新用户失败: ${error.message}`);

    const { password: _, ...userWithoutPassword } = data;

    return NextResponse.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: '更新用户失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = getSupabaseClient();

    // 不允许删除自己
    const authHeader = request.headers.get('x-user-id');
    if (authHeader === id) {
      return NextResponse.json({ error: '不能删除当前登录用户' }, { status: 400 });
    }

    // 软删除：禁用账户
    const { error } = await client
      .from('users')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(`删除用户失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json({ error: '删除用户失败' }, { status: 500 });
  }
}
