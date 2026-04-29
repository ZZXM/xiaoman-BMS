import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import crypto from 'crypto';

// 简单的密码哈希函数
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword') || '';
    const role = searchParams.get('role') || '';
    const offset = (page - 1) * pageSize;

    let query = client.from('users').select('*', { count: 'exact' });

    if (keyword) {
      query = query.or(`username.ilike.%${keyword}%,real_name.ilike.%${keyword}%`);
    }
    if (role) {
      query = query.eq('role', role);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + pageSize - 1);

    const { data: users, error, count } = await query;
    if (error) throw new Error(`查询用户失败: ${error.message}`);

    // 移除密码
    const usersWithoutPassword = (users || []).map(({ password, ...user }) => user);

    return NextResponse.json({
      success: true,
      data: {
        list: usersWithoutPassword,
        total: count || 0,
        page,
        pageSize
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json({ error: '获取用户列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, real_name, role, phone, email } = body;

    if (!username || !password) {
      return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 检查用户名是否已存在
    const { data: existing } = await client
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle();
    
    if (existing) {
      return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
    }

    // 创建用户
    const { data, error } = await client
      .from('users')
      .insert({
        username,
        password: hashPassword(password),
        real_name,
        role: role || 'operator',
        phone,
        email,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw new Error(`创建用户失败: ${error.message}`);

    const { password: _, ...userWithoutPassword } = data;

    return NextResponse.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json({ error: '创建用户失败' }, { status: 500 });
  }
}
