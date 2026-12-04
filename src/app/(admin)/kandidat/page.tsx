"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Search,
  Copy,
  Check,
  ChevronDown,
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
  Download,
  Trash2,
  MessageCircle,
  Sparkles,
  Info,
  RotateCcw,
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

import { ModalPsychogram } from "@/components/admin/modal-psychogram";
import { ModalImportCandidates } from "@/components/admin/modal-import-candidates";
import { ModalReviewAnswers } from "@/components/admin/modal-review-answers";
import { AllPositionPresets, getPresetForPosition } from "@/lib/spk-helper";

// =====================================================
// INTERFACES
// =====================================================

interface CandidateSession {
  id: string;
  status: "invited" | "in_progress" | "completed" | "expired";
  total_score: number | null;
  tab_switch_count: number;
  result_summary?: {
    type?: string;
    dominant_trait?: string;
  };
  started_at?: string;
  submitted_at?: string;
  expires_at?: string;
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

type NoticeType = "success" | "error" | "warning" | "info";

interface NoticeState {
  open: boolean;
  type: NoticeType;
  title: string;
  message: string;
}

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
  const [newLinkCopied, setNewLinkCopied] = useState(false);

  // State untuk modal konfirmasi reset ujian
  const [selectedResetCandidate, setSelectedResetCandidate] =
    useState<CandidateItem | null>(null);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // State untuk modal konfirmasi hapus kandidat
  const [deleteTarget, setDeleteTarget] = useState<CandidateItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // State untuk dialog notifikasi (pengganti alert bawaan browser)
  const [notice, setNotice] = useState<NoticeState>({
    open: false,
    type: "info",
    title: "",
    message: "",
  });

  const showNotice = (type: NoticeType, title: string, message: string) => {
    setNotice({ open: true, type, title, message });
  };

  // Master preset posisi dari SPK dan mode posisi custom
  const [allPositionPresets, setAllPositionPresets] =
    useState<AllPositionPresets | null>(null);
  const [isCustomPosition, setIsCustomPosition] = useState(false);
  const [customPositionName, setCustomPositionName] = useState("");

