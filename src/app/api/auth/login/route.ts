import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { users, loginLogs } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

// 简单的密码哈希函数
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    
    if (!username || !password) {
      return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();
    
    // 查询用户
    const { data: user, error } = await client
      .from('users')
      .select('*')
      .eq('username', username)
      .maybeSingle();
    
    if (error) throw new Error(`查询用户失败: ${error.message}`);
    
    if (!user) {
      // 记录登录失败
      await client.from('login_logs').insert({
        username,
        status: 'failed',
        fail_reason: '用户不存在',
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        user_agent: request.headers.get('user-agent') || '',
      });
      return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
    }

    if (!user.is_active) {
      await client.from('login_logs').insert({
        user_id: user.id,
        username,
        status: 'failed',
        fail_reason: '账户已被禁用',
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        user_agent: request.headers.get('user-agent') || '',
      });
      return NextResponse.json({ error: '账户已被禁用' }, { status: 401 });
    }

    // 验证密码
    if (!verifyPassword(password, user.password)) {
      await client.from('login_logs').insert({
        user_id: user.id,
        username,
        status: 'failed',
        fail_reason: '密码错误',
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        user_agent: request.headers.get('user-agent') || '',
      });
      return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
    }

    // 更新最后登录时间
    await client
      .from('users')
      .update({
        last_login_at: new Date().toISOString(),
        last_login_ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      })
      .eq('id', user.id);

    // 记录登录成功
    await client.from('login_logs').insert({
      user_id: user.id,
      username,
      status: 'success',
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      user_agent: request.headers.get('user-agent') || '',
    });

    // 查询用户角色对应的权限
    const { data: rolePermissions } = await client
      .from('role_permissions')
      .select('permission_code')
      .eq('role_code', user.role);

    const permissions = rolePermissions?.map(p => p.permission_code) || [];

    // 返回用户信息（不包含密码）
    const { password: _, ...userWithoutPassword } = user;
    
    // 创建简单的session token
    const sessionToken = Buffer.from(JSON.stringify({
      userId: user.id,
      username: user.username,
      role: user.role,
      permissions,
      exp: Date.now() + 30 * 60 * 1000 // 30分钟后过期
    })).toString('base64');

    return NextResponse.json({
      success: true,
      data: {
        user: { ...userWithoutPassword, permissions },
        token: sessionToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: '登录失败' }, { status: 500 });
  }
}
