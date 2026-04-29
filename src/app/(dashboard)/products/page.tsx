'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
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
import { Plus, Trash2, Edit, Search, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  code: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  unit: string;
  cost_price: string;
  sale_price: string;
  stock_quantity: string;
  min_stock: string;
  description: string;
  is_active: boolean;
  image_url?: string;
  categories?: Category;
}

export default function ProductsPage() {
  const [list, setList] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  
  const [searchKeyword, setSearchKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lowStock, setLowStock] = useState(false);
  
  const [categories, setCategories] = useState<Category[]>([]);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    category_id: '',
    unit: '件',
    cost_price: '',
    sale_price: '',
    stock_quantity: '0',
    min_stock: '0',
    description: '',
    image_url: '',
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchList();
  }, [page, searchKeyword, categoryId, lowStock]);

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

  const fetchList = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (searchKeyword) params.append('keyword', searchKeyword);
      if (categoryId && categoryId !== 'all') params.append('categoryId', categoryId);
      if (lowStock) params.append('lowStock', 'true');

      const res = await fetch(`/api/products?${params}`);
      const result = await res.json();
      if (result.success) {
        setList(result.data.list);
        setTotal(result.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const url = editingId ? `/api/products/${editingId}` : '/api/products';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          cost_price: formData.cost_price ? parseFloat(formData.cost_price) : null,
          sale_price: formData.sale_price ? parseFloat(formData.sale_price) : null,
          stock_quantity: parseFloat(formData.stock_quantity),
          min_stock: parseFloat(formData.min_stock),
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

  const handleEdit = (item: Product) => {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      sku: item.sku || '',
      barcode: item.barcode || '',
      category_id: item.categories?.id || '',
      unit: item.unit || '件',
      cost_price: item.cost_price || '',
      sale_price: item.sale_price || '',
      stock_quantity: item.stock_quantity,
      min_stock: item.min_stock || '0',
      description: item.description || '',
      image_url: item.image_url || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此商品吗？')) return;
    
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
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
      name: '',
      sku: '',
      barcode: '',
      category_id: '',
      unit: '件',
      cost_price: '',
      sale_price: '',
      stock_quantity: '0',
      min_stock: '0',
      description: '',
      image_url: '',
    });
  };

  const isLowStock = (item: Product) => {
    const stock = parseFloat(item.stock_quantity || '0');
    const min = parseFloat(item.min_stock || '0');
    return stock <= min;
  };

  const formatCurrency = (amount: string | null) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(parseFloat(amount));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const uploadData = new FormData();
      uploadData.append('file', file);

      const res = await fetch('/api/upload/image', {
        method: 'POST',
        body: uploadData,
      });
      const result = await res.json();
      console.log('Upload result:', result);
      if (result.success && result.data?.url) {
        setFormData((prev) => ({ ...prev, image_url: result.data.url }));
        toast.success('图片上传成功');
      } else {
        toast.error(result.error || '图片上传失败');
      }
    } catch (error) {
      console.error('Failed to upload image:', error);
      toast.error('图片上传失败');
    } finally {
      setUploadingImage(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <Button
          onClick={() => {
            resetForm();
            setDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          添加商品
        </Button>
      </div>

      {/* 筛选条件 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-48">
              <Label>关键词</Label>
              <Input
                placeholder="名称/SKU/条码..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="w-40">
              <Label>商品分类</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="全部分类" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部分类</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant={lowStock ? 'default' : 'outline'}
                onClick={() => setLowStock(!lowStock)}
                className="mt-1"
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                库存不足
              </Button>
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
                <TableHead className="w-20">图片</TableHead>
                <TableHead>商品名称</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>分类</TableHead>
                <TableHead>单位</TableHead>
                <TableHead>成本价</TableHead>
                <TableHead>销售价</TableHead>
                <TableHead>库存</TableHead>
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
                    <TableCell>
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-12 h-12 object-cover rounded border"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center">
                          <span className="text-gray-400 text-xs">无图</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {isLowStock(item) && (
                          <AlertTriangle className="w-4 h-4 text-orange-500" />
                        )}
                        {item.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.sku || '-'}
                    </TableCell>
                    <TableCell>{item.categories?.name || '-'}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>{formatCurrency(item.cost_price)}</TableCell>
                    <TableCell>{formatCurrency(item.sale_price)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={isLowStock(item) ? 'destructive' : 'secondary'}
                        className={isLowStock(item) ? '' : 'bg-green-100 text-green-800'}
                      >
                        {item.stock_quantity} {item.unit}
                      </Badge>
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑商品' : '添加商品'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>商品名称 *</Label>
                <Input
                  placeholder="请输入商品名称"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>商品分类</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="请选择分类" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>SKU编码</Label>
                <Input
                  placeholder="SKU"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>条形码</Label>
                <Input
                  placeholder="条形码"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>单位</Label>
                <Input
                  placeholder="件/个/箱"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>成本价</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.cost_price}
                  onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>销售价</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.sale_price}
                  onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>最低库存</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={formData.min_stock}
                  onChange={(e) => setFormData({ ...formData, min_stock: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>
            {!editingId && (
              <div>
                <Label>初始库存</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={formData.stock_quantity}
                  onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                  className="mt-1"
                />
              </div>
            )}
            <div>
              <Label>商品描述</Label>
              <Input
                placeholder="请输入商品描述"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>商品图片</Label>
              <div className="flex items-center gap-4 mt-1">
                {formData.image_url ? (
                  <div className="relative">
                    <img
                      src={formData.image_url}
                      alt="商品图片"
                      className="w-24 h-24 object-cover rounded border"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image_url: '' })}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="w-24 h-24 bg-gray-100 rounded border border-dashed flex items-center justify-center">
                    <span className="text-gray-400 text-xs">无图</span>
                  </div>
                )}
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="hidden"
                    id="product-image-upload"
                  />
                  <label
                    htmlFor="product-image-upload"
                    className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded cursor-pointer hover:bg-primary/90 text-sm"
                  >
                    {uploadingImage ? '上传中...' : '上传图片'}
                  </label>
                </div>
              </div>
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
