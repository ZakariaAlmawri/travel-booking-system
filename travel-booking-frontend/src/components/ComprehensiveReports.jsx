import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input'; // لاستخدام حقول التاريخ
import { Label } from './ui/label';
import { 
  BarChart3, Download, FileText, TrendingUp, DollarSign, Users, Bus, MapPin, 
  Calendar, Filter, Eye, Printer, Loader2, CheckCircle 
} from 'lucide-react';

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// --- دالة مساعدة لتنسيق التواريخ ---
const getFormattedDate = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().split('T')[0];
};

const getFirstDayOfMonth = () => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
};


const ComprehensiveReports = () => {
  const [activeTab, setActiveTab] = useState('financial');
  const [loading, setLoading] = useState(false);
  const [posList, setPosList] = useState([]);
  
  // --- [تعديل] دمج كل الفلاتر في كائن واحد لإدارتها بسهولة ---
  const [filters, setFilters] = useState({
    dateFrom: getFirstDayOfMonth(),
    dateTo: getFormattedDate(),
    posId: 'all',
  });

  const [financialData, setFinancialData] = useState({ totalRevenue: 0, monthlyGrowth: 0, dailyAverage: 0, topRoutes: [] });
  const [operationalData, setOperationalData] = useState({ totalTrips: 0, completedTrips: 0, cancelledTrips: 0, completionRate: 0, busUtilization: 0, averageOccupancy: 0 });
  const [customerData, setCustomerData] = useState({ totalCustomers: 0, newCustomers: 0, returningCustomers: 0, customerSatisfaction: 0, averageBookingValue: 0 });
  const [fleetPerformance, setFleetPerformance] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [customerBehavior, setCustomerBehavior] = useState({ timePreferences: { morning: 0, afternoon: 0, evening: 0 }, popularRoutes: [] });

  // --- [تعديل] دالة لجلب البيانات بناءً على الفلاتر الحالية ---
  const fetchDataForTab = async () => {
    setLoading(true);
    // تحويل كائن الفلاتر إلى سلسلة استعلام (query string)
    const queryParams = new URLSearchParams(filters).toString();

    try {
      let mainData, secondaryData;
      switch (activeTab) {
        case 'financial':
          [mainData, secondaryData] = await Promise.all([
            fetch(`/api/comprehensive-reports/financial-data?${queryParams}`).then(res => res.json()),
            fetch(`/api/comprehensive-reports/monthly-revenue?${queryParams}`).then(res => res.json())
          ]);
          setFinancialData(mainData);
          setMonthlyRevenue(secondaryData?.monthlyData || []);
          break;
        case 'operational':
          [mainData, secondaryData] = await Promise.all([
            fetch(`/api/comprehensive-reports/operational-data?${queryParams}`).then(res => res.json()),
            fetch(`/api/comprehensive-reports/fleet-performance?${queryParams}`).then(res => res.json())
          ]);
          setOperationalData(mainData);
          setFleetPerformance(secondaryData?.fleetData || []);
          break;
        case 'customer':
          [mainData, secondaryData] = await Promise.all([
             fetch(`/api/comprehensive-reports/customer-data?${queryParams}`).then(res => res.json()),
             fetch(`/api/comprehensive-reports/customer-behavior?${queryParams}`).then(res => res.json())
          ]);
          setCustomerData(mainData);
          setCustomerBehavior(secondaryData);
          break;
        default:
          break;
      }
    } catch (error) {
      console.error(`Error fetching data for tab ${activeTab}:`, error);
    } finally {
      setLoading(false);
    }
  };

  // جلب قائمة نقاط البيع مرة واحدة عند تحميل المكون
  useEffect(() => {
    const fetchPOSList = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/pos');
        if (response.ok) setPosList(await response.json());
      } catch (error) { console.error('Error fetching POS list:', error); }
    };
    fetchPOSList();
  }, []);

  // --- [تعديل] جلب البيانات عند تغيير التبويب ---
  // سيستخدم هذا التأثير الفلاتر الحالية تلقائيًا
  useEffect(() => {
    fetchDataForTab();
  }, [activeTab]);

  // --- [جديد] دالة لتحديث حالة الفلاتر عند تغييرها ---
  const handleFilterChange = (e) => {
    const { id, value } = e.target;
    setFilters(prev => ({ ...prev, [id]: value }));
  };

  const handleExport = (format) => {
    let data, headers, filename;
    switch (activeTab) {
      case 'financial':
        data = financialData.topRoutes.map(r => ({ route: r.route, revenue: r.revenue, percentage: r.percentage }));
        headers = { route: "المسار", revenue: "الإيرادات (ريال)", percentage: "النسبة (%)" };
        filename = "Financial_Top_Routes_Report";
        break;
      case 'operational':
        data = fleetPerformance.map(b => ({ busName: b.busName, tripCount: b.tripCount, occupancyRate: b.occupancyRate, revenue: b.revenue, status: b.status }));
        headers = { busName: "الحافلة", tripCount: "عدد الرحلات", occupancyRate: "الإشغال (%)", revenue: "الإيرادات (ريال)", status: "الحالة" };
        filename = "Operational_Fleet_Performance_Report";
        break;
      case 'customer':
        data = [
          { metric: "إجمالي العملاء", value: customerData.totalCustomers },
          { metric: "عملاء جدد (الفترة المحددة)", value: customerData.newCustomers },
          { metric: "رضا العملاء (من 5)", value: customerData.customerSatisfaction },
          { metric: "متوسط قيمة الحجز (ريال)", value: customerData.averageBookingValue }
        ];
        headers = { metric: "المقياس", value: "القيمة" };
        filename = "Customer_Summary_Report";
        break;
      default: return;
    }
    const dataWithArabicHeaders = data.map(row => {
      const newRow = {};
      for (const key in headers) newRow[headers[key]] = row[key];
      return newRow;
    });
    if (format === 'xlsx') {
      const worksheet = XLSX.utils.json_to_sheet(dataWithArabicHeaders);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
      XLSX.writeFile(workbook, `${filename}.xlsx`);
    } else if (format === 'pdf') {
      const doc = new jsPDF();
      doc.setFont("Helvetica"); 
      const tableHeaders = Object.values(headers);
      const tableBody = data.map(row => Object.values(row));
      doc.autoTable({
        head: [tableHeaders], body: tableBody,
        styles: { halign: 'right' }, headStyles: { fillColor: [22, 160, 133], halign: 'center' },
      });
      doc.save(`${filename}.pdf`);
    }
  };
  
  const renderFinancialReports = () => (
    <div className="space-y-6">
      {loading ? <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin"/></div> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إجمالي الإيرادات</CardTitle><DollarSign className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{financialData.totalRevenue.toLocaleString()} ريال</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">متوسط الإيرادات اليومية</CardTitle><BarChart3 className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{financialData.dailyAverage.toLocaleString()} ريال</div><p className="text-xs text-muted-foreground">خلال الفترة المحددة</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">أفضل مسار</CardTitle><MapPin className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-lg font-bold">{financialData.topRoutes.length > 0 ? financialData.topRoutes[0].route : 'N/A'}</div><p className="text-xs text-muted-foreground">{financialData.topRoutes.length > 0 ? `${financialData.topRoutes[0].revenue.toLocaleString()} ريال` : ''}</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">نمو الإيرادات</CardTitle><TrendingUp className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">+{financialData.monthlyGrowth}%</div><p className="text-xs text-muted-foreground">مقارنة بالفترة السابقة</p></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>تقرير أفضل المسارات</CardTitle><CardDescription>المسارات الأكثر ربحية خلال الفترة المحددة</CardDescription></CardHeader><CardContent><div className="space-y-4">{financialData.topRoutes.map((route, index) => (<div key={index} className="flex items-center justify-between p-4 border rounded-lg"><div className="flex items-center space-x-3 space-x-reverse"><div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">{index + 1}</div><div><div className="font-medium">{route.route}</div><div className="text-sm text-gray-500">{route.percentage}% من إجمالي الإيرادات</div></div></div><div className="text-right"><div className="font-bold text-lg">{route.revenue.toLocaleString()} ريال</div><div className="w-32 bg-gray-200 rounded-full h-2 mt-1"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${route.percentage}%` }}></div></div></div></div>))}{financialData.topRoutes.length === 0 && (<p className="text-center text-gray-500 py-4">لا توجد بيانات متاحة</p>)}</div></CardContent></Card>
          <Card><CardHeader><CardTitle>الإيرادات الشهرية</CardTitle><CardDescription>مقارنة الإيرادات على مدار العام</CardDescription></CardHeader><CardContent><div className="h-64 flex items-end justify-between space-x-2 space-x-reverse">{monthlyRevenue.map((data, index) => (<div key={index} className="flex flex-col items-center flex-1"><div className="bg-blue-500 w-full rounded-t" style={{ height: `${Math.max(data.value * 20, 2)}%` }} title={`${data.revenue.toLocaleString()} ريال`}></div><div className="text-xs mt-2 text-gray-600">{data.month}</div></div>))}{monthlyRevenue.length === 0 && (<p className="text-center text-gray-500 py-8 w-full">لا توجد بيانات متاحة</p>)}</div></CardContent></Card>
        </>
      )}
    </div>
  );

  const renderOperationalReports = () => (
    <div className="space-y-6">
      {loading ? <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin"/></div> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6"><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إجمالي الرحلات</CardTitle><Bus className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{operationalData.totalTrips}</div><p className="text-xs text-muted-foreground">{operationalData.completedTrips} مكتملة، {operationalData.cancelledTrips} ملغية</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">معدل إكمال الرحلات</CardTitle><CheckCircle className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">{operationalData.completionRate}%</div><p className="text-xs text-muted-foreground">نسبة الرحلات المكتملة</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">معدل الإشغال</CardTitle><Users className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold text-blue-600">{operationalData.averageOccupancy}%</div><p className="text-xs text-muted-foreground">متوسط إشغال المقاعد</p></CardContent></Card></div>
          <Card><CardHeader><CardTitle>تقرير أداء الأسطول</CardTitle><CardDescription>أداء الحافلات والاستخدام</CardDescription></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b"><th className="text-right py-3 px-4">الحافلة</th><th className="text-right py-3 px-4">عدد الرحلات</th><th className="text-right py-3 px-4">معدل الإشغال</th><th className="text-right py-3 px-4">الإيرادات</th><th className="text-right py-3 px-4">الحالة</th></tr></thead><tbody>{fleetPerformance.length > 0 ? fleetPerformance.map((bus, index) => (<tr key={index} className="border-b"><td className="py-3 px-4">{bus.busName}</td><td className="py-3 px-4">{bus.tripCount}</td><td className="py-3 px-4">{bus.occupancyRate}%</td><td className="py-3 px-4">{bus.revenue.toLocaleString()} ريال</td><td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs ${bus.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{bus.status === 'active' ? 'نشط' : 'غير نشط'}</span></td></tr>)) : <tr><td colSpan="5" className="text-center py-4 text-gray-500">لا توجد بيانات متاحة</td></tr>}</tbody></table></div></CardContent></Card>
        </>
      )}
    </div>
  );
  
  const renderCustomerReports = () => (
       <div className="space-y-6">
      {loading ? <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin"/></div> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6"><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إجمالي العملاء</CardTitle><Users className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{customerData.totalCustomers.toLocaleString()}</div></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">عملاء جدد</CardTitle><TrendingUp className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold text-green-600">{customerData.newCustomers.toLocaleString()}</div><p className="text-xs text-muted-foreground">في الفترة المحددة</p></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">رضا العملاء</CardTitle><BarChart3 className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold text-yellow-600">{customerData.customerSatisfaction}/5</div></CardContent></Card><Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">متوسط قيمة الحجز</CardTitle><DollarSign className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{customerData.averageBookingValue} ريال</div></CardContent></Card></div>
          <Card><CardHeader><CardTitle>تحليل سلوك العملاء</CardTitle><CardDescription>أنماط الحجز والتفضيلات</CardDescription></CardHeader><CardContent><div className="grid grid-cols-1 md:grid-cols-2 gap-6"><div><h4 className="font-medium mb-3">أوقات الحجز المفضلة</h4><div className="space-y-2"><div className="flex justify-between"><span>الصباح (6-12)</span><span className="font-medium">{customerBehavior.timePreferences.morning}%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${customerBehavior.timePreferences.morning}%` }}></div></div><div className="flex justify-between"><span>بعد الظهر (12-18)</span><span className="font-medium">{customerBehavior.timePreferences.afternoon}%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${customerBehavior.timePreferences.afternoon}%` }}></div></div><div className="flex justify-between"><span>المساء (18-24)</span><span className="font-medium">{customerBehavior.timePreferences.evening}%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${customerBehavior.timePreferences.evening}%` }}></div></div></div></div><div><h4 className="font-medium mb-3">المسارات المفضلة</h4><div className="space-y-3">{customerBehavior.popularRoutes.map((route, index) => (<div key={index} className="flex justify-between items-center"><span>{route.route}</span><span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">{route.percentage}%</span></div>))}{customerBehavior.popularRoutes.length === 0 && (<p className="text-gray-500 text-center">لا توجد بيانات متاحة</p>)}</div></div></div></CardContent></Card>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div><h2 className="text-2xl font-bold text-gray-900">التقارير الشاملة</h2><p className="text-gray-600">تحليل شامل لأداء النظام</p></div>
        <div className="flex space-x-2 space-x-reverse">
          <Button variant="outline" onClick={() => handleExport('pdf')}><FileText className="w-4 h-4 ml-2" />تصدير PDF</Button>
          <Button variant="outline" onClick={() => handleExport('xlsx')}><Download className="w-4 h-4 ml-2" />تصدير Excel</Button>
          <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 ml-2" />طباعة</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center"><Filter className="w-5 h-5 ml-2" />فلاتر التقارير</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="dateFrom">من تاريخ</Label>
              <Input type="date" id="dateFrom" value={filters.dateFrom} onChange={handleFilterChange} />
            </div>
            <div>
              <Label htmlFor="dateTo">إلى تاريخ</Label>
              <Input type="date" id="dateTo" value={filters.dateTo} onChange={handleFilterChange} />
            </div>
            <div>
              <Label htmlFor="posId">نقطة البيع</Label>
              <select 
                id="posId"
                className="w-full p-2 border rounded-md"
                value={filters.posId}
                onChange={handleFilterChange}
              >
                <option value="all">جميع النقاط</option>
                {posList.map(pos => <option key={pos.id} value={pos.id}>{pos.name}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              {/* --- [تعديل] ربط الزر بدالة جلب البيانات --- */}
              <Button className="w-full" onClick={fetchDataForTab} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 ml-2 animate-spin"/> : <Eye className="w-4 h-4 ml-2" />}
                تطبيق الفلاتر
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="border-b">
        <nav className="-mb-px flex space-x-8 space-x-reverse">
          <button onClick={() => setActiveTab('financial')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'financial' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>التقارير المالية</button>
          <button onClick={() => setActiveTab('operational')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'operational' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>التقارير التشغيلية</button>
          <button onClick={() => setActiveTab('customer')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'customer' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>تقارير العملاء</button>
        </nav>
      </div>

      {activeTab === 'financial' && renderFinancialReports()}
      {activeTab === 'operational' && renderOperationalReports()}
      {activeTab === 'customer' && renderCustomerReports()}
    </div>
  );
};

export default ComprehensiveReports;