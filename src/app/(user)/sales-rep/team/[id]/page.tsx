import React from 'react';
import { getCustomerDetail } from '../actions';

const CustomerDetailPage = async ({ params }: { params: { id: string } }) => {
  const { customer, creditLogs, plants, error } = await getCustomerDetail(params.id);

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  if (!customer) {
    return <div className="p-4">Customer not found.</div>;
  }

  const totalCapacity = plants.reduce((sum: number, plant: any) => sum + (plant.plant_data?.capacity || 0), 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{customer.name || customer.email}</h1>
        <p className="text-gray-500">{customer.role}</p>
      </div>

      {/* Asset Snapshot */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-2">积分快照</h3>
          <p className="text-3xl font-bold text-blue-600">{customer.points_snapshot?.toLocaleString() || 0}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-2">装机总容量 (kWp)</h3>
          <p className="text-3xl font-bold text-green-600">{totalCapacity.toLocaleString()}</p>
        </div>
      </div>

      {/* Recent Credit Logs */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="font-bold text-lg mb-4">最近 5 条积分流水</h3>
        <ul>
          {creditLogs.map((log: any) => (
            <li key={log.id} className="flex justify-between items-center border-b py-2">
              <div>
                <p className="font-semibold">{log.reason}</p>
                <p className="text-sm text-gray-500">{new Date(log.createdAt).toLocaleString()}</p>
              </div>
              <p className={`font-bold ${log.changeAmount >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {log.changeAmount > 0 ? '+' : ''}{log.changeAmount}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CustomerDetailPage;
