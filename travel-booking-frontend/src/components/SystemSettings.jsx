



import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Settings, Save, Bell, Shield, CreditCard, DollarSign, Plus, Edit, Trash2, Loader2, Mail, Smartphone,
  Image, Upload 

} from 'lucide-react';

// A helper component for toggle switches to keep the code clean
const ToggleSwitch = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center space-x-3 space-x-reverse">
      <div>
        <div className="font-medium">{label}</div>
        {description && <div className="text-sm text-gray-500">{description}</div>}
      </div>
    </div>
    <label className="relative inline-flex items-center cursor-pointer">
      <input 
        type="checkbox" 
        className="sr-only peer"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
      />
      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
    </label>
  </div>
);

const SystemSettings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({});
  const [currencies, setCurrencies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [companyLogoFile, setCompanyLogoFile] = useState(null);
  const [heroImageFile, setHeroImageFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [heroPreview, setHeroPreview] = useState('');
  
  const [editingCurrencyId, setEditingCurrencyId] = useState(null);
  const [newCurrency, setNewCurrency] = useState({
    code: '', name: '', symbol: '', exchangeRate: '', isActive: true
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [settingsRes, currenciesRes] = await Promise.all([
        fetch('http://localhost:5000/api/settings'),
        fetch('http://localhost:5000/api/currencies')
      ]);
      
      const settingsData = await settingsRes.json();
      const currenciesData = await currenciesRes.json();

      setSettings(settingsData);
      setCurrencies(currenciesData);

      // Set initial image previews from fetched data
      if (settingsData.companyLogoUrl) setLogoPreview(`${settingsData.companyLogoUrl}?v=${new Date().getTime()}`);
      if (settingsData.heroImageUrl) setHeroPreview(`${settingsData.heroImageUrl}?v=${new Date().getTime()}`);
      
    } catch (error) {
      console.error("Failed to fetch settings data:", error);
    } finally {
      setIsLoading(false);
    }
  };


  // --- MODIFIED FUNCTION ---
  const handleSettingChange = (key, value) => {
    // Convert boolean from ToggleSwitch to string to match backend data type
    const valueToStore = typeof value === 'boolean' ? String(value) : value;
    setSettings(prev => ({ ...prev, [key]: valueToStore }));
  };
  
  const saveSettings = async () => {
    const formData = new FormData();

    // 1. Append text settings as a JSON string
    formData.append('settings', JSON.stringify(settings));

    // 2. Append files if they have been selected
    if (companyLogoFile) {
      formData.append('companyLogo', companyLogoFile);
    }
    if (heroImageFile) {
      formData.append('heroImage', heroImageFile);
    }

    try {
      const response = await fetch('http://localhost:5000/api/settings', {
        method: 'PUT',
        // NOTE: Don't set 'Content-Type' header, the browser does it automatically for FormData
        body: formData,
      });
      if (!response.ok) throw new Error('فشل حفظ الإعدادات');
      alert('تم حفظ الإعدادات بنجاح!');
      fetchData(); // Refresh data to show new images
    } catch (error) {
      alert(error.message);
    }
  };
  
  // --- ADDED: Handlers for file inputs ---
  const handleLogoChange = (e) => {
    if (e.target.files[0]) {
      setCompanyLogoFile(e.target.files[0]);
      setLogoPreview(URL.createObjectURL(e.target.files[0]));
    }
  };
  
  const handleHeroImageChange = (e) => {
    if (e.target.files[0]) {
      setHeroImageFile(e.target.files[0]);
      setHeroPreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  
  const handleAddCurrency = async () => {
    if (!newCurrency.code || !newCurrency.name || !newCurrency.symbol || !newCurrency.exchangeRate) {
        alert('يرجى تعبئة جميع حقول العملة الجديدة.');
        return;
    }
    try {
        const response = await fetch('http://localhost:5000/api/currencies', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newCurrency),
        });
        const addedCurrency = await response.json();
        if (!response.ok) throw new Error(addedCurrency.error || 'فشل إضافة العملة');
        
        setCurrencies(prev => [...prev, addedCurrency]);
        setNewCurrency({ code: '', name: '', symbol: '', exchangeRate: '', isActive: true });
    } catch (error) {
        alert(error.message);
    }
  };
  
  const handleUpdateCurrency = async (id, updatedData) => {
    const originalCurrencies = [...currencies];
    const updatedCurrencies = currencies.map(c => c.id === id ? {...c, ...updatedData} : c);
    setCurrencies(updatedCurrencies);
    setEditingCurrencyId(null);
    
    try {
        const currencyToUpdate = updatedCurrencies.find(c => c.id === id);
        const response = await fetch(`/api/currencies/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currencyToUpdate),
        });
        if (!response.ok) throw new Error('فشل تحديث العملة');
    } catch (error) {
        alert(error.message);
        setCurrencies(originalCurrencies); // Revert on error
    }
  };

  const handleDeleteCurrency = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذه العملة؟')) {
      try {
        const response = await fetch(`/api/currencies/${id}`, { method: 'DELETE' });
        const resData = await response.json();
        if (!response.ok) throw new Error(resData.error || 'فشل حذف العملة');
        
        setCurrencies(prev => prev.filter(currency => currency.id !== id));
        alert(resData.message);
      } catch (error) {
        alert(error.message);
      }
    }
  };
  
  const handleSetDefaultCurrency = async (id) => {
      try {
        const response = await fetch(`/api/currencies/${id}/set-default`, { method: 'POST' });
        if (!response.ok) throw new Error('فشل تعيين العملة الافتراضية');
        fetchData(); // Refetch all data to ensure consistency
        alert('تم تعيين العملة الافتراضية بنجاح');
      } catch (error) {
          alert(error.message);
      }
  };

  
  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }
  
  // --- RENDER FUNCTIONS FOR EACH TAB ---
  
  const renderGeneralSettings = () => (
    <Card>
      <CardHeader>
        <CardTitle>معلومات الشركة والعلامة التجارية</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="companyName">اسم الشركة</Label>
            <Input id="companyName" value={settings.companyName || ''} onChange={(e) => handleSettingChange('companyName', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="systemLanguage">لغة النظام</Label>
            <select className="w-full p-2 border rounded-md" value={settings.systemLanguage || 'ar'} onChange={(e) => handleSettingChange('systemLanguage', e.target.value)}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t pt-6">
          {/* Logo Upload */}
          <div className="space-y-2">
            <Label>شعار الشركة (يظهر في صفحة الدخول)</Label>
            {logoPreview && <img src={logoPreview} alt="معاينة الشعار" className="w-24 h-24 object-contain border rounded-md p-2 bg-gray-50" />}
            <div className="flex items-center">
              <label htmlFor="logo-upload" className="cursor-pointer bg-white border border-gray-300 rounded-md p-2 flex items-center text-sm hover:bg-gray-50">
                <Upload className="w-4 h-4 ml-2" />
                <span>اختر صورة...</span>
              </label>
              <Input id="logo-upload" type="file" className="hidden" accept="image/png, image/jpeg, image/svg+xml" onChange={handleLogoChange} />
            </div>
            <p className="text-xs text-gray-500">ينصح بصيغة PNG بخلفية شفافة</p>
          </div>

          {/* Hero Image Upload */}
          <div className="space-y-2">
            <Label>صورة الخلفية (تظهر في صفحة الدخول)</Label>
            {heroPreview && <img src={heroPreview} alt="معاينة صورة الخلفية" className="w-full h-24 object-cover border rounded-md" />}
            <div className="flex items-center">
              <label htmlFor="hero-upload" className="cursor-pointer bg-white border border-gray-300 rounded-md p-2 flex items-center text-sm hover:bg-gray-50">
                <Image className="w-4 h-4 ml-2" />
                <span>اختر صورة...</span>
              </label>
              <Input id="hero-upload" type="file" className="hidden" accept="image/png, image/jpeg" onChange={handleHeroImageChange} />
            </div>
             <p className="text-xs text-gray-500">ينصح بأبعاد 1920x1080 بكسل</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderCurrencySettings = () => (
     <Card>
      <CardHeader>
        <CardTitle>إدارة العملات</CardTitle>
        <CardDescription>إضافة وتعديل العملات المتاحة في النظام</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
            <h4 className="font-medium mb-4">إضافة عملة جديدة</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
              <Input placeholder="الاسم (ريال سعودي)" value={newCurrency.name} onChange={(e) => setNewCurrency(p => ({...p, name: e.target.value}))}/>
              <Input placeholder="الرمز (SAR)" value={newCurrency.code} onChange={(e) => setNewCurrency(p => ({...p, code: e.target.value.toUpperCase()}))}/>
              <Input placeholder="الرمز (ر.س)" value={newCurrency.symbol} onChange={(e) => setNewCurrency(p => ({...p, symbol: e.target.value}))}/>
              <Input type="number" placeholder="سعر الصرف" value={newCurrency.exchangeRate} onChange={(e) => setNewCurrency(p => ({...p, exchangeRate: e.target.value}))}/>
            </div>
            <Button className="mt-4" onClick={handleAddCurrency}><Plus className="w-4 h-4 ml-2"/>إضافة</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b">
              <th className="text-right p-2">العملة</th><th className="text-right p-2">الرمز</th><th className="text-right p-2">سعر الصرف</th><th className="text-right p-2">الحالة</th><th className="text-right p-2">الإجراءات</th>
            </tr></thead>
            <tbody>
              {currencies.map((currency) => (
                <tr key={currency.id} className="border-b">
                  <td className="p-2">{currency.name} {currency.isDefault && <span className="text-xs text-green-600">(افتراضي)</span>}</td>
                  <td className="p-2">{currency.code} ({currency.symbol})</td>
                  <td className="p-2">
                      {editingCurrencyId === currency.id ? (
                        <Input type="number" defaultValue={currency.exchangeRate} onBlur={(e) => handleUpdateCurrency(currency.id, { exchangeRate: e.target.value })} autoFocus className="w-24"/>
                      ) : ( currency.exchangeRate )}
                  </td>
                  <td className="p-2">{currency.isActive ? 'نشطة' : 'معطلة'}</td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditingCurrencyId(currency.id)}><Edit size={16}/></Button>
                      <Button variant="outline" size="sm" className="text-red-600" onClick={() => handleDeleteCurrency(currency.id)} disabled={currency.isDefault}> <Trash2 size={16}/> </Button>
                      <Button variant="outline" size="sm" onClick={() => handleUpdateCurrency(currency.id, { isActive: !currency.isActive })}> {currency.isActive ? 'تعطيل' : 'تفعيل'} </Button>
                      {!currency.isDefault && <Button variant="outline" size="sm" onClick={() => handleSetDefaultCurrency(currency.id)}> تعيين كافتراضي </Button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );

  const renderNotificationSettings = () => (
    <Card>
        <CardHeader>
            <CardTitle className="flex items-center"><Bell className="w-5 h-5 ml-2" />إعدادات الإشعارات</CardTitle>
            <CardDescription>تخصيص أنواع الإشعارات وطرق الإرسال</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div>
                <h4 className="font-medium mb-4">طرق الإشعار</h4>
                <div className="space-y-3">
                    <ToggleSwitch 
                        label="البريد الإلكتروني"
                        description="إرسال الإشعارات عبر البريد الإلكتروني"
                        checked={settings.emailNotifications === 'true'}
                        onChange={(checked) => handleSettingChange('emailNotifications', checked)}
                    />
                     <ToggleSwitch 
                        label="الرسائل النصية"
                        description="إرسال الإشعارات عبر SMS"
                        checked={settings.smsNotifications === 'true'}
                        onChange={(checked) => handleSettingChange('smsNotifications', checked)}
                    />
                </div>
            </div>
            <div>
                <h4 className="font-medium mb-4">أنواع الإشعارات</h4>
                <div className="space-y-3">
                     <ToggleSwitch 
                        label="تأكيد الحجز"
                        checked={settings.bookingConfirmation === 'true'}
                        onChange={(checked) => handleSettingChange('bookingConfirmation', checked)}
                    />
                     <ToggleSwitch 
                        label="تنبيهات الدفع"
                        checked={settings.paymentAlerts === 'true'}
                        onChange={(checked) => handleSettingChange('paymentAlerts', checked)}
                    />
                     <ToggleSwitch 
                        label="تنبيهات النظام"
                        checked={settings.systemAlerts === 'true'}
                        onChange={(checked) => handleSettingChange('systemAlerts', checked)}
                    />
                </div>
            </div>
        </CardContent>
    </Card>
  );

  const renderSecuritySettings = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center"><Shield className="w-5 h-5 ml-2" />إعدادات الأمان</CardTitle>
        <CardDescription>سياسات الأمان وحماية الحسابات</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>الحد الأدنى لطول كلمة المرور</Label>
            <Input type="number" value={settings.passwordMinLength || 8} onChange={(e) => handleSettingChange('passwordMinLength', e.target.value)} />
          </div>
          <div>
            <Label>انتهاء صلاحية الجلسة (دقائق)</Label>
            <Input type="number" value={settings.sessionTimeout || 30} onChange={(e) => handleSettingChange('sessionTimeout', e.target.value)} />
          </div>
        </div>
         <ToggleSwitch 
            label="المصادقة الثنائية (2FA)"
            description="تفعيل المصادقة الثنائية لجميع المستخدمين"
            checked={settings.twoFactorAuth === 'true'}
            onChange={(checked) => handleSettingChange('twoFactorAuth', checked)}
        />
      </CardContent>
    </Card>
  );

  const renderPaymentSettings = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center"><CreditCard className="w-5 h-5 ml-2" />إعدادات الدفع</CardTitle>
        <CardDescription>طرق الدفع والسياسات المالية</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h4 className="font-medium mb-4">طرق الدفع المتاحة</h4>
          <div className="space-y-3">
            <ToggleSwitch 
              label="الدفع نقداً (Cash)"
              checked={settings.paymentMethod_cash === 'true'}
              onChange={(checked) => handleSettingChange('paymentMethod_cash', checked)}
            />
            <ToggleSwitch 
              label="البطاقات الائتمانية (Card)"
              checked={settings.paymentMethod_card === 'true'}
              onChange={(checked) => handleSettingChange('paymentMethod_card', checked)}
            />
            <ToggleSwitch 
              label="التحويل البنكي (Bank Transfer)"
              checked={settings.paymentMethod_bank === 'true'}
              onChange={(checked) => handleSettingChange('paymentMethod_bank', checked)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-6">
          <div>
            <Label>معدل الضريبة (%)</Label>
            <Input type="number" value={settings.taxRate || 15} onChange={(e) => handleSettingChange('taxRate', e.target.value)} />
          </div>
          <div>
            <Label>رسوم الإلغاء (%)</Label>
            <Input type="number" value={settings.cancellationFee || 10} onChange={(e) => handleSettingChange('cancellationFee', e.target.value)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">إعدادات النظام</h1>
        <p className="text-gray-600">إدارة إعدادات النظام والتخصيص</p>
      </div>
      <div className="border-b">
        <nav className="-mb-px flex gap-6 overflow-x-auto">
            <button onClick={() => setActiveTab('general')} className={`py-2 px-1 border-b-2 whitespace-nowrap ${activeTab === 'general' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500'}`}><Settings className="inline-block ml-2" size={16}/>عام</button>
            <button onClick={() => setActiveTab('currencies')} className={`py-2 px-1 border-b-2 whitespace-nowrap ${activeTab === 'currencies' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500'}`}><DollarSign className="inline-block ml-2" size={16}/>العملات</button>
            <button onClick={() => setActiveTab('notifications')} className={`py-2 px-1 border-b-2 whitespace-nowrap ${activeTab === 'notifications' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500'}`}><Bell className="inline-block ml-2" size={16}/>الإشعارات</button>
            <button onClick={() => setActiveTab('security')} className={`py-2 px-1 border-b-2 whitespace-nowrap ${activeTab === 'security' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500'}`}><Shield className="inline-block ml-2" size={16}/>الأمان</button>
            <button onClick={() => setActiveTab('payment')} className={`py-2 px-1 border-b-2 whitespace-nowrap ${activeTab === 'payment' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500'}`}><CreditCard className="inline-block ml-2" size={16}/>الدفع</button>
        </nav>
      </div>
      <div>
        {activeTab === 'general' && renderGeneralSettings()}
        {activeTab === 'currencies' && renderCurrencySettings()}
        {activeTab === 'notifications' && renderNotificationSettings()}
        {activeTab === 'security' && renderSecuritySettings()}
        {activeTab === 'payment' && renderPaymentSettings()}
      </div>
      <div className="flex justify-end pt-4 border-t">
        <Button onClick={saveSettings} className="bg-blue-600 hover:bg-blue-700">
          <Save className="w-4 h-4 ml-2" />
          حفظ جميع الإعدادات
        </Button>
      </div>
    </div>
  );
};

export default SystemSettings;