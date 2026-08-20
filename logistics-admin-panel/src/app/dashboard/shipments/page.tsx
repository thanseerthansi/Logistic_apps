'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import EditShipmentModal from '@/components/EditShipmentModal';
import CreateShipmentModal from '@/components/CreateShipmentModal';
import { api } from '@/lib/api';
import { Search, Package, Eye, MapPin, Calendar, Weight, ArrowRight, Plus, Pencil } from 'lucide-react';

interface Shipment {
  id: string;
  orderRefNumber: string;
  goodsDescription: string;
  weightKg: number;
  volumeM3: number;
  packageCount: number;
  packageType: string;
  requestedPickupDate: string;
  requestedPickupWindow: string;
  status: string;
  priority: string;
  specialInstructions?: string;
  estimatedPrice: number;
  createdAt: string;
  client: {
    companyName: string;
  };
  pickupWarehouse: {
    name: string;
    address: string;
  };
  dropoffAddress: {
    label: string;
    address: string;
  };
}

export default function ShipmentsListPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetchShipments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/shipments', {
        params: {
          status: statusFilter || undefined,
          search: search || undefined,
        },
      });
      setShipments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, [statusFilter, search]);

  const handleEditClick = (s: Shipment) => {
    setSelectedShipment(s);
    setIsEditOpen(true);
  };

  return (
    <div>
      <Header title="Shipments Queue & Orders" />

      <div className="mt-6 space-y-5">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by order reference or goods description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="ARRIVED_AT_PICKUP">ARRIVED AT PICKUP</option>
              <option value="PICKED_UP">PICKED UP</option>
              <option value="OUT_FOR_DELIVERY">OUT FOR DELIVERY</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="FAILED_DELIVERY">FAILED DELIVERY</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>+ Create Shipment / Booking</span>
            </button>

            <Link
              href="/dashboard/dispatch"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/20 transition-all"
            >
              <span>Go to Dispatch Board</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* List View */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Ref # & Client</th>
                  <th className="py-3.5 px-5">Goods & Weight</th>
                  <th className="py-3.5 px-5">Pickup & Dropoff Route</th>
                  <th className="py-3.5 px-5">Estimated Cost</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      Loading shipments queue...
                    </td>
                  </tr>
                ) : shipments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      No shipments found matching filters.
                    </td>
                  </tr>
                ) : (
                  shipments.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 font-mono text-sm">{s.orderRefNumber}</div>
                            <div className="text-xs text-slate-500">{s.client.companyName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 space-y-1">
                        <div className="font-medium text-slate-800">{s.goodsDescription}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Weight className="w-3.5 h-3.5 text-slate-400" />
                          <span>{s.weightKg} kg ({s.volumeM3} m³) • {s.packageCount} {s.packageType}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="font-semibold">{s.pickupWarehouse?.name || 'Custom Pickup'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 pl-3">
                          <span className="text-slate-400">→</span>
                          <span>{s.dropoffAddress?.label || s.dropoffAddress?.address || 'Custom Delivery'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-800">${Number(s.estimatedPrice).toFixed(2)}</span>
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-4 px-5 text-right space-x-2">
                        <button
                          onClick={() => handleEditClick(s)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5 text-slate-500" />
                          <span>Edit</span>
                        </button>
                        <Link
                          href={`/dashboard/shipments/${s.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Timeline</span>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <EditShipmentModal
        isOpen={isEditOpen}
        shipment={selectedShipment}
        onClose={() => setIsEditOpen(false)}
        onSuccess={fetchShipments}
      />

      <CreateShipmentModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchShipments}
      />
    </div>
  );
}