  const [isPositionDropdownOpen, setIsPositionDropdownOpen] = useState(false);
  const [isExpiryDropdownOpen, setIsExpiryDropdownOpen] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    target_position: "",
    expiry_days: "3",
  });

  // =====================================================
  // FETCH DATA & PRESETS
  // =====================================================

  const loadPositionPresets = () => {
    try {
      const saved = localStorage.getItem("spk_position_presets");
      if (saved) {
        const parsed = JSON.parse(saved);
        setAllPositionPresets(parsed);
      }
    } catch (e) {
      console.error("Gagal memuat preset posisi SPK:", e);
    }
  };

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

    const finalPosition = isCustomPosition
      ? customPositionName.trim()
      : formData.target_position.trim();

    if (!finalPosition) {
      showNotice(
        "warning",
        "Posisi belum dipilih",
        "Silakan pilih atau masukkan posisi pekerjaan untuk kandidat.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const expiryDate = new Date();
      expiryDate.setDate(
        expiryDate.getDate() + parseInt(formData.expiry_days || "3", 10),
      );

      const payload = {
        full_name: formData.full_name,
        email: formData.email,
        phone_number: formData.phone_number,
        target_position: finalPosition,
        expires_at: expiryDate.toISOString(),
      };

      const res = await fetch("/api/candidates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (result.success) {
        const link =
          result.data?.exam_link ||
          `/exam/${result.data?.candidate?.access_token}`;

        setNewlyCreatedLink(link);
        setNewLinkCopied(false);
        await fetchCandidates();

        setFormData({
          full_name: "",
          email: "",
          phone_number: "",
          target_position: "",
          expiry_days: "3",
        });
        setIsCustomPosition(false);
        setCustomPositionName("");
      } else {
        showNotice(
          "error",
          "Gagal mendaftarkan kandidat",
          result.error || "Terjadi kesalahan saat menyimpan data kandidat.",
        );
      }
    } catch (err: any) {
      showNotice(
        "error",
        "Terjadi kesalahan",
        err?.message || "Error tidak diketahui.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================================
  // DELETE CANDIDATE
  // =====================================================

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);

    try {
      const res = await fetch(`/api/candidates/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const result = await res.json().catch(() => null);

      const name = deleteTarget.full_name;
      setDeleteTarget(null);

      if (res.ok && result?.success) {
        await fetchCandidates();
        showNotice(
          "success",
          "Kandidat dihapus",
          `Kandidat "${name}" beserta seluruh hasil ujiannya berhasil dihapus.`,
        );
      } else {
        showNotice(
          "error",
          "Gagal menghapus kandidat",
          result?.error || `Server mengembalikan error (${res.status}).`,
        );
      }
    } catch (err) {
      console.error("Error deleting candidate:", err);
      setDeleteTarget(null);
      showNotice(
        "error",
        "Koneksi bermasalah",
        "Tidak dapat terhubung ke server saat menghapus kandidat.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // =====================================================
  // RESET EXAM CANDIDATE
  // =====================================================

  const handleResetExam = async () => {
    if (!selectedResetCandidate) return;

    setIsResetting(true);

    try {
      const res = await fetch(
        `/api/candidates/${selectedResetCandidate.id}/reset`,
        { method: "POST" },
      );
      // .catch agar tidak crash kalau server membalas HTML (misalnya 404)
      const result = await res.json().catch(() => null);

      setIsResetDialogOpen(false);
      setSelectedResetCandidate(null);

      if (res.ok && result?.success) {
        await fetchCandidates();
        showNotice(
          "success",
          "Ujian berhasil di-reset",
          result.message ||
            "Kandidat dapat mengerjakan ujian kembali melalui tautan yang sama.",
        );
      } else {
        showNotice(
          "error",
          "Gagal me-reset ujian",
          result?.error ||
            `Server mengembalikan error (${res.status}). Pastikan route API reset sudah dibuat.`,
        );
      }
    } catch (err) {
      console.error("Error resetting exam:", err);
      setIsResetDialogOpen(false);
      setSelectedResetCandidate(null);
      showNotice(
        "error",
        "Koneksi bermasalah",
        "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setIsResetting(false);
    }
  };

  // =====================================================
  // EXPORT EXCEL
  // =====================================================

  const handleExportExcel = async () => {
    if (filteredCandidates.length === 0) {
      showNotice(
        "info",
        "Tidak ada data",
        "Tidak ada data pelamar untuk diekspor.",
      );
      return;
    }

    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "PsychoTest HR Enterprise";

    const sheet = workbook.addWorksheet("Rekap Pelamar", {
      views: [{ state: "frozen", xSplit: 2, ySplit: 4 }],
    });

    const fill = (argb: string) => ({
      type: "pattern" as const,
      pattern: "solid" as const,
      fgColor: { argb },
    });
    const border = {
      top: { style: "thin" as const, color: { argb: "FFE2E8F0" } },
      left: { style: "thin" as const, color: { argb: "FFE2E8F0" } },
      bottom: { style: "thin" as const, color: { argb: "FFE2E8F0" } },
      right: { style: "thin" as const, color: { argb: "FFE2E8F0" } },
    };

    const columns = [
      { header: "No", width: 6 },
      { header: "Nama Kandidat", width: 26 },
      { header: "Email", width: 30 },
      { header: "No. Telepon", width: 18 },
      { header: "Posisi Dilamar", width: 24 },
      { header: "Status Asesmen", width: 22 },
      ...packages.map((p) => ({ header: p.title, width: 24 })),
      { header: "Integritas (Pindah Tab)", width: 22 },
      { header: "Tanggal Registrasi", width: 18 },
    ];
    const lastCol = columns.length;
    sheet.columns = columns.map((c) => ({ width: c.width }));

    const exportDate = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    sheet.mergeCells(1, 1, 1, lastCol);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = "REKAP PELAMAR ASESMEN PSIKOTES";
    titleCell.font = { size: 16, bold: true, color: { argb: "FF1E1B4B" } };
    titleCell.alignment = { vertical: "middle", horizontal: "left" };
    sheet.getRow(1).height = 28;

    sheet.mergeCells(2, 1, 2, lastCol);
    const subCell = sheet.getCell(2, 1);
    subCell.value = `Tanggal export: ${exportDate}  |  Total kandidat: ${filteredCandidates.length}`;
    subCell.font = { size: 10, color: { argb: "FF64748B" } };
    subCell.alignment = { vertical: "middle", horizontal: "left" };

    const headerRow = sheet.getRow(4);
    columns.forEach((c, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.value = c.header;
      cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
      cell.fill = fill("FF4338CA");
      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };
      cell.border = border;
    });
    headerRow.height = 32;

    filteredCandidates.forEach((cand, index) => {
      const sessions = cand.candidate_sessions || [];
      const overallStatus = getCandidateOverallStatus(sessions);
      const totalSwitches = sessions.reduce(
        (acc, s) => acc + (s.tab_switch_count || 0),
        0,
      );

      const statusText =
        overallStatus === "completed"
          ? "Selesai Semua Modul"
          : overallStatus === "in_progress"
            ? "Sedang Mengerjakan"
            : "Diundang";

      const row = sheet.addRow([]);

      const setCell = (col: number, value: any, numFmt?: string) => {
        const cell = row.getCell(col);
        cell.value = value;
        if (numFmt) cell.numFmt = numFmt;
        return cell;
      };

      setCell(1, index + 1);
      setCell(2, cand.full_name);
      setCell(3, cand.email);
      setCell(4, cand.phone_number || "-", "@");
      setCell(5, cand.target_position);

      const statusCell = setCell(6, statusText);
      statusCell.font = {
        bold: true,
        size: 10,
        color: {
          argb:
            overallStatus === "completed"
              ? "FF047857"
              : overallStatus === "in_progress"
                ? "FFB45309"
                : "FF475569",
        },
      };
      statusCell.fill = fill(
        overallStatus === "completed"
          ? "FFECFDF5"
          : overallStatus === "in_progress"
            ? "FFFFFBEB"
            : "FFF1F5F9",
      );

      packages.forEach((pkg, i) => {
        const col = 7 + i;
        const sess = sessions.find((s) => s.test_packages?.id === pkg.id);
        const isDone = sess?.status === "completed";

        if (!sess || !isDone) {
          const c = setCell(col, "Belum Selesai");
          c.font = { italic: true, size: 10, color: { argb: "FF94A3B8" } };
        } else if (pkg.category === "Kepribadian") {
          const trait = sess.result_summary?.dominant_trait;
          const c = setCell(col, trait ? `Tipe ${trait}` : "Selesai");
          c.font = { bold: true, size: 10, color: { argb: "FF4338CA" } };
        } else if (sess.total_score !== null) {
          const score = sess.total_score;
          const c = setCell(col, score / 100, "0%");
          c.font = {
            bold: true,
            size: 10,
            color: {
              argb:
                score >= 75
                  ? "FF047857"
                  : score >= 50
                    ? "FFB45309"
                    : "FFBE123C",
            },
          };
        } else {
          setCell(col, "Selesai");
        }
      });

      const integCol = 7 + packages.length;
      const integCell = setCell(integCol, totalSwitches, '0"x"');
      integCell.font = {
        bold: true,
        size: 10,
        color: {
          argb:
            totalSwitches === 0
              ? "FF047857"
              : totalSwitches >= 3
                ? "FFBE123C"
                : "FFB45309",
        },
      };
      integCell.fill = fill(
        totalSwitches === 0
          ? "FFECFDF5"
          : totalSwitches >= 3
            ? "FFFFF1F2"
            : "FFFFFBEB",
      );

      setCell(integCol + 1, new Date(cand.created_at), "dd mmm yyyy");

      for (let c = 1; c <= lastCol; c++) {
        const cell = row.getCell(c);
        cell.border = border;
        cell.alignment = {
          vertical: "middle",
          horizontal: c >= 2 && c <= 5 ? "left" : "center",
          wrapText: true,
        };
        if (!cell.fill && index % 2 === 1) {
          cell.fill = fill("FFF8FAFC");
        }
        if (!cell.font) {
          cell.font = { size: 10, color: { argb: "FF0F172A" } };
        }
      }
      row.height = 24;
    });

    sheet.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: 4, column: lastCol },
    };
    sheet.pageSetup = {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const timestamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `Rekap_Pelamar_Psikotes_${timestamp}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // =====================================================
  // WHATSAPP & EMAIL INVITATIONS
  // =====================================================

  const handleSendWhatsApp = (cand: CandidateItem) => {
    if (!cand.phone_number) {
      showNotice(
        "warning",
        "Nomor tidak tersedia",
        "Kandidat ini belum memiliki nomor telepon/WhatsApp.",
      );
      return;
    }

    let cleanedPhone = cand.phone_number.replace(/[^0-9]/g, "");
    if (cleanedPhone.startsWith("0")) {
      cleanedPhone = "62" + cleanedPhone.slice(1);
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const examUrl = `${origin}/exam/${cand.access_token}`;

    const firstSession = cand.candidate_sessions?.[0];
    const expiryText = firstSession?.expires_at
      ? new Date(firstSession.expires_at).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }) + " WIB"
      : "3 hari sejak pesan ini diterima";

    const message = `Halo *${cand.full_name}*,
Selamat! Lamaran Anda untuk posisi *${cand.target_position}* di perusahaan kami telah memasuki tahap Asesmen Psikotes Online.
Silakan akses lembar ujian Anda melalui tautan resmi berikut:
👉 ${examUrl}

📌 *Petunjuk & Tata Tertib Ujian:*
1. Gunakan perangkat laptop/PC dengan koneksi internet yang stabil.
2. Dilarang berpindah tab/jendela selama ujian (sistem dilengkapi deteksi anti-cheat otomatis).
3. Kerjakan di ruangan yang tenang dan kondusif.

*Batas Pengerjaan:* Berlaku s/d ${expiryText}
Semoga berhasil dalam proses asesmen ini!

Salam hangat,
*Tim Rekrutmen & HR*`;

    window.open(
      `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  const handleSendEmail = (cand: CandidateItem) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const examUrl = `${origin}/exam/${cand.access_token}`;
    const subject = `[Undangan Asesmen Psikotes Online] - ${cand.target_position} - ${cand.full_name}`;
    const body = `Yth. ${cand.full_name},

Terima kasih atas ketertarikan Anda melamar untuk posisi ${cand.target_position} di perusahaan kami.
Kami mengundang Anda untuk mengikuti tahapan Asesmen Psikotes Online melalui tautan resmi khusus Anda di bawah ini:
${examUrl}

Petunjuk Pengerjaan:
1. Pastikan Anda menggunakan perangkat laptop/komputer dengan browser versi terbaru.
2. Selama ujian berlangsung, mohon tidak berpindah tab atau meminimalkan jendela karena aktivitas tersebut tercatat otomatis oleh sistem integritas kami.
3. Seluruh jawaban Anda tersimpan secara otomatis (auto-save).

Apabila Anda mengalami kendala teknis saat mengakses tautan ujian, silakan membalas email ini.
Semoga sukses dalam proses asesmen.

Hormat kami,
Tim Rekrutmen & HR`;

    window.location.href = `mailto:${cand.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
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
      showNotice(
        "error",
        "Gagal menyalin tautan",
        "Browser tidak mengizinkan penyalinan otomatis. Silakan salin tautan secara manual.",
      );
    }
  };

  const handleCopyNewLink = async () => {
    if (!newlyCreatedLink) return;

    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${newlyCreatedLink}`,
      );
      setNewLinkCopied(true);
      setTimeout(() => setNewLinkCopied(false), 2500);
    } catch {
      showNotice(
        "error",
        "Gagal menyalin tautan",
        "Browser tidak mengizinkan penyalinan otomatis. Silakan salin tautan secara manual.",
      );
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
  // POSISI SPK PRESET OPTIONS
  // =====================================================

  const spkCustomPositions = allPositionPresets?.positions
    ? Object.keys(allPositionPresets.positions)
    : [];

  const existingCandidatePositions = Array.from(
    new Set(candidates.map((c) => c.target_position).filter(Boolean)),
  ) as string[];

  const otherPositions = existingCandidatePositions.filter(
    (pos) =>
      !spkCustomPositions.some(
        (p) => p.trim().toLowerCase() === pos.trim().toLowerCase(),
      ),
  );

  const defaultPositionSuggestions = [
    "Frontend Developer",
    "Backend Developer",
    "UI/UX Designer",
    "Data Analyst",
    "HR Specialist",
  ];
  const suggestionPositions =
    spkCustomPositions.length === 0 && otherPositions.length === 0
      ? defaultPositionSuggestions
      : [];

  const currentSelectedPos = isCustomPosition
    ? customPositionName
    : formData.target_position;
  const activePositionPreset = currentSelectedPos
    ? getPresetForPosition(currentSelectedPos, allPositionPresets || undefined)
    : null;

  // Gaya dialog notifikasi berdasarkan tipe
  const noticeStyle = {
    success: {
      iconBg: "bg-emerald-50",
      button: "bg-emerald-600 hover:bg-emerald-700",
    },
    error: {
      iconBg: "bg-rose-50",
      button: "bg-rose-600 hover:bg-rose-700",
    },
    warning: {
      iconBg: "bg-amber-50",
      button: "bg-amber-600 hover:bg-amber-700",
    },
    info: {
      iconBg: "bg-indigo-50",
      button: "bg-indigo-600 hover:bg-indigo-700",
    },
  }[notice.type];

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

        {/* Tombol Aksi Header: Export, Import, dan Undang */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Tombol Export Excel */}
          <Button
            type="button"
            variant="outline"
            onClick={handleExportExcel}
            className="rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-2 shadow-xs h-11 px-4 transition-all"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </Button>

          {/* Tombol Import CSV/Excel Massal */}
          <ModalImportCandidates onSuccess={fetchCandidates} />

          {/* MODAL UNDANG KANDIDAT */}
          <Dialog
            open={isModalOpen}
            onOpenChange={(open) => {
              setIsModalOpen(open);
              if (open) {
                loadPositionPresets();
              } else {
                setNewlyCreatedLink(null);
                setNewLinkCopied(false);
                setIsCustomPosition(false);
                setCustomPositionName("");
              }
            }}
          >
            <DialogTrigger asChild>
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-5 h-11 shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5 flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <span>Undang Kandidat</span>
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md w-[calc(100%-2rem)] bg-white rounded-2xl max-h-[90vh] overflow-hidden flex flex-col gap-0 p-0">
              <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b border-slate-100">
                <DialogTitle className="text-xl font-bold text-slate-900">
                  Undang Kandidat Ujian
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500">
                  Lengkapi informasi kandidat untuk membuat tautan ujian unik.
                </DialogDescription>
              </DialogHeader>
              {newlyCreatedLink ? (
                <div className="px-6 py-5 space-y-5">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />

                    <div>
                      <p className="font-semibold text-sm text-emerald-800">
                        Kandidat berhasil didaftarkan!
                      </p>

                      <p className="text-xs text-emerald-700 mt-1">
                        Tautan ujian sudah siap dibagikan kepada peserta.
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
                        className="bg-slate-50 rounded-xl text-xs font-mono"
                      />

                      <Button
                        type="button"
                        onClick={handleCopyNewLink}
                        className={`rounded-xl shrink-0 text-white ${
                          newLinkCopied
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-indigo-600 hover:bg-indigo-700"
                        }`}
                      >
                        {newLinkCopied ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>

                    {newLinkCopied && (
                      <p className="text-xs font-medium text-emerald-600">
                        Tautan berhasil disalin.
                      </p>
                    )}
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
                  className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                  <div
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 space-y-4
                      [&::-webkit-scrollbar]:w-1.5
                      [&::-webkit-scrollbar-track]:bg-slate-50
                      [&::-webkit-scrollbar-thumb]:rounded-full
                      [&::-webkit-scrollbar-thumb]:bg-slate-300
                      [&::-webkit-scrollbar-thumb:hover]:bg-slate-400"
                  >
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="cand_name"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Nama Lengkap
                      </Label>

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

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="cand_email"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Email Kandidat
                      </Label>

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

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="cand_phone"
                        className="text-xs font-semibold text-slate-700"
                      >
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

                    {/* POSISI PEKERJAAN (TERINTEGRASI STANDAR SPK) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="cand_pos_select"
                          className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                        >
                          <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                          Posisi Pekerjaan
                        </Label>
                        <Link
                          href="/kriteria"
                          target="_blank"
                          className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold hover:underline flex items-center gap-1"
                          title="Buka menu Kriteria & Bobot SPK di tab baru"
                        >
                          <span>Standar SPK</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          id="cand_pos_select"
                          onClick={() =>
                            setIsPositionDropdownOpen(!isPositionDropdownOpen)
                          }
                          className={`w-full h-11 px-4 flex items-center justify-between rounded-xl border bg-white text-sm transition-all ${
                            isPositionDropdownOpen
                              ? "border-indigo-500 ring-4 ring-indigo-100"
                              : "border-slate-200 hover:border-indigo-300"
                          }`}
                        >
                          <span
                            className={
                              currentSelectedPos
                                ? "text-slate-800 font-medium"
                                : "text-slate-400"
                            }
                          >
                            {currentSelectedPos ||
                              "-- Pilih Posisi Pekerjaan --"}
                          </span>
                          <ChevronDown
                            size={18}
                            className={`text-slate-500 transition-transform ${isPositionDropdownOpen ? "rotate-180" : ""}`}
                          />
                        </button>

                        {isPositionDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setIsPositionDropdownOpen(false)}
                            />

                            <div className="absolute left-0 right-0 top-full mt-2 z-50 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70">
                              {spkCustomPositions.length > 0 && (
                                <div className="mb-2">
                                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-indigo-500">
                                    ✨ Standar SPK Khusus
                                  </p>
                                  {spkCustomPositions.map((pos) => (
                                    <button
                                      type="button"
                                      key={`spk-${pos}`}
                                      onClick={() => {
                                        setIsCustomPosition(false);
                                        setCustomPositionName("");
                                        setFormData({
                                          ...formData,
                                          target_position: pos,
                                        });
                                        setIsPositionDropdownOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 cursor-pointer ${
                                        currentSelectedPos === pos
                                          ? "bg-indigo-100 text-indigo-700 font-semibold"
                                          : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                                      }`}
                                    >
                                      {pos}
                                      {currentSelectedPos === pos && (
                                        <Check size={16} />
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {otherPositions.length > 0 && (
                                <div className="mb-2">
                                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    📋 Posisi Terdaftar Lainnya
                                  </p>
                                  {otherPositions.map((pos) => (
                                    <button
                                      type="button"
                                      key={`cand-${pos}`}
                                      onClick={() => {
                                        setIsCustomPosition(false);
                                        setCustomPositionName("");
                                        setFormData({
                                          ...formData,
                                          target_position: pos,
                                        });
                                        setIsPositionDropdownOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 cursor-pointer ${
                                        currentSelectedPos === pos
                                          ? "bg-indigo-100 text-indigo-700 font-semibold"
                                          : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                                      }`}
                                    >
                                      {pos}
                                      {currentSelectedPos === pos && (
                                        <Check size={16} />
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {suggestionPositions.length > 0 && (
                                <div className="mb-2">
                                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    💡 Saran Posisi
                                  </p>
                                  {suggestionPositions.map((pos) => (
                                    <button
                                      type="button"
                                      key={`sug-${pos}`}
                                      onClick={() => {
                                        setIsCustomPosition(false);
                                        setCustomPositionName("");
                                        setFormData({
                                          ...formData,
                                          target_position: pos,
                                        });
                                        setIsPositionDropdownOpen(false);
                                      }}
                                      className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                                    >
                                      {pos}
                                    </button>
                                  ))}
                                </div>
                              )}

                              <div className="border-t border-slate-100 pt-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsCustomPosition(true);
                                    setFormData({
                                      ...formData,
                                      target_position: customPositionName,
                                    });
                                    setIsPositionDropdownOpen(false);
                                  }}
                                  className="w-full flex items-center gap-2 rounded-lg px-3 py-3 text-left text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
                                >
                                  <span className="text-lg">＋</span>
                                  Tambah Posisi Baru / Ketik Manual
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Input jika admin memilih Ketik Manual */}
                      {isCustomPosition && (
                        <div className="mt-2 space-y-1.5 p-2.5 bg-indigo-50/60 border border-indigo-100 rounded-xl">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-900">
                            <span>Nama Posisi Jabatan Baru:</span>
                            <button
                              type="button"
                              onClick={() => {
                                setIsCustomPosition(false);
                                setCustomPositionName("");
                                setFormData({
                                  ...formData,
                                  target_position: "",
                                });
                              }}
                              className="text-slate-400 hover:text-slate-600 text-[10px]"
                            >
                              Batal
                            </button>
                          </div>
                          <Input
                            id="cand_pos_custom"
                            required={isCustomPosition}
                            placeholder="Contoh: Mobile Flutter Developer"
                            value={customPositionName}
                            onChange={(e) => {
                              setCustomPositionName(e.target.value);
                              setFormData({
                                ...formData,
                                target_position: e.target.value,
                              });
                            }}
                            className="rounded-lg text-xs h-9 bg-white border-indigo-200 focus:ring-indigo-500"
                            autoFocus
                          />
                          <p className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Info className="w-3 h-3 text-amber-500 shrink-0" />
                            Posisi ini akan dievaluasi dengan{" "}
                            <strong>Standar Global</strong> hingga Anda mengatur
                            bobotnya di Kriteria SPK.
                          </p>
                        </div>
                      )}

                      {/* Indikator Status SPK */}
                      {!isCustomPosition && formData.target_position && (
                        <div className="pt-0.5">
                          {activePositionPreset?.isCustom ? (
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>
                                Tersinkronisasi ke{" "}
                                <strong>
                                  {" "}
                                  Standar SPK: {activePositionPreset.presetName}
                                </strong>
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                              <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span>
                                Menggunakan{" "}
                                <strong>
                                  {" "}
                                  Standar Penilaian Global (Default)
                                </strong>
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* MASA BERLAKU TAUTAN UJIAN */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="expiry"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Masa Berlaku Tautan Ujian
                      </Label>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setIsExpiryDropdownOpen(!isExpiryDropdownOpen)
                          }
                          className={`w-full h-12 px-4 flex items-center justify-between rounded-xl border bg-white text-sm transition-all ${
                            isExpiryDropdownOpen
                              ? "border-indigo-500 ring-4 ring-indigo-100"
                              : "border-slate-200 hover:border-indigo-300"
                          }`}
                        >
                          <span className="font-medium text-slate-700">
                            {formData.expiry_days} Hari
                          </span>
                          <ChevronDown
                            size={18}
                            className={`text-slate-500 transition-transform ${
                              isExpiryDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {isExpiryDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setIsExpiryDropdownOpen(false)}
                            />

                            <div className="absolute left-0 right-0 bottom-full mb-2 z-50 rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70">
                              {["1", "3", "5", "7"].map((day) => (
                                <button
                                  type="button"
                                  key={day}
                                  onClick={() => {
                                    setFormData({
                                      ...formData,
                                      expiry_days: day,
                                    });
                                    setIsExpiryDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between rounded-lg px-3 py-3 text-sm transition-all duration-200 ${
                                    formData.expiry_days === day
                                      ? "bg-indigo-100 text-indigo-700 font-semibold"
                                      : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                                  }`}
                                >
                                  {day} Hari
                                  {formData.expiry_days === day && (
                                    <Check size={16} />
                                  )}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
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

                        <span className="text-xs font-semibold text-indigo-600 bg-white px-2.5 py-1 rounded-lg border border-indigo-200">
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

                            <span className="text-slate-400 shrink-0 font-medium">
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
                  </div>
                  <div className="shrink-0 flex justify-end items-center gap-4 border-t border-slate-200 bg-white px-6 py-3">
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
                  </div>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </div>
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
        {/* HEADER DAFTAR & SEARCH */}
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
                type="button"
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
                  type="button"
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
                  <th className="px-6 py-5 text-center text-[11px] font-bold text-indigo-900 uppercase tracking-wider w-[180px]">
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
                      <td className="py-5 px-6 min-w-[360px]">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Rapor Psikogram */}
                          <ModalPsychogram candidate={cand} />

                          {/* Review Lembar Jawaban */}
                          <ModalReviewAnswers candidate={cand} />

                          {/* WhatsApp */}
                          <button
                            type="button"
                            onClick={() => handleSendWhatsApp(cand)}
                            title="Kirim Undangan via WhatsApp"
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 flex items-center justify-center hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 transition-all duration-200"
                          >
                            <MessageCircle className="w-4 h-4 text-emerald-600" />
                          </button>

                          {/* Email */}
                          <button
                            type="button"
                            onClick={() => handleSendEmail(cand)}
                            title="Kirim Undangan via Email"
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 flex items-center justify-center hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all duration-200"
                          >
                            <Mail className="w-4 h-4 text-blue-600" />
                          </button>

                          {/* Salin Tautan Ujian */}
                          <button
                            type="button"
                            onClick={() => handleCopyLink(cand.access_token)}
                            title="Salin Tautan Ujian"
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${
                              copiedToken === cand.access_token
                                ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                                : "bg-white border-slate-200 text-slate-500 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600"
                            }`}
                          >
                            {copiedToken === cand.access_token ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          {/* Buka Halaman Ujian */}
                          <a
                            href={`/exam/${cand.access_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka Halaman Ujian"
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 flex items-center justify-center hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-all duration-200"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>

                          {/* Reset Ujian */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedResetCandidate(cand);
                              setIsResetDialogOpen(true);
                            }}
                            title="Reset Ujian (Beri Kesempatan Ulang)"
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all duration-200"
                          >
                            <RotateCcw className="w-4 h-4 text-amber-600" />
                          </button>

                          {/* Hapus Kandidat */}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cand)}
                            title="Hapus Kandidat"
                            className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all duration-200"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
              kandidat{" "}
            </p>

            <span className="text-[11px] text-slate-400">
              PsychoTest HR Enterprise Edition
            </span>
          </div>
        )}
      </div>

      {/* ============================================= */}
      {/* MODAL KONFIRMASI RESET UJIAN */}
      {/* ============================================= */}
      <Dialog
        open={isResetDialogOpen}
        onOpenChange={(open) => {
          if (!isResetting) {
            setIsResetDialogOpen(open);
            if (!open) setSelectedResetCandidate(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[380px] w-[calc(100%-2rem)] rounded-2xl bg-white p-5 gap-4">
          <DialogHeader className="text-left space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50">
                <RotateCcw className="h-5 w-5 text-amber-600" />
              </div>
              <DialogTitle className="text-base font-bold text-slate-900">
                Reset ujian kandidat?
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed text-slate-500">
              Progres ujian kandidat akan diatur ulang agar dapat mengerjakan
              tes kembali.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <p className="text-sm font-semibold text-slate-900">
              {selectedResetCandidate?.full_name || "-"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {selectedResetCandidate?.email || "-"}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
              <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
              {selectedResetCandidate?.target_position || "-"}
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-xs leading-relaxed text-amber-900">
              Jawaban, skor, dan catatan anti-cheat akan dihapus. Status kembali
              menjadi <strong>Diundang</strong> dan masa berlaku token
              diperpanjang <strong>3 hari</strong>.
            </p>
          </div>

          <DialogFooter className="flex flex-row justify-end gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isResetting}
              onClick={() => {
                setIsResetDialogOpen(false);
                setSelectedResetCandidate(null);
              }}
              className="h-9 rounded-lg px-4"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isResetting || !selectedResetCandidate}
              onClick={handleResetExam}
              className="h-9 rounded-lg bg-amber-600 px-4 text-white hover:bg-amber-700"
            >
              {isResetting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset Ujian
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================= */}
      {/* MODAL KONFIRMASI HAPUS KANDIDAT */}
      {/* ============================================= */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!isDeleting && !open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[380px] w-[calc(100%-2rem)] rounded-2xl bg-white p-5 gap-4">
          <DialogHeader className="text-left space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50">
                <Trash2 className="h-5 w-5 text-rose-600" />
              </div>
              <DialogTitle className="text-base font-bold text-slate-900">
                Hapus kandidat?
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed text-slate-500">
              Kandidat beserta seluruh hasil ujiannya akan dihapus permanen.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <p className="text-sm font-semibold text-slate-900">
              {deleteTarget?.full_name || "-"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {deleteTarget?.email || "-"}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
              <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
              {deleteTarget?.target_position || "-"}
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="text-xs leading-relaxed text-rose-900">
              Tindakan ini <strong>tidak dapat dibatalkan</strong>. Jika
              kandidat hanya perlu mengulang ujian, gunakan tombol Reset.
            </p>
          </div>

          <DialogFooter className="flex flex-row justify-end gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-lg px-4"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isDeleting || !deleteTarget}
              onClick={handleConfirmDelete}
              className="h-9 rounded-lg bg-rose-600 px-4 text-white hover:bg-rose-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Hapus Kandidat
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================= */}
      {/* MODAL NOTIFIKASI (PENGGANTI ALERT BROWSER) */}
      {/* ============================================= */}
      <Dialog
        open={notice.open}
        onOpenChange={(open) => setNotice((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="sm:max-w-[380px] w-[calc(100%-2rem)] rounded-2xl bg-white p-5 gap-4">
          <DialogHeader className="text-left space-y-2">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${noticeStyle.iconBg}`}
              >
                {notice.type === "success" && (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                )}
                {notice.type === "error" && (
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                )}
                {notice.type === "warning" && (
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                )}
                {notice.type === "info" && (
                  <Info className="h-5 w-5 text-indigo-600" />
                )}
              </div>
              <DialogTitle className="text-base font-bold text-slate-900">
                {notice.title}
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed text-slate-500">
              {notice.message}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex flex-row justify-end sm:justify-end">
            <Button
              type="button"
              onClick={() => setNotice((prev) => ({ ...prev, open: false }))}
              className={`h-9 rounded-lg px-5 text-white ${noticeStyle.button}`}
            >
              Mengerti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
