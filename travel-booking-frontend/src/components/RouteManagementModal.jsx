import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { MapPin, Save, X, PlusCircle } from 'lucide-react';
import DestinationManagementModal from './DestinationManagementModal';

const RouteManagementModal = ({ onAddRoute, onUpdateRoute, editingRoute, setEditingRoute }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    from: '', to: '', distance: '', duration: '', price: '', status: 'active', stops: []
  });

  const [allDestinations, setAllDestinations] = useState([]);
  const [isAddingDestination, setIsAddingDestination] = useState(false); //  <-- حالة التحكم بالنافذة الثانية

  useEffect(() => {
    if (isOpen) {
      const fetchDestinations = async () => {
        try {
          const response = await fetch('http://localhost:5000/api/destinations');
          if (response.ok) setAllDestinations(await response.json());
        } catch (error) {
          console.error("Failed to fetch destinations:", error);
        }
      };
      fetchDestinations();
    }
  }, [isOpen]);

  useEffect(() => {
    if (editingRoute) {
      setFormData({
        from: editingRoute.from || '',
        to: editingRoute.to || '',
        distance: editingRoute.distance || '',
        duration: editingRoute.duration || '',
        price: editingRoute.price || '',
        status: editingRoute.status || 'active',
        stops: editingRoute.stops || []
      });
      setIsOpen(true);
    }
  }, [editingRoute]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editingRoute ? `http://localhost:5000/api/routes/${editingRoute.id}` : 'http://localhost:5000/api/routes';
    const method = editingRoute ? 'PUT' : 'POST';
    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (response.ok) {
        const result = await response.json();
        if (editingRoute) {
          onUpdateRoute(result);
        } else {
          onAddRoute(result);
        }
        handleClose();
      } else {
        const err = await response.json();
        alert(`فشل الحفظ: ${err.error || 'خطأ غير معروف'}`);
      }
    } catch (error) {
      console.error('Error saving route:', error);
      alert('خطأ في الاتصال بالخادم.');
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingRoute(null);
    setFormData({ from: '', to: '', distance: '', duration: '', price: '', status: 'active', stops: [] });
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleStopChange = (stopName) => {
    setFormData(prev => {
      const newStops = prev.stops.includes(stopName) ? prev.stops.filter(s => s !== stopName) : [...prev.stops, stopName];
      return { ...prev, stops: newStops };
    });
  };

  const availableStops = allDestinations.filter(dest => dest.name !== formData.from && dest.name !== formData.to);

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); else setIsOpen(true); }}>
        <DialogTrigger asChild>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <MapPin className="h-4 w-4 ml-2" />
            إضافة مسار جديد
          </Button>
        </DialogTrigger>
        
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingRoute ? 'تعديل المسار' : 'إضافة مسار جديد'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4 pt-4">
            {/* Left Column */}
            <div className="col-span-1 space-y-4">
              <div>
                <Label htmlFor="from">من</Label>
                <Select value={formData.from} onValueChange={(value) => handleInputChange('from', value)}>
                  <SelectTrigger><SelectValue placeholder="اختر نقطة الانطلاق" /></SelectTrigger>
                  <SelectContent>{allDestinations.map(d => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="to">إلى</Label>
                <Select value={formData.to} onValueChange={(value) => handleInputChange('to', value)}>
                  <SelectTrigger><SelectValue placeholder="اختر نقطة الوصول" /></SelectTrigger>
                  <SelectContent>{allDestinations.map(d => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="distance">المسافة</Label>
                <Input id="distance" value={formData.distance} onChange={(e) => handleInputChange('distance', e.target.value)} placeholder="مثال: 450 كم" required />
              </div>
              <div>
                <Label htmlFor="duration">المدة</Label>
                <Input id="duration" value={formData.duration} onChange={(e) => handleInputChange('duration', e.target.value)} placeholder="مثال: 5 ساعات" required />
              </div>
              <div>
                <Label htmlFor="price">السعر (ريال)</Label>
                <Input id="price" type="number" value={formData.price} onChange={(e) => handleInputChange('price', e.target.value)} placeholder="أدخل السعر" required />
              </div>
            </div>

            {/* Right Column - Stops */}
            <div className="col-span-1">
              <Label>نقاط التوقف</Label>
              <div className="h-64 overflow-y-auto border rounded-md p-2 space-y-2 bg-gray-50">
                {availableStops.length > 0 ? (
                  availableStops.map(dest => (
                    <div key={dest.id} className="flex items-center space-x-2 space-x-reverse">
                      <Checkbox id={`stop-${dest.id}`} checked={formData.stops.includes(dest.name)} onCheckedChange={() => handleStopChange(dest.name)} />
                      <Label htmlFor={`stop-${dest.id}`} className="font-normal cursor-pointer">{dest.name}</Label>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">اختر نقطة انطلاق ووصول.</p>
                )}
              </div>
              {/* ===== بداية التعديل: هذا الزر يتحكم الآن بظهور النافذة الثانية ===== */}
              <Button type="button" variant="outline" size="sm" className="mt-2 w-full" onClick={() => setIsAddingDestination(true)}>
                <PlusCircle className="h-4 w-4 ml-2"/>
                إضافة وجهة جديدة
              </Button>
            </div>
            
            <DialogFooter className="col-span-2">
              <Button type="button" variant="outline" onClick={handleClose}><X className="h-4 w-4 ml-2" />إلغاء</Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700"><Save className="h-4 w-4 ml-2" />{editingRoute ? 'تحديث' : 'حفظ'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* ===== بداية التعديل: طريقة عرض النافذة الثانية الصحيحة ===== */}
      {/* يتم عرض هذه النافذة فقط عندما تكون حالتها `true` */}
      <DestinationManagementModal 
          isOpen={isAddingDestination}
          onOpenChange={setIsAddingDestination}
          hideTrigger={true} // لإخفاء زرها الافتراضي
          onAddDestination={(newDest) => {
              setAllDestinations(prev => [...prev, newDest]); // تحديث قائمة الوجهات
              setIsAddingDestination(false); // إغلاق النافذة بعد الإضافة بنجاح
          }}
          onUpdateDestination={() => {}} // لا نحتاج للتحديث هنا
          setEditingDestination={() => {}} // لا نحتاج للتعديل هنا
      />
    </>
  );
};

export default RouteManagementModal;