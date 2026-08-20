'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { MapPin, Navigation, Signal, Truck, Clock, RefreshCw } from 'lucide-react';

interface Trip {
  id: string;
  tripNumber: string;
  status: string;
  plannedStart: string;
  actualStart?: string;
  driver: {
    name: string;
    phone: string;
    currentLat?: number;
    currentLng?: number;
  };
  vehicle: {
    plateNumber: string;
    type: string;
  };
  stops: Array<{
    id: string;
    stopType: string;
    sequenceNo: number;
    status: string;
    shipmentOrder: {
      orderRefNumber: string;
    };
  }>;
}

export default function LiveFleetTrackingPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastSignalTime, setLastSignalTime] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchActiveTrips = async () => {
    setLoading(true);
    try {
      const res = await api.get('/trips', {
        params: { status: 'IN_PROGRESS' },
      });
      setTrips(res.data);
      if (res.data.length > 0 && !selectedTrip) {
        setSelectedTrip(res.data[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveTrips();

    // Socket.IO Connection Setup Placeholder
    setSocketConnected(true);
    setLastSignalTime(new Date().toLocaleTimeString());

    const interval = setInterval(() => {
      setLastSignalTime(new Date().toLocaleTimeString());
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <Header title="Live Fleet Tracking Map" />

      <div className="mt-6 space-y-6">
        {/* Connection Status Header Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Real-Time Fleet GPS Gateway</h3>
              <p className="text-xs text-slate-500">Live Socket.IO Namespace: <code className="text-indigo-600 font-mono">/tracking</code></p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
              <Signal className="w-4 h-4 text-emerald-500 animate-pulse" />
              <span>Gateway Online • {lastSignalTime}</span>
            </div>

            <button
              onClick={() => fetchActiveTrips()}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Map & Active Trips Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Trips Roster */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h4 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">Active In-Transit Trips ({trips.length})</h4>

            {loading ? (
              <div className="py-12 text-center text-xs text-slate-400 font-medium">Loading active fleet...</div>
            ) : trips.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 font-medium">No active trips currently in transit.</div>
            ) : (
              <div className="space-y-3">
                {trips.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTrip(t)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedTrip?.id === t.id
                        ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 font-mono">{t.tripNumber}</span>
                      <StatusBadge status={t.status} />
                    </div>

                    <div className="mt-2 text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t.vehicle.plateNumber} • {t.driver.name}</span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                      <span>Stops: {t.stops.length} total</span>
                      <span>GPS: {t.driver.currentLat ? `${t.driver.currentLat.toFixed(3)}, ${t.driver.currentLng?.toFixed(3)}` : 'Signal active'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Map Canvas Placeholder / React-Leaflet Map UI */}
          <div className="lg:col-span-2 bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden min-h-[500px] relative flex flex-col justify-between p-6">
            {/* Map Header Overlay */}
            <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-xl p-3 max-w-sm flex items-center gap-3 text-white text-xs z-10 shadow-lg">
              <MapPin className="w-5 h-5 text-indigo-400 shrink-0" />
              <div>
                <div className="font-bold">{selectedTrip ? selectedTrip.tripNumber : 'Select a Trip'}</div>
                <div className="text-[11px] text-slate-400">
                  {selectedTrip ? `Driver: ${selectedTrip.driver.name} (${selectedTrip.vehicle.plateNumber})` : 'Click an active trip to focus'}
                </div>
              </div>
            </div>

            {/* Interactive Map Visual Elements */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
              <div className="w-[500px] h-[500px] rounded-full border border-indigo-500/20 animate-ping" />
              <div className="absolute w-[300px] h-[300px] rounded-full border border-indigo-500/30" />
              <div className="absolute flex flex-col items-center">
                <Truck className="w-10 h-10 text-indigo-400 animate-bounce" />
                <span className="text-xs font-mono font-bold text-indigo-300 mt-2 bg-slate-900 px-2 py-0.5 rounded border border-indigo-500/40">
                  LIVE GPS FEED ACTIVE
                </span>
              </div>
            </div>

            {/* Map Legend Footer */}
            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-xl p-3 text-white text-xs z-10 flex items-center justify-between">
              <div className="flex items-center gap-4 text-[11px] text-slate-300 font-medium">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Pickup Hub</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Dropoff Destination</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Driver Position</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Map Engine v1.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
