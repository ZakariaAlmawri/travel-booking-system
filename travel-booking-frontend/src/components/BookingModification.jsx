import React, { useState, useEffect, useMemo } from 'react';
import { 
    Card, 
    CardContent, 
    CardHeader, 
    CardTitle 
} from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Search, 
  Edit, 
  Trash2, 
  XCircle,
  AlertTriangle,
  User,
  MapPin,
  Loader2,
  Save,
  CheckCircle,  // موجود مرة واحدة هنا
  CreditCard,    // الأيقونات الأخرى مدمجة
  DollarSign     // الأيقونات الأخرى مدمجة
} from 'lucide-react';

// =========================================================================
// === ملاحظة: افترضنا أن معلومات المستخدم المسجل دخوله (user)  ===
// === ستمرر كـ prop إلى هذا المكون. مثال: <BookingModification user={loggedInUser} /> ===
// =========================================================================
const BookingModification = ({ user }) => {
  const [allBookings, setAllBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newPaymentAmount, setNewPaymentAmount] = useState('');

  
  const [searchTerm, setSearchTerm] = useState('');
  
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  useEffect(() => {
    // --- تعديل مطلوب: تأكد من وجود المستخدم قبل جلب البيانات ---
    if (user && user.id) {
      fetchBookings();
    } else {
      // إذا لم يتم تمرير المستخدم، اعرض رسالة خطأ
      setError('معلومات المستخدم غير متوفرة. لا يمكن جلب الحجوزات.');
      setIsLoading(false);
    }
  }, [user]); // سيتم إعادة الجلب إذا تغير المستخدم

  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // --- تعديل جوهري: إضافة userId كـ query parameter ---
      const response = await fetch(`/api/search/bookings?userId=${user.id}&q=${searchTerm}`);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'فشل في جلب الحجوزات من الخادم');
      }
      const data = await response.json();
      setAllBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };
  
  // دالة للبحث عند تغيير النص
  useEffect(() => {
    const handler = setTimeout(() => {
      if (user && user.id) {
        fetchBookings();
      }
    }, 500); // تأخير بسيط لعدم إرسال طلب مع كل حرف

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm, user]);


  // --- API Actions (Save Edit, Cancel Booking) ---
  const handleSaveEdit = async () => {
    if (!selectedBooking) return;
    try {
        const response = await fetch(`/api/bookings/${selectedBooking.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(editData),
        });
        if (!response.ok) throw new Error('فشل في حفظ التعديلات');
        
        const updatedBooking = await response.json();
        
        setAllBookings(prev => prev.map(b => b.id === updatedBooking.id ? updatedBooking : b));
        setSelectedBooking(updatedBooking);
        setIsEditing(false);
        alert('تم حفظ التعديلات بنجاح');
    } catch (err) {
        alert(err.message);
    }
  };

 

  const handleCancelBooking = async () => {
    if (!selectedBooking) return;
    try {
        const response = await fetch(`/api/bookings/${selectedBooking.id}`, {
            method: 'DELETE',
        });

        if (!response.ok) throw new Error('فشل في إلغاء الحجز');
        
        const updatedBooking = await response.json();

        setAllBookings(prev => prev.map(b => b.id === updatedBooking.id ? updatedBooking : b));
        setSelectedBooking(updatedBooking);
        setShowCancelConfirm(false);
        
        // --- NEW: More informative alert ---
        let alertMessage = 'تم إلغاء الحجز بنجاح!';
        if (updatedBooking.refundedAmount > 0) {
            alertMessage += `\nالمبلغ المسترد: ${updatedBooking.refundedAmount} ${updatedBooking.trip.currency || 'ريال'}.`;
        }
        alert(alertMessage);
        // --- END ---

    } catch (err) {
        alert(err.message);
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedBooking) return;
    try {
        const response = await fetch(`/api/bookings/${selectedBooking.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            // نرسل الحالات الجديدة لتأكيد الحجز
            body: JSON.stringify({ booking_status: 'مؤكد', payment_status: 'مدفوع' }),
        });

        if (!response.ok) throw new Error('فشل في تأكيد الحجز');
        
        const updatedBooking = await response.json();

        // تحديث الواجهة فوراً
        setAllBookings(prev => prev.map(b => b.id === updatedBooking.id ? updatedBooking : b));
        setSelectedBooking(updatedBooking);
        alert('تم تأكيد الحجز بنجاح!');
    } catch (err) {
        alert(err.message);
    }
  };

  const handleSelectBooking = (booking) => {
    setSelectedBooking(booking);
    setEditData(booking);
    setIsEditing(false);
  };

  const handleAddPayment = async () => {
        const amount = parseFloat(newPaymentAmount);
        if (!amount || amount <= 0) {
            alert('يرجى إدخال مبلغ صحيح.');
            return;
        }

        try {
            const response = await fetch(`/api/bookings/${selectedBooking.id}/add_payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ payment_amount: amount }),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'فشل في إضافة الدفعة');
            }

            const updatedBooking = await response.json();
            setAllBookings(prev => prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b)));
            setSelectedBooking(updatedBooking);
            setNewPaymentAmount(''); // تفريغ الحقل
            alert('تمت إضافة الدفعة بنجاح!');
        } catch (err) {
            alert(err.message);
        }
    };

  // --- Render Functions ---
  const renderBookingDetails = () => {
      if (!selectedBooking) return null;
      const isPartiallyPaid = selectedBooking.paymentStatus === 'مدفوع جزئياً';


    return (
      <Card className="mt-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>تفاصيل الحجز - {selectedBooking.ticketNumber}</CardTitle>
            <div className="flex gap-2">
              {/* --- MODIFICATION START --- */}

              {/* إذا كان الحجز معلقًا، أظهر زر التأكيد */}
              {selectedBooking.bookingStatus === 'معلق' && (
                  <Button onClick={handleConfirmBooking} className="bg-green-600 hover:bg-green-700">
                      <CheckCircle className="w-4 h-4 ml-1" /> تأكيد الدفع والحجز
                  </Button>
              )}

              {/* إذا لم يكن الحجز ملغياً، أظهر أزرار التعديل والإلغاء */}
              {selectedBooking.bookingStatus !== 'ملغي' && (
                <>
                  <Button variant="outline" onClick={() => setIsEditing(true)} disabled={isEditing}>
                    <Edit className="w-4 h-4 ml-1" /> تعديل
                  </Button>
                  <Button variant="outline" className="text-red-600 hover:text-red-700" onClick={() => setShowCancelConfirm(true)}>
                    <Trash2 className="w-4 h-4 ml-1" /> إلغاء الحجز
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h3 className="text-lg font-semibold mb-2"><User className="inline-block ml-2"/>معلومات المسافر</h3>
                    <div className="space-y-2">
                        <div><Label>الاسم</Label>{isEditing ? <Input value={editData.passengerName} onChange={e => setEditData({...editData, passengerName: e.target.value})} /> : <div className="p-2 bg-gray-50 rounded">{selectedBooking.passengerName}</div>}</div>
                        <div><Label>الهاتف</Label>{isEditing ? <Input value={editData.phone} onChange={e => setEditData({...editData, phone: e.target.value})} /> : <div className="p-2 bg-gray-50 rounded">{selectedBooking.phone}</div>}</div>
                        <div><Label>البريد الإلكتروني</Label>{isEditing ? <Input type="email" value={editData.email || ''} onChange={e => setEditData({...editData, email: e.target.value})} /> : <div className="p-2 bg-gray-50 rounded">{selectedBooking.email || 'لا يوجد'}</div>}</div>
                    </div>
                </div>
                <div>
                    <h3 className="text-lg font-semibold mb-2"><MapPin className="inline-block ml-2"/>معلومات الرحلة</h3>
                    <div className="space-y-2">
                        <div><Label>المسار</Label><div className="p-2 bg-gray-50 rounded">{selectedBooking.trip?.from} - {selectedBooking.trip?.to}</div></div>
                        <div><Label>التاريخ</Label><div className="p-2 bg-gray-50 rounded">{selectedBooking.trip?.date}</div></div>
                        <div><Label>المقعد</Label><div className="p-2 bg-gray-50 rounded">{selectedBooking.seatNumber}</div></div>
                    </div>
                </div>
            </div>
            <div className="border-t mt-6 pt-4">
                        <h3 className="text-lg font-semibold mb-4"><DollarSign className="inline-block ml-2"/>معلومات الدفع</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                            <div className="p-2 bg-gray-50 rounded">
                                <div className="text-sm text-gray-500">الإجمالي</div>
                                <div className="font-bold">{selectedBooking.price}</div>
                            </div>
                            <div className="p-2 bg-green-50 rounded">
                                <div className="text-sm text-gray-500">المدفوع</div>
                                <div className="font-bold text-green-600">{selectedBooking.paidAmount}</div>
                            </div>
                            <div className="p-2 bg-red-50 rounded">
                                <div className="text-sm text-gray-500">المتبقي</div>
                                <div className="font-bold text-red-600">{selectedBooking.remainingAmount}</div>
                            </div>
                            <div className="p-2 bg-blue-50 rounded">
                                <div className="text-sm text-gray-500">الحالة</div>
                                <div className="font-bold text-blue-600">{selectedBooking.paymentStatus}</div>
                            </div>
                        </div>

                        {/* --- NEW: Add Payment Form (Conditional) --- */}
                        {isPartiallyPaid && (
                            <div className="mt-6 border-t pt-4">
                                <h4 className="font-medium mb-2">إضافة دفعة جديدة</h4>
                                <div className="flex items-center gap-4">
                                    <Input
                                        type="number"
                                        placeholder="أدخل مبلغ الدفعة"
                                        value={newPaymentAmount}
                                        onChange={e => setNewPaymentAmount(e.target.value)}
                                        className="flex-1"
                                    />
                                    <Button onClick={handleAddPayment}>
                                        <CreditCard className="w-4 h-4 ml-2" /> إضافة
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
          {isEditing && (
            <div className="flex gap-4 mt-6">
              <Button onClick={handleSaveEdit} className="bg-green-600 hover:bg-green-700">
                <Save className="w-4 h-4 ml-2" /> حفظ التعديلات
              </Button>
              <Button variant="outline" onClick={() => setIsEditing(false)}>إلغاء</Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderCancelConfirmation = () => {
    if (!showCancelConfirm || !selectedBooking) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center text-red-600"><AlertTriangle className="w-5 h-5 ml-2" /> تأكيد إلغاء الحجز</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">هل أنت متأكد من إلغاء حجز التذكرة رقم <strong>{selectedBooking.ticketNumber}</strong>؟</p>
            <div className="flex gap-4">
              <Button onClick={handleCancelBooking} className="bg-red-600 hover:bg-red-700 flex-1"><XCircle className="w-4 h-4 ml-2" /> تأكيد الإلغاء</Button>
              <Button variant="outline" onClick={() => setShowCancelConfirm(false)} className="flex-1">تراجع</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  if (isLoading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /><p className="mr-4">جاري تحميل البيانات...</p></div>;
  if (error) return <div className="p-4 bg-red-100 text-red-700 rounded-lg text-center">حدث خطأ: {error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">البحث عن الحجوزات</h2>
        <p className="text-gray-600">ابحث عن الحجز وقم بتعديله أو إلغائه</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input placeholder="البحث برقم التذكرة، اسم المسافر، أو الهاتف..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pr-10"/>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="border-b">
                            <th className="text-right py-3 px-4">رقم التذكرة</th>
                            <th className="text-right py-3 px-4">اسم المسافر</th>
                            <th className="text-right py-3 px-4">المسار</th>
                            <th className="text-right py-3 px-4">حالة الحجز</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allBookings.length > 0 ? allBookings.map((booking) => (
                            <tr key={booking.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => handleSelectBooking(booking)}>
                                <td className="py-3 px-4 font-medium">{booking.ticketNumber}</td>
                                <td className="py-3 px-4">{booking.passengerName}</td>
                                <td className="py-3 px-4">{booking.trip ? `${booking.trip.from} - ${booking.trip.to}` : 'N/A'}</td>
                                <td><span className={`px-2 py-1 rounded-full text-xs ${booking.bookingStatus === 'مؤكد' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{booking.bookingStatus}</span></td>
                            </tr>
                        )) : (
                            <tr><td colSpan="4" className="text-center py-6 text-gray-500">لا توجد حجوزات تطابق معايير البحث.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </CardContent>
      </Card>

      {renderBookingDetails()}
      {renderCancelConfirmation()}
    </div>
  );
};

export default BookingModification;