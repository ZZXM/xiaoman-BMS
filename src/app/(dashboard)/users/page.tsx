'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Key } from 'lucide-react';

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

interface Dictionary {
  id: string;
  code: string;
  name: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Dictionary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState({
    username: '',
    password: '',
    real_name: '',
    role: '',
    phone: '',
    email: '',
  });
  const [passwordForm, setPasswordForm] = useState({ password: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  // 用户表单类型（password可选）
  type UserFormData = {
    username: string;
    real_name: string;
    role: string;
    phone: string;
    email: string;
    password?: string;
  };

  const loadUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/users', {
        headers: { Authorization: token || '' },
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.data?.list || []);
      }
    } catch (error) {
      toast.error('加载用户失败');
    }
  };

  const loadRoles = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/dictionaries?type=user_roles', {
        headers: { Authorization: token || '' },
      });
      const data = await res.json();
      if (data.success && data.data.length > 0) {
        setRoles(data.data);
        // 设置默认角色为第一个
        if (!form.role) {
          setForm(prev => ({ ...prev, role: data.data[0].code }));
        }
      }
    } catch (error) {
      console.error('加载角色失败', error);
    }
  };

  useEffect(() => {
    loadUsers();
    loadRoles();
    setLoading(false);
  }, []);

  const handleSubmit = async () => {
    if (!form.username || (!form.password && !editingUser)) {
      toast.error('请填写用户名和密码');
      return;
    }
    if (!form.role) {
      toast.error('请选择角色');
      return;
    }
    if (editingUser && !form.password) {
      // 编辑时不修改密码
      const { password, ...submitData } = form;
      submitData.role = form.role || roles[0]?.code;
      await saveUser(submitData, editingUser.id);
    } else {
      if (form.password !== passwordForm.confirmPassword && form.password) {
        toast.error('两次密码输入不一致');
        return;
      }
      const submitData = { ...form, role: form.role || roles[0]?.code };
      await saveUser(submitData, editingUser?.id);
    }
  };

  const saveUser = async (data: UserFormData, id?: string) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const url = id ? `/api/users/${id}` : '/api/users';
      const method = id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: token || '',
        },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (result.success) {
        toast.success(id ? '用户更新成功' : '用户创建成功');
        setDialogOpen(false);
        resetForm();
        loadUsers();
      } else {
        toast.error(result.error || '操作失败');
      }
    } catch (error) {
      toast.error('操作失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除该用户吗？')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: token || '' },
      });
      const data = await res.json();
      if (data.success) {
        toast.success('用户删除成功');
        loadUsers();
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const handlePasswordChange = async () => {
    if (passwordForm.password !== passwordForm.confirmPassword) {
      toast.error('两次密码输入不一致');
      return;
    }
    if (passwordForm.password.length < 6) {
      toast.error('密码长度不能少于6位');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/users/${editingUser?.id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token || '',
        },
        body: JSON.stringify({ password: passwordForm.password }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('密码修改成功');
        setPasswordDialogOpen(false);
        setPasswordForm({ password: '', confirmPassword: '' });
      } else {
        toast.error(data.error || '修改失败');
      }
    } catch (error) {
      toast.error('修改失败');
    }
  };

  const openEditDialog = (user: User) => {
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

  const openPasswordDialog = (user: User) => {
    setEditingUser(user);
    setPasswordDialogOpen(true);
  };

  const resetForm = () => {
    setEditingUser(null);
    setForm({
      username: '',
      password: '',
      real_name: '',
      role: roles[0]?.code || '',
      phone: '',
      email: '',
    });
    setPasswordForm({ password: '', confirmPassword: '' });
  };

  const getRoleName = (roleCode: string) => {
    const role = roles.find(r => r.code === roleCode);
    return role?.name || roleCode;
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">用户管理</h1>
        <Button
          onClick={() => {
            resetForm();
            setDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          添加用户
        </Button>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>用户名</TableHead>
              <TableHead>姓名</TableHead>
              <TableHead>角色</TableHead>
              <TableHead>手机</TableHead>
              <TableHead>邮箱</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>创建时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map(user => (
              <TableRow key={user.id}>
                <TableCell>{user.username}</TableCell>
                <TableCell>{user.real_name || '-'}</TableCell>
                <TableCell>{getRoleName(user.role)}</TableCell>
                <TableCell>{user.phone || '-'}</TableCell>
                <TableCell>{user.email || '-'}</TableCell>
                <TableCell>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {user.is_active ? '启用' : '禁用'}
                  </span>
                </TableCell>
                <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => openEditDialog(user)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openPasswordDialog(user)}>
                    <Key className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(user.id)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                  暂无数据
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* 添加/编辑用户对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? '编辑用户' : '添加用户'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>用户名 *</Label>
              <Input
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                placeholder="请输入用户名"
              />
            </div>
            <div>
              <Label>密码 {editingUser && '(留空则不修改)'}</Label>
              <Input
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder={editingUser ? '留空不修改密码' : '请输入密码'}
              />
            </div>
            {editingUser && (
              <div>
                <Label>确认密码</Label>
                <Input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="请再次输入密码"
                />
              </div>
            )}
            <div>
              <Label>姓名</Label>
              <Input
                value={form.real_name}
                onChange={e => setForm({ ...form, real_name: e.target.value })}
                placeholder="请输入姓名"
              />
            </div>
            <div>
              <Label>角色 *</Label>
              <Select value={form.role} onValueChange={value => setForm({ ...form, role: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择角色" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map(role => (
                    <SelectItem key={role.code} value={role.code}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>手机</Label>
              <Input
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="请输入手机号"
              />
            </div>
            <div>
              <Label>邮箱</Label>
              <Input
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="请输入邮箱"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 修改密码对话框 */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改密码 - {editingUser?.username}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>新密码</Label>
              <Input
                type="password"
                value={passwordForm.password}
                onChange={e => setPasswordForm({ ...passwordForm, password: e.target.value })}
                placeholder="请输入新密码"
              />
            </div>
            <div>
              <Label>确认密码</Label>
              <Input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="请再次输入新密码"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handlePasswordChange}>确认修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
