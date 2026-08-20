'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import WebMapPickerModal from '@/components/WebMapPickerModal';
import { X, Plus, Package, Loader2, MapPin } from 'lucide-react';

interface ClientItem {
  id: string;
  companyName: string;
}

interface WarehouseItem {
  id: string;
  name: string;
  address: string;
}

interface DestinationItem {
  id: string;
  label: string;
  address: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateShipmentModal({ isOpen, onClose, onSuccess }: Props) {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');

  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);

  // Pickup Mode
  const [pickupMode, setPickupMode] = useState<'saved' | 'custom'>('saved');
  const [pickupWarehouseId, setPickupWarehouseId] = useState('');
  const [customPickupAddress, setCustomPickupAddress] = useState('');
  const [customPickupLat, setCustomPickupLat] = useState(37.7749);
  const [customPickupLng, setCustomPickupLng] = useState(-122.4194);
  const [customPickupContactPerson, setCustomPickupContactPerson] = useState('');
  const [customPickupContactPhone, setCustomPickupContactPhone] = useState('');
  const [pickupMapOpen, setPickupMapOpen] = useState(false);

  // Dropoff Mode
  const [dropoffMode, setDropoffMode] = useState<'saved' | 'custom'>('saved');
  const [dropoffAddressId, setDropoffAddressId] = useState('');
  const [customDropoffAddress, setCustomDropoffAddress] = useState('');
  const [customDropoffLat, setCustomDropoffLat] = useState(37.8044);
  const [customDropoffLng, setCustomDropoffLng] = useState(-122.2712);
  const [customDropoffContactPerson, setCustomDropoffContactPerson] = useState('');
  const [customDropoffContactPhone, setCustomDropoffContactPhone] = useState('');
  const [dropoffMapOpen, setDropoffMapOpen] = useState(false);

