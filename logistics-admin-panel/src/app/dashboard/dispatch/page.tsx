'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { Kanban, Plus, Truck, Users, Weight, Box, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface Shipment {
  id: string;
  orderRefNumber: string;
  goodsDescription: string;
  weightKg: number;
  volumeM3: number;
  status: string;
  client: { companyName: string };
  pickupWarehouse: { name: string };
  dropoffAddress: { label: string };
}

interface Vehicle {
  id: string;
  plateNumber: string;
  type: string;
  capacityKg: number;
  capacityM3: number;
  status: string;
}

interface Driver {
  id: string;
  name: string;
  phone: string;
  status: string;
}

export default function DispatchBoardPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);

  // Dispatch Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedShipmentIds, setSelectedShipmentIds] = useState<string[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [dispatchError, setDispatchError] = useState('');
  const [dispatchSuccess, setDispatchSuccess] = useState('');
  const [dispatching, setDispatching] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [shipmentsRes, vehiclesRes, driversRes] = await Promise.all([
        api.get('/shipments'),
        api.get('/vehicles'),
        api.get('/drivers'),
      ]);
      setShipments(shipmentsRes.data);
      setVehicles(vehiclesRes.data);
      setDrivers(driversRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter columns
  const pendingShipments = shipments.filter((s) => s.status === 'PENDING');
  const assignedShipments = shipments.filter((s) => s.status === 'ASSIGNED');
  const inProgressShipments = shipments.filter((s) =>
    ['ARRIVED_AT_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'ARRIVED_AT_DESTINATION'].includes(s.status),
  );
  const completedShipments = shipments.filter((s) => s.status === 'DELIVERED');

  // Selected Vehicle specs
  const targetVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const selectedShipmentObjects = shipments.filter((s) => selectedShipmentIds.includes(s.id));
  const totalWeight = selectedShipmentObjects.reduce((sum, s) => sum + s.weightKg, 0);
  const totalVolume = selectedShipmentObjects.reduce((sum, s) => sum + s.volumeM3, 0);

  const isOverweight = targetVehicle ? totalWeight > targetVehicle.capacityKg : false;
  const isOvervolume = targetVehicle ? totalVolume > targetVehicle.capacityM3 : false;

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatchError('');
    setDispatchSuccess('');
    setDispatching(true);

    if (selectedShipmentIds.length === 0) {
      setDispatchError('Select at least one shipment to assign.');
      setDispatching(false);
      return;
    }

    if (isOverweight || isOvervolume) {
      setDispatchError('Cannot assign: Selected shipments exceed vehicle capacity!');
      setDispatching(false);
      return;
    }

    try {
      const res = await api.post('/trips', {
        driverId: selectedDriverId,
        vehicleId: selectedVehicleId,
        shipmentIds: selectedShipmentIds,
      });

      setDispatchSuccess(`Trip ${res.data.trip.tripNumber} successfully created and assigned!`);
      setTimeout(() => {
        setIsModalOpen(false);
        setSelectedShipmentIds([]);
        setSelectedVehicleId('');
        setSelectedDriverId('');
        fetchData();
      }, 1200);
    } catch (err: any) {
      setDispatchError(err.response?.data?.message || 'Failed to assign trip.');
    } finally {
      setDispatching(false);
    }
  };

  const toggleShipmentSelection = (id: string) => {
    if (selectedShipmentIds.includes(id)) {
      setSelectedShipmentIds(selectedShipmentIds.filter((item) => item !== id));
    } else {
      setSelectedShipmentIds([...selectedShipmentIds, id]);
    }
  };

  return (
    <div>
      <Header title="Kanban Dispatch Board" />

      <div className="mt-6 space-y-6">
        {/* Banner & Trigger */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider">
              <Kanban className="w-4 h-4" />
              <span>Fleet Dispatch Engine</span>
            </div>
            <h3 className="text-xl font-bold text-white mt-1">Multi-Stop Shipment Dispatching</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Assign pending shipments to fleet vehicles with automatic real-time capacity checks (weight & volume).
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Trip & Assign Fleet</span>
          </button>
        </div>

        {/* Kanban Board Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
          {/* Pending Column */}
          <div className="bg-slate-100/70 rounded-2xl p-4 border border-slate-200 space-y-3 min-h-[500px]">
            <div className="flex items-center justify-between font-bold text-xs text-amber-700 uppercase tracking-wider px-1">
              <span>PENDING ({pendingShipments.length})</span>
            </div>

            {pendingShipments.map((s) => (
              <div key={s.id} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 font-mono text-xs">{s.orderRefNumber}</span>
                  <StatusBadge status={s.status} />
                </div>
                <div className="text-xs font-semibold text-slate-700">{s.goodsDescription}</div>
                <div className="text-[11px] text-slate-500">Client: {s.client.companyName}</div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                  <span>{s.weightKg} kg</span>
                  <span>{s.volumeM3} m³</span>
                </div>
              </div>
            ))}
          </div>

          {/* Assigned Column */}
          <div className="bg-slate-100/70 rounded-2xl p-4 border border-slate-200 space-y-3 min-h-[500px]">
            <div className="flex items-center justify-between font-bold text-xs text-blue-700 uppercase tracking-wider px-1">
              <span>ASSIGNED ({assignedShipments.length})</span>
            </div>

            {assignedShipments.map((s) => (
              <div key={s.id} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 font-mono text-xs">{s.orderRefNumber}</span>
                  <StatusBadge status={s.status} />
                </div>
                <div className="text-xs font-semibold text-slate-700">{s.goodsDescription}</div>
                <div className="text-[11px] text-slate-500">Client: {s.client.companyName}</div>
              </div>
            ))}
          </div>

          {/* In Progress Column */}
          <div className="bg-slate-100/70 rounded-2xl p-4 border border-slate-200 space-y-3 min-h-[500px]">
            <div className="flex items-center justify-between font-bold text-xs text-indigo-700 uppercase tracking-wider px-1">
              <span>IN TRANSIT ({inProgressShipments.length})</span>
            </div>

            {inProgressShipments.map((s) => (
              <div key={s.id} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 font-mono text-xs">{s.orderRefNumber}</span>
                  <StatusBadge status={s.status} />
                </div>
                <div className="text-xs font-semibold text-slate-700">{s.goodsDescription}</div>
                <div className="text-[11px] text-slate-500">Route: {s.pickupWarehouse.name} → {s.dropoffAddress.label}</div>
              </div>
            ))}
          </div>

          {/* Completed Column */}
          <div className="bg-slate-100/70 rounded-2xl p-4 border border-slate-200 space-y-3 min-h-[500px]">
            <div className="flex items-center justify-between font-bold text-xs text-emerald-700 uppercase tracking-wider px-1">
              <span>DELIVERED ({completedShipments.length})</span>
            </div>

            {completedShipments.map((s) => (
              <div key={s.id} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 font-mono text-xs">{s.orderRefNumber}</span>
                  <StatusBadge status={s.status} />
                </div>
                <div className="text-xs font-semibold text-slate-700">{s.goodsDescription}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dispatch Assignment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Create Trip & Validate Capacity</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {dispatchError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{dispatchError}</span>
              </div>
            )}

            {dispatchSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{dispatchSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateTrip} className="space-y-4">
              {/* Select Pending Shipments */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">Select Pending Shipments</label>
                <div className="max-h-40 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                  {pendingShipments.length === 0 ? (
                    <div className="text-xs text-slate-400 font-medium">No pending shipments to assign.</div>
                  ) : (
                    pendingShipments.map((s) => (
                      <label key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selectedShipmentIds.includes(s.id)}
                            onChange={() => toggleShipmentSelection(s.id)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <div>
                            <span className="font-bold text-xs text-slate-800 font-mono">{s.orderRefNumber}</span>
                            <span className="text-xs text-slate-500 block">{s.goodsDescription} ({s.client.companyName})</span>
                          </div>
                        </div>
                        <div className="text-right text-[11px] font-semibold text-slate-600">
                          {s.weightKg} kg • {s.volumeM3} m³
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {/* Select Vehicle & Driver */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Select Fleet Vehicle</label>
                  <select
                    required
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Choose Vehicle...</option>
                    {vehicles.filter(v => v.status === 'AVAILABLE').map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plateNumber} ({v.type}) — Max {v.capacityKg}kg / {v.capacityM3}m³
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Select Driver</label>
                  <select
                    required
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Choose Driver...</option>
                    {drivers.filter(d => d.status !== 'ON_TRIP').map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Capacity Validation Calculator Banner */}
              {targetVehicle && (
                <div className={`p-4 rounded-xl border ${isOverweight || isOvervolume ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'} space-y-2 text-xs`}>
                  <div className="font-bold flex items-center justify-between">
                    <span>Live Vehicle Capacity Check ({targetVehicle.plateNumber})</span>
                    <span>{isOverweight || isOvervolume ? 'OVERLOAD REJECTED' : 'CAPACITY VALIDATED OK'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="block text-[11px] opacity-75">Combined Weight</span>
                      <span className="font-bold">{totalWeight} kg / Limit {targetVehicle.capacityKg} kg</span>
                    </div>
                    <div>
                      <span className="block text-[11px] opacity-75">Combined Volume</span>
                      <span className="font-bold">{totalVolume} m³ / Limit {targetVehicle.capacityM3} m³</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatching || isOverweight || isOvervolume || selectedShipmentIds.length === 0}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
                >
                  {dispatching ? 'Assigning...' : 'Confirm Dispatch & Create Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
