
'use client'

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

const RegisterPage = () => {
  const router = useRouter();
  
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    companyName: '',
    taxId: ''
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mock i18n function
  const t = (key: string, params?: { [key: string]: string | number }) => {
    const translations: { [key: string]: string } = {
        'register:create_account': 'Create an Account',
        'register:choose_role': 'Choose your role to get started',
        'register:end_user': 'End User',
        'register:end_user_desc': 'For personal residential or small commercial use.',
        'register:channel_partner': 'Channel Partner',
        'register:channel_partner_desc': 'For businesses who want to resell and install solar solutions.',
        'register:distributor': 'Distributor',
        'register:distributor_desc': 'For wholesale partners purchasing in bulk.',
        'register:sales_rep': 'Sales Rep',
        'register:sales_rep_desc': 'Join our team to promote and earn from solar energy solutions.',
        'register:email': 'Email Address',
        'register:password': 'Password',
        'register:company_name': 'Company Name',
        'register:tax_id': 'Tax ID (TIN)',
        'register:submit_button': 'Create Account',
        'register:registering': 'Registering...',
        'register:review_title': 'Account Under Review',
        'register:review_message': 'Thank you for registering. Your account is currently under review, which may take up to 24 hours. You will be notified by email upon approval.',
        'register:back_to_home': 'Back to Homepage',
    };
    let text = translations[key] || key;
    if (params) {
        Object.keys(params).forEach(p => {
            text = text.replace(`{{${p}}}`, String(params[p]));
        });
    }
    return text;
  }

  const handleRoleSelect = (selectedRole: string) => {
    setRole(selectedRole);
    setStep(2);
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    const registrationData = { ...formData, role };

    try {
      // Mock API call
      console.log("Submitting registration:", registrationData);
      const response = await new Promise<{ ok: boolean, data: any }>((resolve) =>
        setTimeout(() => {
           resolve({ ok: true, data: { doc: { accountStatus: (role === 'CHANNEL_PARTNER' || role === 'DEALER') ? 'pending' : 'active' } } });
        }, 1000)
      );
      
      if (!response.ok) {
        throw new Error('Registration failed.');
      }

      if (response.data.doc.accountStatus === 'pending') {
        setStep(3); // Go to 'under review' page
      } else {
        router.push('/login?registration=success');
      }

    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const renderStep = () => {
    switch(step) {
      case 1:
        return (
          <div>
            <h2 className="text-3xl font-bold mb-2 text-gray-900">{t('register:create_account')}</h2>
            <p className="text-gray-600 mb-8">{t('register:choose_role')}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <RoleCard role="END_USER" title={t('register:end_user')} description={t('register:end_user_desc')} onSelect={handleRoleSelect} />
              <RoleCard role="CHANNEL_PARTNER" title={t('register:channel_partner')} description={t('register:channel_partner_desc')} onSelect={handleRoleSelect} />
              <RoleCard role="DEALER" title={t('register:distributor')} description={t('register:distributor_desc')} onSelect={handleRoleSelect} />
              <RoleCard role="SALES_REP" title={t('register:sales_rep')} description={t('register:sales_rep_desc')} onSelect={handleRoleSelect} />
            </div>
          </div>
        );
      case 2:
        return (
          <div>
            <button onClick={() => setStep(1)} className="text-sm text-blue-600 mb-4">&larr; Back to role selection</button>
            <h2 className="text-3xl font-bold mb-6 text-gray-900">{t('register:create_account')}</h2>
            <form onSubmit={handleSubmit}>
              {error && <p className="mb-4 text-red-500 text-sm">{error}</p>}
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">{t('register:email')}</label>
                <input type="email" name="email" onChange={handleChange} className="w-full px-4 py-2 border rounded-md" required />
              </div>
              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-bold mb-2">{t('register:password')}</label>
                <input type="password" name="password" onChange={handleChange} className="w-full px-4 py-2 border rounded-md" required />
              </div>
              {(role === 'CHANNEL_PARTNER' || role === 'DEALER') && (
                <>
                  <div className="mb-4">
                    <label className="block text-gray-700 text-sm font-bold mb-2">{t('register:company_name')}</label>
                    <input type="text" name="companyName" onChange={handleChange} className="w-full px-4 py-2 border rounded-md" required />
                  </div>
                  <div className="mb-6">
                    <label className="block text-gray-700 text-sm font-bold mb-2">{t('register:tax_id')}</label>
                    <input type="text" name="taxId" onChange={handleChange} className="w-full px-4 py-2 border rounded-md" />
                  </div>
                </>
              )}
              <button type="submit" disabled={isSubmitting} className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-md">
                {isSubmitting ? t('register:registering') : t('register:submit_button')}
              </button>
            </form>
          </div>
        );
      case 3:
        return (
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">{t('register:review_title')}</h2>
            <p className="text-gray-600">{t('register:review_message')}</p>
            <button onClick={() => router.push('/')} className="w-full mt-6 py-2 px-4 bg-blue-600 text-white font-semibold rounded-md">
              {t('register:back_to_home')}
            </button>
          </div>
        );
    }
  }

  return (
    <div className="flex h-screen bg-white">
      <div className="w-3/5 bg-slate-950 relative hidden lg:block">
        {/* Placeholder for image */}
      </div>
      <div className="w-full lg:w-2/5 flex flex-col justify-center items-center p-8 sm:p-12">
        <div className="max-w-md w-full">
          {renderStep()}
        </div>
      </div>
    </div>
  );
};

const RoleCard = ({ role, title, description, onSelect }: { role: string; title: string; description: string; onSelect: (role: string) => void }) => (
  <div onClick={() => onSelect(role)} className="p-6 border rounded-lg hover:border-blue-600 hover:shadow-lg cursor-pointer transition-all">
    <h3 className="font-bold text-lg mb-2">{title}</h3>
    <p className="text-sm text-gray-600">{description}</p>
  </div>
);

export default RegisterPage;
