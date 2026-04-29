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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Trash2, Edit, Search, AlertTriangle, Check, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface CreditRecord {
  id: string;
  customer_name: string;
  customer_phone?: string;
  total_amount: string;
  paid_amount: string;
  status: 'pending' | 'partial' | 'paid';
  records: {
    id: string;
    amount: string;
    payment_method_id?: string;
    payment_methods?: { name: string };
    paid_date: string;
    remark?: string;
  }[];
  created_at: string;
  due_date?: string;
  remark?: string;
  products?: { name: string }[];
}

interface PaymentMethod {
  id: string;
  name: string;
}

export default function CreditManagementPage() {
  const [list, setList] = useState<CreditRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  
  const [searchKeyword, setSearchKeyword] = useState('');
  const [status, setStatus] = useState<string>('');
  
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  
  // 新增赊账对话框
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addFormData, setAddFormData] = useState({
    customer_name: '',
    customer_phone: '',
    total_amount: '',
    due_date: '',
    remark: '',
  });

  // 还款对话框
  const [repayDialogOpen, setRepayDialogOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<CreditRecord | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayMethod, setRepayMethod] = useState('');
  const [repayRemark, setRepayRemark] = useState('');

  // 还款记录对话框
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);

  // 删除确认
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  useEffect(() => {
    fetchList();
  }, [page, searchKeyword, status]);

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
      if (status && status !== 'all') params.append('status', status);

      const res = await fetch(`/api/credit-records?${params}`);
      const result = await res.json();
      if (result.success) {
        setList(result.data.list);
        setTotal(result.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch credit records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const res = await fetch('/api/credit-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...addFormData,
          total_amount: parseFloat(addFormData.total_amount),
          operator_id: user.id,
        }),
      });

      const result = await res.json();
      if (result.success) {
        setAddDialogOpen(false);
        resetAddForm();
        fetchList();
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Failed to add:', error);
    }
  };

  const handleRepay = async () => {
    if (!currentRecord || !repayAmount) return;
    
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const res = await fetch(`/api/credit-records/${currentRecord.id}/repay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(repayAmount),
          payment_method_id: repayMethod || undefined,
          operator_id: user.id,
          remark: repayRemark,
        }),
      });

      const result = await res.json();
      if (result.success) {
        setRepayDialogOpen(false);
        setCurrentRecord(null);
        resetRepayForm();
        fetchList();
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Failed to repay:', error);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    
    try {
      const res = await fetch(`/api/credit-records/${deleteId}`, {
        method: 'DELETE',
      });
      const result = await res.json();
      if (result.success) {
        setDeleteDialogOpen(false);
        setDeleteId(null);
        fetchList();
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const resetAddForm = () => {
    setAddFormData({
      customer_name: '',
      customer_phone: '',
      total_amount: '',
      due_date: '',
      remark: '',
    });
  };

  const resetRepayForm = () => {
    setRepayAmount('');
    setRepayMethod('');
    setRepayRemark('');
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(num || 0);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-100 text-green-800">已结清</Badge>;
      case 'partial':
        return <Badge className="bg-orange-100 text-orange-800">部分还款</Badge>;
      case 'pending':
      default:
        return <Badge className="bg-red-100 text-red-800">待还款</Badge>;
    }
  };

  const getRemainingAmount = (record: CreditRecord): number => {
    const total = parseFloat(record.total_amount || '0');
    const paid = parseFloat(record.paid_amount || '0');
    return total - paid;
  };

  const openRepayDialog = (record: CreditRecord) => {
    setCurrentRecord(record);
    setRepayAmount(getRemainingAmount(record).toFixed(2));
    setRepayDialogOpen(true);
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">赊账管理</h1>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          添加赊账
        </Button>
      </div>

      {/* 筛选条件 */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>关键词搜索</Label>
              <Input
                placeholder="客户名称/电话..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>状态筛选</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="全部状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="pending">待还款</SelectItem>
                  <SelectItem value="partial">部分还款</SelectItem>
                  <SelectItem value="paid">已结清</SelectItem>
                </SelectContent>
              </Select>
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
                <TableHead>客户名称</TableHead>
                <TableHead>联系电话</TableHead>
                <TableHead>赊账金额</TableHead>
                <TableHead>已还金额</TableHead>
                <TableHead>剩余金额</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>赊账日期</TableHead>
                <TableHead>到期日期</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    加载中...
                  </TableCell>
                </TableRow>
              ) : list.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              ) : (
                list.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.customer_name}</TableCell>
                    <TableCell>{item.customer_phone || '-'}</TableCell>
                    <TableCell>{formatCurrency(item.total_amount)}</TableCell>
                    <TableCell className="text-green-600">{formatCurrency(item.paid_amount)}</TableCell>
                    <TableCell className={cn(
                      'font-medium',
                      getRemainingAmount(item) > 0 ? 'text-red-600' : ''
                    )}>
                      {formatCurrency(getRemainingAmount(item))}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell>{format(new Date(item.created_at), 'yyyy-MM-dd')}</TableCell>
                    <TableCell>
                      {item.due_date ? (
                        <span className={cn(
                          new Date(item.due_date) < new Date() && item.status !== 'paid' && 'text-red-600'
                        )}>
                          {format(new Date(item.due_date), 'yyyy-MM-dd')}
                          {new Date(item.due_date) < new Date() && item.status !== 'paid' && (
                            <AlertTriangle className="inline-block w-4 h-4 ml-1 text-red-500" />
                          )}
                        </span>
                      ) : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {item.status !== 'paid' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openRepayDialog(item)}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            还款
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCurrentRecord(item);
                            setHistoryDialogOpen(true);
                          }}
                        >
                          <Clock className="w-4 h-4 mr-1" />
                          记录
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setDeleteId(item.id);
                            setDeleteDialogOpen(true);
                          }}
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

      {/* 添加赊账对话框 */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加赊账记录</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>客户名称 *</Label>
              <Input
                placeholder="请输入客户名称"
                value={addFormData.customer_name}
                onChange={(e) => setAddFormData({ ...addFormData, customer_name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>联系电话</Label>
              <Input
                placeholder="请输入联系电话"
                value={addFormData.customer_phone}
                onChange={(e) => setAddFormData({ ...addFormData, customer_phone: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>赊账金额 *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={addFormData.total_amount}
                onChange={(e) => setAddFormData({ ...addFormData, total_amount: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>到期日期</Label>
              <Input
                type="date"
                value={addFormData.due_date}
                onChange={(e) => setAddFormData({ ...addFormData, due_date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>备注</Label>
              <Input
                placeholder="请输入备注"
                value={addFormData.remark}
                onChange={(e) => setAddFormData({ ...addFormData, remark: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAdd}>
              确认添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 还款对话框 */}
      <Dialog open={repayDialogOpen} onOpenChange={setRepayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>还款登记</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {currentRecord && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>客户：{currentRecord.customer_name}</div>
                  <div>赊账总额：{formatCurrency(currentRecord.total_amount)}</div>
                  <div>已还金额：{formatCurrency(currentRecord.paid_amount)}</div>
                  <div className="font-medium text-red-600">
                    剩余金额：{formatCurrency(getRemainingAmount(currentRecord))}
                  </div>
                </div>
              </div>
            )}
            <div>
              <Label>还款金额 *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>支付方式</Label>
              <Select value={repayMethod} onValueChange={setRepayMethod}>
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
                value={repayRemark}
                onChange={(e) => setRepayRemark(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRepayDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleRepay}>
              确认还款
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 还款记录对话框 */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>还款记录</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {currentRecord && (
              <>
                <div className="mb-4 p-3 bg-muted rounded-lg">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>客户：{currentRecord.customer_name}</div>
                    <div>赊账总额：{formatCurrency(currentRecord.total_amount)}</div>
                    <div>已还金额：{formatCurrency(currentRecord.paid_amount)}</div>
                    <div className="font-medium">
                      剩余金额：{formatCurrency(getRemainingAmount(currentRecord))}
                    </div>
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>还款日期</TableHead>
                      <TableHead>金额</TableHead>
                      <TableHead>支付方式</TableHead>
                      <TableHead>备注</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentRecord.records && currentRecord.records.length > 0 ? (
                      currentRecord.records.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>
                            {format(new Date(record.paid_date), 'yyyy-MM-dd')}
                          </TableCell>
                          <TableCell className="text-green-600">
                            {formatCurrency(record.amount)}
                          </TableCell>
                          <TableCell>{record.payment_methods?.name || '-'}</TableCell>
                          <TableCell>{record.remark || '-'}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                          暂无还款记录
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryDialogOpen(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条赊账记录吗？此操作不可恢复。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
