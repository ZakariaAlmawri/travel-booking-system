import React, { useState, useEffect, useMemo } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

import SeatMap from './SeatMap';
import { 
  User, 
  CreditCard, 
  CheckCircle, 
  ArrowRight,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Bus,
  Printer,
  Download,
  Send,
  AlertCircle,
  Loader2,
  Repeat
} from 'lucide-react';

const PassengerBookingForm = ({ selectedTrip, onBack, onComplete,user  }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [passengerData, setPassengerData] = useState({
    firstName: '',
    lastName: '',
    nationalId: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    nationality: 'يمني'
  });
  const [discount, setDiscount] = useState('');
  const [paymentData, setPaymentData] = useState({
    method: 'cash',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: ''
  });
  const [bookingComplete, setBookingComplete] = useState(false);
  const [ticketNumber, setTicketNumber] = useState('');

  const [completedBookingData, setCompletedBookingData] = useState(null);

  
  const [tripDetails, setTripDetails] = useState(null);
  const [isLoadingTrip, setIsLoadingTrip] = useState(true);
  const [tripError, setTripError] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');

  // --- NEW STATES FOR CURRENCY AND PAYMENT ---
  const [currencies, setCurrencies] = useState([]);
  const [defaultCurrency, setDefaultCurrency] = useState(null);
  const [selectedCurrencyId, setSelectedCurrencyId] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [amountInDefaultCurrency, setAmountInDefaultCurrency] = useState(0);
  const [exchangeRate, setExchangeRate] = useState(1);


  useEffect(() => {
    const fetchTripDetails = async () => {
      if (!selectedTrip?.id) return;
      setIsLoadingTrip(true);
      setTripError('');
      try {
        const response = await fetch(`http://localhost:5000/api/trips/${selectedTrip.id}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'فشل في جلب تفاصيل الرحلة');
        }
        setTripDetails(data);
      } catch (error) {
        console.error("Error fetching trip details:", error);
        setTripError(error.message);
      } finally {
        setIsLoadingTrip(false);
      }
    };

    fetchTripDetails();
  }, [selectedTrip.id]);

  // --- NEW: useEffect to fetch currencies when payment step is active ---
  useEffect(() => {
    const fetchCurrencies = async () => {
      if (currentStep !== 3) return;
      try {
        // Assuming the endpoint for currencies is /api/currencies
        const response = await fetch('http://localhost:5000/api/currencies');
        if (!response.ok) throw new Error('فشل في جلب العملات');
        
        const data = await response.json();
        setCurrencies(data);
        
        const defaultCurr = data.find(c => c.isDefault);
        if (defaultCurr) {
          setDefaultCurrency(defaultCurr);
          setSelectedCurrencyId(defaultCurr.id.toString());
          setExchangeRate(defaultCurr.exchangeRate);
        } else if (data.length > 0) {
          // Fallback to the first currency if no default is set
          const firstCurrency = data[0];
          setDefaultCurrency(firstCurrency);
          setSelectedCurrencyId(firstCurrency.id.toString());
          setExchangeRate(firstCurrency.exchangeRate);
        }
      } catch (error) {
        console.error("Currency fetch error:", error);
        setSubmissionError(error.message);
      }
    };
    fetchCurrencies();
  }, [currentStep]);
  
  // --- NEW: useEffect to handle currency calculations ---
  useEffect(() => {
    const paid = parseFloat(amountPaid) || 0;
    setAmountInDefaultCurrency(paid * exchangeRate);
  }, [amountPaid, exchangeRate]);

  const handlePassengerDataChange = (field, value) => {
    setPassengerData(prev => ({ ...prev, [field]: value }));
  };

  const handlePaymentDataChange = (field, value) => {
    setPaymentData(prev => ({ ...prev, [field]: value }));
  };

  // --- NEW: Handler for currency selection change ---
  const handleCurrencyChange = (currencyId) => {
    const selected = currencies.find(c => c.id.toString() === currencyId);
    if (selected) {
        setSelectedCurrencyId(currencyId);
        setExchangeRate(selected.exchangeRate);
    }
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        return selectedSeat !== null;
      case 2:
        return passengerData.firstName && 
               passengerData.lastName && 
               passengerData.nationalId && 
               passengerData.phone;
      case 3:
        // Validation will now be handled inside completeBooking
        return true;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => prev - 1);
  };

  const seatBasePrice = useMemo(() => {
      if (!selectedSeat) return 0;
      return selectedSeat.price > 0 ? selectedSeat.price : selectedTrip.price;
  }, [selectedSeat, selectedTrip.price]);
  
  const finalPrice = useMemo(() => {
    const base = seatBasePrice;
    const discountAmount = parseFloat(discount) || 0;
    const newTotal = base - discountAmount;
    return newTotal > 0 ? newTotal : 0; // منع ظهور سعر سالب
}, [seatBasePrice, discount]);

const completeBooking = async () => {
    setIsSubmitting(true);
    setSubmissionError('');

    if (!user || !user.id) {
        setSubmissionError("خطأ: هوية المستخدم غير معروفة. لا يمكن إتمام الحجز.");
        setIsSubmitting(false);
        return;
    }

    // 1. حساب القيم المالية الأساسية
    // totalDue هو السعر النهائي بعد تطبيق أي خصم
    const totalDue = parseFloat(finalPrice) || 0;
    // paidAmountInDefault هو المبلغ الذي أدخله المستخدم، محوّلاً إلى العملة الافتراضية
    const paidAmountInDefault = parseFloat(amountInDefaultCurrency) || 0;
    // حساب الحد الأدنى للدفع المسموح به (50%)
    const minPayment = totalDue / 2.0;

    // 2. التحقق من صحة المبلغ المدفوع (قاعدة الـ 50%)
    // هذا التحقق يمنع إرسال طلب سيرفضه الخادم على أي حال
    if (paidAmountInDefault > 0 && paidAmountInDefault < minPayment) {
        setSubmissionError(`المبلغ المدفوع غير كافٍ. يجب دفع 50% على الأقل (${minPayment.toFixed(2)}).`);
        setIsSubmitting(false);
        return;
    }

    // 3. تجهيز البيانات لإرسالها إلى الواجهة الخلفية
    // لاحظ أننا نرسل المبالغ فقط، والخادم سيقرر حالة الحجز والدفع بناءً عليها
    const bookingPayload = {
      passengerName: `${passengerData.firstName} ${passengerData.lastName}`,
      phone: passengerData.phone,
      email: passengerData.email,
      nationalId: passengerData.nationalId,
      tripId: selectedTrip.id,
      seatNumber: selectedSeat.seatNumber,
      price: totalDue,                    // السعر الإجمالي النهائي بعد الخصم
      discount: parseFloat(discount) || 0, // مبلغ الخصم
      paidAmount: paidAmountInDefault,    // المبلغ الفعلي المدفوع
      paymentMethod: paymentData.method,
      userId: user.id,
    };

    // 4. إرسال الطلب إلى الخادم ومعالجة الاستجابة
    try {
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingPayload),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.error || 'فشل في إتمام الحجز. قد يكون المقعد محجوزاً.');
      }

      setTicketNumber(responseData.ticketNumber);
      setCompletedBookingData(responseData);
      setBookingComplete(true);
      setCurrentStep(4);
    } catch (error) {
      console.error('Booking submission error:', error);
      setSubmissionError(`حدث خطأ: ${error.message}. يرجى المحاولة مرة أخرى.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintTicket = () => {
    window.print();
  };
  
  const handleDownloadPDF = () => {
    const ticketElement = document.getElementById('ticket-to-print');
    if (ticketElement) {
        html2canvas(ticketElement, { scale: 2 }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a5');
            const width = pdf.internal.pageSize.getWidth();
            const height = (canvas.height * width) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, width, height);
            pdf.save(`ticket-${ticketNumber}.pdf`);
        });
    }
  };
  
  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8 print:hidden">
      {[1, 2, 3, 4].map((step) => (
        <div key={step} className="flex items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
            step <= currentStep 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-200 text-gray-600'
          }`}>
            {step < currentStep ? <CheckCircle className="w-4 h-4" /> : step}
          </div>
          {step < 4 && (
            <div className={`w-16 h-1 mx-2 ${
              step < currentStep ? 'bg-blue-600' : 'bg-gray-200'
            }`} />
          )}
        </div>
      ))}
    </div>
  );

  const renderSeatSelection = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Bus className="w-5 h-5 ml-2" />
          اختيار المقعد
        </CardTitle>
        <CardDescription>
          اختر المقعد المفضل لديك في الحافلة
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-medium mb-2">تفاصيل الرحلة</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center">
                <MapPin className="w-4 h-4 ml-2 text-gray-500" />
                <span>{selectedTrip.from} - {selectedTrip.to}</span>
              </div>
              <div className="flex items-center">
                <Calendar className="w-4 h-4 ml-2 text-gray-500" />
                <span>{selectedTrip.date}</span>
              </div>
              <div className="flex items-center">
                <Clock className="w-4 h-4 ml-2 text-gray-500" />
                <span>المغادرة: {selectedTrip.departureTime}</span>
              </div>
              <div className="flex items-center">
                <CreditCard className="w-4 h-4 ml-2 text-gray-500" />
                <span>السعر يبدأ من: {selectedTrip.price} ريال</span>
              </div>
            </div>
          </div>
        </div>
        
        {isLoadingTrip && (
            <div className="flex flex-col items-center justify-center h-48">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <p className="mt-2 text-gray-600">جاري تحميل خريطة المقاعد...</p>
            </div>
        )}

        {tripError && (
            <div className="p-4 bg-red-100 text-red-700 rounded-lg text-center">
                {tripError}
            </div>
        )}
        
        {tripDetails && !isLoadingTrip && (
             <SeatMap 
                layout={tripDetails.bus.seatLayout} 
                bookedSeats={tripDetails.bookedSeats}
                onSeatSelect={setSelectedSeat} 
                selectedSeat={selectedSeat} 
                tripPrice={selectedTrip.price}
            />
        )}
        
        {selectedSeat && (
          <div className="mt-4 p-4 bg-green-50 rounded-lg">
            <p className="text-green-800">
              تم اختيار المقعد: <strong>{selectedSeat.seatNumber}</strong> بسعر: <strong>{seatBasePrice} ريال</strong>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const renderPassengerInfo = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <User className="w-5 h-5 ml-2" />
          معلومات المسافر
        </CardTitle>
        <CardDescription>
          أدخل البيانات الشخصية للمسافر
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName">الاسم الأول *</Label>
            <Input id="firstName" value={passengerData.firstName} onChange={(e) => handlePassengerDataChange('firstName', e.target.value)} placeholder="أدخل الاسم الأول" />
          </div>
          <div>
            <Label htmlFor="lastName">اسم العائلة *</Label>
            <Input id="lastName" value={passengerData.lastName} onChange={(e) => handlePassengerDataChange('lastName', e.target.value)} placeholder="أدخل اسم العائلة" />
          </div>
          <div>
            <Label htmlFor="nationalId">رقم الهوية *</Label>
            <Input id="nationalId" value={passengerData.nationalId} onChange={(e) => handlePassengerDataChange('nationalId', e.target.value)} placeholder="1234567890" maxLength="10" />
          </div>
          <div>
            <Label htmlFor="phone">رقم الهاتف *</Label>
            <Input id="phone" value={passengerData.phone} onChange={(e) => handlePassengerDataChange('phone', e.target.value)} placeholder="05xxxxxxxx" />
          </div>
          <div>
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <Input id="email" type="email" value={passengerData.email} onChange={(e) => handlePassengerDataChange('email', e.target.value)} placeholder="example@email.com" />
          </div>
          <div>
            <Label htmlFor="dateOfBirth">تاريخ الميلاد</Label>
            <Input id="dateOfBirth" type="date" value={passengerData.dateOfBirth} onChange={(e) => handlePassengerDataChange('dateOfBirth', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="gender">الجنس</Label>
            <Select onValueChange={(value) => handlePassengerDataChange('gender', value)} value={passengerData.gender}>
              <SelectTrigger id="gender">
                <SelectValue placeholder="اختر الجنس" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ذكر">ذكر</SelectItem>
                <SelectItem value="أنثى">أنثى</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="nationality">الجنسية</Label>
            <Input id="nationality" type="text" value={passengerData.nationality} onChange={(e) => handlePassengerDataChange('nationality', e.target.value)} placeholder="مثال: يمني" />
          </div>

        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium mb-2">ملخص الحجز</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>المسار: {selectedTrip.from} - {selectedTrip.to}</div>
            <div>التاريخ: {selectedTrip.date}</div>
            <div>المقعد: {selectedSeat?.seatNumber}</div>
            <div>السعر: {seatBasePrice} ريال</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderPayment = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <CreditCard className="w-5 h-5 ml-2" />
          الدفع
        </CardTitle>
        <CardDescription>
          اختر طريقة الدفع وأدخل التفاصيل المطلوبة
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div>
            <Label>طريقة الدفع</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                <div className={`p-4 border rounded-lg cursor-pointer ${paymentData.method === 'cash' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`} onClick={() => handlePaymentDataChange('method', 'cash')}>
                    <div className="text-center"><div className="text-2xl mb-2">💵</div><div className="font-medium">نقداً</div></div>
                </div>
                <div className={`p-4 border rounded-lg cursor-pointer ${paymentData.method === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`} onClick={() => handlePaymentDataChange('method', 'card')}>
                    <div className="text-center"><div className="text-2xl mb-2">💳</div><div className="font-medium">بطاقة ائتمان</div></div>
                </div>
                <div className={`p-4 border rounded-lg cursor-pointer ${paymentData.method === 'bank' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`} onClick={() => handlePaymentDataChange('method', 'bank')}>
                    <div className="text-center"><div className="text-2xl mb-2">🏦</div><div className="font-medium">تحويل بنكي</div></div>
                </div>
            </div>
          </div>
          
          {/* --- NEW: Currency and Payment Amount Section --- */}
          <div className="border-t pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="currency">العملة</Label>
                  <Select onValueChange={handleCurrencyChange} value={selectedCurrencyId}>
                      <SelectTrigger id="currency">
                          <SelectValue placeholder="اختر العملة" />
                      </SelectTrigger>
                      <SelectContent>
                          {currencies.map(c => (
                              <SelectItem key={c.id} value={c.id.toString()}>{c.name} ({c.symbol})</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="amountPaid">المبلغ المدفوع</Label>
                  <Input id="amountPaid" type="number" placeholder="0.00" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                  <Label htmlFor="exchangeRate">سعر الصرف</Label>
                  <Input id="exchangeRate" disabled value={exchangeRate} />
              </div>
              <div>
                  <Label htmlFor="amountInDefault">المبلغ بالعملة الافتراضية ({defaultCurrency?.symbol})</Label>
                  <Input id="amountInDefault" disabled value={amountInDefaultCurrency.toFixed(2)} />
              </div>
            </div>
          </div>


          <div className="border-t pt-4">
                    <h4 className="font-medium mb-4">ملخص الفاتورة</h4>
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <span>سعر المقعد الأصلي</span>
                            <span>{seatBasePrice} {defaultCurrency?.symbol}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <Label htmlFor="discount" className="text-red-600">خصم</Label>
                            <Input 
                                id="discount" 
                                type="number" 
                                placeholder="0.00"
                                value={discount}
                                onChange={(e) => setDiscount(e.target.value)}
                                className="w-24 text-left"
                            />
                        </div>
                        <div className="border-t pt-2 flex justify-between font-bold text-lg">
                            <span>المجموع الكلي</span>
                            <span>{finalPrice} {defaultCurrency?.symbol}</span>
                        </div>
                    </div>
                </div>
          
          {submissionError && (
              <div className="mt-4 p-3 bg-red-100 text-red-700 rounded-lg flex items-center">
                  <AlertCircle className="w-5 h-5 ml-2" />
                  {submissionError}
              </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  
 

  const renderTicket = () => {
      // Show a loading or placeholder if data isn't ready yet
      if (!completedBookingData) {
          return <div className="text-center p-8"><Loader2 className="w-8 h-8 animate-spin mx-auto" /></div>;
      }

      const isPending = completedBookingData.bookingStatus === 'معلق';
      const isPartiallyPaid = completedBookingData.paymentStatus === 'مدفوع جزئياً';


      return (
          <Card>
              <CardHeader className="print:hidden">
                  <CardTitle className={`flex items-center ${isPending ? 'text-yellow-600' : 'text-green-600'}`}>
                      {isPending ? <Clock className="w-5 h-5 ml-2" /> : <CheckCircle className="w-5 h-5 ml-2" />}
                      {isPending ? 'تم استلام طلب الحجز' : 'تم إصدار التذكرة بنجاح'}
                  </CardTitle>
                  <CardDescription>
                      {isPending
                          ? 'حجزك معلق بانتظار تأكيد الدفع. الحجز صالح لمدة ساعتين فقط.'
                          : 'تم حجز مقعدك بنجاح. يمكنك طباعة التذكرة أو تنزيلها.'
                      }
                  </CardDescription>
              </CardHeader>
              <CardContent>
          <div id="ticket-to-print" className="border-2 border-dashed border-gray-300 p-6 rounded-lg bg-gradient-to-r from-blue-50 to-white">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-blue-600">شركة النقل المتكاملة</h2>
              <p className="text-gray-600">تذكرة سفر</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-3 text-gray-800">معلومات المسافر</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>الاسم:</span><span className="font-medium">{passengerData.firstName} {passengerData.lastName}</span></div>
                  <div className="flex justify-between"><span>رقم الهوية:</span><span className="font-medium">{passengerData.nationalId}</span></div>
                  <div className="flex justify-between"><span>الهاتف:</span><span className="font-medium">{passengerData.phone}</span></div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3 text-gray-800">معلومات الرحلة</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>رقم التذكرة:</span><span className="font-medium text-blue-600">{ticketNumber}</span></div>
                  <div className="flex justify-between"><span>المسار:</span><span className="font-medium">{selectedTrip.from} - {selectedTrip.to}</span></div>
                  <div className="flex justify-between"><span>التاريخ:</span><span className="font-medium">{selectedTrip.date}</span></div>
                  <div className="flex justify-between"><span>وقت المغادرة:</span><span className="font-medium">{selectedTrip.departureTime}</span></div>
                  <div className="flex justify-between"><span>المقعد:</span><span className="font-medium text-lg text-blue-600">{selectedSeat?.seatNumber}</span></div>
                </div>
              </div>
            </div>

            <div className="border-t mt-6 pt-4 space-y-2">
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">حالة الحجز:</span>
                            <span className={`text-lg font-bold ${isPending ? 'text-yellow-600' : 'text-green-600'}`}>{completedBookingData.bookingStatus}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">المبلغ الإجمالي:</span>
                            <span className="font-bold text-lg">{finalPrice} ريال</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600">المبلغ المدفوع:</span>
                            <span className="text-2xl font-bold text-green-600">
                                {isPending ? '0.00' : finalPrice} ريال
                            </span>
                        </div>
                         {(isPartiallyPaid || isPending) && (
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600 font-semibold">المبلغ المتبقي:</span>
                                <span className="font-bold text-lg text-red-600">{completedBookingData.remainingAmount} ريال</span>
                            </div>
                        )}
                    </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mt-6 print:hidden">
            <Button onClick={handlePrintTicket} className="flex-1 bg-blue-600 hover:bg-blue-700">
              <Printer className="w-4 h-4 ml-2" />
              طباعة التذكرة
            </Button>
            <Button onClick={handleDownloadPDF} variant="outline" className="flex-1">
              <Download className="w-4 h-4 ml-2" />
              تحميل PDF
            </Button>
          </div>
        </CardContent>
      </Card>
    );};



  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return renderSeatSelection();
      case 2: return renderPassengerInfo();
      case 3: return renderPayment();
      case 4: return renderTicket();
      default: return renderSeatSelection();
    }
  };
  
  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return 'اختيار المقعد';
      case 2: return 'معلومات المسافر';
      case 3: return 'الدفع';
      case 4: return 'التذكرة';
      default: return 'حجز التذكرة';
    }
  };
  
  return (
    <div className="space-y-6">
       <style>{`
        @media print {
            body * { visibility: hidden; }
            #ticket-to-print, #ticket-to-print * { visibility: visible; }
            #ticket-to-print { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
      <div className="flex justify-between items-center print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">حجز تذكرة جديدة</h2>
          <p className="text-gray-600">{getStepTitle()}</p>
        </div>
        {currentStep < 4 && (
          <Button variant="outline" onClick={onBack}>
            <ArrowRight className="w-4 h-4 ml-2" />
            العودة للرحلات
          </Button>
        )}
      </div>

      {renderStepIndicator()}
      {renderStepContent()}

      {currentStep < 4 && (
        <div className="flex justify-between mt-6 print:hidden">
          <Button variant="outline" onClick={prevStep} disabled={currentStep === 1}>
            <ArrowRight className="w-4 h-4 ml-2" /> السابق
          </Button>
          
          {currentStep < 3 ? (
            <Button onClick={nextStep} disabled={!validateStep(currentStep)} className="bg-blue-600 hover:bg-blue-700">
              التالي <ArrowLeft className="w-4 h-4 mr-2" />
            </Button>
          ) : (
            <Button onClick={completeBooking} disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'إتمام الحجز'}
            </Button>
          )}
        </div>
      )}

      {currentStep === 4 && (
        <div className="flex justify-center mt-6 print:hidden">
          <Button onClick={onComplete} className="bg-blue-600 hover:bg-blue-700">
            حجز تذكرة جديدة
          </Button>
        </div>
      )}
    </div>
  );
};

export default PassengerBookingForm;







