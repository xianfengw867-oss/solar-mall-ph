import React from 'react';
import Link from 'next/link';
import { getMyTeam } from './actions';

const TeamPage = async () => {
  const { data: customers, error } = await getMyTeam();

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  if (!customers || customers.length === 0) {
    return <div className="p-4">You have no customers assigned.</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">My Team</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {customers.map((customer: any) => (
          <div key={customer.id} className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow">
            <h2 className="text-xl font-bold mb-2">{customer.name || customer.email}</h2>
            <p className="text-gray-600 mb-1">Level: <span className="font-semibold">{customer.tier_level || 'N/A'}</span></p>
            <p className="text-gray-600 mb-4">Role: <span className="font-semibold">{customer.role}</span></p>
            {/* Placeholder for plant count */}
            <p className="text-gray-600 mb-4">电站总数: 0</p> 
            <Link href={`/user/sales-rep/team/${customer.id}`}>
              <a className="text-blue-600 hover:underline font-semibold">
                一键穿透 →
              </a>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeamPage;
