import React from 'react';
import { getDashboardData } from './actions';
import { PowerChart } from '@/components/PowerChart'; // This will be a new client component

const EndUserDashboardPage = async () => {
  const { points, powerCurve, error } = await getDashboardData();

  const CheckmarkIcon = () => (
    <svg className="w-5 h-5 text-green-500 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
    </svg>
  );

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-3xl font-bold">My Dashboard</h1>

      {/* Asset Card */}
      <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm">
        <div className="flex items-center mb-2">
          <h3 className="font-bold text-lg">可用积分 (Points Balance)</h3>
          {points.healed && <div title="账户已通过账本校验"><CheckmarkIcon /></div>}
        </div>
        <p className="text-4xl font-bold text-blue-600">{points.balance?.toLocaleString() || 0}</p>
        {points.healed && <p className="text-xs text-green-600 mt-2">账户余额已自动校准。</p>}
      </div>

      {/* Power Generation Chart */}
      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h3 className="font-bold text-lg mb-4">最近7天发电趋势</h3>
        <div style={{ height: 300 }}>
          <PowerChart data={powerCurve} />
        </div>
      </div>
    </div>
  );
};

export default EndUserDashboardPage;
