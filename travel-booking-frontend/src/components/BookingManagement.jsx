import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  User,
  MapPin,
  Calendar,
  CreditCard,
  Printer,
  Loader2
} from 'lucide-react';
import * as XLSX from 'xlsx'; // لاستيراد مكتبة الإكسل

const BookingManagement = ({ user }) => {
  // --- States for real data ---
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- States for UI and filters ---
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  // --- Fetch real data from the server ---
   useEffect(() => {
    if (user && user.id) {
        fetchBookings();
    } else {
        setError('معلومات المستخدم غير متوفرة، لا يمكن عرض الحجوزات.');
        setIsLoading(false);
    }
  }, [user]);

  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/bookings?userId=${user.id}`);
      
      if (!response.ok) {
        throw new Error('فشل في جلب بيانات الحجوزات');
      }
      const data = await response.json();
      setBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Action Handlers (Confirm, Cancel) ---
  const handleUpdateBookingStatus = async (booking, newStatus, newPaymentStatus) => {
    try {
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_status: newStatus,
          payment_status: newPaymentStatus,
        }),
      });

      if (!response.ok) {
        throw new Error(`فشل في ${newStatus === 'مؤكد' ? 'تأكيد' : 'إلغاء'} الحجز`);
      }

      const updatedBooking = await response.json();

      setBookings(prev => prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b)));
      if(selectedBooking?.id === updatedBooking.id) {
        setSelectedBooking(updatedBooking);
      }
      alert(`تم ${newStatus === 'مؤكد' ? 'تأكيد' : 'إلغاء'} الحجز بنجاح!`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleConfirmBooking = (booking) => {
    handleUpdateBookingStatus(booking, 'مؤكد', 'مدفوع');
  };

  // --- [تعديل] دالة إلغاء الحجز مع رسالة تأكيد محسّنة ---
  const handleCancelBooking = async (booking) => {
    let confirmMessage = `هل أنت متأكد من إلغاء الحجز رقم ${booking.ticketNumber}؟`;

    // أضف تفاصيل الخصم والإرجاع فقط للحجوزات المؤكدة والمدفوعة
    if (booking.bookingStatus === 'مؤكد' && booking.price > 0) {
      // نفترض أن نسبة رسوم الإلغاء هي 10% (للعرض فقط) كما في الواجهة الخلفية
      // الحساب الفعلي يتم في الخادم لضمان الدقة
      const CANCELLATION_FEE_PERCENTAGE = 0.10; // 10%
      const cancellationFee = booking.price * CANCELLATION_FEE_PERCENTAGE;
      const refundedAmount = booking.price - cancellationFee;

      confirmMessage += `\n\nملاحظة: سيتم تطبيق رسوم إلغاء على الحجوزات المؤكدة.`;
      confirmMessage += `\n- مبلغ الخصم: ${cancellationFee.toLocaleString()} ريال.`;
      confirmMessage += `\n- المبلغ المرجع: ${refundedAmount.toLocaleString()} ريال.`;
    }

    if (window.confirm(confirmMessage)) {
      try {
        const response = await fetch(`/api/bookings/${booking.id}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          throw new Error('فشل في إلغاء الحجز');
        }

        const updatedBooking = await response.json();

        setBookings(prev => prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b)));
        if(selectedBooking?.id === updatedBooking.id) {
          setSelectedBooking(updatedBooking);
        }
        
        let alertMessage = 'تم إلغاء الحجز بنجاح!';
        if (updatedBooking.refundedAmount > 0) {
            alertMessage += `\nالمبلغ المسترد: ${updatedBooking.refundedAmount} ${updatedBooking.trip?.currency || 'ريال'}.`;
        } else if (updatedBooking.cancellation_fee > 0) {
             alertMessage += `\nتم تطبيق رسوم إلغاء بقيمة: ${updatedBooking.cancellation_fee} ${updatedBooking.trip?.currency || 'ريال'}.`;
        }
        alert(alertMessage);
        
      } catch (err) {
        alert(err.message);
      }
    }
  };

  // --- Filtering Logic ---
  const uniqueRoutes = useMemo(() => {
    const routes = bookings.map(b => `${b.trip.from} - ${b.trip.to}`);
    return [...new Set(routes)];
  }, [bookings]);
  
  const filteredBookings = useMemo(() => {
    return bookings.filter(booking => {
      const tripInfo = booking.trip || {};
      const matchesSearch =
        booking.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.passengerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.phone.includes(searchTerm);

      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'confirmed' && booking.bookingStatus === 'مؤكد') ||
        (activeTab === 'pending' && booking.bookingStatus === 'معلق') ||
        (activeTab === 'cancelled' && booking.bookingStatus === 'ملغي');
      
      const matchesDate = !dateFilter || tripInfo.date === dateFilter;

      const matchesRoute = !routeFilter || `${tripInfo.from} - ${tripInfo.to}` === routeFilter;

      return matchesSearch && matchesTab && matchesDate && matchesRoute;
    });
  }, [bookings, searchTerm, activeTab, dateFilter, routeFilter]);

  // --- [تعديل] منطق حساب الإيرادات الإجمالية ---
  const totalRevenue = useMemo(() => {
    return bookings.reduce((sum, booking) => {
      // 1. إضافة سعر التذكرة إذا كانت مؤكدة
      if (booking.bookingStatus === 'مؤكد') {
        return sum + booking.price;
      }
      // 2. إضافة رسوم الإلغاء إذا كانت التذكرة ملغاة ويوجد رسوم
      if (booking.bookingStatus === 'ملغي' && booking.cancellation_fee > 0) {
        return sum + booking.cancellation_fee;
      }
      // إذا لم تكن أي من الحالتين، لا تقم بإضافة شيء
      return sum;
    }, 0);
  }, [bookings]);


  // --- Export and Print Handlers ---
  const handleExportExcel = () => {
    const dataToExport = filteredBookings.map(b => ({
      'رقم التذكرة': b.ticketNumber,
      'اسم المسافر': b.passengerName,
      'رقم الهاتف': b.phone,
      'المسار': b.trip ? `${b.trip.from} - ${b.trip.to}` : 'N/A',
      'تاريخ الرحلة': b.trip ? b.trip.date : 'N/A',
      'المقعد': b.seatNumber,
      'المبلغ': b.price,
      'حالة الدفع': b.paymentStatus,
      'حالة الحجز': b.bookingStatus,
      'تاريخ الحجز': b.bookingDate,
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'الحجوزات');
    XLSX.writeFile(workbook, 'BookingsReport.xlsx');
  };
  
  const handlePrintDetails = () => {
    window.print();
  };

  // --- Helper functions for UI ---
  const getStatusColor = (status) => {
    switch (status) {
      case 'مؤكد': return 'bg-green-100 text-green-800';
      case 'معلق': return 'bg-yellow-100 text-yellow-800';
      case 'ملغي': return 'bg-red-100 text-red-800';
      case 'مكتمل': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'مؤكد': return <CheckCircle className="w-4 h-4" />;
      case 'معلق': return <Clock className="w-4 h-4" />;
      case 'ملغي': return <XCircle className="w-4 h-4" />;
      case 'مكتمل': return <CheckCircle className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'مدفوع': return 'bg-green-100 text-green-800';
      case 'معلق': return 'bg-yellow-100 text-yellow-800';
      case 'مرفوض': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  
  // --- Render Functions ---
  const renderBookingDetails = () => {
    if (!selectedBooking) return null;
    const trip = selectedBooking.trip || {};

    return (
        <div id="booking-details-to-print">
            <Card className="mt-6 print-friendly">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle>تفاصيل الحجز - {selectedBooking.ticketNumber}</CardTitle>
                    <div className="flex space-x-2 space-x-reverse no-print">
                        <Button variant="outline" size="sm" onClick={handlePrintDetails}><Printer className="w-4 h-4 ml-1" /> طباعة</Button>
                        <Button variant="outline" size="sm" onClick={() => setShowDetails(false)}>إغلاق</Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center"><User className="w-5 h-5 ml-2" /> معلومات المسافر</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between"><span>الاسم:</span><span className="font-medium">{selectedBooking.passengerName}</span></div>
                            <div className="flex justify-between"><span>رقم الهوية:</span><span className="font-medium">{selectedBooking.nationalId}</span></div>
                            <div className="flex justify-between"><span>الهاتف:</span><span className="font-medium">{selectedBooking.phone}</span></div>
                            <div className="flex justify-between"><span>البريد الإلكتروني:</span><span className="font-medium">{selectedBooking.email || 'لا يوجد'}</span></div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center"><MapPin className="w-5 h-5 ml-2" /> معلومات الرحلة</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between"><span>المسار:</span><span className="font-medium">{trip.from} - {trip.to}</span></div>
                            <div className="flex justify-between"><span>التاريخ:</span><span className="font-medium">{trip.date}</span></div>
                            <div className="flex justify-between"><span>وقت المغادرة:</span><span className="font-medium">{trip.departureTime}</span></div>
                            <div className="flex justify-between"><span>رقم المقعد:</span><span className="font-medium">{selectedBooking.seatNumber}</span></div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center"><CreditCard className="w-5 h-5 ml-2" /> معلومات الدفع</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between"><span>المبلغ:</span><span className="font-medium text-lg">{selectedBooking.price} ريال</span></div>
                            <div className="flex justify-between"><span>طريقة الدفع:</span><span className="font-medium">{selectedBooking.paymentMethod}</span></div>
                            <div className="flex justify-between"><span>حالة الدفع:</span><span className={`px-2 py-1 rounded-full text-xs ${getPaymentStatusColor(selectedBooking.paymentStatus)}`}>{selectedBooking.paymentStatus}</span></div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold mb-4 flex items-center"><Calendar className="w-5 h-5 ml-2" /> معلومات الحجز</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between"><span>رقم التذكرة:</span><span className="font-medium">{selectedBooking.ticketNumber}</span></div>
                            <div className="flex justify-between"><span>تاريخ الحجز:</span><span className="font-medium">{selectedBooking.bookingDate}</span></div>
                            <div className="flex justify-between"><span>حالة الحجز:</span><span className={`px-2 py-1 rounded-full text-xs flex items-center ${getStatusColor(selectedBooking.bookingStatus)}`}>{getStatusIcon(selectedBooking.bookingStatus)}<span className="mr-1">{selectedBooking.bookingStatus}</span></span></div>
                        </div>
                    </div>
                </div>
                <div className="flex space-x-4 space-x-reverse mt-6 pt-6 border-t no-print">
                    {selectedBooking.bookingStatus === 'معلق' && (
                        <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleConfirmBooking(selectedBooking)}><CheckCircle className="w-4 h-4 ml-2" /> تأكيد الحجز</Button>
                    )}
                    {selectedBooking.bookingStatus !== 'ملغي' && (
                        <Button variant="outline" className="text-red-600 hover:text-red-700" onClick={() => handleCancelBooking(selectedBooking)}><XCircle className="w-4 h-4 ml-2" /> إلغاء الحجز</Button>
                    )}
                </div>
            </CardContent>
            </Card>
        </div>
    );
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="mr-4">جاري تحميل الحجوزات...</p>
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

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
            body * { visibility: hidden; }
            #booking-details-to-print, #booking-details-to-print * { visibility: visible; }
            #booking-details-to-print { position: absolute; left: 0; top: 0; width: 100%; }
            .no-print { display: none; }
            .print-friendly { box-shadow: none; border: 1px solid #ccc; }
        }
      `}</style>
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">إدارة الحجوزات</h2>
          <p className="text-gray-600">عرض وإدارة جميع حجوزات المسافرين</p>
        </div>
        <div className="flex space-x-2 space-x-reverse">
          <Button variant="outline" onClick={handleExportExcel}><Download className="w-4 h-4 ml-2" /> تصدير Excel</Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">إجمالي الحجوزات</CardTitle><Calendar className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{bookings.length}</div></CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">حجوزات مؤكدة</CardTitle><CheckCircle className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold text-green-600">{bookings.filter(b => b.bookingStatus === 'مؤكد').length}</div></CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">حجوزات معلقة</CardTitle><Clock className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold text-yellow-600">{bookings.filter(b => b.bookingStatus === 'معلق').length}</div></CardContent>
        </Card>
        <Card>
           
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input placeholder="البحث برقم التذكرة، اسم المسافر، أو رقم الهاتف..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pr-10"/>
                </div>
                <div className="flex space-x-2 space-x-reverse">
                    <Input type="date" className="w-40" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
                    <select className="p-2 border rounded-md" value={routeFilter} onChange={e => setRouteFilter(e.target.value)}>
                        <option value="">جميع المسارات</option>
                        {uniqueRoutes.map(route => <option key={route} value={route}>{route}</option>)}
                    </select>
                </div>
            </div>
        </CardContent>
      </Card>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8 space-x-reverse">
            <button onClick={() => setActiveTab('all')} className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'all' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                جميع الحجوزات ({bookings.length})
            </button>
            {/* Other tabs */}
        </nav>
      </div>

      <Card>
        <CardContent>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="border-b">
                            <th className="text-right py-3 px-4">رقم التذكرة</th>
                            <th className="text-right py-3 px-4">اسم المسافر</th>
                            <th className="text-right py-3 px-4">المسار</th>
                            <th className="text-right py-3 px-4">التاريخ</th>
                            <th className="text-right py-3 px-4">حالة الحجز</th>
                            <th className="text-right py-3 px-4">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredBookings.map((booking) => (
                            <tr key={booking.id} className="border-b hover:bg-gray-50">
                                <td className="py-3 px-4 font-medium">{booking.ticketNumber}</td>
                                <td className="py-3 px-4">{booking.passengerName}</td>
                                <td className="py-3 px-4">{booking.trip ? `${booking.trip.from} - ${booking.trip.to}` : 'غير محدد'}</td>
                                <td className="py-3 px-4">{booking.trip ? booking.trip.date : 'غير محدد'}</td>
                                <td className="py-3 px-4">
                                    <span className={`px-2 py-1 rounded-full text-xs flex items-center w-fit ${getStatusColor(booking.bookingStatus)}`}>
                                        {getStatusIcon(booking.bookingStatus)}
                                        <span className="mr-1">{booking.bookingStatus}</span>
                                    </span>
                                </td>
                                <td className="py-3 px-4">
                                    <div className="flex space-x-2 space-x-reverse">
                                        <Button size="sm" variant="outline" onClick={() => { setSelectedBooking(booking); setShowDetails(true); }}>
                                            <Eye className="w-4 h-4" />
                                        </Button>
                                        {booking.bookingStatus !== 'ملغي' && (
                                            <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" onClick={() => handleCancelBooking(booking)}>
                                                <XCircle className="w-4 h-4" />
                                            </Button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </CardContent>
      </Card>
      {showDetails && renderBookingDetails()}
    </div>
  );
};

export default BookingManagement;