// src/data/mockData.js

// بيانات وهمية للمستخدمين
export const mockUsers = [
  { id: 1, name: 'علي حسن', username: 'ali.hassan', email: 'ali@example.com', role: 'supervisor', status: 'active' },
  { id: 2, name: 'فاطمة عبدالله', username: 'fatima.a', email: 'fatima@example.com', role: 'accountant', status: 'active' },
  { id: 3, name: 'خالد محمد', username: 'khalid.m', email: 'khalid@example.com', role: 'pos', status: 'inactive' },
  { id: 4, name: 'نورة سالم', username: 'noura.salem', email: 'noura@example.com', role: 'pos', status: 'active' },
];

// بيانات وهمية للأسطول
export const mockFleet = [
  { id: 1, name: 'حافلة الرياض 01', type: 'VIP', capacity: 40, driver: 'أحمد علي', status: 'active' },
  { id: 2, name: 'حافلة جدة 02', type: 'عادية', capacity: 50, driver: 'محمد عبدالله', status: 'maintenance' },
  { id: 3, name: 'حافلة الدمام 03', type: 'اقتصادية', capacity: 45, driver: 'سالم فهد', status: 'active' },
];

// بيانات وهمية للمسارات
export const mockRoutes = [
  { id: 1, from: 'الرياض', to: 'جدة', distance: '950 كم', duration: '10 ساعات', price: 250, status: 'active' },
  { id: 2, from: 'الدمام', to: 'الرياض', distance: '400 كم', duration: '4 ساعات', price: 150, status: 'active' },
  { id: 3, from: 'مكة', to: 'المدينة', distance: '450 كم', duration: '5 ساعات', price: 200, status: 'inactive' },
];

// بيانات وهمية لإحصائيات لوحة التحكم
export const mockDashboardStats = {
  totalUsers: 15,
  activeFleet: 12,
  totalBookings: 1250,
  totalRevenue: 350000,
};