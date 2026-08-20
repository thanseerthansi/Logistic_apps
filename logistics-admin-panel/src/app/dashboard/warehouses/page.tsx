'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import EditWarehouseModal from '@/components/EditWarehouseModal';
import { api } from '@/lib/api';
import { Plus, Search, Warehouse, MapPin, Clock, Phone, Pencil } from 'lucide-react';

interface WarehouseItem {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  contactPerson: string;
  contactPhone: string;
  operatingHours: string;
  client?: {
    companyName: string;
  };
}

export default function WarehousesListPage() {
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseItem | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchWarehouses = async () => {
    setLoading(true);
    try {
      const res = await api.get('/warehouses', {
        params: { search: search || undefined },
      });
      setWarehouses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, [search]);

  const handleEditClick = (item: WarehouseItem) => {
    setSelectedWarehouse(item);
    setIsEditOpen(true);
  };

  return (
    <div>
      <Header title="Pickup Warehouses Directory" />

      <div className="mt-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by warehouse name, address, contact..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>

          <Link
            href="/dashboard/warehouses/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Pickup Warehouse</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-slate-400 font-medium">
              Loading warehouse hubs...
            </div>
          ) : warehouses.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 font-medium">
              No warehouses found.
            </div>
          ) : (
            warehouses.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
                        <Warehouse className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm leading-tight">{item.name}</h4>
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md inline-block mt-0.5">
                          {item.client?.companyName || 'Shared Platform Hub'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleEditClick(item)}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                      title="Edit Warehouse"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <span>{item.address}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.operatingHours}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.contactPerson} ({item.contactPhone})</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span>GPS: {item.lat.toFixed(4)}, {item.lng.toFixed(4)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <EditWarehouseModal
        isOpen={isEditOpen}
        warehouse={selectedWarehouse}
        onClose={() => setIsEditOpen(false)}
        onSuccess={fetchWarehouses}
      />
    </div>
  );
}
