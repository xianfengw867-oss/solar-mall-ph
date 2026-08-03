
'use client'

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

const LoginPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registrationSuccess = searchParams.get('registration') === 'success';

  const [loginMethod, setLoginMethod] = useState<'phone' | 'email'>('phone');
  
  // Phone + OTP state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Email + Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleGetOtp = async () => {
    // Mock OTP sending logic
    console.log(`Sending OTP to +63${phoneNumber}`);
    setOtpSent(true);
    setCountdown(60);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    const loginPayload = loginMethod === 'phone'
      ? { phoneNumber: `+63${phoneNumber}`, otp }
      : { email, password };

    try {
      // Mock API call
      console.log('Submitting:', loginPayload);
      const response = await new Promise<{ ok: boolean, data: any }>((resolve) =>
        setTimeout(() => {
          if (loginMethod === 'phone' && otp !== '123456') {
            resolve({ ok: false, data: { errors: [{ message: 'Invalid OTP' }] } });
          } else if (loginMethod === 'email' && password !== 'password') {
            resolve({ ok: false, data: { errors: [{ message: 'Invalid credentials' }] } });
          } else {
            // On successful login, the 'payload-token' cookie would be set automatically.
            // The middleware will handle the role-based redirect.
            resolve({ ok: true, data: { user: { role: 'END_USER' } } });
          }
        }, 1000)
      );
      
      if (!response.ok) {
        throw new Error(response.data.errors?.[0]?.message || 'Login failed.');
      }

      // Redirect based on role from the API response
      const role = response.data.user.role;
      switch (role) {
        case 'END_USER':
          router.push('/end-user/dashboard');
          break;
        case 'CHANNEL_PARTNER':
          router.push('/monitoring/overview');
          break;
        case 'DEALER': // Distributor
          router.push('/mall');
          break;
        case 'SALES_REP':
          router.push('/sales-rep/team');
          break;
        default:
          router.push('/');
      }

    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mock i18n function
  const t = (key: string) => {
    const translations: { [key: string]: string } = {
        'login:welcome_back': 'Welcome Back',
        'login:phone_login': 'Phone Login',
        'login:email_login': 'Email Login',
        'login:phone_number': 'Phone Number',
        'login:get_otp': 'Get OTP',
        'login:otp': 'OTP',
        'login:email': 'Email',
        'login:password': 'Password',
        'login:login_button': 'Login',
        'login:logging_in': 'Logging in...',
        'login:guest_continue': 'Or continue as guest to use Generator',
        'login:registration_success': 'Registration successful! Please log in.',
        'login:partner_in_renewable': 'Your Partner in Renewable Energy'
    };
    return translations[key] || key;
  }

  return (
    <div className="flex h-screen bg-white">
      {/* Left Pane - Image Background */}
      <div className="w-3/5 bg-slate-950 relative hidden lg:block">
        {/* Placeholder for PH tropical rooftop PV image */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{ backgroundImage: 'url(/path-to-your/ph-rooftop-pv.jpg)' }}
        />
        <div className="relative z-10 flex flex-col justify-end h-full p-12 text-white">
          <h1 className="text-5xl font-bold mb-4">SOLARMALL PH</h1>
          <p className="text-2xl">{t('login:partner_in_renewable')}</p>
        </div>
      </div>

      {/* Right Pane - Login Form */}
      <div className="w-full lg:w-2/5 flex flex-col justify-center items-center p-8 sm:p-12">
        <div className="max-w-md w-full">
          <div className="flex justify-end mb-8">
            <button className="px-3 py-1 text-sm text-gray-600">English</button>
            <span className="mx-1 text-gray-400">|</span>
            <button className="px-3 py-1 text-sm text-gray-600">Filipino</button>
          </div>

          <h2 className="text-4xl font-bold mb-8 text-gray-900">{t('login:welcome_back')}</h2>

          {registrationSuccess && (
            <div className="mb-4 p-4 bg-green-100 text-green-800 rounded-md">
              {t('login:registration_success')}
            </div>
          )}
          
          {/* Tabs */}
          <div className="flex border-b mb-6">
            <button onClick={() => setLoginMethod('phone')} className={`px-6 py-2 -mb-px font-medium text-sm ${loginMethod === 'phone' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500'}`}>
              {t('login:phone_login')}
            </button>
            <button onClick={() => setLoginMethod('email')} className={`px-6 py-2 -mb-px font-medium text-sm ${loginMethod === 'email' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500'}`}>
              {t('login:email_login')}
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {error && <p className="mb-4 text-red-500 text-sm">{error}</p>}

            {loginMethod === 'phone' && (
              <>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2">{t('login:phone_number')}</label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 text-sm text-gray-900 bg-gray-200 border border-r-0 border-gray-300 rounded-l-md">
                      +63
                    </span>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-4 py-2 border rounded-r-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                      placeholder="912 345 6789"
                      required
                    />
                  </div>
                </div>
                <div className="mb-6">
                  <label className="block text-gray-700 text-sm font-bold mb-2">{t('login:otp')}</label>
                  <div className="flex items-center">
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full px-4 py-2 border rounded-l-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleGetOtp}
                      disabled={countdown > 0 || isSubmitting || phoneNumber.length < 10}
                      className="px-4 py-2 bg-gray-200 text-gray-800 rounded-r-md hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 whitespace-nowrap"
                    >
                      {countdown > 0 ? `${countdown}s` : t('login:get_otp')}
                    </button>
                  </div>
                </div>
              </>
            )}

            {loginMethod === 'email' && (
              <>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2">{t('login:email')}</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                    required
                  />
                </div>
                <div className="mb-6">
                  <label className="block text-gray-700 text-sm font-bold mb-2">{t('login:password')}</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                    required
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
            >
              {isSubmitting ? t('login:logging_in') : t('login:login_button')}
            </button>
          </form>
          
          <div className="mt-6 border-t pt-6 text-center">
            <Link href="/generator" className="text-sm text-gray-600 hover:text-blue-600">
              {t('login:guest_continue')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
