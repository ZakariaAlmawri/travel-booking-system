import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import DestinationManagementModal from './DestinationManagementModal';
import RouteManagementModal from './RouteManagementModal';

import { 
  MapPin, 
  Plus, 
  Edit, 
  Trash2, 
  Search,
  Clock,
  Navigation
} from 'lucide-react';

// --- بيانات وهمية احتياطية ---
const mockDestinations = [
  { id: 1, name: 'الرياض', code: 'RUH', region: 'المنطقة الوسطى', status: 'نشط' },
  { id: 2, name: 'جدة', code: 'JED', region: 'المنطقة الغربية', status: 'نشط' },
  { id: 3, name: 'الدمام', code: 'DMM', region: 'المنطقة الشرقية', status: 'نشط' },
  { id: 4, name: 'مكة المكرمة', code: 'MKK', region: 'المنطقة الغربية', status: 'نشط' },
  { id: 5, name: 'المدينة المنورة', code: 'MED', region: 'المنطقة الغربية', status: 'نشط' },
  { id: 6, name: 'أبها', code: 'AHB', region: 'المنطقة الجنوبية', status: 'نشط' },
  { id: 7, name: 'تبوك', code: 'TUU', region: 'المنطقة الشمالية', status: 'معطل' }
];

const mockRoutes = [
  { id: 1, name: 'الرياض - جدة', from: 'الرياض', to: 'جدة', distance: '950 كم', duration: '10 ساعات', stops: ['القصيم', 'المدينة المنورة'], status: 'نشط', price: 180 },
  { id: 2, name: 'الرياض - الدمام', from: 'الرياض', to: 'الدمام', distance: '395 كم', duration: '4 ساعات', stops: ['الخرج'], status: 'نشط', price: 120 },
  { id: 3, name: 'جدة - مكة', from: 'جدة', to: 'مكة المكرمة', distance: '79 كم', duration: '1.5 ساعة', stops: [], status: 'نشط', price: 60 },
  { id: 4, name: 'الدمام - الأحساء', from: 'الدمام', to: 'الأحساء', distance: '150 كم', duration: '2 ساعة', stops: ['الخبر'], status: 'نشط', price: 70 }
];


