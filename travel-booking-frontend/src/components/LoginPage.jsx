import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Bus, Lock, User } from 'lucide-react';
import defaultHeroBus from '../assets/images/hero_bus.jpg'; // Keep a default

const LoginPage = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(''); // Added for displaying login errors

  const [pageSettings, setPageSettings] = useState({
    companyName: 'بوابة حجز السفر المتكاملة',
    companyLogoUrl: null,
    heroImageUrl: defaultHeroBus, // Start with the default
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/settings');
        if (response.ok) {
          const data = await response.json();
          setPageSettings({
            companyName: data.companyName || 'بوابة حجز السفر المتكاملة',
            companyLogoUrl: data.companyLogoUrl ? data.companyLogoUrl : null,
            heroImageUrl: data.heroImageUrl ? data.heroImageUrl : defaultHeroBus,
          });
        }
      } catch (err) {
        console.error("Could not fetch page settings, using defaults.", err);
      }
    };
    fetchSettings();
  }, []);


  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(''); // Reset error message on new submission

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        onLogin(data.user); // Pass the user data from the API to the App component
      } else {
        setError(data.message || 'An error occurred. Please try again.'); // Set error message from API or a default one
      }
    } catch (err) {
      setError('Unable to connect to the server. Please check your connection.');
      console.error('Login API call failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Hero Image (Now Dynamic) */}
      <div className="hidden lg:flex lg:w-1/2 relative">
        <img 
          src={pageSettings.heroImageUrl} // <-- MODIFIED
          alt="حافلة سفر حديثة" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-blue-900/70 flex items-center justify-center">
          <div className="text-center text-white p-8">
            <Bus className="w-16 h-16 mx-auto mb-4" />
            <h1 className="text-4xl font-bold mb-4">{pageSettings.companyName}</h1> {/* <-- MODIFIED */}
            <p className="text-xl opacity-90">
              نظام مركزي متكامل لإدارة وجدولة وحجز رحلات السفر البري
            </p>
          </div>
        </div>
      </div>

      {/* Right side - Login Form (Now with dynamic logo) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8 lg:hidden">
            <Bus className="w-12 h-12 mx-auto mb-4 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">{pageSettings.companyName}</h1> {/* <-- MODIFIED */}
          </div>

          <Card>
            <CardHeader className="text-center space-y-4">
              {/* --- ADDED: Dynamic Logo --- */}
              {pageSettings.companyLogoUrl && (
                <img 
                  src={pageSettings.companyLogoUrl} 
                  alt="شعار الشركة" 
                  className="w-24 h-24 object-contain mx-auto"
                />
              )}
              <CardTitle className="text-2xl">تسجيل الدخول</CardTitle>
              <CardDescription>
                أدخل بيانات الدخول للوصول إلى النظام
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">اسم المستخدم</Label>
                  <div className="relative">
                    <User className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="username"
                      name="username"
                      type="text"
                      placeholder="أدخل اسم المستخدم"
                      value={credentials.username}
                      onChange={handleInputChange}
                      className="pr-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">كلمة المرور</Label>
                  <div className="relative">
                    <Lock className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      placeholder="أدخل كلمة المرور"
                      value={credentials.password}
                      onChange={handleInputChange}
                      className="pr-10"
                      required
                    />
                  </div>
                </div>

                {error && <p className="text-sm text-red-600 text-center">{error}</p>}

                <Button 
                  type="submit" 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
                </Button>
              </form>

              {/* The demo accounts section can now be removed as it's no longer needed */}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;