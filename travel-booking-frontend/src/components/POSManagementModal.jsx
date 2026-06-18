import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Save, X } from 'lucide-react';

const POSManagementModal = ({ isOpen, onClose, onSave, editingPOS }) => {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    // إذا كان هناك نقطة بيع للتعديل، املأ النموذج ببياناتها
    // وإلا، قم بإنشاء نموذج فارغ
    if (editingPOS) {
      setFormData(editingPOS);
    } else {
      setFormData({
        name: '', code: '', address: '', phone: '', manager: '',
        employees: '', status: 'نشط', region: '', openingHours: ''
      });
    }
  }, [editingPOS, isOpen]);

  if (!isOpen) return null;

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editingPOS ? 'تعديل نقطة البيع' : 'إضافة نقطة بيع جديدة'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">اسم نقطة البيع</Label>
              <Input id="name" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="code">الرمز</Label>
              <Input id="code" value={formData.code} onChange={(e) => handleInputChange('code', e.target.value)} required />
            </div>
            <div className="col-span-2">
              <Label htmlFor="address">العنوان</Label>
              <Input id="address" value={formData.address} onChange={(e) => handleInputChange('address', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="phone">الهاتف</Label>
              <Input id="phone" value={formData.phone} onChange={(e) => handleInputChange('phone', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="manager">المدير</Label>
              <Input id="manager" value={formData.manager} onChange={(e) => handleInputChange('manager', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="region">المنطقة</Label>
              {/* === تم التعديل إلى حقل نصي === */}
              <Input id="region" value={formData.region} onChange={(e) => handleInputChange('region', e.target.value)} placeholder="مثال: المنطقة الوسطى" />
            </div>
            <div>
              <Label htmlFor="openingHours">ساعات العمل</Label>
              <Input id="openingHours" value={formData.openingHours} onChange={(e) => handleInputChange('openingHours', e.target.value)} placeholder="مثال: 08:00 - 22:00" />
            </div>
            <div>
              <Label htmlFor="employees">عدد الموظفين</Label>
              <Input id="employees" type="number" value={formData.employees} onChange={(e) => handleInputChange('employees', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="status">الحالة</Label>
              <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="معطل">معطل</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}><X className="h-4 w-4 ml-2" />إلغاء</Button>
            <Button type="submit" className="bg-green-600 hover:bg-green-700"><Save className="h-4 w-4 ml-2" />{editingPOS ? 'حفظ التغييرات' : 'حفظ'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default POSManagementModal;