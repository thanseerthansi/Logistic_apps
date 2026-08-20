'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import EditVehicleModal from '@/components/EditVehicleModal';
import { api } from '@/lib/api';
import { Plus, Search, Truck, Weight, Box, UserCheck, Pencil } from 'lucide-react';

interface Vehicle {
  id: string;
  plateNumber: string;
  type: string;
  capacityKg: number;
  capacityM3: number;
  status: string;
  ownedBy: string;
  assignedDriver?: {
    id: string;
    name: string;
    phone: string;
  } | null;
}

export default function VehiclesListPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vehicles', {
        params: { search: search || undefined },
      });
      setVehicles(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, [search]);

  const handleEditClick = (v: Vehicle) => {
    setSelectedVehicle(v);
    setIsEditOpen(true);
  };

  return (
    <div>
      <Header title="Fleet Vehicles Directory" />

      <div className="mt-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by plate number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>

          <Link
            href="/dashboard/vehicles/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-amber-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle to Fleet</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Plate & Type</th>
                  <th className="py-3.5 px-5">Capacity Specs</th>
                  <th className="py-3.5 px-5">Ownership</th>
                  <th className="py-3.5 px-5">Assigned Driver</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      Loading fleet list...
                    </td>
                  </tr>
                ) : vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      No vehicles found.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 font-mono text-base">{v.plateNumber}</div>
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded uppercase">
                              {v.type}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                          <Weight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Max Weight: {v.capacityKg} kg</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Box className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Max Volume: {v.capacityM3} m³</span>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {v.ownedBy}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        {v.assignedDriver ? (
                          <div className="flex items-center gap-2 text-xs">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="font-semibold text-slate-800">{v.assignedDriver.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          onClick={() => handleEditClick(v)}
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

      <EditVehicleModal
        isOpen={isEditOpen}
        vehicle={selectedVehicle}
        onClose={() => setIsEditOpen(false)}
        onSuccess={fetchVehicles}
      />
    </div>
  );
}
