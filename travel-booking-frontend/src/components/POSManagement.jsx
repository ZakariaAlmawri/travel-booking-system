import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Store, Plus, Edit, Trash2, Search, MapPin, Phone, User, Building, Clock, ArrowRight, List, Loader2, DollarSign, Ticket } from 'lucide-react';
import POSManagementModal from './POSManagementModal';

// --- مكون جديد مخصص لعرض تفاصيل نقطة بيع واحدة ---
const POSDetailsView = ({ pos, onBack }) => {
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDetails = async () => {
            setIsLoading(true);
            try {
                const response = await fetch(`/api/pos/${pos.id}/details`);
                if (response.ok) {
                    setDetails(await response.json());
                } else {
                    throw new Error("Failed to load POS details.");
                }
            } catch (error) {
                console.error("Error fetching POS details:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetails();
    }, [pos.id]);

    if (isLoading) {
        return <div className="flex justify-center items-center h-96"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;
    }

    if (!details) {
        return <div className="text-center text-red-600">فشل في تحميل تفاصيل نقطة البيع.</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-gray-900">{details.name}</h2>
                    <p className="text-gray-600">نظرة تفصيلية على أداء وحجوزات نقطة البيع</p>
                </div>
                <Button variant="outline" onClick={onBack}><List className="w-4 h-4 ml-2" /> العودة إلى القائمة</Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">إجمالي الإيرادات</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{details.totalRevenue.toLocaleString()} ريال</div>
                        <p className="text-xs text-muted-foreground">من الحجوزات المؤكدة</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">إجمالي الحجوزات</CardTitle>
                        <Ticket className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{details.bookingsCount}</div>
                         <p className="text-xs text-muted-foreground">حجز تم إنشاؤه من هذه النقطة</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader><CardTitle>قائمة أحدث الحجوزات</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b">
                                <th className="text-right p-3">رقم التذكرة</th>
                                <th className="text-right p-3">المسافر</th>
                                <th className="text-right p-3">المبلغ</th>
                                <th className="text-right p-3">تاريخ الحجز</th>
                                <th className="text-right p-3">الموظف</th>
                            </tr>
                        </thead>
                        <tbody>
                            {details.bookings.length > 0 ? details.bookings.slice(0, 15).map(b => (
                                <tr key={b.id} className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-medium">{b.ticketNumber}</td>
                                    <td className="p-3">{b.passengerName}</td>
                                    <td className="p-3">{b.price.toLocaleString()} ريال</td>
                                    <td className="p-3">{b.bookingDate}</td>
                                    <td className="p-3">{b.createdBy?.name || 'غير معروف'}</td>
                                </tr>
                            )) : (
                                <tr><td colSpan="5" className="text-center py-6 text-gray-500">لا توجد حجوزات لعرضها.</td></tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
        </div>
    );
};


// --- المكون الرئيسي لإدارة نقاط البيع ---
const POSManagement = () => {
  const [posPoints, setPosPoints] = useState([]);
  const [editingPOS, setEditingPOS] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPOS, setSelectedPOS] = useState(null); // <-- حالة جديدة لتتبع العرض

  useEffect(() => {
    fetchPOSPoints();
  }, []);

  const fetchPOSPoints = async () => {
    try {
      // --- تأكد من أن المسار صحيح (قد يكون /pos أو /points-of-sale) ---
      const response = await fetch('http://localhost:5000/api/pos');
      if (response.ok) {
        setPosPoints(await response.json());
      }
    } catch (error) {
      console.error("Failed to fetch POS points:", error);
    }
  };

  const handleSave = async (posData) => {
    const isEditing = !!posData.id;
    const url = isEditing ? `http://localhost:5000/api/pos/${posData.id}` : 'http://localhost:5000/api/pos/';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(posData),
      });

      if (response.ok) {
        alert(`تم ${isEditing ? 'تحديث' : 'حفظ'} نقطة البيع بنجاح!`);
        setIsModalOpen(false);
        setEditingPOS(null);
        fetchPOSPoints();
      } else {
        alert('فشل حفظ نقطة البيع.');
      }
    } catch (error) {
      console.error("Error saving POS point:", error);
    }
  };
  
  const handleDelete = async (posId) => {
    if (window.confirm('هل أنت متأكد من حذف نقطة البيع هذه؟')) {
        try {
            const response = await fetch(`/api/pos/${posId}`, { method: 'DELETE' });
            if (response.ok) {
                alert('تم حذف نقطة البيع بنجاح!');
                fetchPOSPoints();
            } else {
                alert('فشل حذف نقطة البيع.');
            }
        } catch(error) {
            console.error("Error deleting POS point:", error);
        }
    }
  }

  const openAddModal = () => {
    setEditingPOS(null);
    setIsModalOpen(true);
  };
  
  const openEditModal = (pos) => {
    setEditingPOS(pos);
    setIsModalOpen(true);
  };

  const filteredPOS = posPoints.filter(pos => 
    (pos.name && pos.name.toLowerCase().includes(searchTerm.toLowerCase())) || 
    (pos.code && pos.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (pos.manager && pos.manager.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const activePOSCount = posPoints.filter(pos => pos.status === 'نشط').length;

  const mostCommonRegion = React.useMemo(() => {
    if (posPoints.length === 0) return null;

    const regionCounts = posPoints.reduce((acc, pos) => {
      if (pos.region) {
        acc[pos.region] = (acc[pos.region] || 0) + 1;
      }
      return acc;
    }, {});

    // ابحث عن المنطقة ذات العدد الأكبر
    return Object.keys(regionCounts).reduce((a, b) => regionCounts[a] > regionCounts[b] ? a : b, null);
  }, [posPoints]);

  // --- التحويل بين العرضين ---
  if (selectedPOS) {
    return <POSDetailsView pos={selectedPOS} onBack={() => setSelectedPOS(null)} />;
  }

  return (
    <div className="space-y-6">
        <POSManagementModal 
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSave={handleSave}
            editingPOS={editingPOS}
        />

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">إدارة نقاط البيع</h2>
          <p className="text-gray-600">إضافة وتعديل نقاط البيع ومراقبة أدائها</p>
        </div>
        <Button onClick={openAddModal} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="w-4 h-4 ml-2" />
          إضافة نقطة بيع
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">إجمالي نقاط البيع</CardTitle>
                  <Store className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{posPoints.length}</div>
                  <p className="text-xs text-muted-foreground">{activePOSCount} نقطة نشطة</p>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">المنطقة الأكثر انتشاراً</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold">{mostCommonRegion || 'لا توجد بيانات'}</div>
                  <p className="text-xs text-muted-foreground">
                    {mostCommonRegion ? 'بناءً على البيانات الفعلية' : 'أضف مناطق لنقاط البيع'}
                  </p>
              </CardContent>
          </Card>
           {/* --- نهاية التعديل --- */}
      </div>
      <div className="relative">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input placeholder="البحث بالاسم، الرمز، أو المدير..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pr-10" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPOS.map(pos => (
             <Card key={pos.id} className="flex flex-col justify-between hover:shadow-lg transition-shadow">
                <div>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-lg">{pos.name}</CardTitle>
                            <CardDescription className="flex items-center space-x-2 space-x-reverse mt-1">
                            <span className="text-sm font-medium">{pos.code}</span>
                            <span className={`px-2 py-1 rounded-full text-xs ${pos.status === 'نشط' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {pos.status}
                            </span>
                            </CardDescription>
                        </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            <div className="flex items-center space-x-2 space-x-reverse"><MapPin className="w-4 h-4 text-gray-500" /><span className="text-sm">{pos.address}</span></div>
                            <div className="flex items-center space-x-2 space-x-reverse"><User className="w-4 h-4 text-gray-500" /><span className="text-sm">المدير: {pos.manager}</span></div>
                            <div className="flex items-center space-x-2 space-x-reverse"><Clock className="w-4 h-4 text-gray-500" /><span className="text-sm">{pos.openingHours}</span></div>
                        </div>
                    </CardContent>
                </div>
                <div className="p-4 flex space-x-2 space-x-reverse mt-2">
                    {/* --- زر جديد لعرض التفاصيل --- */}
                    <Button size="sm" onClick={() => setSelectedPOS(pos)} className="flex-1 bg-gray-800 hover:bg-gray-900">
                        <ArrowRight className="w-4 h-4 ml-1" /> عرض التفاصيل
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditModal(pos)}><Edit className="w-4 h-4" /></Button>
                    <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(pos.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
            </Card>
        ))}
      </div>
    </div>
  );
};

export default POSManagement;