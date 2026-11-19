"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  Search,
  Copy,
  Check,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Mail,
  Briefcase,
  Phone,
  Layers,
  Loader2,
  Send,
  ClipboardList,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});
// =====================================================
// INTERFACES
// =====================================================

interface CandidateSession {
  id: string;
  status: "invited" | "in_progress" | "completed" | "expired";
  total_score: number | null;
  tab_switch_count: number;
  test_packages?: {
    id: string;
    title: string;
    category: string;
  };
}

interface CandidateItem {
  id: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  target_position: string;
  access_token: string;
  created_at: string;
  candidate_sessions?: CandidateSession[];
}

interface PackageItem {
  id: string;
  title: string;
  category: string;
  duration_minutes: number;
  question_count: number;
}

type StatusFilter = "all" | "invited" | "in_progress" | "completed";

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function CandidateManagementPage() {
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [newlyCreatedLink, setNewlyCreatedLink] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    target_position: "",
  });

  // =====================================================
  // FETCH DATA
  // =====================================================

  const fetchCandidates = async () => {
    try {
      const res = await fetch("/api/candidates");
      const json = await res.json();

      if (json.success && json.data) {
        setCandidates(json.data);
      }
    } catch (err) {
      console.error("Gagal memuat kandidat:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const res = await fetch("/api/packages");
      const json = await res.json();

      if (json.success && json.data) {
        setPackages(json.data);
      }
    } catch (err) {
      console.error("Gagal memuat paket tes:", err);
    }
  };

  useEffect(() => {
    fetchCandidates();
    fetchPackages();
  }, []);

  // =====================================================
  // REGISTER CANDIDATE
  // =====================================================

  const handleRegisterCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/candidates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (result.success) {
        const link =
          result.data?.exam_link ||
          `/exam/${result.data?.candidate?.access_token}`;

        setNewlyCreatedLink(link);

        await fetchCandidates();

        setFormData({
          full_name: "",
          email: "",
          phone_number: "",
          target_position: "",
        });
      } else {
        alert(result.error || "Gagal mendaftarkan kandidat");
      }
    } catch (err: any) {
      alert("Terjadi kesalahan: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================================
  // COPY EXAM LINK
  // =====================================================

  const handleCopyLink = async (token: string) => {
    const url = `${window.location.origin}/exam/${token}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);

      setTimeout(() => {
        setCopiedToken(null);
      }, 2500);
    } catch {
      alert("Gagal menyalin tautan.");
    }
  };

  // =====================================================
  // HELPER FUNCTIONS
  // =====================================================

  const getCandidateOverallStatus = (
    sessions?: CandidateSession[],
  ): StatusFilter => {
    if (!sessions || sessions.length === 0) {
      return "invited";
    }

    const total = sessions.length;

    const completed = sessions.filter((s) => s.status === "completed").length;

    const inProgress = sessions.filter(
      (s) => s.status === "in_progress",
    ).length;

    if (completed === total) {
      return "completed";
    }

    if (inProgress > 0 || completed > 0) {
      return "in_progress";
    }

    return "invited";
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  };

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalCandidates = candidates.length;

  const completedCount = candidates.filter(
    (c) => getCandidateOverallStatus(c.candidate_sessions) === "completed",
  ).length;

  const inProgressCount = candidates.filter(
    (c) => getCandidateOverallStatus(c.candidate_sessions) === "in_progress",
  ).length;

  const invitedCount = candidates.filter(
    (c) => getCandidateOverallStatus(c.candidate_sessions) === "invited",
  ).length;

  const totalDuration = packages.reduce(
    (acc, p) => acc + (p.duration_minutes || 0),
    0,
  );

  const statCards = [
    {
      title: "Total Kandidat",
      value: totalCandidates,
      description: "Seluruh kandidat terdaftar",
      icon: Users,
      color: "bg-blue-500/10 text-blue-600",
    },
    {
      title: "Belum Memulai",
      value: invitedCount,
      description: "Kandidat belum mengerjakan tes",
      icon: Send,
      color: "bg-indigo-500/10 text-indigo-600",
    },
    {
      title: "Sedang Berlangsung",
      value: inProgressCount,
      description: "Asesmen sedang dikerjakan",
      icon: Clock,
      color: "bg-amber-500/10 text-amber-600",
    },
    {
      title: "Tes Selesai",
      value: completedCount,
      description: "Seluruh modul telah selesai",
      icon: CheckCircle2,
      color: "bg-emerald-500/10 text-emerald-600",
    },
  ];

  // =====================================================
  // FILTER TABS
  // =====================================================

  const filterTabs = [
    {
      label: "Semua",
      value: "all",
      count: totalCandidates,
    },
    {
      label: "Diundang",
      value: "invited",
      count: invitedCount,
    },
    {
      label: "Sedang Mengerjakan",
      value: "in_progress",
      count: inProgressCount,
    },
    {
      label: "Selesai",
      value: "completed",
      count: completedCount,
    },
  ] as const;

  // =====================================================
  // SEARCH & FILTER
  // =====================================================

  const filteredCandidates = candidates.filter((cand) => {
    const search = searchQuery.toLowerCase();

    const matchesSearch =
      cand.full_name.toLowerCase().includes(search) ||
      cand.email.toLowerCase().includes(search) ||
      cand.target_position.toLowerCase().includes(search);

    const overallStatus = getCandidateOverallStatus(cand.candidate_sessions);

    if (statusFilter === "all") {
      return matchesSearch;
    }

    return matchesSearch && overallStatus === statusFilter;
  });

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-8">
      {/* ============================================= */}
      {/* HEADER */}
      {/* ============================================= */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
            Manajemen Kandidat
          </h1>

          <p className="text-sm text-slate-600 mt-2">
            Kelola pelamar, buat tautan ujian, dan pantau hasil asesmen
            kandidat.
          </p>
        </div>

        {/* MODAL UNDANG KANDIDAT */}

        <Dialog
          open={isModalOpen}
          onOpenChange={(open) => {
            setIsModalOpen(open);

            if (!open) {
              setNewlyCreatedLink(null);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-5 py-3 shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5">
              <UserPlus className="w-4 h-4 mr-2" />
              Undang Kandidat
            </Button>
          </DialogTrigger>

          <DialogContent
            className={`${inter.className} sm:max-w-md bg-white rounded-2xl`}
          >
            {" "}
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-slate-900">
                Undang Kandidat
              </DialogTitle>

              <DialogDescription className="text-sm text-slate-500">
                Lengkapi informasi kandidat untuk membuat tautan ujian.
              </DialogDescription>
            </DialogHeader>
            {newlyCreatedLink ? (
              <div className="py-4 space-y-5">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />

                  <div>
                    <p className="font-semibold text-sm text-emerald-800">
                      Kandidat berhasil didaftarkan!
                    </p>

                    <p className="text-xs text-emerald-700 mt-1">
                      Tautan ujian sudah siap dibagikan.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-slate-700">
                    Tautan Ujian
                  </Label>

                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={`${window.location.origin}${newlyCreatedLink}`}
                      className="bg-slate-50 rounded-xl text-xs"
                    />

                    <Button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(
                          `${window.location.origin}${newlyCreatedLink}`,
                        );
                        alert("Tautan berhasil disalin!");
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <Button
                  onClick={() => {
                    setNewlyCreatedLink(null);
                    setIsModalOpen(false);
                  }}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  Selesai
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleRegisterCandidate}
                className="space-y-4 py-2"
              >
                <div className="space-y-2">
                  <Label htmlFor="cand_name">Nama Lengkap</Label>

                  <Input
                    id="cand_name"
                    required
                    placeholder="Contoh: Dimas Pratama"
                    value={formData.full_name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        full_name: e.target.value,
                      })
                    }
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cand_email">Email Kandidat</Label>

                  <Input
                    id="cand_email"
                    type="email"
                    required
                    placeholder="dimas@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email: e.target.value,
                      })
                    }
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cand_phone">
                    Nomor WhatsApp / HP
                    <span className="text-slate-400 font-normal ml-1">
                      (Opsional)
                    </span>
                  </Label>

                  <Input
                    id="cand_phone"
                    placeholder="08123456789"
                    value={formData.phone_number}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phone_number: e.target.value,
                      })
                    }
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cand_pos">Posisi Pekerjaan</Label>

                  <Input
                    id="cand_pos"
                    required
                    placeholder="Contoh: Frontend Developer"
                    value={formData.target_position}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        target_position: e.target.value,
                      })
                    }
                    className="rounded-xl"
                  />
                </div>

                {/* INFORMASI PAKET TES */}

                <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />

                      <span className="text-sm font-bold text-slate-800">
                        Rangkaian Tes
                      </span>
                    </div>

                    <span className="text-xs font-semibold text-indigo-600 bg-white px-2.5 py-1 rounded-lg">
                      {totalDuration} Menit
                    </span>
                  </div>

                  <div className="space-y-2">
                    {packages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />

                          <span className="text-slate-600 truncate">
                            {pkg.title}
                          </span>
                        </div>

                        <span className="text-slate-400 shrink-0">
                          {pkg.duration_minutes} menit
                        </span>
                      </div>
                    ))}

                    {packages.length === 0 && (
                      <p className="text-xs text-slate-500">
                        Belum ada paket tes tersedia.
                      </p>
                    )}
                  </div>
                </div>

                <DialogFooter className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl"
                  >
                    Batal
                  </Button>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Generate Tautan
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* ============================================= */}
      {/* STATISTIK KANDIDAT */}
      {/* ============================================= */}

      {loading ? (
        <div className="py-12 flex justify-center items-center gap-2 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          <span className="text-sm">Memuat data kandidat...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          {statCards.map((item, idx) => {
            const Icon = item.icon;

            return (
              <div
                key={idx}
                className="
                  bg-white p-6 rounded-2xl
                  border border-slate-200 shadow-sm
                  transition-all duration-300 ease-in-out
                  hover:bg-indigo-600
                  hover:border-indigo-600
                  hover:shadow-xl hover:shadow-indigo-500/20
                  hover:-translate-y-1
                  group
                "
              >
                <div className="flex items-center justify-between mb-5">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-indigo-100 transition-colors">
                    {item.title}
                  </span>

                  <div
                    className={`
                      p-3 rounded-xl
                      ${item.color}
                      group-hover:bg-white/20
                      group-hover:text-white
                      transition-all duration-300
                    `}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-3xl font-bold text-slate-900 mb-2 group-hover:text-white transition-colors">
                  {item.value}
                </div>

                <p className="text-xs text-slate-500 group-hover:text-indigo-100 transition-colors">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================= */}
      {/* INFORMASI RANGKAIAN ASESMEN */}
      {/* ============================================= */}

      <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg shadow-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex p-3 bg-white/15 rounded-xl">
            <ClipboardList className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-lg font-bold">Rangkaian Asesmen Kandidat</h2>

            <p className="text-sm text-indigo-100 mt-1">
              Pantau proses pengerjaan seluruh modul psikotes kandidat.
            </p>
          </div>
        </div>

        <div className="flex gap-5 sm:gap-7">
          <div>
            <p className="text-xs text-indigo-100">Total Modul</p>

            <p className="text-2xl font-bold mt-1">{packages.length}</p>
          </div>

          <div className="w-px bg-white/20" />

          <div>
            <p className="text-xs text-indigo-100">Durasi Tes</p>

            <p className="text-2xl font-bold mt-1">
              {totalDuration}
              <span className="text-sm font-medium ml-1">Menit</span>
            </p>
          </div>
        </div>
      </div>

      {/* ============================================= */}
      {/* DAFTAR KANDIDAT */}
      {/* ============================================= */}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* HEADER DAFTAR */}

        <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Daftar Kandidat
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Kelola dan pantau seluruh kandidat yang mengikuti asesmen.
            </p>
          </div>

          {/* SEARCH */}

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />

            <Input
              placeholder="Cari nama, email, atau posisi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 h-11 rounded-xl text-sm bg-slate-50 border-slate-200 focus:bg-white"
            />

            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* ========================================= */}
        {/* TAB NAVIGATION */}
        {/* ========================================= */}

        <div className="px-6 border-b border-slate-200">
          <div className="flex items-center gap-1 overflow-x-auto">
            {filterTabs.map((tab) => {
              const isActive = statusFilter === tab.value;

              return (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`
                    relative flex items-center gap-2
                    px-5 py-4 text-sm whitespace-nowrap
                    transition-all duration-200
                    border-b-[3px]
                    ${
                      isActive
                        ? "border-indigo-600 text-indigo-600 font-bold"
                        : "border-transparent text-slate-500 font-medium hover:text-indigo-600 hover:border-indigo-200"
                    }
                  `}
                >
                  {tab.label}

                  <span
                    className={`
                      min-w-6 h-6 px-1.5 rounded-full
                      flex items-center justify-center
                      text-[11px] font-semibold
                      ${
                        isActive
                          ? "bg-indigo-50 text-indigo-600"
                          : "bg-slate-100 text-slate-500"
                      }
                    `}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ========================================= */}
        {/* TABEL KANDIDAT */}
        {/* ========================================= */}

        {loading ? (
          <div className="py-16 flex justify-center items-center gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span className="text-sm">Memuat data...</span>
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="p-14 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-indigo-400" />
            </div>

            <h3 className="font-bold text-slate-800">
              {searchQuery ? "Kandidat Tidak Ditemukan" : "Belum Ada Kandidat"}
            </h3>

            <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
              {searchQuery
                ? "Tidak ada kandidat yang sesuai dengan pencarian."
                : "Mulai dengan mengundang kandidat untuk mengikuti asesmen."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1050px]">
              <thead>
                <tr className="bg-indigo-50/80 border-y border-indigo-100">
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Kandidat
                  </th>
                  <th className="px-5 py-5 text-left text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Posisi
                  </th>
                  <th className="px-5 py-5 text-left text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Progress Modul
                  </th>
                  <th className="px-5 py-5 text-left text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Hasil Asesmen
                  </th>
                  <th className="px-5 py-5 text-left text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Integritas
                  </th>
                  <th className="px-6 py-5 text-right text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCandidates.map((cand) => {
                  const sessions = cand.candidate_sessions || [];
                  const total = sessions.length;

                  const completed = sessions.filter(
                    (s) => s.status === "completed",
                  ).length;

                  const overallStatus = getCandidateOverallStatus(sessions);

                  const totalSwitches = sessions.reduce(
                    (acc, s) => acc + (s.tab_switch_count || 0),
                    0,
                  );

                  const progress = total > 0 ? (completed / total) * 100 : 0;

                  return (
                    <tr
                      key={cand.id}
                      className="border-b border-slate-200 hover:bg-indigo-50/40 transition-colors group"
                    >
                      {/* KANDIDAT */}
                      <td className="py-5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 shrink-0 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm border border-indigo-100">
                            {getInitials(cand.full_name)}
                          </div>

                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-900 group-hover:text-indigo-700 transition-colors">
                              {cand.full_name}
                            </p>

                            <div className="flex flex-col gap-1 mt-1">
                              <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                <Mail className="w-3 h-3 shrink-0" />
                                {cand.email}
                              </span>

                              {cand.phone_number && (
                                <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                  <Phone className="w-3 h-3 shrink-0" />
                                  {cand.phone_number}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      {/* POSISI */}
                      <td className="py-5 px-5">
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold whitespace-nowrap">
                          <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
                          {cand.target_position}
                        </span>
                      </td>
                      {/* PROGRESS MODUL */}
                      <td className="py-5 px-5">
                        <div className="w-36 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">
                              {completed}/{total} Modul
                            </span>

                            <span className="text-[10px] font-bold text-slate-400">
                              {Math.round(progress)}%
                            </span>
                          </div>

                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`
                                h-full rounded-full transition-all duration-500
                                ${
                                  overallStatus === "completed"
                                    ? "bg-emerald-500"
                                    : overallStatus === "in_progress"
                                      ? "bg-indigo-500"
                                      : "bg-slate-300"
                                }
                              `}
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <div>
                            {overallStatus === "completed" && (
                              <span className="text-[10px] font-semibold text-emerald-600">
                                Selesai
                              </span>
                            )}

                            {overallStatus === "in_progress" && (
                              <span className="text-[10px] font-semibold text-indigo-600">
                                Sedang Berlangsung
                              </span>
                            )}

                            {overallStatus === "invited" && (
                              <span className="text-[10px] font-semibold text-slate-400">
                                Menunggu Pengerjaan
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      {/* HASIL ASESMEN */}
                      <td className="py-5 px-5">
                        <div className="space-y-2 min-w-[130px]">
                          {sessions.length > 0 ? (
                            sessions.map((sess) => (
                              <div
                                key={sess.id}
                                className="flex items-center justify-between gap-3"
                              >
                                <span className="text-[11px] text-slate-500 truncate max-w-[125px]">
                                  {sess.test_packages?.title || "Modul Tes"}
                                </span>

                                <span className="text-xs font-bold text-slate-800 shrink-0">
                                  {sess.status === "completed" ? (
                                    sess.total_score !== null ? (
                                      <span className="text-indigo-600">
                                        {sess.total_score}
                                      </span>
                                    ) : (
                                      <span className="text-emerald-600">
                                        Tuntas
                                      </span>
                                    )
                                  ) : (
                                    <span className="text-slate-300">-</span>
                                  )}
                                </span>
                              </div>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">
                              Belum ada hasil
                            </span>
                          )}
                        </div>
                      </td>
                      {/* INTEGRITAS */}
                      <td className="py-5 px-5">
                        {totalSwitches > 0 ? (
                          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-100">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />

                            <span className="text-[11px] font-bold text-rose-600 whitespace-nowrap">
                              {totalSwitches}x Pindah Tab
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />

                            <span className="text-[11px] font-semibold text-emerald-700">
                              Bersih (0x)
                            </span>
                          </div>
                        )}
                      </td>
                      {/* AKSI */}
                      <td className="py-5 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleCopyLink(cand.access_token)}
                            title="Salin Tautan Ujian"
                            className={`
                              w-9 h-9 rounded-xl border
                              flex items-center justify-center
                              transition-all duration-200
                              ${
                                copiedToken === cand.access_token
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                                  : "bg-white border-slate-200 text-slate-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600"
                              }
                            `}
                          >
                            {copiedToken === cand.access_token ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          <a
                            href={`/exam/${cand.access_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka Halaman Ujian"
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 flex items-center justify-center hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-all duration-200"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* FOOTER TABEL */}

        {!loading && filteredCandidates.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Menampilkan{" "}
              <span className="font-bold text-slate-700">
                {filteredCandidates.length}
              </span>{" "}
              kandidat
            </p>

            <span className="text-[11px] text-slate-400">
              PsychoTest HR Enterprise Edition
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
