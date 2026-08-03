import React from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { MENU_CONFIG } from '@/constants/menu';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import UserLayoutClient from './UserLayoutClient';

const UserLayout = async ({ children }: { children: React.ReactNode }) => {
  const cookieStore = await cookies();
  const payloadToken = cookieStore.get("payload-token")?.value;

  if (!payloadToken) {
    return redirect('/login');
  }

  const serverURL = process.env.NEXT_PUBLIC_SERVER_URL;
  if (!serverURL) {
    console.error("CRITICAL: NEXT_PUBLIC_SERVER_URL is not set. Cannot authenticate user.");
    return redirect("/login?error=server_misconfigured");
  }

  let customer;

  try {
    const meResponse = await fetch(`${serverURL}/api/customers/me`, {
      headers: {
        Authorization: `JWT ${payloadToken}`,
      },
      cache: 'no-store',
    });

    if (!meResponse.ok) {
      return redirect('/login?error=invalid_token');
    }

    const meData = await meResponse.json();
    customer = meData.user;

  } catch (error) {
    console.error('Layout fetch error:', error);
    return redirect('/login?error=server_error');
  }

  if (!customer) {
    return redirect('/login');
  }

  const accessibleMenu = MENU_CONFIG.filter(item => item.roles.includes(customer.role));

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar menuItems={accessibleMenu} userRole={customer.role} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header customer={customer} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-200 p-8">
          <UserLayoutClient customer={customer}>
            {children}
          </UserLayoutClient>
        </main>
      </div>
    </div>
  );
};

export default UserLayout;
