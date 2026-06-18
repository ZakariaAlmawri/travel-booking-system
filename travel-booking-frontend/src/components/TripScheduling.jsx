import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label'; // Ensure Label is imported if you use it for the date filter
import { Calendar, Plus, Edit, Trash2, Search, Clock, MapPin, Bus, Users, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import TripSchedulingModal from './TripSchedulingModal'; // <-- 1. استيراد النافذة الجديدة

const TripScheduling = () => {
  // 2. تم استبدال البيانات الوهمية بحالة فارغة للبيانات الحقيقية
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [drivers, setDrivers] = useState([]);

  // حالة لواجهة المستخدم (الفلاتر والنافذة)
  const [editingTrip, setEditingTrip] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // 3. جلب البيانات الحقيقية من الخادم عند تحميل الصفحة
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tripsRes, routesRes, fleetRes, driversRes] = await Promise.all([
        fetch('http://localhost:5000/api/trips'),
        fetch('http://localhost:5000/api/routes'),
        fetch('http://localhost:5000/api/fleet'),
        fetch('http://localhost:5000/api/drivers')
      ]);
      setTrips(await tripsRes.json());
      setRoutes(await routesRes.json());
      setFleet(await fleetRes.json());
      setDrivers(await driversRes.json());
    } catch (error) {
      console.error("Failed to fetch data:", error);
    }
  };

  // 4. دوال للتعامل مع الحفظ والحذف
  const handleSave = async (tripData) => {
    const isEditing = !!tripData.id;
    const url = isEditing ? `http://localhost:5000/api/trips/${tripData.id}` : 'http://localhost:5000/api/trips';
    const method = isEditing ? 'PUT' : 'POST';
    try {
      const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tripData) });
      if (response.ok) {
        alert(`تم ${isEditing ? 'تحديث' : 'جدولة'} الرحلة بنجاح!`);
        setIsModalOpen(false);
        fetchData();
      } else {
        alert('فشلت العملية.');
      }
    } catch (error) {
      console.error("Error saving trip:", error);
    }
  };

  const handleDelete = async (tripId) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الرحلة؟')) {
      try {
        const response = await fetch(`/api/trips/${tripId}`, { method: 'DELETE' });
        if (response.ok) {
          alert('تم حذف الرحلة بنجاح!');
          fetchData();
        } else {
          alert('فشل حذف الرحلة.');
        }
      } catch (error) {
        console.error("Error deleting trip:", error);
      }
    }
  };

  // 5. دوال للتحكم في ظهور النافذة
  const openAddModal = () => {
    setEditingTrip(null);
    setIsModalOpen(true);
  };

  const openEditModal = (trip) => {
    setEditingTrip(trip);
    setIsModalOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'مجدولة': return 'bg-blue-100 text-blue-800';
      case 'مكتملة': return 'bg-green-100 text-green-800';
      case 'ملغية': return 'bg-red-100 text-red-800';
      case 'في الطريق': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // 6. فلترة البيانات الحقيقية
  const filteredTrips = trips.filter(trip =>
    (trip.tripNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trip.route?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trip.driver?.toLowerCase().includes(searchTerm.toLowerCase())) &&
    trip.date === selectedDate
  );

  return (
    <div className="space-y-6">
      {/* 7. استدعاء مكون النافذة المنبثقة */}
      <TripSchedulingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        editingTrip={editingTrip}
        routes={routes}
        fleet={fleet}
        drivers={drivers}
      />

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">جدولة الرحلات</h2>
          <p className="text-gray-600">إدارة وجدولة الرحلات اليومية</p>
        </div>
        {/* 8. الزر الآن يفتح النافذة المنبثقة */}
        <Button onClick={openAddModal} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="w-4 h-4 ml-2" />
          جدولة رحلة جديدة
        </Button>
      </div>

      <div className="flex items-center space-x-4 space-x-reverse">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input placeholder="البحث برقم الرحلة، المسار، أو السائق..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pr-10" />
        </div>
        <div>
          <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredTrips.map(trip => (
          <Card key={trip.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{trip.tripNumber}</CardTitle>
                  <CardDescription className="text-lg font-medium text-gray-900">{trip.route}</CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600">{trip.price} ريال</div>
                  <span className={`px-2 py-1 rounded-full text-xs mt-1 inline-block ${getStatusColor(trip.status)}`}>{trip.status}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center space-x-2 space-x-reverse"><MapPin className="w-4 h-4 text-gray-500" /> <span>من: {trip.from}</span></div>
                  <div className="flex items-center space-x-2 space-x-reverse"><MapPin className="w-4 h-4 text-gray-500" /> <span>إلى: {trip.to}</span></div>
                  <div className="flex items-center space-x-2 space-x-reverse"><Clock className="w-4 h-4 text-gray-500" /> <span>المغادرة: {trip.departureTime}</span></div>
                  <div className="flex items-center space-x-2 space-x-reverse"><Clock className="w-4 h-4 text-gray-500" /> <span>الوصول: {trip.arrivalTime}</span></div>
                  <div className="flex items-center space-x-2 space-x-reverse"><Bus className="w-4 h-4 text-gray-500" /> <span>{trip.bus}</span></div>
                  <div className="flex items-center space-x-2 space-x-reverse"><Users className="w-4 h-4 text-gray-500" /> <span>السائق: {trip.driver}</span></div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm">الإشغال:</span>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <div className="w-32 bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${(trip.bookedSeats / trip.capacity) * 100}%` }}></div></div>
                    <span className="text-sm font-medium">{trip.bookedSeats}/{trip.capacity}</span>
                  </div>
                </div>
                {Array.isArray(trip.stops) && trip.stops.length > 0 && (
                  <div className="pt-2"><span className="text-sm font-medium">نقاط التوقف:</span><div className="flex flex-wrap gap-1 mt-1">{trip.stops.map((stop, index) => (<span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">{stop}</span>))}</div></div>
                )}
                <div className="flex space-x-2 space-x-reverse mt-4">
                  <Button size="sm" variant="outline" onClick={() => openEditModal(trip)} className="flex-1"><Edit className="w-4 h-4 ml-1" />تعديل</Button>
                  <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(trip.id)}><Trash2 className="w-4 h-4 ml-1" />حذف</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {filteredTrips.length === 0 && (<Card><CardContent className="p-6 text-center text-gray-600">لا توجد رحلات مجدولة تطابق بحثك في هذا التاريخ.</CardContent></Card>)}
    </div>
  );
};

export default TripScheduling;