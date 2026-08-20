'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { Plus, DollarSign, Truck, Edit, RefreshCw } from 'lucide-react';

interface PricingRuleItem {
  id: string;
  vehicleType: 'VAN' | 'TRUCK' | 'PICKUP' | 'TRAILER';
  baseRate: number;
  perKmRate: number;
  perKgRate: number;
  minCharge: number;
  client?: {
    companyName: string;
  } | null;
}

export default function PricingSettingsPage() {
  const [rules, setRules] = useState<PricingRuleItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRuleItem | null>(null);

  const [vehicleType, setVehicleType] = useState<'VAN' | 'TRUCK' | 'PICKUP' | 'TRAILER'>('TRUCK');
  const [baseRate, setBaseRate] = useState('50.00');
  const [perKmRate, setPerKmRate] = useState('2.50');
  const [perKgRate, setPerKgRate] = useState('0.50');
  const [minCharge, setMinCharge] = useState('80.00');
  const [submitting, setSubmitting] = useState(false);

  const fetchPricingRules = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pricing');
      setRules(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPricingRules();
  }, []);

  const openAddModal = () => {
    setEditingRule(null);
    setVehicleType('TRUCK');
    setBaseRate('50.00');
    setPerKmRate('2.50');
    setPerKgRate('0.50');
    setMinCharge('80.00');
    setIsModalOpen(true);
  };

  const openEditModal = (rule: PricingRuleItem) => {
    setEditingRule(rule);
    setVehicleType(rule.vehicleType);
    setBaseRate(String(rule.baseRate));
    setPerKmRate(String(rule.perKmRate));
    setPerKgRate(String(rule.perKgRate));
    setMinCharge(String(rule.minCharge));
    setIsModalOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingRule) {
        await api.patch(`/pricing/${editingRule.id}`, {
          vehicleType,
          baseRate: Number(baseRate),
          perKmRate: Number(perKmRate),
          perKgRate: Number(perKgRate),
          minCharge: Number(minCharge),
        });
      } else {
        await api.post('/pricing', {
          vehicleType,
          baseRate: Number(baseRate),
          perKmRate: Number(perKmRate),
          perKgRate: Number(perKgRate),
          minCharge: Number(minCharge),
        });
      }
      setIsModalOpen(false);
      fetchPricingRules();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save pricing rule.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Header title="Dynamic Pricing & KM Tariff Settings" />

      <div className="mt-6 space-y-6">
        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">Global Fleet Tariffs</h3>
            <p className="text-xs text-slate-500">
              Configure dynamic KM rates, weight multipliers, and base charges used by the backend pricing engine.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchPricingRules}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl text-xs shadow-sm transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Rates</span>
            </button>

            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-md shadow-indigo-600/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Configure New Tariff</span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-slate-400 font-medium">
              Loading dynamic tariff rules...
            </div>
          ) : rules.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 font-medium">
              No custom pricing rules configured yet. Standard platform defaults active.
            </div>
          ) : (
            rules.map((rule) => (
              <div
                key={rule.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
                    <Truck className="w-5 h-5" />
                  </div>
                  <button
                    onClick={() => openEditModal(rule)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                    {rule.vehicleType} TARIFF
                  </span>
                  <h4 className="text-xl font-extrabold text-slate-800 mt-2">
                    ${Number(rule.perKmRate).toFixed(2)} <span className="text-xs font-medium text-slate-400">/ KM</span>
                  </h4>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Base Dispatch Fee:</span>
                    <span className="font-bold text-slate-800">${Number(rule.baseRate).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Weight Surcharge:</span>
                    <span className="font-bold text-slate-800">${Number(rule.perKgRate).toFixed(2)} / KG</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Minimum Order Charge:</span>
                    <span className="font-bold text-emerald-600">${Number(rule.minCharge).toFixed(2)}</span>
                  </div>
                </div>

                <div className="mt-4 pt-2 text-[10px] text-slate-400 text-right font-medium">
                  {rule.client ? `Client: ${rule.client.companyName}` : 'Global Default Rule'}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit / Create Tariff Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="font-bold text-slate-800 text-base">
                {editingRule ? 'Edit Vehicle Pricing Tariff' : 'Add Vehicle Pricing Tariff'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRule} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Category</label>
                <select
                  value={vehicleType}
                  onChange={(e: any) => setVehicleType(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="VAN">VAN</option>
                  <option value="TRUCK">TRUCK</option>
                  <option value="PICKUP">PICKUP</option>
                  <option value="TRAILER">TRAILER</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Base Rate ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={baseRate}
                    onChange={(e) => setBaseRate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Per-KM Rate ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={perKmRate}
                    onChange={(e) => setPerKmRate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Per-KG Rate ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={perKgRate}
                    onChange={(e) => setPerKgRate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Min Charge ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={minCharge}
                    onChange={(e) => setMinCharge(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md shadow-indigo-600/20"
                >
                  {submitting ? 'Saving...' : 'Save Tariff Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
