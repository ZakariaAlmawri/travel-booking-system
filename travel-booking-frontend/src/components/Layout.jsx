import React, { useState, useMemo } from 'react';
import { Button } from './ui/button';
import {
  Bus,
  Users,
  Settings,
  BarChart3,
  Calendar,
  CreditCard,
  LogOut,
  Menu,
  X,
  Home,
  Building2,
  Search,
  DollarSign,
  Ticket,
  ChevronDown,
  ChevronUp,
  Route, // Added for consistency if needed
} from 'lucide-react';

const Layout = ({ user, onLogout, children, activeSection, onSectionChange }) => {
  // دالة لتحديد القائمة التي يجب أن تكون مفتوحة عند تحميل الصفحة
  const findOpenMenu = (groups) => {
    const activeGroup = groups.find(g => g.items.some(item => item.id === activeSection));
    return activeGroup ? activeGroup.title : null;
  };

  // تعريف بنية القائمة الكاملة للمدير العام
  const getSuperAdminMenuItems = () => [
    {
      title: null, // للرئيسية التي لا تنتمي لأي مجموعة
      items: [{ id: 'dashboard', label: 'الرئيسية', icon: Home, roles: ['super_admin', 'supervisor', 'accountant', 'pos_agent'] }]
    },
    {
      title: 'إدارة النظام',
      key: 'system-management',
      items: [
        { id: 'users', label: 'إدارة المستخدمين', icon: Users, roles: ['super_admin'] },
        { id: 'fleet', label: 'إدارة الأسطول', icon: Bus, roles: ['super_admin'] },
        { id: 'destinations', label: 'إدارة الوجهات', icon: Building2, roles: ['super_admin'] },
        { id: 'pos', label: 'نقاط البيع', icon: Building2, roles: ['super_admin'] }
      ]
    },
    {
      title: 'العمليات التشغيلية',
      key: 'operations',
      items: [
        { id: 'trip-scheduling', label: 'جدولة الرحلات', icon: Calendar, roles: ['super_admin', 'supervisor'] },
        { id: 'booking-management', label: 'إدارة الحجوزات', icon: CreditCard, roles: ['super_admin', 'supervisor'] }
      ]
    },
    {
      title: 'نقطة البيع',
      key: 'pos-operations',
      items: [
        { id: 'ticket-booking', label: 'حجز تذكرة', icon: Ticket, roles: ['super_admin', 'pos_agent'] },
        { id: 'search-bookings', label: 'البحث عن الحجوزات', icon: Search, roles: ['super_admin', 'pos_agent'] },
        { id: 'booking-management', label: 'إدارة الحجوزات', icon: CreditCard, roles: ['super_admin', 'pos_agent'] }
      ]
    },
    {
      title: 'التقارير والإعدادات',
      key: 'reports-settings',
      items: [
        { id: 'financial-reports', label: 'التقارير المالية', icon: DollarSign, roles: ['super_admin', 'accountant'] },
        { id: 'reports', label: 'التقارير الشاملة', icon: BarChart3, roles: ['super_admin', 'supervisor'] },
        { id: 'settings', label: 'الإعدادات', icon: Settings, roles: ['super_admin'] }
      ]
    }
  ];

  // فلترة القائمة بناءً على دور المستخدم الحالي
  const userMenuItems = useMemo(() => {
    const allItems = getSuperAdminMenuItems();
    if (user.role === 'super_admin') {
      return allItems;
    }

    const filteredGroups = allItems
      .map(group => {
        const filteredItems = group.items.filter(item => item.roles.includes(user.role));
        return { ...group, items: filteredItems };
      })
      .filter(group => group.items.length > 0);

    // للمستخدمين غير المدير، يتم دمج كل العناصر في قائمة واحدة بدون مجموعات قابلة للطي
    const flatItems = filteredGroups.flatMap(group => group.items);
    return [{ title: null, items: flatItems }];

  }, [user.role]);

  const [openMenu, setOpenMenu] = useState(() => findOpenMenu(userMenuItems));
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleMenuToggle = (title) => {
    setOpenMenu(openMenu === title ? null : title);
  };
  
  const getRoleLabel = () => {
    switch (user.role) {
      case 'super_admin': return 'المدير العام';
      case 'supervisor': return 'المشرف';
      case 'accountant': return 'المحاسب';
      case 'pos_agent': return 'موظف نقطة البيع';
      default: return 'مستخدم';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex" dir="rtl">
      {/* Sidebar */}
      <div className={`fixed inset-y-0 right-0 z-50 w-64 bg-white shadow-lg transform ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'} transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 flex flex-col`}>
        <div className="flex items-center justify-between h-16 px-6 border-b flex-shrink-0">
          <div className="flex items-center space-x-2 space-x-reverse">
            <Bus className="w-8 h-8 text-blue-600" />
            <span className="text-lg font-bold text-gray-900">بوابة السفر</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 border-b flex-shrink-0">
          <div className="text-sm text-gray-500">مرحباً</div>
          <div className="font-semibold text-gray-900">{user.name}</div>
          <div className="text-sm text-blue-600">{getRoleLabel()}</div>
        </div>

        <nav className="flex-1 mt-4 px-2 overflow-y-auto">
          {userMenuItems.map((group, groupIndex) => (
            <div key={group.key || groupIndex}>
              {group.title ? (
                // رأس القائمة القابل للطي
                <>
                  <div
                    onClick={() => handleMenuToggle(group.title)}
                    className="flex items-center justify-between px-4 py-3 text-sm font-semibold text-gray-600 uppercase tracking-wider rounded-lg hover:bg-gray-100 cursor-pointer"
                  >
                    <span>{group.title}</span>
                    {openMenu === group.title ? <ChevronUp className="w-5 h-5"/> : <ChevronDown className="w-5 h-5"/>}
                  </div>
                  {openMenu === group.title && (
                    <div className="mr-2 border-r-2 border-gray-200">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              onSectionChange(item.id);
                              setSidebarOpen(false);
                            }}
                            className={`w-full flex items-center pr-4 py-3 text-right transition-colors text-sm rounded-lg my-1 ${
                              isActive ? 'bg-blue-50 text-blue-600 font-bold' : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <Icon className="w-5 h-5 ml-3" />
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                // عناصر بدون مجموعة (مثل الرئيسية)
                group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSectionChange(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center px-4 py-3 text-right transition-colors rounded-lg ${
                        isActive ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Icon className="w-5 h-5 ml-3" />
                      {item.label}
                    </button>
                  );
                })
              )}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t mt-auto flex-shrink-0">
          <Button
            variant="outline"
            className="w-full"
            onClick={onLogout}
          >
            <LogOut className="w-4 h-4 ml-2" />
            تسجيل الخروج
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b h-16 flex items-center justify-between px-6 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>
          
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="text-sm text-gray-500">
              {new Date().toLocaleDateString('ar-SA', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;