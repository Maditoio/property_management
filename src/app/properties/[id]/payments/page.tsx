"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface Payment {
  id: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  status: string;
  unit: {
    id: string;
    name: string;
  };
  tenant?: {
    id: string;
    fullName: string;
  };
}

export default function PropertyPaymentsPage() {
  const params = useParams();
  const router = useRouter();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterUnit, setFilterUnit] = useState("");
  const [selectedPayments, setSelectedPayments] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line
  }, [params.id]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/properties/${params.id}/payments`);
      if (res.ok) {
        const data = await res.json();
        setPayments(Array.isArray(data.payments) ? data.payments : []);
      } else {
        setPayments([]);
      }
    } catch (error) {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPayment = (id: string) => {
    setSelectedPayments((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedPayments.length === paginated.length) {
      setSelectedPayments([]);
    } else {
      setSelectedPayments(paginated.map((p) => p.id));
    }
  };

  const handleMarkPaid = async (ids: string[]) => {
    await fetch(`/api/payments/mark-paid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentIds: ids }),
    });
    setSelectedPayments([]);
    fetchPayments();
  };

  // Filter/search
  const filtered = payments.filter((p) => {
    const matchesSearch =
      p.unit.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.tenant?.fullName?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesUnit = filterUnit ? p.unit.id === filterUnit : true;
    return matchesSearch && matchesUnit;
  });

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Unique units for filter
  const unitOptions = Array.from(new Set(payments.map((p) => p.unit.name)));

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <Button variant="ghost" onClick={() => router.back()}>
            ← Back to Property
          </Button>
        </div>
        {/* Filters/Search */}
        <div className="flex flex-wrap gap-4 mb-6 items-start bg-white/70 rounded-2xl shadow-glow px-4 py-4">
          <div className="min-w-[200px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-800 mb-1">Search</label>
            <Input
              placeholder="Unit or tenant..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-64 min-w-[200px] h-12 bg-white/80 border-gray-200 focus:ring-red-500 focus:border-red-500 rounded-xl"
            />
          </div>
          <div className="min-w-[200px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-800 mb-1">Unit</label>
            <select
              value={filterUnit}
              onChange={(e) => {
                setFilterUnit(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-12 px-3 py-2 border border-gray-200 bg-white/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-base"
            >
              <option value="">All</option>
              {unitOptions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
        {/* Table */}
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-red-50 to-pink-50">
                  <th className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={selectedPayments.length === paginated.length && paginated.length > 0}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Unit</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Tenant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Due Date</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Amount Due</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Amount Paid</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Status</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-gray-500 py-8">No payments found.</td>
                  </tr>
                ) : (
                  paginated.map((p) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selectedPayments.includes(p.id)}
                          onChange={() => handleSelectPayment(p.id)}
                        />
                      </td>
                      <td className="px-3 py-2 text-gray-900">{p.unit.name}</td>
                      <td className="px-3 py-2 text-gray-900">{p.tenant?.fullName || '-'}</td>
                      <td className="px-3 py-2 text-gray-900">{new Date(p.dueDate).toLocaleDateString()}</td>
                      <td className="px-3 py-2 text-gray-900">${p.amountDue.toLocaleString()}</td>
                      <td className="px-3 py-2 text-gray-900">${p.amountPaid.toLocaleString()}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${p.status === 'PAID' ? 'bg-green-100 text-green-700' : p.status === 'LATE' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'}`}>{p.status}</span>
                      </td>
                      <td className="px-3 py-2">
                        {p.status !== 'PAID' && (
                          <Button size="sm" onClick={() => handleMarkPaid([p.id])}>Mark Paid</Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
        {/* Bulk Actions & Pagination */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-6">
          <div>
            {selectedPayments.length > 0 && (
              <Button onClick={() => handleMarkPaid(selectedPayments)}>
                Mark Selected as Paid
              </Button>
            )}
          </div>
          <div className="flex justify-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="px-3 py-2 text-sm text-gray-900 font-semibold">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="ghost"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
