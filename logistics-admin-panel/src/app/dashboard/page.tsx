'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { Building2, Warehouse, Truck, Users, ArrowUpRight } from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    clientsCount: 0,
    warehousesCount: 0,
    vehiclesCount: 0,
    driversCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        const [clientsRes, warehousesRes, vehiclesRes, driversRes] = await Promise.all([
          api.get('/clients').catch(() => ({ data: [] })),
          api.get('/warehouses').catch(() => ({ data: [] })),
          api.get('/vehicles').catch(() => ({ data: [] })),
          api.get('/drivers').catch(() => ({ data: [] })),
        ]);

        setStats({
          clientsCount: clientsRes.data.length || 0,
          warehousesCount: warehousesRes.data.length || 0,
          vehiclesCount: vehiclesRes.data.length || 0,
          driversCount: driversRes.data.length || 0,
        });
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardStats();
  }, []);

  const cards = [
    { title: 'Registered Clients', value: stats.clientsCount, href: '/dashboard/clients', icon: Building2, color: 'bg-blue-500' },
    { title: 'Pickup Warehouses', value: stats.warehousesCount, href: '/dashboard/warehouses', icon: Warehouse, color: 'bg-emerald-500' },
    { title: 'Fleet Vehicles', value: stats.vehiclesCount, href: '/dashboard/vehicles', icon: Truck, color: 'bg-amber-500' },
    { title: 'Drivers Roster', value: stats.driversCount, href: '/dashboard/drivers', icon: Users, color: 'bg-indigo-500' },
  ];

  return (
    <div>
      <Header title="Dashboard Overview" />

      <div className="mt-6 space-y-6">
        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div key={card.title} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.title}</span>
                    <div className={`w-9 h-9 rounded-xl ${card.color} text-white flex items-center justify-center shadow-md`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3 text-2xl font-bold text-slate-800">
                    {loading ? '...' : card.value}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <Link href={card.href} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                    <span>Manage Module</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Info Banner */}
        <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold">Master Data Operations Ready</h3>
            <p className="text-xs text-indigo-200 mt-1 max-w-xl">
              Create and manage B2B Client accounts, Saved Pickup Warehouses, Fleet Vehicles, and Driver rosters.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/dashboard/clients/create"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              + New Client
            </Link>
            <Link
              href="/dashboard/vehicles/create"
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
            >
              + Add Vehicle
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
