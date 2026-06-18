import React, { useState, useEffect } from 'react'; // Import useEffect
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { UserPlus, Save, X } from 'lucide-react';

const UserManagementModal = ({ onAddUser, onUpdateUser, editingUser, setEditingUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [posLocations, setPosLocations] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    role: '',
    password: '',
    status: 'active',
    pos_id: '' 
  });

  useEffect(() => {
    const fetchPOSLocations = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/pos/');
        if (response.ok) {
          setPosLocations(await response.json());
        }
      } catch (error) {
        console.error("Failed to fetch POS locations:", error);
      }
    };
    
    if (isOpen) {
      fetchPOSLocations();
    }
  }, [isOpen]); // Fetch whenever the modal opens

  React.useEffect(() => {
    if (editingUser) {
      setFormData({
        name: editingUser.name || '',
        username: editingUser.username || '',
        email: editingUser.email || '',
        phone: editingUser.phone || '',
        role: editingUser.role || '',
        password: '',
        status: editingUser.status || 'active',
        pos_id: editingUser.pos_id || '' // --- POPULATE pos_id for editing ---
      });
      setIsOpen(true);
    }
  }, [editingUser]);


  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingUser) {
        // تحديث مستخدم موجود
        const response = await fetch(`/api/users/${editingUser.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        });
        
        if (response.ok) {
          const updatedUser = await response.json();
          onUpdateUser(updatedUser);
          alert('تم تحديث المستخدم بنجاح!');
        } else {
          alert('حدث خطأ في تحديث المستخدم');
        }
      } else {
        // إضافة مستخدم جديد
        const response = await fetch('http://localhost:5000/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        });
        
        if (response.ok) {
          const newUser = await response.json();
          onAddUser(newUser);
          alert('تم إضافة المستخدم بنجاح!');
        } else {
          alert('حدث خطأ في إضافة المستخدم');
        }
      }
      
      handleClose();
    } catch (error) {
      console.error('Error:', error);
      alert('حدث خطأ في الاتصال بالخادم');
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingUser(null);
    setFormData({
      name: '',
      username: '',
      email: '',
      phone: '',
      role: '',
      password: '',
      status: 'active',
      pos_id: ''
    });
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
          <UserPlus className="h-4 w-4 ml-2" />
          إضافة مستخدم جديد
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingUser ? 'تعديل المستخدم' : 'إضافة مستخدم جديد'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">الاسم الكامل</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="أدخل الاسم الكامل"
              required
            />
          </div>
          
          <div>
            <Label htmlFor="username">اسم المستخدم</Label>
            <Input
              id="username"
              value={formData.username}
              onChange={(e) => handleInputChange('username', e.target.value)}
              placeholder="أدخل اسم المستخدم"
              required
            />
          </div>
          
          <div>
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              placeholder="أدخل البريد الإلكتروني"
              
            />
          </div>
          
          <div>
            <Label htmlFor="phone">رقم الهاتف</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              placeholder="أدخل رقم الهاتف"
              required
            />
          </div>
          
          <div>
            <Label htmlFor="role">الدور</Label>
            <Select value={formData.role} onValueChange={(value) => handleInputChange('role', value)}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الدور" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="supervisor">مشرف</SelectItem>
                <SelectItem value="accountant">محاسب</SelectItem>
                <SelectItem value="pos_agent">موظف نقطة بيع</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.role === 'pos_agent' && (
            <div>
              <Label htmlFor="pos_id">نقطة البيع</Label>
              <Select value={String(formData.pos_id)} onValueChange={(value) => handleInputChange('pos_id', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر نقطة البيع" />
                </SelectTrigger>
                <SelectContent>
                  {posLocations.map(pos => (
                    <SelectItem key={pos.id} value={String(pos.id)}>
                      {pos.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          
          {!editingUser && (
            <div>
              <Label htmlFor="password">كلمة المرور</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="أدخل كلمة المرور"
                required
              />
            </div>
          )}
          
          <div>
            <Label htmlFor="status">الحالة</Label>
            <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">نشط</SelectItem>
                <SelectItem value="inactive">غير نشط</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              <X className="h-4 w-4 ml-2" />
              إلغاء
            </Button>
            <Button type="submit" className="bg-green-600 hover:bg-green-700">
              <Save className="h-4 w-4 ml-2" />
              {editingUser ? 'تحديث' : 'حفظ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UserManagementModal;

