'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, CreditCard } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down';
  icon: React.ReactNode;
  color: string;
}

function StatCard({ title, value, change, trend, icon, color }: StatCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {change && (
              <div className={cn(
                'flex items-center mt-2 text-sm',
                trend === 'up' ? 'text-green-600' : 'text-red-600'
              )}>
                {trend === 'up' ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
                {change}
              </div>
            )}
          </div>
          <div className={cn('p-3 rounded-full', color)}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface SummaryData {
  totalIncome: string;
  totalExpense: string;
  netProfit: string;
  incomeChange: string;
  expenseChange: string;
  profitChange: string;
  incomeTrend: 'up' | 'down';
  expenseTrend: 'up' | 'down';
  profitTrend: 'up' | 'down';
}

interface CategoryStat {
  name: string;
  amount: string;
  percentage: number;
}

interface MonthlyStat {
  month: string;
  income: number;
  expense: number;
}

interface ProductStat {
  name: string;
  quantity: number;
  amount: string;
}

export default function StatisticsPage() {
  const [period, setPeriod] = useState('month');
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);
  
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStat[]>([]);
  const [productStats, setProductStats] = useState<ProductStat[]>([]);
  const [paymentStats, setPaymentStats] = useState<CategoryStat[]>([]);

  useEffect(() => {
    if (period === 'month') {
      const now = new Date();
      setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
    } else if (period === 'quarter') {
      const now = new Date();
      setStartDate(format(startOfMonth(subMonths(now, 2)), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
    } else if (period === 'year') {
      const now = new Date();
      setStartDate(format(startOfMonth(subMonths(now, 11)), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
    }
  }, [period]);

  useEffect(() => {
    if (startDate && endDate) {
      fetchStatistics();
    }
  }, [startDate, endDate]);

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ startDate, endDate });
      
      const [summaryRes, categoryRes, monthlyRes, productRes, paymentRes] = await Promise.all([
        fetch(`/api/statistics/summary?${params}`),
        fetch(`/api/statistics/categories?${params}`),
        fetch(`/api/statistics/monthly?${params}`),
        fetch(`/api/statistics/products?${params}`),
        fetch(`/api/statistics/payments?${params}`),
      ]);

      const [summaryData, categoryData, monthlyData, productData, paymentData] = await Promise.all([
        summaryRes.json(),
        categoryRes.json(),
        monthlyRes.json(),
        productRes.json(),
        paymentRes.json(),
      ]);

      if (summaryData.success) setSummary(summaryData.data);
      if (categoryData.success) setCategoryStats(categoryData.data);
      if (monthlyData.success) setMonthlyStats(monthlyData.data);
      if (productData.success) setProductStats(productData.data);
      if (paymentData.success) setPaymentStats(paymentData.data);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2,
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">统计报表</h1>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="选择周期" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">本月</SelectItem>
              <SelectItem value="quarter">本季度</SelectItem>
              <SelectItem value="year">本年</SelectItem>
              <SelectItem value="custom">自定义</SelectItem>
            </SelectContent>
          </Select>
          {period === 'custom' && (
            <>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-[150px]"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-[150px]"
              />
            </>
          )}
        </div>
      </div>

      {/* 汇总卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="总收入"
          value={formatCurrency(summary?.totalIncome || '0')}
          change={summary?.incomeChange}
          trend={summary?.incomeTrend}
          icon={<DollarSign className="w-6 h-6 text-green-600" />}
          color="bg-green-100"
        />
        <StatCard
          title="总支出"
          value={formatCurrency(summary?.totalExpense || '0')}
          change={summary?.expenseChange}
          trend={summary?.expenseTrend}
          icon={<CreditCard className="w-6 h-6 text-red-600" />}
          color="bg-red-100"
        />
        <StatCard
          title="净利润"
          value={formatCurrency(summary?.netProfit || '0')}
          change={summary?.profitChange}
          trend={summary?.profitTrend}
          icon={<TrendingUp className="w-6 h-6 text-blue-600" />}
          color="bg-blue-100"
        />
      </div>

      {/* 图表 */}
      <Tabs defaultValue="trend">
        <TabsList>
          <TabsTrigger value="trend">收支趋势</TabsTrigger>
          <TabsTrigger value="category">分类统计</TabsTrigger>
          <TabsTrigger value="product">商品排行</TabsTrigger>
          <TabsTrigger value="payment">支付方式</TabsTrigger>
        </TabsList>

        {/* 收支趋势 */}
        <TabsContent value="trend">
          <Card>
            <CardHeader>
              <CardTitle>收支趋势图</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="income"
                      name="收入"
                      stroke="#10B981"
                      strokeWidth={2}
                      dot={{ fill: '#10B981' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="expense"
                      name="支出"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={{ fill: '#EF4444' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 分类统计 */}
        <TabsContent value="category">
          <Card>
            <CardHeader>
              <CardTitle>收支分类统计</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryStats.filter(s => s.name).slice(0, 6)}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={150}
                        label={({ name, percentage }) => `${name} (${percentage}%)`}
                      >
                        {categoryStats.slice(0, 6).map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value as string)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>分类名称</TableHead>
                        <TableHead className="text-right">金额</TableHead>
                        <TableHead className="text-right">占比</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categoryStats.filter(s => s.name).map((item, index) => (
                        <TableRow key={item.name}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                              />
                              {item.name}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(item.amount)}</TableCell>
                          <TableCell className="text-right">{item.percentage.toFixed(1)}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 商品排行 */}
        <TabsContent value="product">
          <Card>
            <CardHeader>
              <CardTitle>商品销售排行</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={productStats} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                    <Bar dataKey="amount" name="销售额" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>排名</TableHead>
                      <TableHead>商品名称</TableHead>
                      <TableHead className="text-right">销售数量</TableHead>
                      <TableHead className="text-right">销售额</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productStats.slice(0, 10).map((item, index) => (
                      <TableRow key={item.name}>
                        <TableCell>
                          <span className={cn(
                            'inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold',
                            index < 3 ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100'
                          )}>
                            {index + 1}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 支付方式 */}
        <TabsContent value="payment">
          <Card>
            <CardHeader>
              <CardTitle>支付方式统计</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentStats.filter(s => s.name)}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={150}
                        label={({ name, percentage }) => `${name} (${percentage}%)`}
                      >
                        {paymentStats.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value as string)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>支付方式</TableHead>
                        <TableHead className="text-right">金额</TableHead>
                        <TableHead className="text-right">占比</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paymentStats.filter(s => s.name).map((item, index) => (
                        <TableRow key={item.name}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                              />
                              {item.name}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(item.amount)}</TableCell>
                          <TableCell className="text-right">{item.percentage.toFixed(1)}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
