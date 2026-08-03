import React from 'react';

export const Header = ({ customer }: { customer: any }) => {
  return (
    <header className="bg-white shadow-md p-4 flex justify-between items-center">
      <h1 className="text-xl font-bold">Dashboard</h1>
      <div>Welcome, {customer?.email}</div>
    </header>
  );
};
