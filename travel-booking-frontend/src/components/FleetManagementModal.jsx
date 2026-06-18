import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Bus, Save, X, LayoutGrid, PlusCircle } from 'lucide-react';
import SeatMapDesigner from './SeatMapDesigner';
import AddTypeModal from './AddTypeModal'; 

const FleetManagementModal = ({ onAddFleet, onUpdateFleet, editingFleet, setEditingFleet, onSaveSeatMap }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    vehicleType: '',
    type: '',
    capacity: '',
    driver: '',
    licensePlate: '',
    lastMaintenance: '',
    status: 'active'
  });
  
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [busTypes, setBusTypes] = useState([]);

  // --- تعديل: تحسين معالجة الأخطاء عند جلب البيانات ---
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          const vehicleRes = await fetch('http://localhost:5000/api/vehicle-types');
          if (!vehicleRes.ok) throw new Error('Failed to fetch vehicle types');
          setVehicleTypes(await vehicleRes.json());

          const busRes = await fetch('http://localhost:5000/api/bus-types');
          if (!busRes.ok) throw new Error('Failed to fetch bus types');
          setBusTypes(await busRes.json());

        } catch (error) {
          console.error("Failed to fetch types:", error);
          alert("خطأ في جلب البيانات من الخادم. تأكد أن الخادم يعمل.");
        }
      };
      fetchData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (editingFleet) {
      setFormData({
        name: editingFleet.name || '',
        vehicleType: editingFleet.vehicleType || '',
        type: editingFleet.type || '',
        capacity: editingFleet.capacity || '',
        driver: editingFleet.driver || '',
        licensePlate: editingFleet.licensePlate || '',
        lastMaintenance: editingFleet.lastMaintenance || '',
        status: editingFleet.status || 'active'
      });
      setIsOpen(true);
    }
  }, [editingFleet]);

  // --- استبدل الدالة الفارغة بهذه النسخة الكاملة ---
  const handleSaveNewType = (apiEndpoint, setter) => async (name) => {
    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: name }),
      });

      if (!response.ok) {
        // إذا فشل الطلب، حاول قراءة رسالة الخطأ من الخادم
        const errorData = await response.json();
        throw new Error(errorData.error || 'فشل حفظ النوع الجديد');
      }

      const newType = await response.json();

      // تحديث الحالة لإضافة النوع الجديد إلى القائمة
      // نستخدم دالة تحديث لضمان أننا نعمل على أحدث نسخة من الحالة
      setter(prevTypes => [...prevTypes, newType]);
      
      alert(`تمت إضافة "${name}" بنجاح!`);

    } catch (error) {
      console.error('Error saving new type:', error);
      alert(`خطأ: ${error.message}`);
    }
  };

  // --- تعديل رئيسي: إصلاح منطق معالجة الأخطاء بالكامل في دالة الحفظ ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const url = editingFleet 
      ? `http://localhost:5000/api/fleet/${editingFleet.id}` 
      : 'http://localhost:5000/api/fleet';
      
    const method = editingFleet ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const result = await response.json();
        if (editingFleet) {
          onUpdateFleet(result);
          alert('تم تحديث الحافلة بنجاح!');
        } else {
          onAddFleet(result);
          alert('تم إضافة الحافلة بنجاح!');
        }
        handleClose();
      } else {
        // إذا استجاب الخادم ولكن برمز خطأ (مثل 400 أو 500)
        const errorData = await response.json(); // حاول قراءة رسالة الخطأ من الخادم
        console.error('Server error:', errorData);
        alert(`فشل الحفظ: ${errorData.error || 'بيانات غير صالحة'}`);
      }
    } catch (error) {
      // هذا القسم لا يعمل إلا إذا انقطع الاتصال بالخادم تمامًا
      console.error('Network or other error:', error);
      alert('خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingFleet(null);
    setFormData({
      name: '', vehicleType: '', type: '', capacity: '', driver: '',
      licensePlate: '', lastMaintenance: '', status: 'active'
    });
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) handleClose();
      else setIsOpen(true);
    }}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
          <Bus className="h-4 w-4 ml-2" />
          إضافة حافلة جديدة
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editingFleet ? 'تعديل الحافلة' : 'إضافة حافلة جديدة'}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ... باقي الواجهة لم تتغير ... */}
           <div>
            <Label htmlFor="name">اسم الحافلة</Label>
            <Input id="name" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} placeholder="أدخل اسم الحافلة" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="vehicleType">وسيلة النقل</Label>
              <div className="flex items-center gap-2">
                <Select value={formData.vehicleType} onValueChange={(value) => handleInputChange('vehicleType', value)}>
                  <SelectTrigger><SelectValue placeholder="اختر وسيلة النقل" /></SelectTrigger>
                  <SelectContent>
                    {vehicleTypes.map(type => (
                      <SelectItem key={type.id} value={type.name}>{type.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <AddTypeModal
                  title="إضافة وسيلة نقل"
                  label="اسم الوسيلة"
                  onSave={handleSaveNewType('http://localhost:5000/api/vehicle-types', setVehicleTypes)}
                  triggerButton={
                    <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0">
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  }
                />
              </div>
            </div>
            <div>
              <Label htmlFor="type">نوع الحافلة</Label>
              <div className="flex items-center gap-2">
                <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                  <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                  <SelectContent>
                    {busTypes.map(type => (
                      <SelectItem key={type.id} value={type.name}>{type.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                 <AddTypeModal
                  title="إضافة نوع حافلة"
                  label="اسم النوع"
                  onSave={handleSaveNewType('http://localhost:5000/api/bus-types', setBusTypes)}
                  triggerButton={
                    <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0">
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  }
                />
              </div>
            </div>
          </div>
          <div>
            <Label htmlFor="capacity">السعة (عدد المقاعد)</Label>
            <Input id="capacity" type="number" min="1" max="100" value={formData.capacity} onChange={(e) => handleInputChange('capacity', e.target.value)} placeholder="أدخل عدد المقاعد" required />
          </div>
          <div>
            <Label htmlFor="driver">السائق</Label>
            <Input id="driver" value={formData.driver} onChange={(e) => handleInputChange('driver', e.target.value)} placeholder="أدخل اسم السائق" required />
          </div>
          <div>
            <Label htmlFor="licensePlate">لوحة الترخيص</Label>
            <Input id="licensePlate" value={formData.licensePlate} onChange={(e) => handleInputChange('licensePlate', e.target.value)} placeholder="أدخل رقم لوحة الترخيص" required />
          </div>
          <div>
            <Label htmlFor="lastMaintenance">آخر صيانة</Label>
            <Input id="lastMaintenance" type="date" value={formData.lastMaintenance} onChange={(e) => handleInputChange('lastMaintenance', e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="status">الحالة</Label>
            <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
              <SelectTrigger><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">نشطة</SelectItem>
                <SelectItem value="maintenance">صيانة</SelectItem>
                <SelectItem value="inactive">غير نشطة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="sm:justify-between items-center pt-2">
            <div>
              {editingFleet && (
                <SeatMapDesigner 
                  bus={editingFleet}
                  onSaveSeatMap={onSaveSeatMap}
                  triggerButton={
                    <Button type="button" variant="secondary">
                      <LayoutGrid className="h-4 w-4 ml-2" />
                      تصميم المقاعد
                    </Button>
                  }
                />
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={handleClose}><X className="h-4 w-4 ml-2" />إلغاء</Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700"><Save className="h-4 w-4 ml-2" />{editingFleet ? 'تحديث' : 'حفظ'}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FleetManagementModal;