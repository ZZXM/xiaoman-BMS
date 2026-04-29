'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Wallet, 
  Receipt,
  CreditCard,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

interface Stats {
  summary: {
    totalIncome: number;
    totalExpense: number;
    profit: number;
    profitRate: number;
    startDate: string;
    endDate: string;
  };
  incomeByType: { name: string; amount: number; percentage: number }[];
  expenseByType: { name: string; amount: number; percentage: number }[];
  dailyTrend: { date: string; income: number; expense: number }[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/statistics?type=monthly');
      const result = await res.json();
      if (result.success) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-24 bg-gray-100" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const { summary, dailyTrend, incomeByType, expenseByType } = stats || {
    summary: { totalIncome: 0, totalExpense: 0, profit: 0, profitRate: 0 },
    dailyTrend: [],
    incomeByType: [],
    expenseByType: [],
  };

  return (
    <div className="space-y-6">
      {/* 欢迎信息 */}
      <div>
        <h1 className="text-2xl font-bold">
          欢迎回来，{user?.real_name || user?.username || '用户'}
        </h1>
        <p className="text-muted-foreground">
          以下是您店铺的月度经营概况
        </p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              本月收入
            </CardTitle>
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(summary.totalIncome)}
            </div>
            <p className="text-xs text-muted-foreground">本月总收入</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              本月支出
            </CardTitle>
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(summary.totalExpense)}
            </div>
            <p className="text-xs text-muted-foreground">本月总支出</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              本月利润
            </CardTitle>
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${summary.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(summary.profit)}
            </div>
            <p className="text-xs text-muted-foreground">
              利润率 {summary.profitRate.toFixed(1)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              待处理赊账
            </CardTitle>
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              待查看
            </div>
            <p className="text-xs text-muted-foreground">
              <button 
                onClick={() => router.push('/credit-records')}
                className="text-primary hover:underline"
              >
                查看详情
              </button>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 图表区域 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 收支趋势图 */}
        <Card>
          <CardHeader>
            <CardTitle>本月收支趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {dailyTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(value) => value.slice(5)}
                      fontSize={12}
                    />
                    <YAxis 
                      tickFormatter={(value) => `¥${(value/1000).toFixed(0)}k`}
                      fontSize={12}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `日期: ${label}`}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="income" 
                      stroke="#10b981" 
                      fill="#10b98133"
                      name="收入"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="expense" 
                      stroke="#ef4444" 
                      fill="#ef444433"
                      name="支出"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  暂无数据
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 收入构成图 */}
        <Card>
          <CardHeader>
            <CardTitle>收入构成</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {incomeByType.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={incomeByType}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="amount"
                      nameKey="name"
                      label={({ name, percentage }) => `${name} (${percentage.toFixed(0)}%)`}
                    >
                      {incomeByType.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  暂无数据
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 快捷操作 */}
      <Card>
        <CardHeader>
          <CardTitle>快捷操作</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => router.push('/incomes')}
              className="flex items-center p-4 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mr-3">
                <ArrowUpRight className="w-5 h-5 text-green-600" />
              </div>
              <div className="text-left">
                <p className="font-medium">添加收入</p>
                <p className="text-sm text-muted-foreground">记录新的收入</p>
              </div>
            </button>

            <button
              onClick={() => router.push('/expenses')}
              className="flex items-center p-4 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mr-3">
                <ArrowDownRight className="w-5 h-5 text-red-600" />
              </div>
              <div className="text-left">
                <p className="font-medium">添加支出</p>
                <p className="text-sm text-muted-foreground">记录新的支出</p>
              </div>
            </button>

            <button
              onClick={() => router.push('/products')}
              className="flex items-center p-4 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                <Wallet className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-left">
                <p className="font-medium">商品管理</p>
                <p className="text-sm text-muted-foreground">管理商品库存</p>
              </div>
            </button>

            <button
              onClick={() => router.push('/statistics')}
              className="flex items-center p-4 rounded-lg border hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center mr-3">
                <Receipt className="w-5 h-5 text-purple-600" />
              </div>
              <div className="text-left">
                <p className="font-medium">统计报表</p>
                <p className="text-sm text-muted-foreground">查看经营报表</p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
