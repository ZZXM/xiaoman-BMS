'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Key, Shield } from 'lucide-react';

interface User {
  id: string;
  username: string;
  real_name: string | null;
  role: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
}

interface Role {
  code: string;
  name: string;
}

interface Permission {
  code: string;
  name: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingRole, setEditingRole] = useState<string>('');
  const [form, setForm] = useState({
    username: '',
    password: '',
    real_name: '',
    role: 'staff',
    phone: '',
    email: '',
  });
  const [passwordForm, setPasswordForm] = useState({
    userId: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      setCurrentUser(user);
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchUsers(), fetchRoles(), fetchPermissions(), fetchRolePermissions()]);
    setLoading(false);
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        const userList = Array.isArray(data.data) ? data.data : (data.data?.users || []);
        setUsers(userList);
      } else {
        setUsers([]);
      }
    } catch (error) {
      toast.error('获取用户列表失败');
      setUsers([]);
    }
  };

  const fetchRoles = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/dictionaries?type=user_roles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        const roleList = (data.data || []).map((d: any) => ({
          code: d.code,
          name: d.name,
        }));
        setRoles(roleList);
        if (roleList.length > 0 && !form.role) {
          setForm((prev) => ({ ...prev, role: roleList[0].code }));
        }
      }
    } catch (error) {
      console.error('获取角色列表失败');
    }
  };

  const fetchPermissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/dictionaries?type=permissions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setPermissions((data.data || []).map((d: any) => ({
          code: d.code,
          name: d.name,
        })));
      }
    } catch (error) {
      console.error('获取权限列表失败');
    }
  };

  const fetchRolePermissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/role-permissions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setRolePermissions(data.data || {});
      }
    } catch (error) {
      console.error('获取角色权限失败');
    }
  };

  const handleAdd = () => {
    setEditingUser(null);
    setForm({
      username: '',
      password: '',
      real_name: '',
      role: roles[0]?.code || 'staff',
      phone: '',
      email: '',
    });
    setDialogOpen(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setForm({
      username: user.username,
      password: '',
      real_name: user.real_name || '',
      role: user.role,
      phone: user.phone || '',
      email: user.email || '',
    });
    setDialogOpen(true);
  };

  const handlePermissionEdit = (roleCode: string) => {
    setEditingRole(roleCode);
    setSelectedPermissions(rolePermissions[roleCode] || []);
    setPermissionDialogOpen(true);
  };

  const handlePermissionSave = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/role-permissions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          role_code: editingRole,
          permissions: selectedPermissions,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('权限设置成功');
        setPermissionDialogOpen(false);
        fetchRolePermissions();
        // 更新当前用户的本地存储权限
        const currentUserData = JSON.parse(localStorage.getItem('user') || '{}');
        if (currentUserData.role === editingRole) {
          currentUserData.permissions = selectedPermissions;
          localStorage.setItem('user', JSON.stringify(currentUserData));
        }
      } else {
        toast.error(data.error || '设置失败');
      }
    } catch (error) {
      toast.error('设置失败');
    }
  };

  const handlePasswordChange = (user: User) => {
    setPasswordForm({
      userId: user.id,
      newPassword: '',
      confirmPassword: '',
    });
    setPasswordDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.username) {
      toast.error('请输入用户名');
      return;
    }
    if (!editingUser && !form.password) {
      toast.error('请输入密码');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';
      
      const body: any = {
        username: form.username,
        real_name: form.real_name,
        role: form.role,
        phone: form.phone || null,
        email: form.email || null,
      };
      
      if (form.password) {
        body.password = form.password;
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success(editingUser ? '更新成功' : '添加成功');
        setDialogOpen(false);
        fetchUsers();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      toast.error('操作失败');
    }
  };

  const handlePasswordSubmit = async () => {
    if (!passwordForm.newPassword) {
      toast.error('请输入新密码');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('两次密码不一致');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/users/${passwordForm.userId}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: passwordForm.newPassword }),
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success('密码修改成功');
        setPasswordDialogOpen(false);
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      toast.error('操作失败');
    }
  };

  const handleDelete = async (user: User) => {
    if (!confirm(`确定要删除用户 "${user.username}" 吗？`)) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success('删除成功');
        fetchUsers();
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const getRoleName = (code: string) => {
    const role = roles.find((r) => r.code === code);
    return role?.name || code;
  };

  return (
    <div className="p-6">
      <Tabs defaultValue="users" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="users">用户列表</TabsTrigger>
          <TabsTrigger value="roles">角色权限</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">用户管理</h1>
            {currentUser?.role === 'admin' && (
              <Button onClick={handleAdd}>
                <Plus className="w-4 h-4 mr-2" />
                添加用户
              </Button>
            )}
          </div>

          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>用户名</TableHead>
                  <TableHead>姓名</TableHead>
                  <TableHead>角色</TableHead>
                  <TableHead>电话</TableHead>
                  <TableHead>邮箱</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>{user.username}</TableCell>
                    <TableCell>{user.real_name || '-'}</TableCell>
                    <TableCell>{getRoleName(user.role)}</TableCell>
                    <TableCell>{user.phone || '-'}</TableCell>
                    <TableCell>{user.email || '-'}</TableCell>
                    <TableCell>
                      {user.is_active ? (
                        <span className="text-green-600">启用</span>
                      ) : (
                        <span className="text-red-600">禁用</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {currentUser?.role === 'admin' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(user)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePasswordChange(user)}
                            >
                              <Key className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {users.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      暂无数据
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="roles">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">角色权限管理</h1>
          </div>

          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>角色编码</TableHead>
                  <TableHead>角色名称</TableHead>
                  <TableHead>权限</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.code}>
                    <TableCell className="font-mono">{role.code}</TableCell>
                    <TableCell className="font-medium">{role.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(rolePermissions[role.code] || []).map((perm) => {
                          const permName = permissions.find((p) => p.code === perm)?.name || perm;
                          return (
                            <span key={perm} className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                              {permName}
                            </span>
                          );
                        })}
                        {(!rolePermissions[role.code] || rolePermissions[role.code].length === 0) && (
                          <span className="text-gray-400 text-sm">暂无权限</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {currentUser?.role === 'admin' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePermissionEdit(role.code)}
                        >
                          <Shield className="w-4 h-4 mr-1" />
                          设置权限
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {roles.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                      暂无角色数据，请在系统设置中添加
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* 添加/编辑用户对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUser ? '编辑用户' : '添加用户'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>用户名 *</Label>
              <Input
                placeholder="请输入用户名"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>密码 {editingUser ? '' : '*'}</Label>
              <Input
                type="password"
                placeholder={editingUser ? '留空则不修改密码' : '请输入密码'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>姓名</Label>
              <Input
                placeholder="请输入姓名"
                value={form.real_name}
                onChange={(e) => setForm({ ...form, real_name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>角色 *</Label>
              <Select
                value={form.role}
                onValueChange={(value) => setForm({ ...form, role: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="请选择角色" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.code} value={role.code}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>电话</Label>
              <Input
                placeholder="请输入电话"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>邮箱</Label>
              <Input
                type="email"
                placeholder="请输入邮箱"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 修改密码对话框 */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改密码</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>新密码 *</Label>
              <Input
                type="password"
                placeholder="请输入新密码"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
                className="mt-1"
              />
            </div>
            <div>
              <Label>确认密码 *</Label>
              <Input
                type="password"
                placeholder="请再次输入密码"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handlePasswordSubmit}>
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 权限设置对话框 */}
      <Dialog open={permissionDialogOpen} onOpenChange={setPermissionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>设置角色权限 - {getRoleName(editingRole)}</DialogTitle>
          </DialogHeader>
          <div className="py-4 max-h-96 overflow-y-auto">
            <div className="space-y-3">
              {permissions.map((perm) => (
                <div key={perm.code} className="flex items-center space-x-3">
                  <Checkbox
                    id={perm.code}
                    checked={selectedPermissions.includes(perm.code)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedPermissions([...selectedPermissions, perm.code]);
                      } else {
                        setSelectedPermissions(selectedPermissions.filter((p) => p !== perm.code));
                      }
                    }}
                  />
                  <Label htmlFor={perm.code} className="cursor-pointer">
                    {perm.name}
                  </Label>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handlePermissionSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
