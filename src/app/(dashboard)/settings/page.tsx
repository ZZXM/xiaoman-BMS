'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2, Edit, User, Settings as SettingsIcon, BookOpen, Shield, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface UserProfile {
  id: string;
  username: string;
  real_name: string;
  phone?: string;
  email?: string;
  role: string;
}

interface Category {
  id: string;
  name: string;
  code: string;
}

interface DictionaryItem {
  id: string;
  name: string;
  code: string;
  type: string;
  sort_order: number;
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  
  // 用户信息
  const [user, setUser] = useState<UserProfile | null>(null);
  const [profileForm, setProfileForm] = useState({
    real_name: '',
    phone: '',
    email: '',
  });
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // 商品分类
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
  });

  // 数据字典
  const [dictionaries, setDictionaries] = useState<DictionaryItem[]>([]);
  const [dictType, setDictType] = useState<string>('payment_methods');
  const [dictDialogOpen, setDictDialogOpen] = useState(false);
  const [editingDict, setEditingDict] = useState<DictionaryItem | null>(null);
  const [dictForm, setDictForm] = useState({
    name: '',
    code: '',
    sort_order: 0,
  });

  // 权限管理
  const [roles, setRoles] = useState<DictionaryItem[]>([]);
  const [permissions, setPermissions] = useState<DictionaryItem[]>([]);
  const [permissionRole, setPermissionRole] = useState<string>('');
  const [rolePermissions, setRolePermissions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUser();
    loadCategories();
    loadDictionaries(); // 加载所有字典数据
    loadRolesAndPermissions();
  }, []);

  const loadUser = () => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      setProfileForm({
        real_name: userData.real_name || '',
        phone: userData.phone || '',
        email: userData.email || '',
      });
    }
  };

  const loadCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      const result = await res.json();
      if (result.success) {
        setCategories(result.data);
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadDictionaries = async () => {
    try {
      // 加载所有字典数据，不带type过滤
      const res = await fetch('/api/dictionaries');
      const result = await res.json();
      if (result.success) {
        setDictionaries(result.data);
      }
    } catch (error) {
      console.error('Failed to load dictionaries:', error);
    }
  };

  const loadRolesAndPermissions = async () => {
    try {
      const [rolesRes, permsRes] = await Promise.all([
        fetch('/api/dictionaries?type=user_roles'),
        fetch('/api/dictionaries?type=permissions'),
      ]);
      const rolesData = await rolesRes.json();
      const permsData = await permsRes.json();
      console.log('Roles data:', rolesData);
      console.log('Perms data:', permsData);
      if (rolesData.success && rolesData.data) {
        setRoles(rolesData.data);
      }
      if (permsData.success && permsData.data) {
        setPermissions(permsData.data);
      }
    } catch (error) {
      console.error('Failed to load roles and permissions:', error);
    }
  };

  const loadRolePermissions = async (roleCode: string) => {
    try {
      const res = await fetch(`/api/role-permissions?role_code=${roleCode}`);
      const result = await res.json();
      if (result.success) {
        // API现在返回字符串数组，直接使用
        setRolePermissions(Array.isArray(result.data) ? result.data : []);
      }
    } catch (error) {
      console.error('Failed to load role permissions:', error);
    }
  };

  useEffect(() => {
    loadDictionaries();
  }, [dictType]);

  useEffect(() => {
    if (permissionRole) {
      loadRolePermissions(permissionRole);
    }
  }, [permissionRole]);

  const handleProfileUpdate = async () => {
    try {
      const res = await fetch(`/api/users/${user?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const result = await res.json();
      if (result.success) {
        const updatedUser = { ...user, ...profileForm } as UserProfile;
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        toast.success('个人信息更新成功');
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const handlePasswordChange = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('两次输入的密码不一致');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('密码长度至少6位');
      return;
    }

    try {
      const res = await fetch(`/api/users/${user?.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const result = await res.json();
      if (result.success) {
        setPasswordDialogOpen(false);
        setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
        toast.success('密码修改成功');
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to change password:', error);
    }
  };

  // 分类管理
  const handleCategorySubmit = async () => {
    if (!categoryForm.name.trim()) {
      toast.error('请输入分类名称');
      return;
    }
    if (!categoryForm.code.trim()) {
      toast.error('请输入分类编码');
      return;
    }
    try {
      const url = editingCategory ? `/api/categories/${editingCategory.id}` : '/api/categories';
      const method = editingCategory ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryForm),
      });
      const result = await res.json();
      if (result.success) {
        setCategoryDialogOpen(false);
        setEditingCategory(null);
        setCategoryForm({ name: '', code: '' });
        loadCategories();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to submit category:', error);
    }
  };

  const handleCategoryEdit = (item: Category) => {
    setEditingCategory(item);
    setCategoryForm({
      name: item.name,
      code: item.code,
    });
    setCategoryDialogOpen(true);
  };

  const handleCategoryDelete = async (id: string) => {
    if (!confirm('确定要删除此分类吗？')) return;
    
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.success) {
        loadCategories();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  // 数据字典管理
  const handleDictSubmit = async () => {
    try {
      const url = editingDict ? `/api/dictionaries/${editingDict.id}` : '/api/dictionaries';
      const method = editingDict ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...dictForm,
          type: dictType,
        }),
      });
      const result = await res.json();
      if (result.success) {
        setDictDialogOpen(false);
        setEditingDict(null);
        setDictForm({ name: '', code: '', sort_order: 0 });
        loadDictionaries();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to submit dictionary:', error);
    }
  };

  const handlePermissionChange = (code: string, checked: boolean) => {
    if (checked) {
      setRolePermissions([...rolePermissions, code]);
    } else {
      setRolePermissions(rolePermissions.filter((p: string) => p !== code));
    }
  };

  const handlePermissionSave = async () => {
    if (!permissionRole) return;
    try {
      const res = await fetch('/api/role-permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role_code: permissionRole,
          permissions: rolePermissions,
        }),
      });
      const result = await res.json();
      if (result.success) {
        toast.success('权限保存成功');
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to save permissions:', error);
    }
  };

  const handleDictEdit = (item: DictionaryItem) => {
    setEditingDict(item);
    setDictForm({
      name: item.name,
      code: item.code,
      sort_order: item.sort_order,
    });
    setDictDialogOpen(true);
  };

  const handleDictDelete = async (id: string) => {
    if (!confirm('确定要删除此项吗？')) return;
    
    try {
      const res = await fetch(`/api/dictionaries/${id}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.success) {
        loadDictionaries();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to delete dictionary:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">系统设置</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="profile">
            <User className="w-4 h-4 mr-2" />
            个人信息
          </TabsTrigger>
          <TabsTrigger value="categories">
            <BookOpen className="w-4 h-4 mr-2" />
            商品分类
          </TabsTrigger>
          <TabsTrigger value="dictionaries">
            <SettingsIcon className="w-4 h-4 mr-2" />
            数据字典
          </TabsTrigger>
          <TabsTrigger value="roles">
            <User className="w-4 h-4 mr-2" />
            角色字典
          </TabsTrigger>
          <TabsTrigger value="permissions">
            <Shield className="w-4 h-4 mr-2" />
            角色权限
          </TabsTrigger>
        </TabsList>

        {/* 个人信息 */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>个人信息</CardTitle>
              <CardDescription>管理您的账号信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label>用户名</Label>
                  <Input value={user?.username || ''} disabled className="mt-1" />
                </div>
                <div>
                  <Label>角色</Label>
                  <Input value={user?.role === 'admin' ? '管理员' : '普通用户'} disabled className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label>真实姓名</Label>
                  <Input
                    placeholder="请输入真实姓名"
                    value={profileForm.real_name}
                    onChange={(e) => setProfileForm({ ...profileForm, real_name: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>手机号</Label>
                  <Input
                    placeholder="请输入手机号"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label>邮箱</Label>
                <Input
                  type="email"
                  placeholder="请输入邮箱"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="flex gap-4">
                <Button onClick={handleProfileUpdate}>保存修改</Button>
                <Button variant="outline" onClick={() => setPasswordDialogOpen(true)}>
                  修改密码
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 商品分类 */}
        <TabsContent value="categories">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>商品分类</CardTitle>
                  <CardDescription>管理商品的分类信息</CardDescription>
                </div>
                <Button
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryForm({ name: '', code: '' });
                    setCategoryDialogOpen(true);
                  }}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  添加分类
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>分类名称</TableHead>
                    <TableHead>分类编码</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                        暂无数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    categories.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-muted-foreground">{item.code}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleCategoryEdit(item)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleCategoryDelete(item.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 数据字典 */}
        <TabsContent value="dictionaries">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>数据字典</CardTitle>
                  <CardDescription>管理系统中的枚举值</CardDescription>
                </div>
                <Button
                  onClick={() => {
                    setEditingDict(null);
                    setDictForm({ name: '', code: '', sort_order: dictionaries.length + 1 });
                    setDictDialogOpen(true);
                  }}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  添加选项
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Button
                  variant={dictType === 'payment_methods' ? 'default' : 'outline'}
                  onClick={() => setDictType('payment_methods')}
                >
                  支付方式
                </Button>
                <Button
                  variant={dictType === 'income_categories' ? 'default' : 'outline'}
                  onClick={() => setDictType('income_categories')}
                >
                  收入类别
                </Button>
                <Button
                  variant={dictType === 'expense_categories' ? 'default' : 'outline'}
                  onClick={() => setDictType('expense_categories')}
                >
                  支出类别
                </Button>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>名称</TableHead>
                    <TableHead>编码</TableHead>
                    <TableHead>排序</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dictionaries.filter(d => d.type === dictType).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        暂无数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    dictionaries.filter(d => d.type === dictType).map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-muted-foreground">{item.code}</TableCell>
                        <TableCell>{item.sort_order}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDictEdit(item)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDictDelete(item.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 角色字典 */}
        <TabsContent value="roles">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>角色字典</CardTitle>
                <CardDescription>管理系统中的用户角色</CardDescription>
              </div>
              <Button onClick={() => { setDictType('user_roles'); setEditingDict(null); setDictForm({ name: '', code: 'user_roles', sort_order: dictionaries.filter(d => d.type === 'user_roles').length + 1 }); setDictDialogOpen(true); }}>
                <Plus className="w-4 h-4 mr-2" />
                添加角色
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>角色名称</TableHead>
                    <TableHead>角色编码</TableHead>
                    <TableHead>排序</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dictionaries.filter(d => d.type === 'user_roles').length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                        暂无角色数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    dictionaries.filter(d => d.type === 'user_roles').map((dict) => (
                      <TableRow key={dict.id}>
                        <TableCell className="font-medium">{dict.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{dict.code}</Badge>
                        </TableCell>
                        <TableCell>{dict.sort_order}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => {
                            setDictType('user_roles');
                            setEditingDict(dict);
                            setDictForm({ name: dict.name, code: dict.code, sort_order: dict.sort_order });
                            setDictDialogOpen(true);
                          }}>
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 权限管理 */}
        <TabsContent value="permissions" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">权限管理</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => loadRolesAndPermissions()}>
                <RefreshCw className="w-4 h-4 mr-1" />
                刷新
              </Button>
              <Select value={permissionRole || ''} onValueChange={setPermissionRole}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="选择角色" />
                </SelectTrigger>
                <SelectContent>
                  {roles.length === 0 ? (
                    <SelectItem value="loading" disabled>加载中...</SelectItem>
                  ) : (
                    roles.map((role) => (
                      <SelectItem key={role.code} value={role.code}>
                        {role.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {permissionRole && (
            <Card>
              <CardHeader>
                <CardTitle>权限列表</CardTitle>
                <CardDescription>
                  选择 "{roles.find(r => r.code === permissionRole)?.name}" 可访问的页面
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {permissions.map((perm) => (
                    <label
                      key={perm.code}
                      className="flex items-center space-x-2 p-2 border rounded cursor-pointer hover:bg-accent"
                    >
                      <Checkbox
                        checked={rolePermissions.includes(perm.code)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setRolePermissions([...rolePermissions, perm.code]);
                          } else {
                            setRolePermissions(rolePermissions.filter(p => p !== perm.code));
                          }
                        }}
                      />
                      <span>{perm.name}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button onClick={handlePermissionSave} disabled={saving}>
                  {saving ? '保存中...' : '保存权限'}
                </Button>
              </CardFooter>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* 修改密码对话框 */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改密码</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>原密码</Label>
              <Input
                type="password"
                placeholder="请输入原密码"
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>新密码</Label>
              <Input
                type="password"
                placeholder="请输入新密码"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>确认新密码</Label>
              <Input
                type="password"
                placeholder="请再次输入新密码"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                className="mt-1"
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

      {/* 分类对话框 */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? '编辑分类' : '添加分类'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>分类名称 *</Label>
              <Input
                placeholder="请输入分类名称"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>分类编码 *</Label>
              <Input
                placeholder="请输入分类编码"
                value={categoryForm.code || ''}
                onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCategorySubmit}>
              {editingCategory ? '保存' : '添加'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 数据字典对话框 */}
      <Dialog open={dictDialogOpen} onOpenChange={setDictDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDict ? '编辑选项' : '添加选项'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>名称 *</Label>
              <Input
                placeholder="请输入名称"
                value={dictForm.name}
                onChange={(e) => setDictForm({ ...dictForm, name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>编码</Label>
              <Input
                placeholder="请输入编码"
                value={dictForm.code}
                onChange={(e) => setDictForm({ ...dictForm, code: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>排序</Label>
              <Input
                type="number"
                value={dictForm.sort_order}
                onChange={(e) => setDictForm({ ...dictForm, sort_order: parseInt(e.target.value) || 0 })}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDictDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleDictSubmit}>
              {editingDict ? '保存' : '添加'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
