



import React, { useState, useEffect, useMemo } from 'react'; // Add useMemo
import Layout from './Layout';
import DestinationsManagement from './DestinationsManagement';
import POSManagement from './POSManagement';
import ComprehensiveReports from './ComprehensiveReports';
import SystemSettings from './SystemSettings';
import UserManagementModal from './UserManagementModal';
import FleetManagementModal from './FleetManagementModal';
import RouteManagementModal from './RouteManagementModal';
import TripScheduling from './TripScheduling';
import SeatMapDesigner from './SeatMapDesigner';
import BookingManagement from './BookingManagement';
import PassengerBookingForm from './PassengerBookingForm';
import BookingModification from './BookingModification';
import SeatMap from './SeatMap';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Users,
  Bus,
  TrendingUp,
  DollarSign,
  UserPlus,
  Edit,
  Trash2,
  Settings,
  MapPin,
  Calendar,
  Plus,
  Save,
  Search,
  Clock,
  CreditCard,
  Printer,
  CheckCircle,
  AlertCircle,
  BarChart3,
  FileText,
  Building2,
  Download,
  TrendingDown,
  Loader2 ,
  Ticket,
  Activity,
  Route,
  PieChart// Import Loader2
} from 'lucide-react';

const SuperAdminDashboard = ({ user, onLogout }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [editingFleet, setEditingFleet] = useState(null);
  const [editingRoute, setEditingRoute] = useState(null);
  
  const [dashboardStats, setDashboardStats] = useState({
    totalUsers: 0,
    activeFleet: 0,
    totalFleet: 0,
    totalBookings: 0,
    totalRevenue: 0,
  });

  const [activityStats, setActivityStats] = useState({
    recentActivity: [],
    quickStats: {
      tripsToday: 0,
      bookingsToday: 0,
      mostPopularRoute: 'جاري الحساب...',
      occupancyRate: 0
    }
  });

  // --- MODIFIED TICKET BOOKING STATE ---
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [bookingStep, setBookingStep] = useState('search');
  const [allTripsForDate, setAllTripsForDate] = useState([]); // Holds all trips for the selected date
  const [destinations, setDestinations] = useState([]);
  const [searchParams, setSearchParams] = useState({ 
    from: '', 
    to: '', 
    date: new Date().toISOString().split('T')[0] 
  });
  const [isLoading, setIsLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');

  const [financialStats, setFinancialStats] = useState({
    todayRevenue: 0,
    monthRevenue: 0,
    todayTickets: 0,
    avgTicketPrice: 0,
    dailyChange: 0,
    monthlyChange: 0,
  });
  
  const [revenueReport, setRevenueReport] = useState({
    reportData: [],
    totalRow: { route: 'المجموع', tripCount: 0, ticketsSold: 0, revenue: 0, avgPrice: 0 },
    dateFrom: new Date().toISOString().split('T')[0],
    dateTo: new Date().toISOString().split('T')[0]
  });

  const [posList, setPosList] = useState([]);
    const [reportFilters, setReportFilters] = useState({
        dateFrom: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        dateTo: new Date().toISOString().split('T')[0],
        posPoint: 'all'
    });

  
  
  const [isLoadingFinancial, setIsLoadingFinancial] = useState(false);

  const fetchPOSList = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/pos');
      if (response.ok) {
        const data = await response.json();
        setPosList(data);
      } else {
        console.error("Failed to fetch POS list");
      }
    } catch (error) {
      console.error('Error fetching POS list:', error);
    }
  };  
  const fetchFinancialDashboardStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/financial-reports/dashboard-stats');
      if (response.ok) {
        const data = await response.json();
        setFinancialStats(data);
      } else {
        console.error("Failed to fetch financial stats");
      }
    } catch (error) {
      console.error('Error fetching financial stats:', error);
    }
  };
  
  const fetchRevenueReport = async () => {
    setIsLoadingFinancial(true);
    try {
      const query = new URLSearchParams(reportFilters).toString();
      const response = await fetch(`/api/financial-reports/revenue-report?${query}`);
      if (response.ok) {
        const data = await response.json();
        setRevenueReport(data);
      } else {
        console.error("Failed to fetch revenue report");
      }
    } catch (error) {
      console.error('Error fetching revenue report:', error);
    } finally {
      setIsLoadingFinancial(false);
    }
  };
  


  // Fetch initial data
  useEffect(() => {
    fetchDashboardStats(); 
    fetchActivityStats();
    fetchUsers();
    fetchDestinations();
    fetchFleet();
    // --- NEW: Automatically fetch today's trips for the booking section ---
    if (activeSection === 'ticket-booking') {
      handleSearchTrips();
    }
    if (activeSection === 'financial-reports') {
      fetchFinancialDashboardStats();
      fetchRevenueReport(); 
      fetchPOSList();// Fetch initial report for today
    }
  }, [activeSection]); // Re-fetch if the section changes to ticket-booking
     

  const handleFilterChange = (e) => {
    const { id, value } = e.target;
    setReportFilters(prev => ({...prev, [id]: value }));
  };
  
  const handleGenerateReport = () => {
    fetchRevenueReport();
  };


  const fetchDashboardStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/stats/dashboard');
      if (response.ok) {
        const statsData = await response.json();
        setDashboardStats(statsData);
      } else {
        console.error("Failed to fetch dashboard stats");
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const fetchActivityStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/stats/activity');
      if (response.ok) {
        const data = await response.json();
        setActivityStats(data);
      } else {
        console.error("Failed to fetch activity stats");
      }
    } catch (error) {
      console.error('Error fetching activity stats:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/users');
      if (response.ok) {
        const usersData = await response.json();
        setUsers(usersData);
      } else {
        setUsers(mockUsers);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers(mockUsers);
    }
  };
  const fetchDestinations = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/destinations');
      const data = await response.json();
      if (response.ok) {
        setDestinations(data);
      }
    } catch (error) {
      console.error('Error fetching destinations:', error);
    }
  };

