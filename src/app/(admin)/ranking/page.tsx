// src/app/(admin)/ranking/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Trophy,
  Filter,
  Search,
  Loader2,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Briefcase,
  Layers,
  Sparkles,
  Info,
  Download,
  ChevronDown,
  Check,
} from "lucide-react";
import {
  calculateCandidateSPKWithPackages,
  SPKResult,
  SPKWeightsConfig,
  AllPositionPresets,
  getPresetForPosition,
} from "@/lib/spk-helper";
import { ModalPsychogram } from "@/components/admin/modal-psychogram";
import { ModalReviewAnswers } from "@/components/admin/modal-review-answers";
import { Button } from "@/components/ui/button";
import { useSiteDialog } from "@/components/providers/site-dialog-provider";

export default function RankingSPKPage() {
  const { showAlert } = useSiteDialog();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [rankedList, setRankedList] = useState<SPKResult[]>([]);
  const [selectedPosition, setSelectedPosition] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [isPositionFilterOpen, setIsPositionFilterOpen] = useState(false);

  // Master State Preset Posisi SPK
  const [allPositionPresets, setAllPositionPresets] = useState<
    AllPositionPresets | undefined
  >(undefined);
  const [weightsConfig, setWeightsConfig] = useState<SPKWeightsConfig>({
    packages: {},
  });

  // 1. Muat paket tes, kandidat, dan preset posisi dari database/localStorage
  const loadData = async () => {
    try {
      const [candRes, pkgRes] = await Promise.all([
        fetch("/api/candidates"),
        fetch("/api/packages"),
      ]);

      const candJson = await candRes.json();
      const pkgJson = await pkgRes.json();

      const candData: any[] =
        candJson.success && candJson.data ? candJson.data : [];
      const pkgData: any[] =
        pkgJson.success && pkgJson.data ? pkgJson.data : [];

      setCandidates(candData);
      setPackages(pkgData);

      // Muat preset posisi dari localStorage
      const savedPresets = localStorage.getItem("spk_position_presets");
      if (savedPresets) {
        try {
          const parsed: AllPositionPresets = JSON.parse(savedPresets);
          setAllPositionPresets(parsed);
        } catch (e) {
          console.error("Error parsing SPK position presets:", e);
        }
      }

      // Muat bobot global fallback jika ada
      const saved = localStorage.getItem("spk_packages_config");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.packages && Object.keys(parsed.packages).length > 0) {
            setWeightsConfig(parsed);
          }
        } catch (e) {
          console.error(e);
        }
      }

      // Default bagi rata 100% jika belum ada konfigurasi
      if (pkgData.length > 0) {
        const initialMap: { [id: string]: number } = {};
        const base = Math.floor(100 / pkgData.length);
        const remainder = 100 - base * pkgData.length;

        pkgData.forEach((p, idx) => {
          initialMap[p.id] = base + (idx === 0 ? remainder : 0);
        });

        setWeightsConfig({
          packages: initialMap,
        });
      }
    } catch (e) {
      console.error("Gagal memuat data SPK:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Kalkulasi Perankingan Real-time saat data, filter, atau preset posisi berubah
  useEffect(() => {
    if (packages.length === 0) return;

    // Ambil kandidat yang sudah menyelesaikan minimal satu modul
    const completedCandidates = candidates.filter((c) =>
      (c.candidate_sessions || []).some((s: any) => s.status === "completed"),
    );

    // Evaluasi tiap kandidat dengan preset posisi yang sesuai
    let evaluated = completedCandidates.map((c) => {
      const { config: positionConfig } = getPresetForPosition(
        c.target_position,
        allPositionPresets,
        weightsConfig.packages,
      );
      return calculateCandidateSPKWithPackages(c, packages, positionConfig);
    });

    // Filter berdasarkan Posisi
    if (selectedPosition !== "all") {
      evaluated = evaluated.filter(
        (item) =>
          item.targetPosition.toLowerCase() === selectedPosition.toLowerCase(),
      );
    }

    // Filter berdasarkan Search
    if (searchQuery) {
      evaluated = evaluated.filter(
        (item) =>
          item.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.email.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    // Urutkan berdasarkan Skor Akhir SPK (Vi) tertinggi -> terendah
    evaluated.sort((a, b) => b.finalScore - a.finalScore);

    // Berikan peringkat 1, 2, 3...
    evaluated = evaluated.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));

    setRankedList(evaluated);
  }, [
    candidates,
    packages,
    allPositionPresets,
    weightsConfig,
    selectedPosition,
    searchQuery,
  ]);

  // Ambil list unik target posisi untuk dropdown filter
  const positions = Array.from(
    new Set(candidates.map((c) => c.target_position).filter(Boolean)),
  ) as string[];

  // Info preset yang aktif jika posisi difilter
  const activePresetInfo =
    selectedPosition !== "all"
      ? getPresetForPosition(
          selectedPosition,
          allPositionPresets,
          weightsConfig.packages,
        )
      : null;

  const handleExportSPK = () => {
    if (rankedList.length === 0) {
      void showAlert("Tidak ada data peringkat untuk diekspor.");
      return;
    }

    const posLabel =
      selectedPosition !== "all" ? selectedPosition : "Semua Posisi Jabatan";
    const dateStr = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const headers = [
      "Peringkat",
      "Nama Kandidat",
      "Email",
      "Posisi Dilamar",
      "Karakter Dominan DISC",
      "Kecocokan Karakter (%)",
      "Integritas (Pindah Tab)",
      "Skor Akhir SPK (Vi)",
      "Status Rekomendasi",
      "Standar Penilaian SPK",
    ];

    const rows = rankedList.map((item) => {
      const presetInfo = getPresetForPosition(
        item.targetPosition,
        allPositionPresets,
        weightsConfig.packages,
      );
      return [
        `"#${item.rank}"`,
        `"${(item.fullName || "").replace(/"/g, '""')}"`,
        `"${(item.email || "").replace(/"/g, '""')}"`,
        `"${(item.targetPosition || "-").replace(/"/g, '""')}"`,
        `"${item.discDominant ? `${item.discDominant} (Ideal: ${item.discIdeal || "-"})` : "-"}"`,
        `"${item.discMatchScore}%"`,
        `"${item.tabSwitchCount}x Pelanggaran"`,
        `"${item.finalScore}%"`,
        `"${item.recommendation.status}"`,
        `"${presetInfo.isCustom ? `Standar Khusus (${presetInfo.presetName})` : "Standar Global"}"`,
      ];
    });

    const metadata = [
      ['"REKAPITULASI HASIL PERINGKAT & SPK SELEKSI KANDIDAT"'],
      [`"Filter Posisi: ${posLabel}"`],
      [`"Tanggal Cetak: ${dateStr}"`],
      [`"Total Kandidat Terperingkat: ${rankedList.length}"`],
      [],
    ];

    const csvContent =
      metadata.map((m) => m.join(",")).join("\n") +
      "\n" +
      headers.join(",") +
      "\n" +
      rows.map((r) => r.join(",")).join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const cleanPosName =
      selectedPosition !== "all"
        ? selectedPosition.replace(/[^a-zA-Z0-9]/g, "_")
        : "Semua_Posisi";
    link.href = url;
    link.download = `Rekap_SPK_${cleanPosName}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Top 3 Podium
  const top1 = rankedList[0];
  const top2 = rankedList[1];
  const top3 = rankedList[2];

  return (
    <div className="space-y-8">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
              Sistem Pendukung Keputusan (SAW Multi-Kriteria)
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Peringkat Kandidat & Rekomendasi
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Hasil evaluasi multi-kriteria berbasis bobot paket tes yang
            disesuaikan per posisi jabatan.
          </p>
        </div>

        {/* Tombol Aksi Header: Export & Atur Bobot */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportSPK}
            className="rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-300 flex items-center gap-2 shadow-xs"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Rekap SPK (Excel)</span>
          </Button>

          <Link href="/kriteria">
            <Button
              variant="outline"
              className="rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 border-slate-300 flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
              <span>Konfigurasi Standar Posisi SPK</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* FILTER BAR: Dropdown Posisi & Info Standar Aktif */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Filter Posisi Pekerjaan
            </label>
            <div className="relative mt-1 w-full sm:w-[280px]">
              {/* Tombol Dropdown */}
              <button
                type="button"
                onClick={() => setIsPositionFilterOpen(!isPositionFilterOpen)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border bg-white text-left transition-all duration-200 ${
                  isPositionFilterOpen
                    ? "border-indigo-400 ring-4 ring-indigo-50 shadow-sm"
                    : "border-slate-200 hover:border-indigo-300 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Posisi Pekerjaan
                    </p>
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {selectedPosition === "all"
                        ? "Semua Posisi Jabatan"
                        : selectedPosition}
                    </p>
                  </div>
                </div>

                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isPositionFilterOpen ? "rotate-180 text-indigo-600" : ""
                  }`}
                />
              </button>

              {/* Isi Dropdown */}
              {isPositionFilterOpen && (
                <>
                  {/* Klik area luar untuk menutup dropdown */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsPositionFilterOpen(false)}
                  />

                  <div className="absolute left-0 top-full mt-2 w-full bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-200/60 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Pilih Filter Posisi
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Tampilkan ranking berdasarkan posisi pekerjaan
                      </p>
                    </div>

                    <div className="p-2 max-h-64 overflow-y-auto">
                      {/* Semua Posisi */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPosition("all");
                          setIsPositionFilterOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors ${
                          selectedPosition === "all"
                            ? "bg-indigo-50 text-indigo-700"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                              selectedPosition === "all"
                                ? "bg-indigo-100 text-indigo-600"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            <Layers className="w-4 h-4" />
                          </div>

                          <div>
                            <p className="text-xs font-bold">
                              Semua Posisi Jabatan
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Tampilkan seluruh kandidat
                            </p>
                          </div>
                        </div>

                        {selectedPosition === "all" && (
                          <Check className="w-4 h-4 text-indigo-600" />
                        )}
                      </button>

                      {/* Daftar Posisi */}
                      {positions.length > 0 && (
                        <>
                          <div className="px-3 pt-4 pb-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Posisi Terdaftar ({positions.length})
                            </p>
                          </div>

                          {positions.map((pos) => {
                            const isSelected = selectedPosition === pos;

                            return (
                              <button
                                key={pos}
                                type="button"
                                onClick={() => {
                                  setSelectedPosition(pos);
                                  setIsPositionFilterOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors ${
                                  isSelected
                                    ? "bg-indigo-50 text-indigo-700"
                                    : "text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                      isSelected
                                        ? "bg-indigo-100 text-indigo-600"
                                        : "bg-slate-100 text-slate-500"
                                    }`}
                                  >
                                    <Briefcase className="w-4 h-4" />
                                  </div>

                                  <p className="text-xs font-semibold truncate">
                                    {pos}
                                  </p>
                                </div>

                                {isSelected && (
                                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </>
                      )}

                      {positions.length === 0 && (
                        <div className="py-6 text-center">
                          <Briefcase className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-medium text-slate-500">
                            Belum ada posisi terdaftar
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70">
                      <p className="text-[10px] text-slate-400">
                        <span className="font-bold text-indigo-600">
                          {positions.length + 1}
                        </span>{" "}
                        pilihan filter tersedia
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Banner Keterangan Preset Aktif */}
        {activePresetInfo ? (
          <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <div>
              <span className="font-bold text-indigo-900">
                Standar Aktif: {activePresetInfo.presetName}
              </span>
              <p className="text-[11px] text-indigo-700 mt-0.5">
                Passing Grade: Prioritas &ge;{" "}
                {activePresetInfo.config.thresholds?.recommended}%,
                Dipertimbangkan &ge;{" "}
                {activePresetInfo.config.thresholds?.considered}%
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-500 flex items-center gap-2">
            <Info className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              Masing-masing kandidat dinilai otomatis berdasarkan standar posisi
              mereka.
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">
            Mengkalkulasi ranking SPK kandidat...
          </p>
        </div>
      ) : rankedList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-sm">
            Belum Ada Kandidat yang Selesai
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Ranking akan otomatis muncul setelah ada pelamar yang menyelesaikan
            tes asesmen.
          </p>
        </div>
      ) : (
        <>
          {/* PODIUM TOP 3 KANDIDAT */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {/* Rank 2 (Perak) */}
            {top2 && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between order-2 md:order-1 relative overflow-hidden">
                <div className="z-10">
                  <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 font-extrabold text-sm flex items-center justify-center mb-3">
                    #2
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    {top2.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {top2.targetPosition}
                  </p>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-800">
                      {top2.finalScore}%
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      Skor SPK
                    </span>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 mt-4 z-10">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${top2.recommendation.badgeClass}`}
                  >
                    {top2.recommendation.status}
                  </span>
                </div>
              </div>
            )}

            {/* Rank 1 (Emas - Highlight Utama) */}
            {top1 && (
              <div className="bg-gradient-to-b from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl shadow-indigo-950/20 flex flex-col justify-between order-1 md:order-2 border-2 border-amber-400/80 relative overflow-hidden transform md:-translate-y-2">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Trophy className="w-32 h-32" />
                </div>
                <div className="z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-black text-base flex items-center justify-center shadow-lg shadow-amber-400/40">
                      #1
                    </span>
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5" /> Peringkat Pertama
                    </span>
                  </div>
                  <h3 className="font-extrabold text-white text-lg leading-tight">
                    {top1.fullName}
                  </h3>
                  <p className="text-xs text-indigo-200 mt-0.5">
                    {top1.targetPosition}
                  </p>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-amber-400">
                      {top1.finalScore}%
                    </span>
                    <span className="text-xs text-slate-300 font-medium">
                      Nilai Preferensi Vi
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 mt-4 z-10 flex items-center justify-between">
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950">
                    {top1.recommendation.status}
                  </span>
                  <span className="text-xs text-indigo-300">
                    DISC: Tipe {top1.discDominant}
                  </span>
                </div>
              </div>
            )}

            {/* Rank 3 (Perunggu) */}
            {top3 && (
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between order-3 relative overflow-hidden">
                <div className="z-10">
                  <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 font-extrabold text-sm flex items-center justify-center mb-3">
                    #3
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    {top3.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {top3.targetPosition}
                  </p>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-800">
                      {top3.finalScore}%
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      Skor SPK
                    </span>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 mt-4 z-10">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${top3.recommendation.badgeClass}`}
                  >
                    {top3.recommendation.status}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* TABEL LENGKAP LEADERBOARD SPK */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <h2 className="font-bold text-slate-900 text-sm">
                Daftar Lengkap Skor Multi-Kriteria
              </h2>
              <div className="relative max-w-xs w-full">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama kandidat..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="min-w-[1400px] w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6 text-center w-16">Peringkat</th>
                    <th className="py-3.5 px-6">Kandidat</th>
                    {/* Kolom Dinamis Berdasarkan Paket Tes di Database */}
                    {packages.map((pkg) => {
                      const displayWeight = activePresetInfo
                        ? (activePresetInfo.config.packages[pkg.id] ?? 0)
                        : (weightsConfig.packages[pkg.id] ?? 0);

                      return (
                        <th key={pkg.id} className="py-3.5 px-6 text-center">
                          {pkg.title} ({displayWeight}%)
                        </th>
                      );
                    })}
                    {/* Kolom Status Integritas (Monitoring Saja, Bukan Bobot SPK) */}
                    <th className="py-3.5 px-6 text-center whitespace-nowrap min-w-[160px]">
                      Status Anti-Cheat
                    </th>
                    <th className="py-3.5 px-6 text-center">Skor Akhir SPK</th>
                    <th className="py-3.5 px-6 text-center">Rekomendasi</th>
                    <th className="py-3.5 px-6 text-center w-[140px]">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {rankedList.map((item) => {
                    const originalCand = candidates.find(
                      (c) => c.id === item.candidateId,
                    );

                    return (
                      <tr
                        key={item.candidateId}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        {/* Peringkat */}
                        <td className="py-4 px-6 text-center whitespace-nowrap">
                          <span
                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center font-bold text-xs ${
                              item.rank === 1
                                ? "bg-amber-400 text-slate-950 font-black"
                                : item.rank === 2
                                  ? "bg-slate-200 text-slate-800"
                                  : item.rank === 3
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            #{item.rank}
                          </span>
                        </td>
                        {/* Kandidat */}
                        <td className="py-4 px-6">
                          <p className="font-bold text-slate-900 text-sm">
                            {item.fullName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {item.targetPosition}
                          </p>
                        </td>
                        {/* Nilai per Paket Tes */}
                        {item.packageScores.map((ps) => (
                          <td
                            key={ps.packageId}
                            className="py-4 px-6 text-center"
                          >
                            {ps.category === "Kepribadian" ? (
                              <div>
                                <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-xs">
                                  Tipe {item.discDominant}
                                </span>
                                <span className="block text-[10px] text-slate-400 mt-0.5">
                                  Kecocokan: {ps.score} Poin
                                </span>
                              </div>
                            ) : (
                              <span className="font-bold text-slate-800">
                                {ps.score}%
                              </span>
                            )}
                          </td>
                        ))}
                        {/* Status Integritas (Anti-Cheat Log) */}
                        <td className="py-4 px-6 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex whitespace-nowrap items-center justify-center font-semibold text-xs px-3 py-1.5 rounded-full border ${
                              item.tabSwitchCount >= 3
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : item.tabSwitchCount > 0
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {item.tabSwitchCount >= 3
                              ? "3/3 (Terkunci)"
                              : `${item.tabSwitchCount}/3 Toleransi`}
                          </span>
                        </td>
                        {/* Skor Akhir SPK */}
                        <td className="py-4 px-6 text-center">
                          <span className="text-base font-black text-indigo-600">
                            {item.finalScore}%
                          </span>
                        </td>
                        {/* Rekomendasi */}
                        <td className="py-4 px-6 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-bold border ${item.recommendation.badgeClass}`}
                          >
                            {item.recommendation.status}
                          </span>
                        </td>
                        {/* Tombol Rapor & Review Jawaban */}
                        <td className="py-4 px-6 w-[140px]">
                          {originalCand && (
                            <div className="flex items-center justify-center gap-2">
                              <ModalPsychogram candidate={originalCand} />
                              <ModalReviewAnswers candidate={originalCand} />
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
