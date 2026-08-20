'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import StatusBadge from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { FileText, Plus, Search, DollarSign, CreditCard, CheckCircle2, AlertCircle, Download, X } from 'lucide-react';

interface Invoice {
  id: string;
  invoiceNumber: string;
  periodStart: string;
  periodEnd: string;
  subtotal: number;
  tax: number;
  total: number;
  status: string;
  dueDate: string;
  paidAt?: string;
  createdAt: string;
  client: {
    id: string;
    companyName: string;
    email: string;
  };
  _count?: {
    shipments: number;
  };
}

interface ClientOption {
  id: string;
  companyName: string;
  billingType: string;
  creditLimit: number;
  creditBalance: number;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Generate Invoice Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [generateData, setGenerateData] = useState({
    clientId: '',
    periodStart: '2026-08-01',
    periodEnd: '2026-08-31',
    taxRate: 10,
  });
  const [generating, setGenerating] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  const fetchInvoicesAndClients = async () => {
    setLoading(true);
    try {
      const [invRes, clientRes] = await Promise.all([
        api.get('/invoices', { params: { status: statusFilter || undefined, search: search || undefined } }),
        api.get('/clients'),
      ]);
      setInvoices(invRes.data);
      setClients(clientRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoicesAndClients();
  }, [statusFilter, search]);

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');
    setGenerating(true);

    try {
      const res = await api.post('/invoices/generate', {
        clientId: generateData.clientId,
        periodStart: new Date(generateData.periodStart).toISOString(),
        periodEnd: new Date(generateData.periodEnd).toISOString(),
        taxRate: Number(generateData.taxRate),
      });

      setModalSuccess(`Invoice ${res.data.invoiceNumber} successfully generated!`);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchInvoicesAndClients();
      }, 1200);
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Failed to generate invoice.');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkPaid = async (invoiceId: string) => {
    try {
      await api.patch(`/invoices/${invoiceId}/status`, { status: 'PAID' });
      fetchInvoicesAndClients();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update invoice status.');
    }
  };

  const handleExportPdf = async (invoiceId: string, invNum: string) => {
    try {
      const res = await api.get(`/invoices/${invoiceId}/pdf`);
      const jsonStr = JSON.stringify(res.data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invNum}_statement.json`;
      a.click();
    } catch (err) {
      alert('Failed to export invoice statement.');
    }
  };

  const creditClients = clients.filter((c) => c.billingType === 'CREDIT');

  return (
    <div>
      <Header title="Invoices & Finance Engine" />

      <div className="mt-6 space-y-6">
        {/* Credit Balance Visibility Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-600" />
              <span>Client Credit Terms & Balance Overview</span>
            </h3>
            <span className="text-xs text-slate-500 font-medium">{creditClients.length} Credit Accounts</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {creditClients.length === 0 ? (
              <div className="text-xs text-slate-400 font-medium py-2">No credit-type client accounts.</div>
            ) : (
              creditClients.map((c) => {
                const limit = Number(c.creditLimit);
                const balance = Number(c.creditBalance);
                const pct = limit > 0 ? Math.min(Math.round((balance / limit) * 100), 100) : 0;

                return (
                  <div key={c.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-800">{c.companyName}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${pct >= 90 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {pct}% Utilized
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-slate-500">Credit Used:</span>
                      <span className="text-sm font-extrabold text-slate-900">${balance.toFixed(2)}</span>
                    </div>

                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div className={`h-full ${pct >= 90 ? 'bg-rose-500' : 'bg-indigo-600'}`} style={{ width: `${pct}%` }} />
                    </div>

                    <div className="text-[10px] text-slate-400 text-right">Limit: ${limit.toFixed(2)}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Invoice Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search invoice number..."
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
              <option value="DRAFT">DRAFT</option>
              <option value="SENT">SENT</option>
              <option value="PAID">PAID</option>
              <option value="OVERDUE">OVERDUE</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-md shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Generate Consolidated Invoice</span>
          </button>
        </div>

        {/* Invoices List Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Invoice # & Client</th>
                  <th className="py-3.5 px-5">Billing Period</th>
                  <th className="py-3.5 px-5">Shipments</th>
                  <th className="py-3.5 px-5">Total Amount</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      Loading invoices...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                      No invoices found.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 font-mono text-sm">{inv.invoiceNumber}</div>
                            <div className="text-xs text-slate-500">{inv.client.companyName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-600">
                        {new Date(inv.periodStart).toLocaleDateString()} - {new Date(inv.periodEnd).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-5 text-xs font-semibold text-slate-700">
                        {inv._count?.shipments || 0} Delivered Shipments
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-extrabold text-slate-900">${Number(inv.total).toFixed(2)}</div>
                        <div className="text-[10px] text-slate-400">Subtotal: ${Number(inv.subtotal).toFixed(2)}</div>
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="py-4 px-5 text-right space-x-2">
                        {inv.status !== 'PAID' && (
                          <button
                            onClick={() => handleMarkPaid(inv.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Paid</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleExportPdf(inv.id, inv.invoiceNumber)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export PDF JSON</span>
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

      {/* Generate Invoice Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Generate Consolidated Invoice</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {modalSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{modalSuccess}</span>
              </div>
            )}

            <form onSubmit={handleGenerateInvoice} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Select Client Account</label>
                <select
                  required
                  value={generateData.clientId}
                  onChange={(e) => setGenerateData({ ...generateData, clientId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName} ({c.billingType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Period Start</label>
                  <input
                    type="date"
                    required
                    value={generateData.periodStart}
                    onChange={(e) => setGenerateData({ ...generateData, periodStart: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Period End</label>
                  <input
                    type="date"
                    required
                    value={generateData.periodEnd}
                    onChange={(e) => setGenerateData({ ...generateData, periodEnd: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Tax Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={generateData.taxRate}
                  onChange={(e) => setGenerateData({ ...generateData, taxRate: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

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
                  disabled={generating}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
                >
                  {generating ? 'Generating...' : 'Generate Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
