'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { ArrowLeft, Package, MapPin, Calendar, Clock, CheckCircle2, ShieldCheck, User } from 'lucide-react';

interface StatusLog {
  id: string;
  status: string;
  changedBy: string;
  note: string;
  timestamp: string;
}

interface ShipmentDetail {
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
  requiresSignature: boolean;
  requiresOtp: boolean;
  estimatedPrice: number;
  createdAt: string;
  client: {
    companyName: string;
    contactPerson: string;
    phone: string;
    email: string;
  };
  pickupWarehouse: {
    name: string;
    address: string;
    contactPerson: string;
    contactPhone: string;
  };
  dropoffAddress: {
    label: string;
    address: string;
    contactPerson: string;
    contactPhone: string;
  };
  statusLogs: StatusLog[];
  tripStops?: Array<{
    proofOfDelivery?: {
      receiverName: string;
      signatureImage?: string;
      photoImages?: string[];
      notes?: string;
      capturedAt: string;
    };
  }>;
}

export default function ShipmentDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [shipment, setShipment] = useState<ShipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDetail() {
      try {
        const res = await api.get(`/shipments/${id}`);
        setShipment(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div>
        <Header title="Shipment Details" />
        <div className="mt-12 text-center text-slate-400 font-medium">Loading shipment details...</div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div>
        <Header title="Shipment Details" />
        <div className="mt-12 text-center text-rose-500 font-medium">Shipment order not found.</div>
      </div>
    );
  }

  const pod = shipment.tripStops?.find((ts) => ts.proofOfDelivery)?.proofOfDelivery;

  return (
    <div>
      <Header title={`Shipment ${shipment.orderRefNumber}`} />

      <div className="mt-6 space-y-6">
        <Link
          href="/dashboard/shipments"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shipments Queue</span>
        </Link>

        {/* Top Overview Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-slate-900 font-mono">{shipment.orderRefNumber}</h3>
                <StatusBadge status={shipment.status} />
              </div>
              <p className="text-xs text-slate-500 mt-1">Booked by {shipment.client.companyName} ({shipment.client.contactPerson})</p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400 font-semibold uppercase">Estimated Price</div>
            <div className="text-2xl font-black text-slate-900">${Number(shipment.estimatedPrice).toFixed(2)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Specs & Route */}
          <div className="lg:col-span-2 space-y-6">
            {/* Cargo Specs */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <h4 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">Goods Description & Manifest</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Description</span>
                  <span className="font-bold text-slate-800">{shipment.goodsDescription}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Weight</span>
                  <span className="font-bold text-slate-800">{shipment.weightKg} kg</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Volume</span>
                  <span className="font-bold text-slate-800">{shipment.volumeM3} m³</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Package Count</span>
                  <span className="font-bold text-slate-800">{shipment.packageCount} ({shipment.packageType})</span>
                </div>
              </div>
            </div>

            {/* Pickup & Dropoff Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg w-max">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>PICKUP WAREHOUSE</span>
                </div>
                <h5 className="font-bold text-slate-800 text-sm">{shipment.pickupWarehouse.name}</h5>
                <p className="text-xs text-slate-600">{shipment.pickupWarehouse.address}</p>
                <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  Contact: {shipment.pickupWarehouse.contactPerson} ({shipment.pickupWarehouse.contactPhone})
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg w-max">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>DROPOFF DESTINATION</span>
                </div>
                <h5 className="font-bold text-slate-800 text-sm">{shipment.dropoffAddress.label}</h5>
                <p className="text-xs text-slate-600">{shipment.dropoffAddress.address}</p>
                <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  Contact: {shipment.dropoffAddress.contactPerson} ({shipment.dropoffAddress.contactPhone})
                </p>
              </div>
            </div>

            {/* Proof of Delivery Card (If available) */}
            {pod && (
              <div className="bg-emerald-950/5 border border-emerald-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Proof of Delivery (POD) Captured</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Received By</span>
                    <span className="font-bold text-slate-800">{pod.receiverName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Delivered At</span>
                    <span className="font-semibold text-slate-800">{new Date(pod.capturedAt).toLocaleString()}</span>
                  </div>
                </div>

                {pod.signatureImage && (
                  <div>
                    <span className="text-xs text-slate-500 block mb-1.5 font-medium">Receiver Signature</span>
                    <div className="p-2 bg-white rounded-xl border border-slate-200 inline-block">
                      <img src={pod.signatureImage} alt="Signature" className="h-16 object-contain" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Audit Trail Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h4 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">Status Audit Log</h4>
            <div className="space-y-4 relative before:absolute before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {shipment.statusLogs?.map((log) => (
                <div key={log.id} className="relative pl-8">
                  <div className="absolute left-2 top-1.5 w-3 h-3 rounded-full bg-indigo-600 border-2 border-white" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">{log.status}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{log.note}</div>
                    <div className="text-[10px] text-slate-400 mt-1">{new Date(log.timestamp).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
