import React, { useState, useEffect } from 'react';
import Layout from './Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  BarChart3, DollarSign, TrendingUp, TrendingDown, FileText,
  CreditCard, Loader2, AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// --- دوال مساعدة ---
// دالة للحصول على أول يوم من الشهر الحالي
const getFirstDayOfMonth = () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
// دالة للحصول على تاريخ اليوم
const getToday = () => new Date().toISOString().split('T')[0];

// =================================================================
// ||                 مكون لوحة تحكم المحاسب                     ||
// =================================================================
const AccountantDashboard = ({ user, onLogout }) => {

  // --- 1. إدارة الحالة (States) ---
  const [activeSection, setActiveSection] = useState('dashboard');
  
  // حالة بيانات لوحة التحكم الرئيسية
  const [stats, setStats] = useState(null);
  const [weeklyRevenue, setWeeklyRevenue] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // حالة بيانات صفحة التقارير المالية
  const [reportType, setReportType] = useState('revenue');
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [posList, setPosList] = useState([]);
  const [filters, setFilters] = useState({
    dateFrom: getFirstDayOfMonth(),
    dateTo: getToday(),
    posPoint: 'all'
  });

  // --- 2. التأثيرات الجانبية (Effects) ---
  useEffect(() => {
    // [الحل] لا تقم بتنفيذ أي شيء إذا لم يكن المستخدم قد سجل دخوله
    if (!user) {
      setIsLoading(false);
      return;
    }

    const fetchDashboardData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, weeklyRes] = await Promise.all([
          fetch('http://localhost:5000/api/financial-reports/dashboard-stats'),
          fetch('http://localhost:5000/api/financial-reports/weekly-revenue')
        ]);
        if (!statsRes.ok || !weeklyRes.ok) throw new Error('فشل في جلب بيانات لوحة التحكم');
        setStats(await statsRes.json());
        setWeeklyRevenue(await weeklyRes.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    const fetchPOSList = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/pos');
        if (response.ok) setPosList(await response.json());
      } catch (error) {
        console.error('Error fetching POS list:', error);
      }
    };

    if (activeSection === 'dashboard') {
      fetchDashboardData();
    } else if (activeSection === 'financial-reports') {
      fetchPOSList();
      if (!reportData) {
        handleGenerateReport();
      }
    }
  }, [activeSection, user]); // أضف 'user' إلى مصفوفة الاعتمادية
  
  // --- 3. معالجات الأحداث (Handlers) ---
  const handleFilterChange = (e) => {
    const { id, value } = e.target;
    setFilters(prev => ({ ...prev, [id]: value }));
  };

  const handleGenerateReport = async () => {
    setReportLoading(true);
    setReportData(null);
    const endpoint = reportType === 'revenue' ? 'revenue-report' : 'pos-performance';
    
    try {
        const queryParams = new URLSearchParams(filters).toString();
        const response = await fetch(`http://localhost:5000/api/financial-reports/${endpoint}?${queryParams}`);
        if (!response.ok) throw new Error('فشل في إنشاء التقرير');
        setReportData(await response.json());
    } catch (err) {
        console.error(err);
    } finally {
        setReportLoading(false);
    }
  };

  // --- 4. دوال العرض الجزئية (Render Functions) ---
  
  /**
   * دالة لعرض محتوى لوحة التحكم الرئيسية
   */
  const renderDashboard = () => {
    if (isLoading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin"/></div>;
    if (error) return <div className="p-4 bg-red-100 text-red-700 rounded-lg text-center"><AlertTriangle className="inline ml-2"/>{error}</div>;
    
    if (!stats) return <div className="text-center p-8">جاري تحميل البيانات...</div>;

    const maxRevenue = Math.max(...weeklyRevenue.map(d => d.revenue), 1);

    return (
      <div className="space-y-6">
        <div><h1 className="text-3xl font-bold text-gray-900">لوحة تحكم المحاسب</h1><p className="text-gray-600">التقارير المالية والإحصائيات</p></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إيرادات اليوم</CardTitle><DollarSign className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.todayRevenue.toLocaleString()} ريال</div><p className={`text-xs text-muted-foreground flex items-center ${stats.dailyChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>{stats.dailyChange >= 0 ? <TrendingUp className="w-3 h-3 ml-1" /> : <TrendingDown className="w-3 h-3 ml-1" />}{stats.dailyChange}% من أمس</p></CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إيرادات الشهر</CardTitle><BarChart3 className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.monthRevenue.toLocaleString()} ريال</div><p className={`text-xs text-muted-foreground flex items-center ${stats.monthlyChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>{stats.monthlyChange >= 0 ? <TrendingUp className="w-3 h-3 ml-1" /> : <TrendingDown className="w-3 h-3 ml-1" />}{stats.monthlyChange}% من الشهر الماضي</p></CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">عدد التذاكر</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.todayTickets}</div><p className="text-xs text-muted-foreground">تذكرة مباعة اليوم</p></CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">متوسط سعر التذكرة</CardTitle><CreditCard className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{stats.avgTicketPrice} ريال</div><p className="text-xs text-muted-foreground">لليوم الحالي</p></CardContent></Card>
        </div>
        <Card><CardHeader><CardTitle>الإيرادات الأسبوعية</CardTitle><CardDescription>إيرادات آخر 7 أيام</CardDescription></CardHeader><CardContent><div className="h-64 flex items-end justify-between space-x-2 space-x-reverse">{weeklyRevenue.map((data, index) => (<div key={index} className="flex flex-col items-center flex-1"><div className="bg-blue-500 w-full rounded-t hover:bg-blue-600 transition-colors" style={{ height: `${(data.revenue / maxRevenue) * 100}%` }} title={`${data.revenue.toLocaleString()} ريال`}></div><div className="text-xs mt-2 text-gray-600">{data.day}</div></div>))}</div></CardContent></Card>
      </div>
    );
  };

  /**
   * دالة لعرض محتوى صفحة التقارير المالية
   */
  const renderFinancialReports = () => (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold text-gray-900">التقارير المالية</h1><p className="text-gray-600">تقارير مفصلة للإيرادات والمبيعات</p></div>
      
      {/* قسم الفلاتر */}
      <Card>
        <CardHeader><CardTitle>فلترة التقارير</CardTitle></CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div><Label htmlFor="reportType">نوع التقرير</Label><select id="reportType" value={reportType} onChange={(e) => setReportType(e.target.value)} className="w-full p-2 border rounded-md"><option value="revenue">تقرير الإيرادات</option><option value="pos">تقرير نقاط البيع</option></select></div>
                <div><Label htmlFor="dateFrom">من تاريخ</Label><Input type="date" id="dateFrom" value={filters.dateFrom} onChange={handleFilterChange} /></div>
                <div><Label htmlFor="dateTo">إلى تاريخ</Label><Input type="date" id="dateTo" value={filters.dateTo} onChange={handleFilterChange} /></div>
                <div><Label htmlFor="posPoint">نقطة البيع</Label><select id="posPoint" value={filters.posPoint} onChange={handleFilterChange} className="w-full p-2 border rounded-md"><option value="all">جميع النقاط</option>{posList.map(pos => <option key={pos.id} value={pos.id}>{pos.name}</option>)}</select></div>
            </div>
            <div className="flex mt-4">
                <Button onClick={handleGenerateReport} disabled={reportLoading}>
                    {reportLoading ? <Loader2 className="w-4 h-4 ml-2 animate-spin"/> : <BarChart3 className="w-4 h-4 ml-2" />}إنشاء التقرير
                </Button>
            </div>
        </CardContent>
      </Card>
      
      {/* قسم عرض التقرير */}
      {reportLoading && <div className="text-center p-8"><Loader2 className="w-8 h-8 animate-spin mx-auto"/></div>}
      
      {reportData && reportType === 'revenue' && (
        <Card><CardHeader><CardTitle>تقرير الإيرادات</CardTitle><CardDescription>من {reportData.dateFrom} إلى {reportData.dateTo}</CardDescription></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b"><th className="text-right py-3 px-4">المسار</th><th className="text-right py-3 px-4">التذاكر المباعة</th><th className="text-right py-3 px-4">الإيرادات</th><th className="text-right py-3 px-4">متوسط السعر</th></tr></thead><tbody>{reportData.reportData?.length > 0 ? reportData.reportData.map((row, i) => (<tr key={i} className="border-b"><td className="py-3 px-4">{row.route}</td><td className="py-3 px-4">{row.ticketsSold}</td><td className="py-3 px-4">{row.revenue.toLocaleString()} ريال</td><td className="py-3 px-4">{row.avgPrice.toLocaleString()} ريال</td></tr>)) : (<tr><td colSpan="4" className="text-center py-4 text-gray-500">لا توجد بيانات لهذه الفترة.</td></tr>)}{reportData.totalRow && <tr className="border-t-2 font-bold bg-gray-50"><td className="py-3 px-4">{reportData.totalRow.route}</td><td className="py-3 px-4">{reportData.totalRow.ticketsSold}</td><td className="py-3 px-4">{reportData.totalRow.revenue.toLocaleString()} ريال</td><td className="py-3 px-4">{reportData.totalRow.avgPrice.toLocaleString()} ريال</td></tr>}</tbody></table></div></CardContent></Card>
      )}

      {reportData && reportType === 'pos' && (
        <Card><CardHeader><CardTitle>تقرير أداء نقاط البيع</CardTitle><CardDescription>من {reportData.dateFrom} إلى {reportData.dateTo}</CardDescription></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b"><th className="text-right py-3 px-4">نقطة البيع</th><th className="text-right py-3 px-4">التذاكر المباعة</th><th className="text-right py-3 px-4">الإيرادات</th><th className="text-right py-3 px-4">متوسط التذكرة</th><th className="text-right py-3 px-4">النسبة</th></tr></thead><tbody>{reportData.posData?.length > 0 ? reportData.posData.map((row, i) => (<tr key={i} className="border-b"><td className="py-3 px-4">{row.posName}</td><td className="py-3 px-4">{row.ticketsSold}</td><td className="py-3 px-4">{row.revenue.toLocaleString()} ريال</td><td className="py-3 px-4">{row.avgTicket.toLocaleString()} ريال</td><td className="py-3 px-4">{row.percentage}%</td></tr>)) : (<tr><td colSpan="5" className="text-center py-4 text-gray-500">لا توجد بيانات لهذه الفترة.</td></tr>)}</tbody></table></div></CardContent></Card>
      )}
    </div>
  );

  /**
   * دالة لاختيار المحتوى الذي سيتم عرضه بناءً على القسم النشط
   */
  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': return renderDashboard();
      case 'financial-reports': return renderFinancialReports();
      default: return renderDashboard();
    }
  };

  // --- 5. العرض الرئيسي للمكون (Main Return) ---
  return (
    <Layout 
      user={user} 
      onLogout={onLogout} 
      activeSection={activeSection} 
      onSectionChange={setActiveSection}
    >
      {renderContent()}
    </Layout>
  );
};

export default AccountantDashboard;