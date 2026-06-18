import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

const EnhancedSeatMap = ({ selectedTrip, onSeatSelect, selectedSeats = [] }) => {
  const [seatLayout, setSeatLayout] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedTrip && selectedTrip.busId) {
      fetchSeatLayout(selectedTrip.busId);
    }
  }, [selectedTrip]);

  const fetchSeatLayout = async (busId) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/fleet/${busId}/seat_layout`);
      if (response.ok) {
        const layoutData = await response.json();
        setSeatLayout(layoutData);
      } else {
        // في حالة عدم توفر الخادم، استخدم تخطيط افتراضي
        createDefaultLayout();
      }
    } catch (error) {
      console.error('Error fetching seat layout:', error);
      // في حالة عدم توفر الخادم، استخدم تخطيط افتراضي
      createDefaultLayout();
    } finally {
      setLoading(false);
    }
  };

  const createDefaultLayout = () => {
    const capacity = selectedTrip?.capacity || 40;
    const rows = Math.ceil(capacity / 4);
    const seats = [];
    
    for (let row = 1; row <= rows; row++) {
      for (let col = 1; col <= 4; col++) {
        if (seats.length < capacity) {
          seats.push({
            id: `${row}-${col}`,
            row,
            col,
            status: 'available',
            price: selectedTrip?.price || 100,
            type: 'normal'
          });
        }
      }
    }
    
    setSeatLayout({
      rows,
      cols: 4,
      seats
    });
  };

  const getSeatStatus = (seat) => {
    // التحقق من المقاعد المحجوزة مسبقاً (من قاعدة البيانات)
    if (seat.status === 'reserved') return 'reserved';
    
    // التحقق من المقاعد المحددة حالياً
    if (selectedSeats.includes(seat.id)) return 'selected';
    
    // التحقق من المقاعد المعطلة
    if (seat.status === 'disabled') return 'disabled';
    
    return 'available';
  };

  const getSeatColor = (seat) => {
    const status = getSeatStatus(seat);
    
    switch (status) {
      case 'available':
        return seat.type === 'vip' 
          ? 'bg-yellow-200 border-yellow-400 hover:bg-yellow-300' 
          : 'bg-green-200 border-green-400 hover:bg-green-300';
      case 'selected':
        return 'bg-blue-500 border-blue-600 text-white';
      case 'reserved':
        return 'bg-red-200 border-red-400 cursor-not-allowed';
      case 'disabled':
        return 'bg-gray-200 border-gray-400 cursor-not-allowed';
      default:
        return 'bg-gray-100 border-gray-300';
    }
  };

  const handleSeatClick = (seat) => {
    const status = getSeatStatus(seat);
    
    if (status === 'reserved' || status === 'disabled') {
      return; // لا يمكن تحديد المقاعد المحجوزة أو المعطلة
    }
    
    onSeatSelect(seat);
  };

  const getSeatTypeLabel = (type) => {
    switch (type) {
      case 'vip': return 'VIP';
      case 'window': return 'نافذة';
      case 'aisle': return 'ممر';
      default: return 'عادي';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">جاري تحميل خريطة المقاعد...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!seatLayout) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            <p>لا توجد خريطة مقاعد متاحة لهذه الرحلة</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const availableSeats = seatLayout.seats.filter(seat => getSeatStatus(seat) === 'available').length;
  const totalRevenue = selectedSeats.reduce((total, seatId) => {
    const seat = seatLayout.seats.find(s => s.id === seatId);
    return total + (seat?.price || 0);
  }, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>خريطة المقاعد</span>
          <div className="flex space-x-2 space-x-reverse">
            <Badge variant="outline">
              المقاعد المتاحة: {availableSeats}
            </Badge>
            {selectedSeats.length > 0 && (
              <Badge className="bg-blue-600">
                المحدد: {selectedSeats.length} ({totalRevenue} ر.س)
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          {/* السائق */}
          <div className="text-center mb-4">
            <div className="inline-block bg-gray-800 text-white px-4 py-2 rounded">
              السائق
            </div>
          </div>
          
          {/* المقاعد */}
          <div className="grid gap-2 justify-center" style={{ gridTemplateColumns: `repeat(${seatLayout.cols}, 1fr)` }}>
            {Array.from({ length: seatLayout.rows }, (_, rowIndex) => {
              const row = rowIndex + 1;
              return Array.from({ length: seatLayout.cols }, (_, colIndex) => {
                const col = colIndex + 1;
                const seatId = `${row}-${col}`;
                const seat = seatLayout.seats.find(s => s.id === seatId);
                
                if (!seat) return <div key={seatId} className="w-12 h-12"></div>;
                
                const status = getSeatStatus(seat);
                const isClickable = status === 'available' || status === 'selected';
                
                return (
                  <div
                    key={seatId}
                    className={`
                      w-12 h-12 border-2 rounded flex flex-col items-center justify-center text-xs font-bold
                      ${getSeatColor(seat)}
                      ${isClickable ? 'cursor-pointer' : 'cursor-not-allowed'}
                      transition-all duration-200
                    `}
                    onClick={() => handleSeatClick(seat)}
                    title={`
                      المقعد ${seatId}
                      النوع: ${getSeatTypeLabel(seat.type)}
                      السعر: ${seat.price} ر.س
                      الحالة: ${status === 'available' ? 'متاح' : status === 'selected' ? 'محدد' : status === 'reserved' ? 'محجوز' : 'معطل'}
                    `}
                  >
                    <span className="text-[10px]">{row}-{col}</span>
                    {seat.type === 'vip' && (
                      <span className="text-[8px] text-yellow-700">VIP</span>
                    )}
                    <span className="text-[8px]">{seat.price}</span>
                  </div>
                );
              });
            })}
          </div>
          
          {/* مفتاح الألوان */}
          <div className="flex flex-wrap gap-4 text-xs justify-center mt-6">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-200 border border-green-400 rounded ml-1"></div>
              متاح
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-yellow-200 border border-yellow-400 rounded ml-1"></div>
              VIP
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-blue-500 border border-blue-600 rounded ml-1"></div>
              محدد
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-200 border border-red-400 rounded ml-1"></div>
              محجوز
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-gray-200 border border-gray-400 rounded ml-1"></div>
              معطل
            </div>
          </div>
          
          {/* معلومات إضافية */}
          {selectedSeats.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">المقاعد المحددة:</h4>
              <div className="flex flex-wrap gap-2">
                {selectedSeats.map(seatId => {
                  const seat = seatLayout.seats.find(s => s.id === seatId);
                  return (
                    <Badge key={seatId} variant="outline" className="bg-white">
                      {seatId} ({seat?.price} ر.س)
                    </Badge>
                  );
                })}
              </div>
              <div className="mt-2 text-sm text-blue-700">
                <strong>إجمالي المبلغ: {totalRevenue} ريال سعودي</strong>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedSeatMap;

