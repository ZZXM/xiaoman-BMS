'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Plus, ArrowDownToLine, ArrowUpFromLine, Package } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  sku: string;
  stock_quantity: string;
  unit: string;
  image_url?: string;
}

interface StockRecord {
  id: string;
  product_id: string;
  quantity: string;
  unit_cost?: string;
  unit_price?: string;
  total_amount: string;
  supplier?: string;
  customer?: string;
  stock_in_date?: string;
  stock_out_date?: string;
  remark?: string;
  products: { name: string; sku: string; image_url?: string };
  users: { username: string; real_name: string };
  payment_methods?: { name: string };
}

export default function StockPage() {
  const [activeTab, setActiveTab] = useState<'in' | 'out'>('in');
  const [list, setList] = useState<StockRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  
  const [searchKeyword, setSearchKeyword] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    unit_cost: '',
    unit_price: '',
    supplier: '',
    customer: '',
    payment_method_id: '',
    remark: '',
  });

  useEffect(() => {
    fetchProducts();
    fetchPaymentMethods();
  }, []);

  useEffect(() => {
    fetchList();
  }, [activeTab, page, searchKeyword, startDate, endDate]);

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products?pageSize=1000');
      const result = await res.json();
      if (result.success) {
        setProducts(result.data.list);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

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
      const api = activeTab === 'in' ? '/api/stock/in' : '/api/stock/out';
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (searchKeyword) params.append('keyword', searchKeyword);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`${api}?${params}`);
      const result = await res.json();
      if (result.success) {
        setList(result.data.list);
        setTotal(result.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch stock records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const api = activeTab === 'in' ? '/api/stock/in' : '/api/stock/out';
      
      const res = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: formData.product_id,
          quantity: parseFloat(formData.quantity),
          unit_cost: activeTab === 'in' ? parseFloat(formData.unit_cost) : undefined,
          unit_price: activeTab === 'out' ? parseFloat(formData.unit_price) : undefined,
          supplier: activeTab === 'in' ? formData.supplier : undefined,
          customer: activeTab === 'out' ? formData.customer : undefined,
          payment_method_id: activeTab === 'out' ? formData.payment_method_id : undefined,
          operator_id: user.id,
          remark: formData.remark,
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

  const resetForm = () => {
    setFormData({
      product_id: '',
      quantity: '',
      unit_cost: '',
      unit_price: '',
      supplier: '',
      customer: '',
      payment_method_id: '',
      remark: '',
    });
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(typeof amount === 'string' ? parseFloat(amount || '0') : amount);
  };

  const totalPages = Math.ceil(total / pageSize);
  const selectedProduct = products.find(p => p.id === formData.product_id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">进出货管理</h1>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          {activeTab === 'in' ? '添加进货' : '添加出货'}
        </Button>
      </div>

      {/* Tab切换 */}
      <div className="flex gap-2">
        <Button
          variant={activeTab === 'in' ? 'default' : 'outline'}
          onClick={() => {
            setActiveTab('in');
            setPage(1);
          }}
        >
          <ArrowDownToLine className="w-4 h-4 mr-2" />
          进货记录
        </Button>
        <Button
          variant={activeTab === 'out' ? 'default' : 'outline'}
          onClick={() => {
            setActiveTab('out');
            setPage(1);
          }}
        >
          <ArrowUpFromLine className="w-4 h-4 mr-2" />
          出货记录
        </Button>
      </div>

      {/* 筛选条件 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-40">
              <Label>关键词</Label>
              <Input
                placeholder={activeTab === 'in' ? '供应商搜索...' : '客户搜索...'}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="mt-1"
              />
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
                <TableHead className="w-20">图片</TableHead>
                <TableHead>商品</TableHead>
                <TableHead>数量</TableHead>
                <TableHead>{activeTab === 'in' ? '进货单价' : '出货单价'}</TableHead>
                <TableHead>总金额</TableHead>
                <TableHead>{activeTab === 'in' ? '供应商' : '客户'}</TableHead>
                {activeTab === 'out' && <TableHead>支付方式</TableHead>}
                <TableHead>操作人</TableHead>
                <TableHead>备注</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={activeTab === 'in' ? 8 : 9} className="text-center py-8">
                    加载中...
                  </TableCell>
                </TableRow>
              ) : list.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={activeTab === 'in' ? 8 : 9} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              ) : (
                list.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      {format(
                        new Date(activeTab === 'in' ? item.stock_in_date! : item.stock_out_date!),
                        'yyyy-MM-dd'
                      )}
                    </TableCell>
                    <TableCell>
                      {item.products?.image_url ? (
                        <img
                          src={item.products.image_url}
                          alt={item.products?.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                          <Package className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.products?.name}</div>
                        {item.products?.sku && (
                          <div className="text-xs text-muted-foreground">{item.products.sku}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>
                      {formatCurrency(activeTab === 'in' ? item.unit_cost! : item.unit_price!)}
                    </TableCell>
                    <TableCell className={cn(
                      'font-medium',
                      activeTab === 'in' ? 'text-red-600' : 'text-green-600'
                    )}>
                      {formatCurrency(item.total_amount)}
                    </TableCell>
                    <TableCell>
                      {activeTab === 'in' ? item.supplier || '-' : item.customer || '-'}
                    </TableCell>
                    {activeTab === 'out' && (
                      <TableCell>{item.payment_methods?.name || '-'}</TableCell>
                    )}
                    <TableCell>{item.users?.real_name || item.users?.username || '-'}</TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {item.remark || '-'}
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

      {/* 添加对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeTab === 'in' ? '添加进货' : '添加出货'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>商品 *</Label>
              <Select
                value={formData.product_id}
                onValueChange={(value) => setFormData({ ...formData, product_id: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="请选择商品" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} (库存: {product.stock_quantity} {product.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>数量 *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>{activeTab === 'in' ? '进货单价 *' : '出货单价 *'}</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={activeTab === 'in' ? formData.unit_cost : formData.unit_price}
                  onChange={(e) => {
                    if (activeTab === 'in') {
                      setFormData({ ...formData, unit_cost: e.target.value });
                    } else {
                      setFormData({ ...formData, unit_price: e.target.value });
                    }
                  }}
                  className="mt-1"
                />
              </div>
            </div>

            {activeTab === 'in' ? (
              <div>
                <Label>供应商</Label>
                <Input
                  placeholder="请输入供应商名称"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  className="mt-1"
                />
              </div>
            ) : (
              <>
                <div>
                  <Label>客户</Label>
                  <Input
                    placeholder="请输入客户名称"
                    value={formData.customer}
                    onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                    className="mt-1"
                  />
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
              </>
            )}

            <div>
              <Label>备注</Label>
              <Input
                placeholder="请输入备注"
                value={formData.remark}
                onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                className="mt-1"
              />
            </div>

            {/* 金额预览 */}
            {formData.quantity && (formData.unit_cost || formData.unit_price) && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="text-sm text-muted-foreground">
                  预估总金额：{formatCurrency(
                    String(parseFloat(formData.quantity || '0') * 
                    parseFloat((activeTab === 'in' ? formData.unit_cost : formData.unit_price) || '0'))
                  )}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>
              确认添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
