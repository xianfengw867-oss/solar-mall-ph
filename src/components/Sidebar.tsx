
'use client'

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { toKebabCase } from '@/utilities/format';

interface MenuItem {
  title: string;
  path: string;
  icon: string; // Placeholder for now
}

interface SidebarProps {
  menuItems: MenuItem[];
  userRole: string;
}

export const Sidebar = ({ menuItems, userRole }: SidebarProps) => {
  const pathname = usePathname();
  const rolePath = toKebabCase(userRole);

  return (
    <aside className="w-64 bg-gray-800 text-white flex flex-col">
      <div className="p-4 font-bold text-2xl border-b border-gray-700">SOLARMALL</div>
      <nav className="mt-4">
        <ul>
          {menuItems.map((item) => {
            const fullPath = `/user/${rolePath}${item.path}`;
            const isActive = pathname === fullPath;

            return (
              <li key={item.path} className="px-2">
                <Link href={fullPath} className={`flex items-center p-3 rounded-lg transition-colors ${isActive ? 'bg-blue-600' : 'hover:bg-gray-700'}`}>
                    {/* Icon would go here */}
                    <span className="ml-3">{item.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};