const DestinationsManagement = () => {
  const [activeTab, setActiveTab] = useState('destinations');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // UPDATED: حالة ديناميكية للبيانات
  const [destinations, setDestinations] = useState([]);
  const [routes, setRoutes] = useState([]);

  // NEW: جلب البيانات من الخادم عند تحميل المكون
  useEffect(() => {
    fetchDestinations();
    fetchRoutes();
  }, []);

  // NEW: دالة لجلب الوجهات
  const fetchDestinations = async () => {
    try {
      // Endpoint to fetch destinations - assumes backend route exists
      const response = await fetch('http://localhost:5000/api/destinations'); 
      if (response.ok) {
        const data = await response.json();
        setDestinations(data);
      } else {
        console.warn('Failed to fetch destinations from server, using mock data.');
        setDestinations(mockDestinations);
      }
    } catch (error) {
      console.error('Error fetching destinations:', error);
      setDestinations(mockDestinations);
    }
  };

  // NEW: دالة لجلب المسارات
  const fetchRoutes = async () => {
    try {
      // Endpoint to fetch routes - assumes backend route exists
      const response = await fetch('http://localhost:5000/api/routes'); 
      if (response.ok) {
        const data = await response.json();
        setRoutes(data);
      } else {
        console.warn('Failed to fetch routes from server, using mock data.');
        setRoutes(mockRoutes);
      }
    } catch (error) {
      console.error('Error fetching routes:', error);
      setRoutes(mockRoutes);
    }
  };

  // NEW: دوال الحذف والتعديل والإضافة (CRUD)
  const handleDeleteDestination = async (destinationId) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الوجهة؟')) {
      // For now, we only filter locally. To implement fully, add a DELETE request.
      setDestinations(prev => prev.filter(d => d.id !== destinationId));
      alert('تم حذف الوجهة محلياً.');
    }
  };
  
  const handleDeleteRoute = async (routeId) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المسار؟')) {
       // For now, we only filter locally. To implement fully, add a DELETE request.
      setRoutes(prev => prev.filter(r => r.id !== routeId));
      alert('تم حذف المسار محلياً.');
    }
  };

 const renderDestinations = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">إدارة الوجهات</h2>
          <p className="text-gray-600">إضافة وتعديل الوجهات والمدن</p>
        </div>
        {/* === بداية التعديل === */}
        {/* تم استدعاء النافذة المنبثقة هنا بدلاً من الزر القديم */}
        <DestinationManagementModal
          onAddDestination={(newDest) => setDestinations(prev => [...prev, newDest])}
          onUpdateDestination={(updatedDest) => setDestinations(prev => prev.map(d => d.id === updatedDest.id ? updatedDest : d))}
          editingDestination={editingItem}
          setEditingDestination={setEditingItem}
        />
        {/* === نهاية التعديل === */}
      </div>

      <div className="flex items-center space-x-4 space-x-reverse">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="البحث عن وجهة..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      <Card>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right py-3 px-4">اسم الوجهة</th>
                  <th className="text-right py-3 px-4">الرمز</th>
                  <th className="text-right py-3 px-4">المنطقة</th>
                  <th className="text-right py-3 px-4">الحالة</th>
                  <th className="text-right py-3 px-4">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {destinations
                  .filter(dest => dest.name.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map((destination) => (
                  <tr key={destination.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{destination.name}</td>
                    <td className="py-3 px-4">{destination.code}</td>
                    <td className="py-3 px-4">{destination.region}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        destination.status === 'نشط'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {destination.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2 space-x-reverse">
                         {/* === بداية التعديل === */}
                         {/* تم تغيير setEditingItem ليقوم بفتح النافذة المنبثقة */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingItem(destination)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                         {/* === نهاية التعديل === */}
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDeleteDestination(destination.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      
      {/* === بداية التعديل === */}
      {/* هذا الجزء لم نعد بحاجته لأنه تم استبداله بالنافذة المنبثقة */}
      {/* {(showAddForm && activeTab === 'destinations') && ( ... )} */}
      {/* === نهاية التعديل === */}

    </div>
  );
  const renderRoutes = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">إدارة المسارات</h2>
          <p className="text-gray-600">إضافة وتعديل المسارات ونقاط التوقف</p>
        </div>
        {/* === بداية التعديل === */}
        {/* تم استدعاء النافذة المنبثقة للمسارات هنا */}
        <RouteManagementModal
          onAddRoute={(newRoute) => setRoutes(prev => [...prev, newRoute])}
          onUpdateRoute={(updatedRoute) => setRoutes(prev => prev.map(r => r.id === updatedRoute.id ? updatedRoute : r))}
          editingRoute={editingItem}
          setEditingRoute={setEditingItem}
        />
        {/* === نهاية التعديل === */}
      </div>

      <div className="flex items-center space-x-4 space-x-reverse">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="البحث عن مسار..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {routes
          .filter(route => 
            (route.from && route.from.toLowerCase().includes(searchTerm.toLowerCase())) || 
            (route.to && route.to.toLowerCase().includes(searchTerm.toLowerCase()))
          )
          .map((route) => (
          <Card key={route.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{`${route.from} - ${route.to}`}</CardTitle>
                  <CardDescription>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      route.status === 'active' || route.status === 'نشط'
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {route.status}
                    </span>
                  </CardDescription>
                </div>
                <div className="text-2xl font-bold text-blue-600">
                  {route.price} ريال
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center space-x-2 space-x-reverse">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">من: {route.from}</span>
                </div>
                <div className="flex items-center space-x-2 space-x-reverse">
                  <Navigation className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">إلى: {route.to}</span>
                </div>
                <div className="flex items-center space-x-2 space-x-reverse">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">{route.duration} - {route.distance}</span>
                </div>
                
                {/* ===== بداية الكود الجديد ===== */}
                {/* التحقق من وجود نقاط توقف وعرضها */}
                {Array.isArray(route.stops) && route.stops.length > 0 && (
                  <div className="pt-2">
                    <span className="text-sm font-medium text-gray-800">نقاط التوقف:</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {route.stops.map((stop, index) => (
                        <span 
                          key={index}
                          className="px-2 py-1 bg-gray-100 text-gray-700 rounded-md text-xs"
                        >
                          {stop}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {/* ===== نهاية الكود الجديد ===== */}

                <div className="flex space-x-2 space-x-reverse pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingItem(route)}
                  >
                    <Edit className="w-4 h-4 ml-1" />
                    تعديل
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => handleDeleteRoute(route.id)}
                  >
                    <Trash2 className="w-4 h-4 ml-1" />
                    حذف
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* === بداية التعديل === */}
      {/* لم نعد بحاجة لهذا الجزء لأنه تم استبداله بالنافذة المنبثقة */}
      {/* {(showAddForm && activeTab === 'routes') && ( ... )} */}
      {/* === نهاية التعديل === */}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8 space-x-reverse">
          <button
            onClick={() => setActiveTab('destinations')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'destinations'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            الوجهات
          </button>
          <button
            onClick={() => setActiveTab('routes')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'routes'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            المسارات
          </button>
        </nav>
      </div>

      {activeTab === 'destinations' ? renderDestinations() : renderRoutes()}
    </div>
  );
};

export default DestinationsManagement;