  // Goods Specs
  const [goodsDescription, setGoodsDescription] = useState('Freight Pallets');
  const [weightKg, setWeightKg] = useState('500');
  const [volumeM3, setVolumeM3] = useState('2.5');
  const [packageCount, setPackageCount] = useState('2');
  const [packageType, setPackageType] = useState('PALLET');
  const [vehicleType, setVehicleType] = useState('TRUCK');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      api.get('/clients').then((res) => {
        setClients(res.data);
        if (res.data.length > 0) setSelectedClientId(res.data[0].id);
      }).catch(console.error);
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedClientId) {
      Promise.all([
        api.get(`/warehouses`, { params: { clientId: selectedClientId } }).catch(() => ({ data: [] })),
        api.get(`/clients/${selectedClientId}/destinations`).catch(() => ({ data: [] })),
      ]).then(([wRes, dRes]) => {
        setWarehouses(wRes.data);
        if (wRes.data.length > 0) setPickupWarehouseId(wRes.data[0].id);

        setDestinations(dRes.data);
        if (dRes.data.length > 0) setDropoffAddressId(dRes.data[0].id);
      });
    }
  }, [selectedClientId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload: any = {
        clientId: selectedClientId,
        goodsDescription,
        weightKg: Number(weightKg),
        volumeM3: Number(volumeM3),
        packageCount: Number(packageCount),
        packageType,
        vehicleType,
        requestedPickupDate: new Date().toISOString(),
        requestedPickupWindow: '09:00 - 12:00',
        priority: 'STANDARD',
        requiresSignature: true,
        requiresOtp: false,
      };

      if (pickupMode === 'saved') {
        payload.pickupWarehouseId = pickupWarehouseId;
      } else {
        payload.customPickupAddress = customPickupAddress;
        payload.customPickupLat = customPickupLat;
        payload.customPickupLng = customPickupLng;
        payload.customPickupContactPerson = customPickupContactPerson;
        payload.customPickupContactPhone = customPickupContactPhone;
      }

      if (dropoffMode === 'saved') {
        payload.dropoffAddressId = dropoffAddressId;
      } else {
        payload.customDropoffAddress = customDropoffAddress;
        payload.customDropoffLat = customDropoffLat;
        payload.customDropoffLng = customDropoffLng;
        payload.customDropoffContactPerson = customDropoffContactPerson;
        payload.customDropoffContactPhone = customDropoffContactPhone;
        payload.saveDropoffAddress = true;
      }

      await api.post('/shipments', payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create shipment order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Plus className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">Book New Shipment Order</h3>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl font-semibold mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Client Select */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Client Account *</label>
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>

            {/* Pickup Section */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Pickup Location</span>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setPickupMode('saved')}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      pickupMode === 'saved' ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    Saved Warehouse
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickupMode('custom')}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      pickupMode === 'custom' ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    Custom Address
                  </button>
                </div>
              </div>

              {pickupMode === 'saved' ? (
                <div>
                  <select
                    value={pickupWarehouseId}
                    onChange={(e) => setPickupWarehouseId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {warehouses.length === 0 ? (
                      <option value="">No Saved Warehouses Found</option>
                    ) : (
                      warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.address})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Street Address / Landmark"
                      value={customPickupAddress}
                      onChange={(e) => setCustomPickupAddress(e.target.value)}
                      className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setPickupMapOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl border border-indigo-200 transition-colors shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Pick on Map</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Contact Person"
                      value={customPickupContactPerson}
                      onChange={(e) => setCustomPickupContactPerson(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                    />
                    <input
                      type="text"
                      placeholder="Contact Phone"
                      value={customPickupContactPhone}
                      onChange={(e) => setCustomPickupContactPhone(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Dropoff Section */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Dropoff Destination</span>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setDropoffMode('saved')}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      dropoffMode === 'saved' ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    Saved Destination
                  </button>
                  <button
                    type="button"
                    onClick={() => setDropoffMode('custom')}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      dropoffMode === 'custom' ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    Custom Address
                  </button>
                </div>
              </div>

              {dropoffMode === 'saved' ? (
                <div>
                  <select
                    value={dropoffAddressId}
                    onChange={(e) => setDropoffAddressId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {destinations.length === 0 ? (
                      <option value="">No Saved Destinations Found</option>
                    ) : (
                      destinations.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label} ({d.address})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Delivery Address / Landmark"
                      value={customDropoffAddress}
                      onChange={(e) => setCustomDropoffAddress(e.target.value)}
                      className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setDropoffMapOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl border border-indigo-200 transition-colors shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Pick on Map</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Receiver Name"
                      value={customDropoffContactPerson}
                      onChange={(e) => setCustomDropoffContactPerson(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                    />
                    <input
                      type="text"
                      placeholder="Receiver Phone"
                      value={customDropoffContactPhone}
                      onChange={(e) => setCustomDropoffContactPhone(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Cargo Specs */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Goods Description *</label>
                <input
                  type="text"
                  required
                  value={goodsDescription}
                  onChange={(e) => setGoodsDescription(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Weight (KG)</label>
                  <input
                    type="number"
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Volume (M³)</label>
                  <input
                    type="number"
                    required
                    value={volumeM3}
                    onChange={(e) => setVolumeM3(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Units Count</label>
                  <input
                    type="number"
                    required
                    value={packageCount}
                    onChange={(e) => setPackageCount(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Confirm & Dispatch Order</span>}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Map Modals */}
      <WebMapPickerModal
        isOpen={pickupMapOpen}
        title="Pick Custom Pickup Coordinates"
        initialLat={customPickupLat}
        initialLng={customPickupLng}
        onClose={() => setPickupMapOpen(false)}
        onConfirm={(loc) => {
          setCustomPickupAddress(loc.address);
          setCustomPickupLat(loc.lat);
          setCustomPickupLng(loc.lng);
        }}
      />

      <WebMapPickerModal
        isOpen={dropoffMapOpen}
        title="Pick Custom Dropoff Coordinates"
        initialLat={customDropoffLat}
        initialLng={customDropoffLng}
        onClose={() => setDropoffMapOpen(false)}
        onConfirm={(loc) => {
          setCustomDropoffAddress(loc.address);
          setCustomDropoffLat(loc.lat);
          setCustomDropoffLng(loc.lng);
        }}
      />
    </>
  );
}
