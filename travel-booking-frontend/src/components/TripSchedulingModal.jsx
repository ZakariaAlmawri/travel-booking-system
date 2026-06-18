import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Save, X } from 'lucide-react';

const TripSchedulingModal = ({ isOpen, onClose, onSave, editingTrip, routes, fleet, drivers }) => {
  // دالة لتهيئة الحالة الأولية للنموذج لتجنب التكرار
  const getInitialFormData = () => ({
    tripNumber: '',
    date: '',
    route: '',
    from: '',
    to: '',
    departureTime: '',
    arrivalTime: '',
    bus: '',
    driver: '',
    price: '',
    stops: [],
    status: 'مجدولة',
    routeId: null,
    capacity: ''
  });

  const [formData, setFormData] = useState(getInitialFormData());

  useEffect(() => {
    if (isOpen) {
      if (editingTrip) {
        // البحث عن معرّف المسار بناءً على بيانات الرحلة عند التعديل
        const routeId = routes.find(r => r.from === editingTrip.from && r.to === editingTrip.to)?.id;
        setFormData({ ...editingTrip, routeId });
      } else {
        // إعادة تعيين النموذج بالكامل عند فتح نافذة جديدة
        setFormData(getInitialFormData());
      }
    }
  }, [editingTrip, isOpen, routes]);

  if (!isOpen) return null;

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleRouteChange = (routeId) => {
    const selectedRoute = routes.find(r => r.id === parseInt(routeId));
    if (selectedRoute) {
      setFormData(prev => ({
        ...prev,
        routeId: selectedRoute.id,
        route: `${selectedRoute.from} - ${selectedRoute.to}`,
        from: selectedRoute.from,
        to: selectedRoute.to,
        stops: selectedRoute.stops || [], // ضمان أن تكون مصفوفة
        price: selectedRoute.price
      }));
    }
  };

  // ## بداية التعديل: تحديث دالة اختيار الحافلة
  // الآن عند اختيار حافلة، يتم تحديث السائق والسعة تلقائيًا
  const handleBusChange = (busName) => {
    const selectedBus = fleet.find(b => b.name === busName);
    if (selectedBus) {
      setFormData(prev => ({
        ...prev,
        bus: busName,
        capacity: selectedBus.capacity,
        driver: selectedBus.driver // <-- هنا يتم تحديد السائق تلقائيًا
      }));
    }
  };
  // ## نهاية التعديل

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{editingTrip ? 'تعديل الرحلة' : 'جدولة رحلة جديدة'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>رقم الرحلة</Label>
              <Input value={formData.tripNumber || ''} onChange={(e) => handleInputChange('tripNumber', e.target.value)} required />
            </div>
            <div>
              <Label>تاريخ الرحلة</Label>
              <Input type="date" value={formData.date || ''} onChange={(e) => handleInputChange('date', e.target.value)} required />
            </div>
            
            {/* ## بداية التعديل: جعل حقل المسار يمتد على عرض النافذة */}
            <div className="col-span-2">
              <Label>المسار</Label>
              <Select value={formData.routeId ? String(formData.routeId) : ''} onValueChange={handleRouteChange}>
                <SelectTrigger><SelectValue placeholder="اختر المسار" /></SelectTrigger>
                <SelectContent>
                  {routes.map(route => <SelectItem key={route.id} value={String(route.id)}>{`${route.from} - ${route.to}`}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {/* ## نهاية التعديل */}
            
            <div>
              <Label>وقت المغادرة</Label>
              <Input type="time" value={formData.departureTime || ''} onChange={(e) => handleInputChange('departureTime', e.target.value)} required />
            </div>
            <div>
              <Label>وقت الوصول</Label>
              <Input type="time" value={formData.arrivalTime || ''} onChange={(e) => handleInputChange('arrivalTime', e.target.value)} required />
            </div>
            <div>
              <Label>الحافلة</Label>
              <Select value={formData.bus || ''} onValueChange={handleBusChange}>
                <SelectTrigger><SelectValue placeholder="اختر الحافلة" /></SelectTrigger>
                <SelectContent>
                  {fleet.filter(b => b.status === 'active').map(bus => <SelectItem key={bus.id} value={bus.name}>{bus.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>السائق</Label>
              {/* ## تعديل: جعل حقل السائق للقراءة فقط لتجنب التعديل اليدوي */}
              <Input 
                value={formData.driver || ''} 
                readOnly 
                placeholder="يتم تحديده تلقائياً" 
                className="bg-gray-100"
              />
            </div>
            <div>
              <Label>السعر (ريال)</Label>
              <Input type="number" value={formData.price || ''} onChange={(e) => handleInputChange('price', e.target.value)} required />
            </div>
            <div>
              <Label>الحالة</Label>
              <Select value={formData.status || 'مجدولة'} onValueChange={(value) => handleInputChange('status', value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="مجدولة">مجدولة</SelectItem>
                  <SelectItem value="في الطريق">في الطريق</SelectItem>
                  <SelectItem value="مكتملة">مكتملة</SelectItem>
                  <SelectItem value="ملغية">ملغية</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}><X className="h-4 w-4 ml-2" />إلغاء</Button>
            <Button type="submit" className="bg-green-600 hover:bg-green-700"><Save className="h-4 w-4 ml-2" />{editingTrip ? 'حفظ التعديلات' : 'جدولة'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TripSchedulingModal;