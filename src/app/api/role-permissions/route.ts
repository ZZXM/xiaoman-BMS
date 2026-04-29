import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const roleCode = searchParams.get('role_code');
    
    // 如果指定了角色编码，返回该角色的权限数组
    if (roleCode) {
      const { data: permissions, error } = await supabase
        .from('role_permissions')
        .select('permission_code')
        .eq('role_code', roleCode);
      
      if (error) {
        return NextResponse.json({ success: false, error: '获取权限失败' }, { status: 500 });
      }
      
      return NextResponse.json({ 
        success: true, 
        data: permissions?.map(p => p.permission_code) || [] 
      });
    }
    
    // 否则返回所有角色的权限映射
    const { data: permissions, error } = await supabase
      .from('role_permissions')
      .select('role_code, permission_code');
    
    if (error) {
      return NextResponse.json({ success: false, error: '获取权限失败' }, { status: 500 });
    }
    
    // 转换为角色 -> 权限列表的映射
    const rolePermMap: Record<string, string[]> = {};
    (permissions || []).forEach((item: { role_code: string; permission_code: string }) => {
      if (!rolePermMap[item.role_code]) {
        rolePermMap[item.role_code] = [];
      }
      rolePermMap[item.role_code].push(item.permission_code);
    });
    
    return NextResponse.json({ success: true, data: rolePermMap });
  } catch (error) {
    return NextResponse.json({ success: false, error: '获取权限失败' }, { status: 500 });
  }
}

// POST 和 PUT 都处理权限保存
export async function PUT(request: NextRequest) {
  return handlePermissionSave(request);
}

export async function POST(request: NextRequest) {
  return handlePermissionSave(request);
}

async function handlePermissionSave(request: NextRequest) {
  try {
    const supabase = createClient();
    const body = await request.json();
    const { role_code, permissions } = body;
    
    if (!role_code) {
      return NextResponse.json({ success: false, error: '角色编码不能为空' }, { status: 400 });
    }
    
    // 删除该角色的所有权限
    await supabase
      .from('role_permissions')
      .delete()
      .eq('role_code', role_code);
    
    // 添加新权限
    if (permissions && permissions.length > 0) {
      const insertData = permissions.map((perm: string) => ({
        role_code,
        permission_code: perm,
      }));
      
      const { error } = await supabase
        .from('role_permissions')
        .insert(insertData);
      
      if (error) {
        return NextResponse.json({ success: false, error: '保存权限失败' }, { status: 500 });
      }
    }
    
    return NextResponse.json({ success: true, message: '权限设置成功' });
  } catch (error) {
    console.error('Save permission error:', error);
    return NextResponse.json({ success: false, error: '保存权限失败' }, { status: 500 });
  }
}
