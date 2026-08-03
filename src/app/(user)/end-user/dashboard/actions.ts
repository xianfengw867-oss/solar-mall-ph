
'use server';

import { getPayload } from 'payload';
import { cookies } from 'next/headers';
import { unstable_noStore as noStore } from 'next/cache';
import { verifyAndHealUserAssets } from '@/utilities/assetService';

// Mocks a logged-in End User
async function getAuthenticatedUser(token: string | undefined) {
  if (!token) return null;
  // In a real app, this would be a secure lookup.
  return { id: 'mock_end_user_id', role: 'END_USER' };
}

/**
 * Generates a mock power curve for the last 7 days.
 * Creates a bell-like curve for each day between 7:00 and 18:00.
 */
function generatePowerCurve() {
  const data = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dayLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    // Simulate peak power generation around noon
    const peakPower = 3 + Math.random() * 2; // Random peak between 3 and 5 kW
    const power = Math.max(0, peakPower * Math.sin(((18 - 7) / 12) * Math.PI)); // Simplified sine curve

    data.push({
      name: dayLabel,
      'Power (kW)': parseFloat(power.toFixed(2)),
    });
  }
  return data;
}

export async function getDashboardData() {
  noStore(); // Ensure data is fetched on every request
  const token = cookies().get('payload-token')?.value;
  const payload = await getPayload();

  const user = await getAuthenticatedUser(token);

  if (!user || user.role !== 'END_USER') {
    return { error: 'Unauthorized or not an End User.' };
  }

  try {
    // Heal assets and get the correct balance
    const { status, correctBalance } = await verifyAndHealUserAssets(user.id, payload);

    // Get power curve data
    const powerCurve = generatePowerCurve();

    return {
      points: {
        balance: correctBalance,
        healed: status === 'healed',
      },
      powerCurve,
    };

  } catch (error) {
    console.error(`Error fetching dashboard data for ${user.id}:`, error);
    return { error: 'Failed to load dashboard data.' };
  }
}
