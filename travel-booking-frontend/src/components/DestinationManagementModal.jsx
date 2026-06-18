import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { MapPin, Save, X } from 'lucide-react';

// ## تعديلات: تمت إضافة props جديدة للتحكم بالنافذة من الخارج
// isOpen: لتحديد ما إذا كانت النافذة مفتوحة
// onOpenChange: للتعامل مع الإغلاق من خلال النقر على الخلفية أو زر الخروج
// hideTrigger: لإخفاء الزر الافتراضي "إضافة وجهة جديدة"
const DestinationManagementModal = ({
  onAddDestination,
  onUpdateDestination,
  editingDestination,
  setEditingDestination,
  isOpen: controlledIsOpen,
  onOpenChange: setControlledIsOpen,
  hideTrigger = false
}) => {
  // إذا لم يتم التحكم بالنافذة من الخارج، ستستخدم حالتها الداخلية
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  
  // تحديد الحالة التي سيتم استخدامها
  const isOpen = controlledIsOpen ?? internalIsOpen;
  const setIsOpen = setControlledIsOpen ?? setInternalIsOpen;

  const [formData, setFormData] = useState({
    name: '', code: '', description: ''
  });

  useEffect(() => {
    if (editingDestination) {
      setFormData({
        name: editingDestination.name || '',
        code: editingDestination.code || '',
        description: editingDestination.description || ''
      });
      setIsOpen(true);
    } else {
      // إعادة تعيين النموذج عند الفتح للإضافة الجديدة
       setFormData({ name: '', code: '', description: '' });
    }
  }, [editingDestination, isOpen]); // تم إضافة isOpen لضمان إعادة التعيين

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingDestination) {
        const response = await fetch(`/api/destinations/${editingDestination.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (response.ok) {
          onUpdateDestination(await response.json());
          alert('تم تحديث الوجهة بنجاح!');
        } else {
          alert('حدث خطأ في تحديث الوجهة');
        }
      } else {
        const response = await fetch('http://localhost:5000/api/destinations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (response.ok) {
          onAddDestination(await response.json());
          alert('تم إضافة الوجهة بنجاح!');
        } else {
          alert('حدث خطأ في إضافة الوجهة');
        }
      }
      handleClose();
    } catch (error) {
      console.error('Error:', error);
      alert('حدث خطأ أثناء الاتصال بالخادم.');
      handleClose();
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    // setEditingDestination(null); // يتم التحكم به الآن من الخارج
    setFormData({ name: '', code: '', description: '' });
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {/* ## تعديل: يتم عرض الزر فقط إذا لم يكن مخفياً */}
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <MapPin className="h-4 w-4 ml-2" />
            إضافة وجهة جديدة
          </Button>
        </DialogTrigger>
      )}
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingDestination ? 'تعديل الوجهة' : 'إضافة وجهة جديدة'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <Label htmlFor="name">اسم الوجهة</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="أدخل اسم الوجهة (مثال: الرياض)"
              required
            />
          </div>
          
          <div>
            <Label htmlFor="code">رمز الوجهة</Label>
            <Input
              id="code"
              value={formData.code}
              onChange={(e) => handleInputChange('code', e.target.value.toUpperCase())}
              placeholder="أدخل رمز الوجهة (مثال: RUH)"
              maxLength={3}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="description">الوصف (اختياري)</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="أدخل وصف للوجهة"
            />
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              <X className="h-4 w-4 ml-2" />
              إلغاء
            </Button>
            <Button type="submit" className="bg-green-600 hover:bg-green-700">
              <Save className="h-4 w-4 ml-2" />
              {editingDestination ? 'تحديث' : 'حفظ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DestinationManagementModal;