
'use client'

import React, { useEffect, useState } from 'react';

const UserLayoutClient = ({ children, customer }: { children: React.ReactNode, customer: any }) => {
  const [showModal, setShowModal] = useState(false);
  const [tempScheme, setTempScheme] = useState(null);

  useEffect(() => {
    const storedScheme = localStorage.getItem('tempScheme');
    if (storedScheme && customer) {
      setTempScheme(JSON.parse(storedScheme));
      setShowModal(true);
    }
  }, [customer]);

  const handleLinkScheme = async () => {
    // Mock API call to link scheme
    console.log('Linking scheme to user:', customer.id, tempScheme);
    localStorage.removeItem('tempScheme');
    setShowModal(false);
    // Optionally, show a success message
  };

  const handleCloseModal = () => {
    // Optionally, ask user if they want to discard the scheme
    localStorage.removeItem('tempScheme');
    setShowModal(false);
  };

  const t = (key: string) => {
      const translations: { [key: string]: string } = {
          'modal:unsaved_proposal_title': 'Unsaved Proposal Found',
          'modal:unsaved_proposal_message': 'You have an unsaved proposal. Would you like to link it to your account?',
          'modal:link_button': 'Yes, Link It',
          'modal:discard_button': 'No, Discard',
      };
      return translations[key] || key;
  }

  return (
    <>
      {children}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
          <div className="bg-white p-8 rounded-lg shadow-xl max-w-sm w-full">
            <h2 className="text-xl font-bold mb-4">{t('modal:unsaved_proposal_title')}</h2>
            <p className="mb-6 text-gray-700">{t('modal:unsaved_proposal_message')}</p>
            <div className="flex justify-end gap-4">
              <button onClick={handleCloseModal} className="px-4 py-2 rounded-md text-gray-600 hover:bg-gray-100">
                {t('modal:discard_button')}
              </button>
              <button onClick={handleLinkScheme} className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">
                {t('modal:link_button')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UserLayoutClient;
