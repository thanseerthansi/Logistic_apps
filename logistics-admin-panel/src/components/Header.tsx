'use client';

import { useEffect, useState } from 'react';
import { getUserData, UserData } from '@/lib/auth';
import { User, Bell } from 'lucide-react';

export default function Header({ title }: { title?: string }) {
  const [user, setUser] = useState<UserData | null>(null);

  useEffect(() => {
    setUser(getUserData());
  }, []);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-sm sticky top-0 z-10">
      <div>
        <h2 className="text-lg font-bold text-slate-800 tracking-tight">{title || 'Dashboard Overview'}</h2>
      </div>

      <div className="flex items-center gap-4">
        {/* User Badge */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-semibold text-xs">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-semibold text-slate-800 leading-tight">{user?.name || 'Administrator'}</p>
            <p className="text-[10px] text-slate-500 font-medium uppercase">{user?.role || user?.userType || 'Super Admin'}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
