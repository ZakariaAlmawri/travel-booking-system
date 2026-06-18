import React from 'react';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

// بيانات وهمية للرسوم البيانية
const salesData = [
  { month: 'يناير', sales: 45000, bookings: 320 },
  { month: 'فبراير', sales: 52000, bookings: 380 },
  { month: 'مارس', sales: 48000, bookings: 350 },
  { month: 'أبريل', sales: 61000, bookings: 420 },
  { month: 'مايو', sales: 55000, bookings: 390 },
  { month: 'يونيو', sales: 67000, bookings: 480 }
];

const routeData = [
  { route: 'الرياض - جدة', bookings: 450, revenue: 81000 },
  { route: 'الرياض - الدمام', bookings: 320, revenue: 38400 },
  { route: 'جدة - مكة', bookings: 280, revenue: 16800 },
  { route: 'الدمام - الأحساء', bookings: 150, revenue: 12000 },
  { route: 'الرياض - القصيم', bookings: 200, revenue: 24000 }
];

const occupancyData = [
  { name: 'مشغول', value: 75, color: '#10B981' },
  { name: 'متاح', value: 25, color: '#E5E7EB' }
];

const dailyBookingsData = [
  { day: 'السبت', bookings: 45 },
  { day: 'الأحد', bookings: 52 },
  { day: 'الاثنين', bookings: 38 },
  { day: 'الثلاثاء', bookings: 61 },
  { day: 'الأربعاء', bookings: 49 },
  { day: 'الخميس', bookings: 55 },
  { day: 'الجمعة', bookings: 67 }
];

// مكون الرسم البياني الخطي للمبيعات
export const SalesChart = () => (
  <ResponsiveContainer width="100%" height={300}>
    <LineChart data={salesData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis 
        dataKey="month" 
        style={{ fontFamily: 'Noto Sans Arabic', fontSize: '12px' }}
      />
      <YAxis style={{ fontFamily: 'Noto Sans Arabic', fontSize: '12px' }} />
      <Tooltip 
        contentStyle={{ 
          fontFamily: 'Noto Sans Arabic',
          backgroundColor: '#fff',
          border: '1px solid #ccc',
          borderRadius: '8px'
        }}
        labelFormatter={(value) => `الشهر: ${value}`}
        formatter={(value, name) => [
          `${value.toLocaleString()} ${name === 'sales' ? 'ريال' : 'حجز'}`,
          name === 'sales' ? 'المبيعات' : 'الحجوزات'
        ]}
      />
      <Legend 
        wrapperStyle={{ fontFamily: 'Noto Sans Arabic' }}
        formatter={(value) => value === 'sales' ? 'المبيعات (ريال)' : 'الحجوزات'}
      />
      <Line 
        type="monotone" 
        dataKey="sales" 
        stroke="#3B82F6" 
        strokeWidth={3}
        dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
      />
      <Line 
        type="monotone" 
        dataKey="bookings" 
        stroke="#10B981" 
        strokeWidth={3}
        dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
      />
    </LineChart>
  </ResponsiveContainer>
);

// مكون الرسم البياني العمودي للمسارات
export const RouteChart = () => (
  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={routeData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis 
        dataKey="route" 
        style={{ fontFamily: 'Noto Sans Arabic', fontSize: '10px' }}
        angle={-45}
        textAnchor="end"
        height={80}
      />
      <YAxis style={{ fontFamily: 'Noto Sans Arabic', fontSize: '12px' }} />
      <Tooltip 
        contentStyle={{ 
          fontFamily: 'Noto Sans Arabic',
          backgroundColor: '#fff',
          border: '1px solid #ccc',
          borderRadius: '8px'
        }}
        labelFormatter={(value) => `المسار: ${value}`}
        formatter={(value, name) => [
          `${value.toLocaleString()} ${name === 'bookings' ? 'حجز' : 'ريال'}`,
          name === 'bookings' ? 'الحجوزات' : 'الإيرادات'
        ]}
      />
      <Legend 
        wrapperStyle={{ fontFamily: 'Noto Sans Arabic' }}
        formatter={(value) => value === 'bookings' ? 'الحجوزات' : 'الإيرادات (ريال)'}
      />
      <Bar dataKey="bookings" fill="#3B82F6" />
      <Bar dataKey="revenue" fill="#10B981" />
    </BarChart>
  </ResponsiveContainer>
);

// مكون الرسم البياني الدائري للإشغال
export const OccupancyChart = () => (
  <ResponsiveContainer width="100%" height={300}>
    <PieChart>
      <Pie
        data={occupancyData}
        cx="50%"
        cy="50%"
        innerRadius={60}
        outerRadius={100}
        paddingAngle={5}
        dataKey="value"
      >
        {occupancyData.map((entry, index) => (
          <Cell key={`cell-${index}`} fill={entry.color} />
        ))}
      </Pie>
      <Tooltip 
        contentStyle={{ 
          fontFamily: 'Noto Sans Arabic',
          backgroundColor: '#fff',
          border: '1px solid #ccc',
          borderRadius: '8px'
        }}
        formatter={(value) => [`${value}%`, 'النسبة']}
      />
      <Legend 
        wrapperStyle={{ fontFamily: 'Noto Sans Arabic' }}
        formatter={(value) => value}
      />
    </PieChart>
  </ResponsiveContainer>
);

// مكون الرسم البياني المساحي للحجوزات اليومية
export const DailyBookingsChart = () => (
  <ResponsiveContainer width="100%" height={300}>
    <AreaChart data={dailyBookingsData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis 
        dataKey="day" 
        style={{ fontFamily: 'Noto Sans Arabic', fontSize: '12px' }}
      />
      <YAxis style={{ fontFamily: 'Noto Sans Arabic', fontSize: '12px' }} />
      <Tooltip 
        contentStyle={{ 
          fontFamily: 'Noto Sans Arabic',
          backgroundColor: '#fff',
          border: '1px solid #ccc',
          borderRadius: '8px'
        }}
        labelFormatter={(value) => `اليوم: ${value}`}
        formatter={(value) => [`${value} حجز`, 'الحجوزات']}
      />
      <Area 
        type="monotone" 
        dataKey="bookings" 
        stroke="#8B5CF6" 
        fill="#8B5CF6" 
        fillOpacity={0.3}
      />
    </AreaChart>
  </ResponsiveContainer>
);

// مكون شامل للرسوم البيانية
const InteractiveCharts = () => {
  return {
    SalesChart,
    RouteChart,
    OccupancyChart,
    DailyBookingsChart
  };
};

export default InteractiveCharts;

