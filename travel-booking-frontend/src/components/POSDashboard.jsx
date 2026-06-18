import React, { useState, useEffect, useMemo } from 'react';
import Layout from './Layout';
import PassengerBookingForm from './PassengerBookingForm';
import BookingModification from './BookingModification';
import BookingManagement from './BookingManagement';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Search, 
  Calendar, 
  Clock, 
  Users, 
  CreditCard,
  CheckCircle,
  Loader2,
  TrendingUp,
  TrendingDown
} from 'lucide-react';

const POSDashboard = ({ user, onLogout }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [bookingStep, setBookingStep] = useState('search');
  
  const [allTripsForDate, setAllTripsForDate] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [searchParams, setSearchParams] = useState({ 
    from: '', 
    to: '', 
    date: new Date().toISOString().split('T')[0] 
  });
  const [isLoading, setIsLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');

  // --- [إضافة] حالات جديدة للوحة التحكم الرئيسية ---
  const [dashboardStats, setDashboardStats] = useState(null);
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);
  // --- نهاية الإضافة ---


  // --- [تعديل] useEffect ليشمل جلب بيانات الواجهة الرئيسية ---
  useEffect(() => {
    // جلب الوجهات مرة واحدة عند تحميل المكون
    const fetchDestinations = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/destinations');
        const data = await response.json();
        if (response.ok) setDestinations(data);
      } catch (error) {
        console.error('Error fetching destinations:', error);
      }
    };
    fetchDestinations();

    // جلب رحلات اليوم عند التحميل لأول مرة
    handleSearchTrips(); 
  }, []); 

  // --- [إضافة] useEffect جديد لجلب بيانات الواجهة الرئيسية عند تفعيلها ---
  useEffect(() => {
    if (activeSection === 'dashboard') {
      const fetchDashboardStats = async () => {
        // التحقق من وجود user.pos_id
        if (!user || !user.pos_id) {
          console.error("User POS ID is not available.");
          setIsDashboardLoading(false);
          return;
        }

        setIsDashboardLoading(true);
        try {
          const response = await fetch(`/api/pos/${user.pos_id}/dashboard-stats`);
          if (!response.ok) throw new Error('Failed to fetch dashboard stats');
          const data = await response.json();
          setDashboardStats(data);
        } catch (error) {
          console.error("Error fetching dashboard stats:", error);
        } finally {
          setIsDashboardLoading(false);
        }
      };
      fetchDashboardStats();
    }
  }, [activeSection, user]);
  // --- نهاية الإضافة ---


  // (بقية الدوال handleSearchChange, handleSearchTrips, etc. تبقى كما هي)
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
      const response = await fetch(`/api/trips?${query}`);
      if (!response.ok) throw new Error('فشل في جلب الرحلات');
      
      const data = await response.json();
      setAllTripsForDate(data);
      if (data.length === 0) {
        setSearchMessage('لا توجد رحلات متاحة في هذا التاريخ.');
      }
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

  // --- [تعديل] دالة عرض الواجهة الرئيسية لتكون ديناميكية ---
  const renderDashboard = () => {
    if (isDashboardLoading) {
      return (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">لوحة تحكم نقطة البيع</h1>
          <p className="text-gray-600">مرحباً {user.name}، إليك ملخص اليوم</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">مبيعات اليوم</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(dashboardStats?.todaySales || 0).toLocaleString()} ريال
              </div>
              <p className={`text-xs flex items-center ${dashboardStats?.salesPercentageChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {dashboardStats?.salesPercentageChange >= 0 ? <TrendingUp className="w-3 h-3 ml-1"/> : <TrendingDown className="w-3 h-3 ml-1"/>}
                {dashboardStats?.salesPercentageChange || 0}% من الأمس
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">التذاكر المباعة</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.ticketsSold || 0}</div>
              <p className="text-xs text-muted-foreground">تذكرة اليوم</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">الرحلات النشطة</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.activeTrips || 0}</div>
              <p className="text-xs text-muted-foreground">رحلة متاحة اليوم</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">معدل الإشغال</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.occupancyRate || 0}%</div>
              <p className="text-xs text-muted-foreground">متوسط رحلات اليوم</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };
  // --- نهاية التعديل ---
  const renderBookingManagement = () => <BookingManagement />;

  const renderBooking = () => {
    // (This function remains unchanged)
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
                          <div className="flex items-center space-x-4 space-x-reverse mb-2">
                            <div className="text-lg font-semibold">{trip.from} ← {trip.to}</div>
                            <div className="text-sm text-gray-600">{trip.date}</div>
                          </div>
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

  const renderSearchBookings = () => <BookingModification user={user} />;

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': return renderDashboard();
      case 'ticket-booking': return renderBooking();
      case 'booking-management': return <BookingManagement user={user} />;
      case 'search-bookings': return renderSearchBookings();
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

export default POSDashboard;