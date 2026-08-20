'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Kanban,
  MapPin,
  Building2,
  Warehouse,
  Truck,
  Users,
  FileText,
  DollarSign,
  LogOut,
} from 'lucide-react';
import { logout } from '@/lib/auth';

const operationsNav = [
  { name: 'Dashboard Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Shipments Queue', href: '/dashboard/shipments', icon: Package },
  { name: 'Dispatch Board', href: '/dashboard/dispatch', icon: Kanban },
  { name: 'Live Fleet Tracking', href: '/dashboard/tracking', icon: MapPin },
];

const masterNav = [
  { name: 'Clients Directory', href: '/dashboard/clients', icon: Building2 },
  { name: 'Pickup Warehouses', href: '/dashboard/warehouses', icon: Warehouse },
  { name: 'Fleet Vehicles', href: '/dashboard/vehicles', icon: Truck },
  { name: 'Drivers Roster', href: '/dashboard/drivers', icon: Users },
];

const financeNav = [
  { name: 'Invoices & Credit', href: '/dashboard/invoices', icon: FileText },
  { name: 'Pricing & Rates', href: '/dashboard/pricing', icon: DollarSign },
];

export default function Sidebar() {
  const pathname = usePathname();

  const renderNavGroup = (title: string, items: typeof operationsNav) => (
    <div className="space-y-1">
      <div className="px-3 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));

        return (
          <Link
            key={item.name}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              isActive
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
            }`}
          >
            <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <aside className="w-64 bg-zinc-900 text-zinc-300 flex flex-col min-h-screen border-r border-zinc-800 shrink-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-zinc-800 bg-zinc-950/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-600/30">
            LF
          </div>
          <div>
            <h1 className="font-bold text-white tracking-wide text-sm">LOGIFLOW TMS</h1>
            <p className="text-[10px] text-indigo-400 font-medium tracking-wider uppercase">Enterprise Dispatch</p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
        {renderNavGroup('Operations Engine', operationsNav)}
        {renderNavGroup('Master Data', masterNav)}
        {renderNavGroup('Finance & Billing', financeNav)}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out Console</span>
        </button>
      </div>
    </aside>
  );
}