const fetchFleet = async () => {
    try {
        const response = await fetch('http://localhost:5000/api/fleet');
        if (response.ok) {
            const data = await response.json();
            setFleet(data);
        } else {
            console.error('Failed to fetch fleet.');
            setFleet([]); // تأكد من أنها مصفوفة فارغة عند الفشل
        }
    } catch (error) {
        console.error('Error fetching fleet:', error);
        setFleet([]);
    }
  };
  
  // --- MODIFIED Handlers for ticket booking ---
  const handleSearchChange = (e) => {
    const { id, value } = e.target;
    setSearchParams(prev => ({ ...prev, [id]: value }));
  };

  const handleSearchTrips = async () => {
    if (!searchParams.date) {
      setSearchMessage('الرجاء تحديد تاريخ للبحث.');
      return;
    }
    setIsLoading(true);
    setSearchMessage('');
    setAllTripsForDate([]);
    
    const query = new URLSearchParams({ date: searchParams.date }).toString();
    
    try {
      const response = await fetch(`http://localhost:5000/api/trips?${query}`);
      if (!response.ok) throw new Error('فشل في جلب الرحلات');
      
      const data = await response.json();
      setAllTripsForDate(data);
      if (data.length === 0) setSearchMessage('لا توجد رحلات متاحة في هذا التاريخ.');
    } catch (error) {
      console.error("Error fetching trips:", error);
      setSearchMessage('حدث خطأ أثناء البحث عن الرحلات.');
    } finally {
      setIsLoading(false);
    }
  };

  const availableTrips = useMemo(() => {
    return allTripsForDate.filter(trip => {
      const matchesFrom = !searchParams.from || trip.from === searchParams.from;
      const matchesTo = !searchParams.to || trip.to === searchParams.to;
      return matchesFrom && matchesTo;
    });
  }, [allTripsForDate, searchParams.from, searchParams.to]);

  const handleTripSelect = (trip) => {
    setSelectedTrip(trip);
    setBookingStep('booking');
  };

   // User management handlers
  const handleAddUser = (newUser) => {
    setUsers(prev => [...prev, newUser]);
  };

  const handleUpdateUser = (updatedUser) => {
    setUsers(prev => prev.map(user => 
      user.id === updatedUser.id ? updatedUser : user
    ));
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
      try {
        const response = await fetch(`/api/users/${userId}`, {
          method: 'DELETE',
        });
        
        if (response.ok) {
          setUsers(prev => prev.filter(user => user.id !== userId));
          alert('تم حذف المستخدم بنجاح!');
        } else {
          alert('حدث خطأ في حذف المستخدم');
        }
      } catch (error) {
        console.error('Error deleting user:', error);
        setUsers(prev => prev.filter(user => user.id !== userId));
        alert('تم حذف المستخدم محلياً (الخادم غير متاح)');
      }
    }
  };

  // Fleet management handlers
  const handleAddFleet = (newFleet) => {
    setFleet(prev => [...prev, newFleet]);
  };

  const handleUpdateFleet = (updatedFleet) => {
    setFleet(prev => prev.map(bus => 
      bus.id === updatedFleet.id ? updatedFleet : bus
    ));
  };

  const handleSaveSeatMap = (updatedBus) => {
    setFleet(prevFleet => prevFleet.map(bus =>
      bus.id === updatedBus.id ? updatedBus : bus
    ));
  };

  const handleDeleteFleet = (fleetId) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الحافلة؟')) {
      setFleet(prev => prev.filter(bus => bus.id !== fleetId));
      alert('تم حذف الحافلة بنجاح!');
    }
  };

  // Route management handlers
  const handleAddRoute = (newRoute) => {
    setRoutes(prev => [...prev, newRoute]);
  };

  const handleUpdateRoute = (updatedRoute) => {
    setRoutes(prev => prev.map(route => 
      route.id === updatedRoute.id ? updatedRoute : route
    ));
  };

  const handleDeleteRoute = (routeId) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المسار؟')) {
      setRoutes(prev => prev.filter(route => route.id !== routeId));
      alert('تم حذف المسار بنجاح!');
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'booking':
        return <Ticket className="w-5 h-5 text-blue-500" />;
      case 'user':
        return <UserPlus className="w-5 h-5 text-green-500" />;
      default:
        return <Activity className="w-5 h-5 text-gray-500" />;
    }
  };

  // --- Render Functions ---
  const renderDashboard = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">لوحة تحكم المدير العام</h1>
        <p className="text-gray-600">نظرة عامة على النظام والإحصائيات</p>
      </div>

      {/* --- MODIFIED: Stats Cards now use real data and are clickable --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card onClick={() => setActiveSection('users')} className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المستخدمين</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardStats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">مستخدم فعال في النظام</p>
          </CardContent>
        </Card>
        
        <Card onClick={() => setActiveSection('fleet')} className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الأسطول النشط</CardTitle>
            <Bus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardStats.activeFleet}</div>
            <p className="text-xs text-muted-foreground">من أصل {dashboardStats.totalFleet} حافلة</p>
          </CardContent>
        </Card>
        
        <Card onClick={() => setActiveSection('booking-management')} className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الحجوزات</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardStats.totalBookings}</div>
            <p className="text-xs text-muted-foreground">حجز مسجل في النظام</p>
          </CardContent>
        </Card>
        
        <Card onClick={() => setActiveSection('financial-reports')} className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الإيرادات</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(dashboardStats.totalRevenue || 0).toLocaleString()} ريال</div>
            <p className="text-xs text-muted-foreground">من الحجوزات المؤكدة</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 ml-2" />
              أحدث الأنشطة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activityStats.recentActivity.length > 0 ? (
                activityStats.recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-start space-x-4 space-x-reverse">
                    <div className="flex-shrink-0 mt-1">{getActivityIcon(activity.type)}</div>
                    <div>
                      <p className="text-sm">{activity.description}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(activity.timestamp).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center">لا توجد أنشطة حديثة.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="w-5 h-5 ml-2" />
              إحصائيات سريعة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex justify-between items-center text-sm">
                <span className="flex items-center"><Calendar className="w-4 h-4 ml-2 text-gray-500" /> رحلات اليوم</span>
                <span className="font-bold">{activityStats.quickStats.tripsToday} رحلة</span>
              </li>
              <li className="flex justify-between items-center text-sm">
                <span className="flex items-center"><Ticket className="w-4 h-4 ml-2 text-gray-500" /> حجوزات اليوم</span>
                <span className="font-bold">{activityStats.quickStats.bookingsToday} حجز</span>
              </li>
              <li className="flex justify-between items-center text-sm">
                <span className="flex items-center"><Route className="w-4 h-4 ml-2 text-gray-500" /> المسار الأكثر طلباً</span>
                <span className="font-bold text-blue-600">{activityStats.quickStats.mostPopularRoute}</span>
              </li>
              <li className="flex justify-between items-center text-sm">
                <span className="flex items-center"><PieChart className="w-4 h-4 ml-2 text-gray-500" /> نسبة الإشغال العامة</span>
                <span className="font-bold text-green-600">{activityStats.quickStats.occupancyRate}%</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
      {/* --- END: Real-time sections --- */}
    </div>
  );

  const renderUsers = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">إدارة المستخدمين</h1>
          <p className="text-gray-600">إدارة حسابات المستخدمين والصلاحيات</p>
        </div>
        <UserManagementModal 
          onAddUser={handleAddUser}
          onUpdateUser={handleUpdateUser}
          editingUser={editingUser}
          setEditingUser={setEditingUser}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة المستخدمين</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right py-3 px-4">الاسم</th>
                  <th className="text-right py-3 px-4">اسم المستخدم</th>
                  <th className="text-right py-3 px-4">البريد الإلكتروني</th>
                  <th className="text-right py-3 px-4">الدور</th>
                  <th className="text-right py-3 px-4">الحالة</th>
                  <th className="text-right py-3 px-4">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b">
                    <td className="py-3 px-4">{user.name}</td>
                    <td className="py-3 px-4">{user.username}</td>
                    <td className="py-3 px-4">{user.email}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                        {user.role === 'supervisor' ? 'مشرف' : 
                         user.role === 'accountant' ? 'محاسب' : 'موظف نقطة بيع'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        user.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {user.status === 'active' ? 'نشط' : 'معطل'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2 space-x-reverse">
                        <Button variant="outline" size="sm" onClick={() => setEditingUser(user)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteUser(user.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );


  const renderFleet = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">إدارة الأسطول</h1>
          <p className="text-gray-600">إدارة وسائل النقل وخرائط المقاعد</p>
        </div>
        <FleetManagementModal 
          onAddFleet={handleAddFleet}
          onUpdateFleet={handleUpdateFleet}
          editingFleet={editingFleet}
          setEditingFleet={setEditingFleet}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة الأسطول</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right py-3 px-4">اسم الحافلة</th>
                  <th className="text-right py-3 px-4">النوع</th>
                  <th className="text-right py-3 px-4">السعة</th>
                  <th className="text-right py-3 px-4">السائق</th>
                  <th className="text-right py-3 px-4">الحالة</th>
                  <th className="text-right py-3 px-4">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {fleet.map((bus) => (
                  <tr key={bus.id} className="border-b">
                    <td className="py-3 px-4">{bus.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs">
                        {bus.type}
                      </span>
                    </td>
                    <td className="py-3 px-4">{bus.capacity} مقعد</td>
                    <td className="py-3 px-4">{bus.driver}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        bus.status === 'active' ? 'bg-green-100 text-green-800' : 
                        bus.status === 'maintenance' ? 'bg-yellow-100 text-yellow-800' : 
                        'bg-red-100 text-red-800'
                      }`}>
                        {bus.status === 'active' ? 'نشطة' : 
                         bus.status === 'maintenance' ? 'صيانة' : 'معطلة'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2 space-x-reverse">
                        <Button variant="outline" size="sm" onClick={() => setEditingFleet(bus)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <SeatMapDesigner bus={bus} onSaveSeatMap={handleSaveSeatMap} />

                        <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteFleet(bus.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
  

  const renderTripScheduling = () => <TripScheduling />;
  const renderBookingManagement = () => <BookingManagement />;
  const renderSearchBookings = () => <BookingModification user={user} />;

  const renderFinancialReports = () => (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">التقارير المالية</h1>
          <p className="text-gray-600">تقارير مفصلة للإيرادات والمبيعات</p>
        </div>
        
        {/* Financial Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إيرادات اليوم</CardTitle><DollarSign className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{financialStats.todayRevenue.toLocaleString()} ريال</div><p className={`text-xs flex items-center ${financialStats.dailyChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>{financialStats.dailyChange >= 0 ? <TrendingUp className="w-3 h-3 ml-1" /> : <TrendingDown className="w-3 h-3 ml-1" />}{financialStats.dailyChange}%</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إيرادات الشهر</CardTitle><BarChart3 className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{financialStats.monthRevenue.toLocaleString()} ريال</div><p className={`text-xs flex items-center ${financialStats.monthlyChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>{financialStats.monthlyChange >= 0 ? <TrendingUp className="w-3 h-3 ml-1" /> : <TrendingDown className="w-3 h-3 ml-1" />}{financialStats.monthlyChange}%</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">تذاكر اليوم</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{financialStats.todayTickets}</div><p className="text-xs text-muted-foreground">تذكرة مباعة اليوم</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">متوسط سعر التذكرة</CardTitle><CreditCard className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{financialStats.avgTicketPrice.toLocaleString()} ريال</div><p className="text-xs text-muted-foreground">لحجوزات اليوم</p></CardContent></Card>
        </div>
        
        {/* Report Filters with POS dropdown */}
        <Card>
          <CardHeader><CardTitle>فلترة التقارير</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="dateFrom">من تاريخ</Label>
                <Input type="date" id="dateFrom" value={reportFilters.dateFrom} onChange={handleFilterChange} />
              </div>
              <div>
                <Label htmlFor="dateTo">إلى تاريخ</Label>
                <Input type="date" id="dateTo" value={reportFilters.dateTo} onChange={handleFilterChange} />
              </div>
              {/* --- [إضافة] فلتر نقاط البيع للمدير --- */}
              <div>
                <Label htmlFor="posPoint">نقطة البيع</Label>
                <select id="posPoint" value={reportFilters.posPoint} onChange={handleFilterChange} className="w-full p-2 border rounded-md">
                  <option value="all">جميع النقاط</option>
                  {posList.map(pos => <option key={pos.id} value={pos.id}>{pos.name}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                 <Button onClick={handleGenerateReport} className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoadingFinancial}>
                  {isLoadingFinancial ? <Loader2 className="w-4 h-4 ml-2 animate-spin"/> : <BarChart3 className="w-4 h-4 ml-2" />}
                  إنشاء التقرير
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Report Table */}
        <Card>
          <CardHeader><CardTitle>تقرير الإيرادات</CardTitle><CardDescription>من {revenueReport.dateFrom} إلى {revenueReport.dateTo}</CardDescription></CardHeader>
          <CardContent>
            {isLoadingFinancial ? (
              <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-blue-600"/></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b"><th className="text-right py-3 px-4">المسار</th><th className="text-right py-3 px-4">التذاكر المباعة</th><th className="text-right py-3 px-4">الإيرادات</th><th className="text-right py-3 px-4">متوسط السعر</th></tr></thead>
                  <tbody>
                    {revenueReport.reportData && revenueReport.reportData.length > 0 ? (
                      revenueReport.reportData.map((row, index) => (
                        <tr key={index} className="border-b"><td className="py-3 px-4">{row.route}</td><td className="py-3 px-4">{row.ticketsSold}</td><td className="py-3 px-4">{row.revenue.toLocaleString()} ريال</td><td className="py-3 px-4">{row.avgPrice.toLocaleString()} ريال</td></tr>
                      ))
                    ) : (
                       <tr><td colSpan="4" className="text-center py-4 text-gray-500">لا توجد بيانات متاحة لهذه الفترة.</td></tr>
                    )}
                    {revenueReport.totalRow && (
                      <tr className="border-t-2 font-bold bg-gray-50"><td className="py-3 px-4">{revenueReport.totalRow.route}</td><td className="py-3 px-4">{revenueReport.totalRow.ticketsSold}</td><td className="py-3 px-4">{revenueReport.totalRow.revenue.toLocaleString()} ريال</td><td className="py-3 px-4">{revenueReport.totalRow.avgPrice.toLocaleString()} ريال</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  // --- UPDATED TICKET BOOKING RENDER FUNCTION ---
  const renderTicketBooking = () => {
    if (bookingStep === 'search') {
      return (
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">حجز تذكرة جديدة</h1>
            <p className="text-gray-600">ابحث عن الرحلة المناسبة واحجز تذكرة</p>
          </div>

          <Card>
            <CardHeader><CardTitle>البحث عن الرحلات</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="from">من</Label>
                  <select id="from" value={searchParams.from} onChange={handleSearchChange} className="w-full p-2 border rounded-md">
                    <option value="">كل المدن</option>
                    {destinations.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="to">إلى</Label>
                  <select id="to" value={searchParams.to} onChange={handleSearchChange} className="w-full p-2 border rounded-md">
                    <option value="">كل المدن</option>
                    {destinations.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="date">تاريخ السفر</Label>
                  <Input type="date" id="date" value={searchParams.date} onChange={handleSearchChange} />
                </div>
                <div className="flex items-end">
                  <Button onClick={handleSearchTrips} className="w-full bg-blue-600 hover:bg-blue-700">
                    <Search className="w-4 h-4 ml-2" /> بحث بالتاريخ
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>الرحلات المتاحة</CardTitle></CardHeader>
            <CardContent>
              {isLoading && <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-blue-600"/></div>}
              {!isLoading && searchMessage && <p className="text-center text-gray-600">{searchMessage}</p>}
              {!isLoading && availableTrips.length === 0 && allTripsForDate.length > 0 && <p className="text-center text-gray-600">لا توجد رحلات تطابق الفلترة الحالية.</p>}
              
              <div className="space-y-4">
                {availableTrips.map((trip) => {
                  const availableSeats = trip.capacity - trip.bookedSeats;
                  return (
                    <div key={trip.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4 space-x-reverse mb-2"><div className="text-lg font-semibold">{trip.from} ← {trip.to}</div><div className="text-sm text-gray-600">{trip.date}</div></div>
                          <div className="flex items-center space-x-4 space-x-reverse text-sm text-gray-600">
                            <div className="flex items-center"><Clock className="w-4 h-4 ml-1" /><span>الانطلاق: {trip.departureTime}</span></div>
                            <div className="flex items-center"><Clock className="w-4 h-4 ml-1" /><span>الوصول: {trip.arrivalTime}</span></div>
                          </div>
                        </div>
                        <div className="text-left">
                          <div className="text-2xl font-bold text-green-600">{trip.price} ريال</div>
                          <div className={`text-sm ${availableSeats > 0 ? 'text-gray-600' : 'text-red-600'}`}><Users className="w-4 h-4 inline ml-1" />{availableSeats > 0 ? `${availableSeats} مقعد متاح` : 'ممتلئ'}</div>
                          <Button className="mt-2 bg-blue-600 hover:bg-blue-700" onClick={() => handleTripSelect(trip)} disabled={availableSeats <= 0}>اختيار الرحلة</Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    if (bookingStep === 'booking') {
      return (
        <PassengerBookingForm 
          selectedTrip={selectedTrip}
          onBack={() => setBookingStep('search')}
          onComplete={() => {
            setBookingStep('search');
            setSelectedTrip(null);
            if (searchParams.date) handleSearchTrips();
          }}
            user={user} 
        />
      );
    }
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': return renderDashboard();
      case 'users': return renderUsers();
      case 'fleet': return renderFleet();
      case 'routes': return <RouteManagementModal onAddRoute={handleAddRoute} onUpdateRoute={handleUpdateRoute} editingRoute={editingRoute} setEditingRoute={setEditingRoute} routes={routes} onDeleteRoute={handleDeleteRoute} />;
      case 'destinations': return <DestinationsManagement />;
      case 'pos': return <POSManagement />;
      case 'reports': return <ComprehensiveReports />;
      case 'settings': return <SystemSettings />;
      case 'trip-scheduling': return renderTripScheduling();
      case 'booking-management': return <BookingManagement user={user} />;
      case 'ticket-booking': return renderTicketBooking();
      case 'search-bookings': return renderSearchBookings();
      case 'financial-reports': return renderFinancialReports();
      default: return renderDashboard();
    }
  };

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

export default SuperAdminDashboard;