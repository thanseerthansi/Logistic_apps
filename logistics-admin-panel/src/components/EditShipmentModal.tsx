'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { X, Package, Loader2 } from 'lucide-react';

interface ShipmentData {
  id: string;
  orderRefNumber: string;
  goodsDescription: string;
  weightKg: number;
  volumeM3: number;
  packageCount: number;
  packageType: string;
  priority: string;
  specialInstructions?: string;
  estimatedPrice: number;
  status: string;
}

interface Props {
  isOpen: boolean;
  shipment: ShipmentData | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditShipmentModal({ isOpen, shipment, onClose, onSuccess }: Props) {
  const [goodsDescription, setGoodsDescription] = useState('');
  const [weightKg, setWeightKg] = useState('500');
  const [volumeM3, setVolumeM3] = useState('2.5');
  const [packageCount, setPackageCount] = useState('2');
  const [packageType, setPackageType] = useState('PALLET');
  const [priority, setPriority] = useState('STANDARD');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [estimatedPrice, setEstimatedPrice] = useState('150');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (shipment) {
      setGoodsDescription(shipment.goodsDescription || '');
      setWeightKg(String(shipment.weightKg || 500));
      setVolumeM3(String(shipment.volumeM3 || 2.5));
      setPackageCount(String(shipment.packageCount || 1));
      setPackageType(shipment.packageType || 'PALLET');
      setPriority(shipment.priority || 'STANDARD');
      setSpecialInstructions(shipment.specialInstructions || '');
      setEstimatedPrice(String(shipment.estimatedPrice || 150));
    }
  }, [shipment]);

  if (!isOpen || !shipment) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.patch(`/shipments/${shipment.id}`, {
        goodsDescription,
        weightKg: Number(weightKg),
        volumeM3: Number(volumeM3),
        packageCount: Number(packageCount),
        packageType,
        priority,
        specialInstructions,
        estimatedPrice: Number(estimatedPrice),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update shipment details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Edit Order Specs</h3>
              <p className="text-[11px] font-mono text-slate-400">{shipment.orderRefNumber}</p>
            </div>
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Cargo Description</label>
            <input
              type="text"
              required
              value={goodsDescription}
              onChange={(e) => setGoodsDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Weight (KG)</label>
              <input
                type="number"
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Volume (m³)</label>
              <input
                type="number"
                required
                step="0.1"
                value={volumeM3}
                onChange={(e) => setVolumeM3(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Package Count</label>
              <input
                type="number"
                required
                value={packageCount}
                onChange={(e) => setPackageCount(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Package Type</label>
              <select
                value={packageType}
                onChange={(e) => setPackageType(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="PALLET">PALLET</option>
                <option value="CARTON">CARTON</option>
                <option value="LOOSE">LOOSE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="STANDARD">STANDARD</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Agreed Price / Rate ($)</label>
            <input
              type="number"
              required
              step="0.01"
              value={estimatedPrice}
              onChange={(e) => setEstimatedPrice(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Special Handling Notes</label>
            <textarea
              rows={2}
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. Keep dry, temperature sensitive"
            />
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
              className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Save Order</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
