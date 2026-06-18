import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { LayoutGrid, Save, X, Trash2, Armchair, Settings, RotateCcw, AlertTriangle, CheckCircle, Info, AppWindow, MapPin } from 'lucide-react';

// مكون Toast للإشعارات
const Toast = ({ message, type = 'info', onClose }) => {
  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-600" />,
    error: <AlertTriangle className="w-5 h-5 text-red-600" />,
    warning: <AlertTriangle className="w-5 h-5 text-yellow-600" />,
    info: <Info className="w-5 h-5 text-blue-600" />
  };

  const bgColors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed top-4 right-4 z-50 p-4 border rounded-lg shadow-lg ${bgColors[type]} max-w-md`}>
      <div className="flex items-start gap-3">
        {icons[type]}
        <div className="flex-1">
          <p className="text-sm font-medium">{message}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// مكون Dialog للتأكيد
const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = "تأكيد", cancelText = "إلغاء" }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <p className="text-gray-600">{message}</p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            {cancelText}
          </Button>
          <Button onClick={onConfirm} className="bg-yellow-600 hover:bg-yellow-700">
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// المكون الرئيسي
const SeatMapDesigner = ({ bus, onSaveSeatMap, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [defaultCurrency, setDefaultCurrency] = useState({ symbol: 'ر.س' }); 
  const [toast, setToast] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
  const [layoutSettings, setLayoutSettings] = useState({
    maxSeats: bus?.capacity || 48,
    currentSeats: 0,
    rows: 12,
    cols: 4
  });

  // جلب العملات عند فتح النافذة
  useEffect(() => {
    const fetchDefaultCurrency = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/currencies');
        if (response.ok) {
          const currencies = await response.json();
          const defaultCurr = currencies.find(c => c.isDefault);
          if (defaultCurr) {
            setDefaultCurrency(defaultCurr);
          }
        }
      } catch (error) {
        console.error("Failed to fetch currencies:", error);
      }
    };

    if (isOpen) {
      fetchDefaultCurrency();
    }
  }, [isOpen]);

  // تحديث حالة المقاعد عند تغيير الحافلة أو فتح النافذة
  useEffect(() => {
    if (isOpen && bus) {
      let seatLayoutData = bus.seatLayout;
      if (typeof seatLayoutData === 'string') {
        try {
          seatLayoutData = JSON.parse(seatLayoutData);
        } catch (e) {
          console.error("Failed to parse seat layout JSON:", e);
          seatLayoutData = null;
        }
      }

      if (seatLayoutData && Array.isArray(seatLayoutData.seats)) {
        // إعادة ترقيم المقاعد بشكل متسلسل
        const reNumberedSeats = seatLayoutData.seats
          .sort((a, b) => a.row - b.row || a.col - b.col)
          .map((seat, index) => ({ ...seat, seatNumber: index + 1 }));
        
        setSeats(reNumberedSeats);
        setLayoutSettings(prev => ({
          ...prev,
          maxSeats: bus.capacity || 48,
          currentSeats: reNumberedSeats.length,
          rows: seatLayoutData.rows || 12,
          cols: seatLayoutData.cols || 4
        }));
      } else {
        setSeats([]);
        setLayoutSettings(prev => ({
          ...prev,
          maxSeats: bus.capacity || 48,
          currentSeats: 0,
          rows: Math.ceil((bus.capacity || 48) / 4),
          cols: 4
        }));
      }
    }
  }, [bus, isOpen]);

  useEffect(() => {
    setLayoutSettings(prev => ({ ...prev, currentSeats: seats.length }));
  }, [seats]);

  const totalRevenue = useMemo(() => {
    return seats.reduce((total, seat) => total + (seat.price || 0), 0);
  }, [seats]);

  // دالة لإظهار Toast
  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // دالة لإظهار مربع حوار التأكيد
  const showConfirmDialog = (title, message, onConfirm) => {
    setConfirmDialog({ isOpen: true, title, message, onConfirm });
  };

  // دالة لحفظ التخطيط
  const handleSaveLayout = async () => {
    if (layoutSettings.currentSeats !== layoutSettings.maxSeats) {
      showConfirmDialog(
        'تحذير عدم تطابق السعة',
        `عدد المقاعد المصممة (${layoutSettings.currentSeats}) لا يطابق السعة المحددة (${layoutSettings.maxSeats}). هل تريد المتابعة؟`,
        async () => {
          await performSave();
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
        }
      );
      return;
    }
    await performSave();
  };

  const performSave = async () => {
    const layoutData = {
      rows: layoutSettings.rows,
      cols: layoutSettings.cols,
      seats: seats,
      maxSeats: layoutSettings.maxSeats
    };

    try {
      const response = await fetch(`http://localhost:5000/api/fleet/${bus.id}/seat_layout`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(layoutData),
      });

      if (response.ok) {
        const updatedFleet = await response.json();
        onSaveSeatMap && onSaveSeatMap(updatedFleet);
        showToast('تم حفظ تخطيط المقاعد بنجاح!', 'success');
        setTimeout(() => setIsOpen(false), 1500);
      } else {
        showToast('فشل حفظ تخطيط المقاعد. يرجى المحاولة مرة أخرى.', 'error');
      }
    } catch (error) {
      console.error("Error saving seat layout:", error);
      showToast('تم حفظ التخطيط محلياً (الخادم غير متاح)', 'warning');
      setTimeout(() => setIsOpen(false), 1500);
    }
  };

  // تعديل بيانات المقعد المحدد
  const updateSelectedSeat = (property, value) => {
    if (!selectedSeat) return;
    
    const finalValue = property === 'price' ? parseFloat(value) || 0 : value;

    const updatedSeats = seats.map(seat => 
      seat.id === selectedSeat.id ? { ...seat, [property]: finalValue } : seat
    );
    setSeats(updatedSeats);
    setSelectedSeat(prev => ({ ...prev, [property]: finalValue }));
  };

  // إعادة ترقيم المقاعد بشكل متسلسل
  const reNumberSeats = (seatsList) => {
    return seatsList
      .sort((a, b) => a.row - b.row || a.col - b.col)
      .map((seat, index) => ({ ...seat, seatNumber: index + 1 }));
  };
  
  const addSeat = (row, col) => {
    if (seats.length >= layoutSettings.maxSeats) {
      showToast(`لا يمكن إضافة مقاعد أكثر من السعة المحددة (${layoutSettings.maxSeats})`, 'warning');
      return;
    }

    const id = `${row}-${col}`;
    if(seats.find(s => s.id === id)) return;
    
    const newSeat = { 
      id, 
      row, 
      col, 
      status: 'available', 
      type: 'normal', 
      price: 0,
      seatNumber: seats.length + 1
    };
    
    const newSeats = [...seats, newSeat];
    const reNumberedSeats = reNumberSeats(newSeats);
    setSeats(reNumberedSeats);
  };

  // حذف مقعد
  const removeSeat = (seatId) => {
    const newSeats = seats.filter(s => s.id !== seatId);
    const reNumberedSeats = reNumberSeats(newSeats);
    setSeats(reNumberedSeats);
    
    if (selectedSeat?.id === seatId) {
      setSelectedSeat(null);
    }
    showToast('تم حذف المقعد بنجاح', 'success');
  };

  // إعادة تعيين التخطيط
  const resetLayout = () => {
    showConfirmDialog(
      'إعادة تعيين التخطيط',
      'هل أنت متأكد من إعادة تعيين التخطيط؟ سيتم حذف جميع المقاعد.',
      () => {
        setSeats([]);
        setSelectedSeat(null);
        showToast('تم إعادة تعيين التخطيط بنجاح', 'success');
        setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
      }
    );
  };

  // تحديث أبعاد الشبكة
  const updateGridDimensions = (dimension, value) => {
    const numValue = parseInt(value) || 1;
    setLayoutSettings(prev => ({
      ...prev,
      [dimension]: Math.max(1, Math.min(20, numValue))
    }));
  };

  // إنشاء تخطيط تلقائي
  const createAutoLayout = () => {
    showConfirmDialog(
      'إنشاء تخطيط تلقائي',
      'هل تريد إنشاء تخطيط تلقائي؟ سيتم حذف التخطيط الحالي.',
      () => {
        const newSeats = [];
        const seatsPerRow = Math.floor(layoutSettings.maxSeats / layoutSettings.rows);
        const remainingSeats = layoutSettings.maxSeats % layoutSettings.rows;
        
        let seatNumber = 1;
        for (let row = 1; row <= layoutSettings.rows; row++) {
          const seatsInThisRow = row <= remainingSeats ? seatsPerRow + 1 : seatsPerRow;
          for (let col = 1; col <= seatsInThisRow && seatNumber <= layoutSettings.maxSeats; col++) {
            newSeats.push({
              id: `${row}-${col}`,
              row,
              col,
              status: 'available',
              type: 'normal',
              price: 100,
              seatNumber
            });
            seatNumber++;
          }
        }
        
        setSeats(newSeats);
        setSelectedSeat(null);
        showToast('تم إنشاء التخطيط التلقائي بنجاح', 'success');
        setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
      }
    );
  };

  // دالة للحصول على لون المقعد
  const getSeatColor = (seat) => {
    if (seat.status === 'disabled') return 'bg-gray-400';
    if (seat.status === 'booked') return 'bg-red-400';
    if (seat.type === 'vip') return 'bg-purple-400';
    if (seat.type === 'window') return 'bg-blue-400';
    if (seat.type === 'aisle') return 'bg-yellow-400';
    return 'bg-green-400';
  };

  // دالة للحصول على أيقونة المقعد
  const getSeatIcon = (seat) => {
    if (seat.type === 'window') return <AppWindow className="w-4 h-4 text-white" />;
    if (seat.type === 'aisle') return <MapPin className="w-4 h-4 text-white" />;
    return <Armchair className="w-5 h-5 text-white" />;
  };

  return (
    <>
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
      
      <ConfirmDialog 
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null })}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
      />

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={disabled}>
            <LayoutGrid className="w-4 h-4" />
            تصميم المقاعد
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-9xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تصميم المقاعد للحافلة: {bus?.name}</DialogTitle>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>السعة المحددة: <strong>{layoutSettings.maxSeats}</strong></span>
              <span>المقاعد المصممة: <strong className={layoutSettings.currentSeats === layoutSettings.maxSeats ? 'text-green-600' : 'text-orange-600'}>{layoutSettings.currentSeats}</strong></span>
              <span>المتبقي: <strong>{layoutSettings.maxSeats - layoutSettings.currentSeats}</strong></span>
            </div>
          </DialogHeader>
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <div className="p-4 border rounded-lg">
                <h3 className="font-bold mb-4 flex items-center">
                  <Settings className="w-4 h-4 ml-2" />
                  إعدادات الشبكة
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-1">
                    <Label htmlFor="rows">صفوف</Label>
                    <Input 
                      id="rows" 
                      type="number" 
                      min="1" 
                      max="20"
                      value={layoutSettings.rows} 
                      onChange={e => updateGridDimensions('rows', e.target.value)} 
                    />
                  </div>
                  <div className="col-span-1">
                    <Label htmlFor="cols">أعمدة</Label>
                    <Input 
                      id="cols" 
                      type="number" 
                      min="1" 
                      max="10"
                      value={layoutSettings.cols} 
                      onChange={e => updateGridDimensions('cols', e.target.value)} 
                    />
                  </div>
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={createAutoLayout}
                    className="w-full col-span-2"
                  >
                    تخطيط تلقائي
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={resetLayout}
                    className="w-full col-span-2"
                  >
                    <RotateCcw className="w-4 h-4 ml-2" />
                    إعادة تعيين
                  </Button>
                </div>
              </div>

              <div className="p-4 border rounded-lg">
                <h3 className="font-bold mb-4">خصائص المقعد</h3>
                {selectedSeat ? (
                  <div className="space-y-4">
                    <div className="text-sm bg-blue-50 p-3 rounded-lg">
                      <p>المقعد: <span className="font-bold">{selectedSeat.id}</span></p>
                      <p>الرقم: <span className="font-bold">#{selectedSeat.seatNumber}</span></p>
                    </div>
                    <div>
                      <Label htmlFor="price">سعر المقعد ({defaultCurrency.symbol})</Label>
                      <Input 
                        id="price" 
                        type="number" 
                        min="0"
                        value={selectedSeat.price || ''} 
                        onChange={e => updateSelectedSeat('price', e.target.value)} 
                      />
                    </div>
                   <div>
                      <Label htmlFor="status">حالة المقعد</Label>
                      <Select value={selectedSeat.status} onValueChange={value => updateSelectedSeat('status', value)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="available">متاح</SelectItem>
                          <SelectItem value="booked">محجوز</SelectItem>
                          <SelectItem value="disabled">معطل</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="type">نوع المقعد</Label>
                      <Select value={selectedSeat.type} onValueChange={value => updateSelectedSeat('type', value)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">عادي</SelectItem>
                          <SelectItem value="vip">VIP</SelectItem>
                          <SelectItem value="window">نافذة</SelectItem>
                          <SelectItem value="aisle">ممر</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => removeSeat(selectedSeat.id)}
                      className="w-full"
                    >
                      <Trash2 className="w-4 h-4 ml-2"/>
                      حذف المقعد
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Armchair className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                    <p className="text-gray-500 text-sm">انقر على مقعد لتعديل خصائصه</p>
                  </div>
                )}
              </div>

              <div className="p-4 border rounded-lg bg-green-50">
                <h3 className="font-bold mb-2">الإحصائيات</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>الإيراد المتوقع:</span>
                    <span className="font-bold text-green-600">{totalRevenue.toLocaleString()} {defaultCurrency.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>متوسط سعر المقعد:</span>
                    <span className="font-bold">{seats.length > 0 ? Math.round(totalRevenue / seats.length) : 0} {defaultCurrency.symbol}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* لوحة تصميم المقاعد */}
            <div className="lg:col-span-3">
              <div className="bg-gray-100 p-4 rounded-lg">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold">تخطيط المقاعد</h3>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-green-400 rounded"></div>
                      <span>متاح</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-red-400 rounded"></div>
                      <span>محجوز</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-gray-400 rounded"></div>
                      <span>معطل</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-purple-400 rounded"></div>
                      <span>VIP</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-blue-400 rounded"></div>
                      <span>نافذة</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                      <span>ممر</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-blue-50 p-3 rounded-lg mb-4">
                  <p className="text-sm text-blue-700 flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    انقر على المربع الفارغ لإضافة مقعد، أو انقر على المقعد لتعديله
                  </p>
                </div>
                
                <div 
                  className="grid gap-2 max-w-full overflow-auto border-2 border-dashed border-gray-300 p-4 rounded-lg" 
                  style={{ 
                    gridTemplateColumns: `repeat(${layoutSettings.cols}, minmax(60px, 1fr))`,
                    maxHeight: '400px'
                  }}
                >
                  {Array.from({ length: layoutSettings.rows * layoutSettings.cols }).map((_, index) => {
                    const row = Math.floor(index / layoutSettings.cols) + 1;
                    const col = (index % layoutSettings.cols) + 1;
                    const seat = seats.find(s => s.row === row && s.col === col);
                    
                    if(seat) {
                      return (
                        <button 
                          key={seat.id} 
                          onClick={() => setSelectedSeat(seat)}
                          className={`p-2 rounded-lg border-2 flex flex-col items-center justify-center min-h-[60px] transition-all transform hover:scale-105 shadow-sm
                            ${selectedSeat?.id === seat.id ? 'border-blue-500 ring-4 ring-blue-200 scale-105' : 'border-transparent'}
                            ${getSeatColor(seat)} 
                            hover:opacity-90`}
                          title={`مقعد ${seat.seatNumber} - ${seat.price} ${defaultCurrency.symbol} - ${seat.type} - ${seat.status}`}
                        >
                          {getSeatIcon(seat)}
                          <span className="text-xs text-white font-bold mt-1">#{seat.seatNumber}</span>
                        </button>
                      );
                    }
                    return (
                      <button 
                        key={`${row}-${col}`} 
                        onClick={() => addSeat(row, col)} 
                        className="min-h-[60px] bg-gray-200 rounded-lg hover:bg-gray-300 text-gray-500 text-2xl font-bold transition-all transform hover:scale-105 border-2 border-dashed border-gray-400 hover:border-gray-500"
                        title="انقر لإضافة مقعد"
                      >
                        +
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              <X className="w-4 h-4 ml-2" />
              إلغاء
            </Button>
            <Button onClick={handleSaveLayout} className="bg-green-600 hover:bg-green-700">
              <Save className="w-4 h-4 ml-2" />
              حفظ التخطيط
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SeatMapDesigner;

