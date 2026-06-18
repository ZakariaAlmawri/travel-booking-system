import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Armchair, AppWindow, MapPin } from 'lucide-react';

const SeatMap = ({ layout, bookedSeats, onSeatSelect, selectedSeat, tripPrice }) => {
  const [seats, setSeats] = useState([]);

  // NEW: Process layout and booked seats data coming from props
  useEffect(() => {
    if (!layout || !Array.isArray(layout.seats)) {
      setSeats([]);
      return;
    }

    // Create a new array of seats, updating their status if they are booked
    const processedSeats = layout.seats.map(seat => {
      // Check if the current seat's number is in the list of booked seats
      const isBooked = bookedSeats.includes(seat.seatNumber);
      return {
        ...seat,
        // Override status to 'booked' if it is, otherwise keep its original status
        status: isBooked ? 'booked' : seat.status,
      };
    });

    setSeats(processedSeats);
  }, [layout, bookedSeats]); // This effect will re-run when layout or bookedSeats change

  const getSeatColor = (seat) => {
    if (selectedSeat?.id === seat.id) {
      return 'bg-blue-600 text-white border-blue-600';
    }
    
    // Priority 1: Check non-selectable statuses first
    switch (seat.status) {
      case 'booked':
        return 'bg-red-500 text-white border-red-500 cursor-not-allowed';
      case 'disabled':
        return 'bg-gray-400 text-white border-gray-400 cursor-not-allowed';
    }

    // Priority 2: If available, check the type for special coloring
    if (seat.status === 'available') {
      switch (seat.type) {
        case 'vip':
          return 'bg-purple-500 text-white border-purple-500 hover:bg-purple-600 cursor-pointer';
        case 'window':
          return 'bg-sky-500 text-white border-sky-500 hover:bg-sky-600 cursor-pointer'; // Using 'sky' for better visibility
        case 'aisle':
          return 'bg-yellow-500 text-white border-yellow-500 hover:bg-yellow-600 cursor-pointer';
        default: // 'normal' or any other type
          return 'bg-green-500 text-white border-green-500 hover:bg-green-600 cursor-pointer';
      }
    }
    
    // Default fallback
    return 'bg-gray-200 text-gray-700 border-gray-300';
  };

  // New function to get the icon based on seat type
  const getSeatIcon = (seat) => {
    switch (seat.type) {
        case 'window': return <AppWindow className="w-5 h-5" />;
        case 'aisle': return <MapPin className="w-5 h-5" />;
        default: return <Armchair className="w-5 h-5" />;
    }
  };

  const handleSeatClick = (seat) => {
    // Only allow selecting 'available' seats
    if (seat.status === 'available') {
      // Pass the entire seat object to the parent component
      onSeatSelect(seat);
    }
  };

  // Memoize stats calculation for performance
  const stats = useMemo(() => {
    const available = seats.filter(s => s.status === 'available').length;
    const booked = seats.filter(s => s.status === 'booked').length;
    const disabled = seats.filter(s => s.status === 'disabled').length;
    return { available, booked, disabled, total: seats.length };
  }, [seats]);

  if (!layout) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-gray-600">
          لا يوجد تصميم مقاعد متاح لهذه الحافلة.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-center">خريطة المقاعد</CardTitle>
        <div className="text-center text-sm text-gray-600">
          اختر المقعد المناسب للمسافر (إجمالي المقاعد: {stats.total})
        </div>
      </CardHeader>
      <CardContent>
        {/* Bus Front */}
        <div className="text-center mb-6">
          <div className="inline-block bg-gray-200 px-4 py-2 rounded-lg text-sm font-medium">
            مقدمة الحافلة
          </div>
        </div>

        {/* Seat Map Grid */}
        <div className="bg-gray-50 p-4 rounded-lg overflow-x-auto">
          <div 
            className="grid gap-2" 
            style={{ gridTemplateColumns: `repeat(${layout.cols || 4}, minmax(60px, 1fr))` }}
          >
            {/* Loop through all cells in the grid */}
            {Array.from({ length: (layout.rows || 0) * (layout.cols || 0) }).map((_, index) => {
              const row = Math.floor(index / layout.cols) + 1;
              const col = (index % layout.cols) + 1;
              const seat = seats.find(s => s.row === row && s.col === col);
              
              if (seat) {
                return (
                  <button
                    key={seat.id}
                    onClick={() => handleSeatClick(seat)}
                    className={`p-1 rounded border-2 flex flex-col items-center justify-center min-h-[60px] transition-all ${getSeatColor(seat)}`}
                    disabled={seat.status !== 'available'}
                    title={`مقعد ${seat.seatNumber} - ${seat.price > 0 ? seat.price : tripPrice} ريال - ${seat.status}`}
                  >
                    <Armchair className="w-5 h-5" />
                    <span className="text-xs font-bold mt-1">#{seat.seatNumber}</span>
                  </button>
                );
              }
              // Render an empty space if no seat exists at this grid position
              return <div key={`${row}-${col}`} className="min-h-[60px]"></div>;
            })}
          </div>
        </div>
        
        {/* Color Key */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium mb-3 text-center">مفتاح الألوان</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            <div className="flex items-center"><div className="w-4 h-4 bg-green-500 rounded ml-2"></div><span>عادي ({stats.available})</span></div>
            <div className="flex items-center"><div className="w-4 h-4 bg-red-500 rounded ml-2"></div><span>محجوز ({stats.booked})</span></div>
            <div className="flex items-center"><div className="w-4 h-4 bg-blue-600 rounded ml-2"></div><span>المختار</span></div>
            <div className="flex items-center"><div className="w-4 h-4 bg-purple-500 rounded ml-2"></div><span>VIP</span></div>
            <div className="flex items-center"><div className="w-4 h-4 bg-sky-500 rounded ml-2"></div><span>نافذة</span></div>
            <div className="flex items-center"><div className="w-4 h-4 bg-yellow-500 rounded ml-2"></div><span>ممر</span></div>
            <div className="flex items-center"><div className="w-4 h-4 bg-gray-400 rounded ml-2"></div><span>غير متاح ({stats.disabled})</span></div>
          </div>
        </div>

        {selectedSeat && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <span className="text-blue-800 font-medium">
               تم اختيار المقعد رقم: {selectedSeat.seatNumber} | السعر الأساسي: {selectedSeat.price > 0 ? selectedSeat.price : tripPrice} ريال
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SeatMap;