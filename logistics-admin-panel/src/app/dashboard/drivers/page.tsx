'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import EditDriverModal from '@/components/EditDriverModal';
import { api } from '@/lib/api';
import { Plus, Search, Users, Phone, FileCheck, Star, Truck, Pencil } from 'lucide-react';

interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  status: string;
  ratingAvg: number;
  assignedVehicle?: {
    id: string;
    plateNumber: string;
    type: string;
  } | null;
  _count?: {
    trips: number;
  };
}

export default function DriversListPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/drivers', {
        params: { search: search || undefined },
      });
      setDrivers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, [search]);

  const handleEditClick = (driver: Driver) => {
    setSelectedDriver(driver);
    setIsEditOpen(true);
  };

  return (
    <div>
      <Header title="Driver Roster Directory" />

      <div className="mt-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by driver name, phone, license..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>

          <Link
            href="/dashboard/drivers/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Onboard New Driver</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Driver Name</th>
                  <th className="py-3.5 px-5">Phone & License</th>
                  <th className="py-3.5 px-5">Assigned Vehicle</th>
                  <th className="py-3.5 px-5">Rating</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      Loading driver roster...
                    </td>
                  </tr>
                ) : drivers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      No drivers found.
                    </td>
                  </tr>
                ) : (
                  drivers.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800">{d.name}</div>
                            <div className="text-[10px] text-slate-400">{d._count?.trips || 0} Total Trips</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{d.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                          <FileCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{d.licenseNumber}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        {d.assignedVehicle ? (
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                            <Truck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{d.assignedVehicle.plateNumber} ({d.assignedVehicle.type})</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No Assigned Vehicle</span>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{d.ratingAvg ? d.ratingAvg.toFixed(1) : '5.0'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          onClick={() => handleEditClick(d)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5 text-slate-500" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <EditDriverModal
        isOpen={isEditOpen}
        driver={selectedDriver}
        onClose={() => setIsEditOpen(false)}
        onSuccess={fetchDrivers}
      />
    </div>
  );
}
