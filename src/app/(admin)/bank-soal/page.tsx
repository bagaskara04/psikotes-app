'use client';

import { useEffect, useState } from "react";
import { TestCard, TestPackageItem } from "@/components/admin/test-card";
import { ModalCreatePackage } from "@/components/admin/modal-create-package";
import { Loader2 } from "lucide-react";

export default function BankSoalPage() {
  const [packages, setPackages] = useState<TestPackageItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPackages = async () => {
    try {
      const res = await fetch("/api/packages");
      const json = await res.json();
      if (json.success && json.data) {
        setPackages(json.data);
      }
    } catch (err) {
      console.error("Gagal memuat paket tes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header Utama */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Bank Paket Soal Psikotes
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Konfigurasi modul tes, durasi, dan butir soal asesmen.
          </p>
        </div>
        <ModalCreatePackage onSuccess={fetchPackages} />
      </div>

      {/* Grid Kartu Paket Tes */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Memuat paket soal dari database...</p>
        </div>
      ) : packages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-sm font-medium text-slate-600 mb-2">Belum ada paket tes di database.</p>
          <p className="text-xs text-slate-400 mb-4">Klik tombol di atas untuk membuat paket tes pertama Anda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages.map((pkg) => (
            <TestCard key={pkg.id} packageData={pkg} onUpdate={fetchPackages} />
          ))}
        </div>
      )}
    </div>
  );
}
