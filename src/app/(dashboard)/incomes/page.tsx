'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Plus, Search, Trash2, Edit, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  code: string;
}

interface IncomeType extends Category {}

interface PaymentMethod {
  id: string;
  name: string;
  code: string;
}

interface Income {
  id: string;
  income_date: string;
  amount: string;
  remark: string;
  status: string;
  income_types: IncomeType;
  users: { username: string; real_name: string };
  payment_methods: PaymentMethod;
}

export default function IncomesPage() {
  const [list, setList] = useState<Income[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  
  const [searchKeyword, setSearchKeyword] = useState('');
  const [typeId, setTypeId] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [incomeCategories, setIncomeCategories] = useState<IncomeType[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  
  const fetchIncomeCategories = async () => {
    try {
      const res = await fetch('/api/dictionaries?type=income_types');
      const result = await res.json();
      if (result.success) {
        setIncomeCategories(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch income categories:', error);
    }
  };
  
  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      const result = await res.json();
      if (result.success) {
        setCategories(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    income_date: format(new Date(), 'yyyy-MM-dd'),
    amount: '',
    income_type_id: '',
    payment_method_id: '',
    remark: '',
  });

  useEffect(() => {
    fetchIncomeCategories();
    fetchCategories();
    fetchPaymentMethods();
  }, []);

  useEffect(() => {
    fetchList();
  }, [page, searchKeyword, typeId, status, startDate, endDate]);

  const fetchPaymentMethods = async () => {
    try {
      const res = await fetch('/api/dictionaries?type=payment_methods');
      const result = await res.json();
      if (result.success) {
        setPaymentMethods(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch payment methods:', error);
    }
  };

  const fetchList = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (searchKeyword) params.append('keyword', searchKeyword);
      if (typeId && typeId !== 'all') params.append('typeId', typeId);
      if (status && status !== 'all') params.append('status', status);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/incomes?${params}`);
      const result = await res.json();
      if (result.success) {
        setList(result.data.list);
        setTotal(result.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch incomes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const url = editingId ? `/api/incomes/${editingId}` : '/api/incomes';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
          operator_id: user.id,
        }),
      });

      const result = await res.json();
      if (result.success) {
        setDialogOpen(false);
        resetForm();
        fetchList();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to submit:', error);
    }
  };

  const handleEdit = (item: Income) => {
    setEditingId(item.id);
    setFormData({
      income_date: item.income_date.split('T')[0],
      amount: item.amount,
      income_type_id: item.income_types?.id || '',
      payment_method_id: item.payment_methods?.id || '',
      remark: item.remark || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条记录吗？')) return;
    
    try {
      const res = await fetch(`/api/incomes/${id}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.success) {
        fetchList();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      income_date: format(new Date(), 'yyyy-MM-dd'),
      amount: '',
      income_type_id: '',
      payment_method_id: '',
      remark: '',
    });
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(parseFloat(amount));
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">收入记录</h1>
        <Button
          onClick={() => {
            resetForm();
            setDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          添加收入
        </Button>
      </div>

      {/* 筛选条件 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-40">
              <Label>关键词</Label>
              <Input
                placeholder="备注搜索..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="w-32">
              <Label>收入类型</Label>
              <Select value={typeId} onValueChange={setTypeId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="全部类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部类型</SelectItem>
                  {incomeCategories.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-28">
              <Label>状态</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="全部状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="pending">待审核</SelectItem>
                  <SelectItem value="approved">已通过</SelectItem>
                  <SelectItem value="rejected">已驳回</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-36">
              <Label>开始日期</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="w-36">
              <Label>结束日期</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 数据表格 */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>日期</TableHead>
                <TableHead>金额</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>支付方式</TableHead>
                <TableHead>操作人</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>备注</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    加载中...
                  </TableCell>
                </TableRow>
              ) : list.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              ) : (
                list.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{format(new Date(item.income_date), 'yyyy-MM-dd')}</TableCell>
                    <TableCell className="text-green-600 font-medium">
                      {formatCurrency(item.amount)}
                    </TableCell>
                    <TableCell>{item.income_types?.name}</TableCell>
                    <TableCell>{item.payment_methods?.name || '-'}</TableCell>
                    <TableCell>{item.users?.real_name || item.users?.username || '-'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.status === 'approved'
                            ? 'default'
                            : item.status === 'pending'
                            ? 'secondary'
                            : 'destructive'
                        }
                        className={
                          item.status === 'approved'
                            ? 'bg-green-100 text-green-800'
                            : item.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : ''
                        }
                      >
                        {item.status === 'approved'
                          ? '已通过'
                          : item.status === 'pending'
                          ? '待审核'
                          : '已驳回'}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {item.remark || '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(item)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(item.id)}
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

      {/* 分页 */}
      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setPage(Math.max(1, page - 1))}
                className={page <= 1 ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>
            <div className="flex items-center gap-2 px-4">
              <span className="text-sm">
                第 {page} / {totalPages} 页，共 {total} 条
              </span>
            </div>
            <PaginationItem>
              <PaginationNext
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                className={page >= totalPages ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* 添加/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑收入' : '添加收入'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>日期 *</Label>
                <Input
                  type="date"
                  value={formData.income_date}
                  onChange={(e) => setFormData({ ...formData, income_date: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>金额 *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label>收入类型 *</Label>
              <Select
                value={formData.income_type_id}
                onValueChange={(value) => setFormData({ ...formData, income_type_id: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="请选择类型" />
                </SelectTrigger>
                <SelectContent>
                  {incomeCategories.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>支付方式</Label>
              <Select
                value={formData.payment_method_id}
                onValueChange={(value) => setFormData({ ...formData, payment_method_id: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="请选择支付方式" />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods.map((method) => (
                    <SelectItem key={method.id} value={method.id}>
                      {method.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>备注</Label>
              <Input
                placeholder="请输入备注"
                value={formData.remark}
                onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>
              {editingId ? '保存' : '添加'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
