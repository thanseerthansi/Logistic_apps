'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { X, Truck, Loader2 } from 'lucide-react';

interface DriverOption {
  id: string;
  name: string;
  phone: string;
}

interface VehicleData {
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
  } | null;
}

interface Props {
  isOpen: boolean;
  vehicle: VehicleData | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditVehicleModal({ isOpen, vehicle, onClose, onSuccess }: Props) {
  const [plateNumber, setPlateNumber] = useState('');
  const [type, setType] = useState('TRUCK');
  const [capacityKg, setCapacityKg] = useState('5000');
  const [capacityM3, setCapacityM3] = useState('25');
  const [status, setStatus] = useState('AVAILABLE');
  const [ownedBy, setOwnedBy] = useState('COMPANY');
  const [assignedDriverId, setAssignedDriverId] = useState('');
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (vehicle) {
      setPlateNumber(vehicle.plateNumber || '');
      setType(vehicle.type || 'TRUCK');
      setCapacityKg(String(vehicle.capacityKg || 5000));
      setCapacityM3(String(vehicle.capacityM3 || 25));
      setStatus(vehicle.status || 'AVAILABLE');
      setOwnedBy(vehicle.ownedBy || 'COMPANY');
      setAssignedDriverId(vehicle.assignedDriver?.id || '');
    }
  }, [vehicle]);

  useEffect(() => {
    if (isOpen) {
      api
        .get('/drivers')
        .then((res) => setDrivers(res.data))
        .catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen || !vehicle) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.patch(`/vehicles/${vehicle.id}`, {
        plateNumber: plateNumber.toUpperCase(),
        type,
        capacityKg: Number(capacityKg),
        capacityM3: Number(capacityM3),
        status,
        ownedBy,
        assignedDriverId: assignedDriverId || null,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update vehicle details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Truck className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">Edit Vehicle Specs</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Plate Number</label>
              <input
                type="text"
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Vehicle Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="VAN">VAN</option>
                <option value="TRUCK">TRUCK</option>
                <option value="PICKUP">PICKUP</option>
                <option value="TRAILER">TRAILER</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Max Weight (kg)</label>
              <input
                type="number"
                required
                value={capacityKg}
                onChange={(e) => setCapacityKg(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Max Volume (m³)</label>
              <input
                type="number"
                required
                step="0.1"
                value={capacityM3}
                onChange={(e) => setCapacityM3(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="ON_TRIP">ON_TRIP</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ownership</label>
              <select
                value={ownedBy}
                onChange={(e) => setOwnedBy(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="COMPANY">COMPANY</option>
                <option value="DRIVER">DRIVER</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Assigned Primary Driver</label>
            <select
              value={assignedDriverId}
              onChange={(e) => setAssignedDriverId(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Unassigned --</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.phone})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-amber-600/20 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Save Vehicle</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
