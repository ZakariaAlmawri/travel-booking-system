import { useState, useEffect, useRef } from 'react';

// محاكاة WebSocket للتحديثات الفورية
export const useWebSocket = (url) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    // محاكاة الاتصال
    setIsConnected(true);
    
    // محاكاة استقبال رسائل دورية
    intervalRef.current = setInterval(() => {
      const mockMessages = [
        { type: 'booking_update', data: { ticketNumber: 'TK-2024-001234', status: 'confirmed' } },
        { type: 'seat_update', data: { tripId: 1, seatNumber: 'A15', status: 'booked' } },
        { type: 'trip_update', data: { tripId: 2, availableSeats: 7 } },
        { type: 'payment_update', data: { ticketNumber: 'TK-2024-001235', status: 'paid' } }
      ];
      
      const randomMessage = mockMessages[Math.floor(Math.random() * mockMessages.length)];
      setLastMessage({
        ...randomMessage,
        timestamp: new Date().toISOString()
      });
    }, 5000); // كل 5 ثوان

    return () => {
      setIsConnected(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [url]);

  const sendMessage = (message) => {
    // محاكاة إرسال رسالة
    console.log('Sending message:', message);
  };

  return {
    isConnected,
    lastMessage,
    sendMessage
  };
};

