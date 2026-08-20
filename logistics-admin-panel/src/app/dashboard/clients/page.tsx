'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import EditClientModal from '@/components/EditClientModal';
import { api } from '@/lib/api';
import { Plus, Search, Building2, CreditCard, Phone, Mail, Pencil } from 'lucide-react';

interface Client {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  billingType: string;
  creditLimit: number;
  creditBalance: number;
  status: string;
  createdAt: string;
  _count?: {
    warehouses: number;
    destinationAddresses: number;
    shipmentOrders: number;
  };
}

export default function ClientsListPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await api.get('/clients', {
        params: { search: search || undefined },
      });
      setClients(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [search]);

  const handleEditClick = (client: Client) => {
    setSelectedClient(client);
    setIsEditOpen(true);
  };

  return (
    <div>
      <Header title="Clients Account Directory" />

      <div className="mt-6 space-y-5">
        {/* Top Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by company name, contact, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>

          <Link
            href="/dashboard/clients/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Client Account</span>
          </Link>
        </div>

        {/* Table View */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Company / Client</th>
                  <th className="py-3.5 px-5">Contact Details</th>
                  <th className="py-3.5 px-5">Billing Terms</th>
                  <th className="py-3.5 px-5">Credit Balance / Limit</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      Loading clients directory...
                    </td>
                  </tr>
                ) : clients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      No client accounts found matching filter.
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr key={client.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800">{client.companyName}</div>
                            <div className="text-xs text-slate-500">{client.contactPerson}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{client.email}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{client.phone}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700">
                          <CreditCard className="w-3 h-3 mr-1 text-slate-400" />
                          {client.billingType}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        {client.billingType === 'CREDIT' ? (
                          <div>
                            <div className="text-xs font-bold text-slate-800">
                              ${Number(client.creditBalance).toFixed(2)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Limit: ${Number(client.creditLimit).toFixed(2)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Pay Per Booking</span>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={client.status} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          onClick={() => handleEditClick(client)}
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

      <EditClientModal
        isOpen={isEditOpen}
        client={selectedClient}
        onClose={() => setIsEditOpen(false)}
        onSuccess={fetchClients}
      />
    </div>
  );
}
