import React, { useState, useEffect } from 'react';
import Layout from './Layout';
import TripScheduling from './TripScheduling';
import BookingManagement from './BookingManagement';
// --- [إضافة] استيراد مكون التقارير الجديد ---
import ComprehensiveReports from './ComprehensiveReports';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import {
  Calendar,
  Users,
  Plus,
  CheckCircle,
  DollarSign,
  Loader2
} from 'lucide-react';

// --- دالة مساعدة لتنسيق التاريخ (تبقى كما هي) ---
const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const SupervisorDashboard = ({ user, onLogout }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  
  // (بقية الـ states ودوال جلب البيانات تبقى كما هي تمامًا بدون تغيير)
  const [stats, setStats] = useState(null);
  const [todaysTrips, setTodaysTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (activeSection === 'dashboard') {
      fetchDashboardData();
    }
  }, [activeSection]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [activityResponse, tripsResponse] = await Promise.all([
        fetch('http://localhost:5000/api/stats/activity'),
        fetch(`http://localhost:5000/api/trips?date=${getTodayDateString()}`)
      ]);

      if (!activityResponse.ok || !tripsResponse.ok) {
        throw new Error('فشل في جلب بيانات لوحة التحكم');
      }

      const activityData = await activityResponse.json();
      const tripsData = await tripsResponse.json();

      setStats(activityData.quickStats);
      setTodaysTrips(tripsData.filter(trip => trip.status === 'مجدولة' || trip.status === 'نشطة'));

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const renderDashboard = () => {
    // (هذه الدالة تبقى كما هي تمامًا بدون تغيير)
    if (isLoading) {
      return (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <p className="mr-4">جاري تحميل البيانات...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg text-center">
          حدث خطأ: {error}
        </div>
      );
    }
    
    const totalBookedSeats = todaysTrips.reduce((sum, trip) => sum + trip.bookedSeats, 0);
    const totalCapacity = todaysTrips.reduce((sum, trip) => sum + trip.capacity, 0);
    const occupancyRate = totalCapacity > 0 ? Math.round((totalBookedSeats / totalCapacity) * 100) : 0;

    return (
      <div className="space-y-6">
        {/* (كل محتوى JSX هنا يبقى كما هو) */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">لوحة تحكم المشرف</h1>
          <p className="text-gray-600">إدارة العمليات اليومية والرحلات</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">الرحلات اليوم</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.tripsToday || 0}</div>
              <p className="text-xs text-muted-foreground">رحلة مجدولة لليوم</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">معدل الإشغال</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{occupancyRate}%</div>
              <p className="text-xs text-muted-foreground">{totalBookedSeats} من {totalCapacity} مقعد</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">الحجوزات الجديدة</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.bookingsToday || 0}</div>
              <p className="text-xs text-muted-foreground">حجز جديد تم اليوم</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">المسار الأكثر طلباً</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold truncate">{stats?.mostPopularRoute || 'لا يوجد'}</div>
              <p className="text-xs text-muted-foreground">بناءً على حجوزات اليوم</p>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>الرحلات النشطة والمجدولة لليوم</CardTitle>
            <CardDescription>عرض الرحلات التي لم تكتمل بعد</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {todaysTrips.length > 0 ? (
                todaysTrips.map((trip) => (
                  <div key={trip.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4 space-x-reverse">
                      <div className={`w-3 h-3 rounded-full ${
                        trip.status === 'نشطة' ? 'bg-green-500' : 
                        trip.status === 'مجدولة' ? 'bg-blue-500' : 'bg-gray-500'
                      }`}></div>
                      <div>
                        <div className="font-medium">{trip.route}</div>
                        <div className="text-sm text-gray-600">
                          {trip.bus} • {trip.departureTime}
                        </div>
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium">
                        {trip.bookedSeats}/{trip.capacity} مقعد
                      </div>
                      <div className="text-xs text-gray-600">
                        {Math.round((trip.bookedSeats / trip.capacity) * 100)}% إشغال
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-4">لا توجد رحلات نشطة أو مجدولة لليوم.</p>
              )}
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setActiveSection('schedule')}>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Plus className="w-5 h-5 ml-2" />
                جدولة الرحلات
              </CardTitle>
              <CardDescription>
                إضافة وتعديل الرحلات في الجدول
              </CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setActiveSection('bookings')}>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 ml-2" />
                إدارة الحجوزات
              </CardTitle>
              <CardDescription>
                عرض وإدارة جميع الحجوزات
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  };
  
  // --- هذا هو الجزء الذي يتطلب التعديل ---
  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboard();
      case 'trip-scheduling': 
        return <TripScheduling />;

      // [تعديل] تغيير 'bookings' إلى 'booking-management'
      case 'booking-management': 
        return <BookingManagement user={user} />;
      case 'reports':
        // --- [تعديل] استبدال المحتوى القديم بالمكون الجديد ---
        return <ComprehensiveReports />;
      default:
        return renderDashboard();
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

export default SupervisorDashboard;