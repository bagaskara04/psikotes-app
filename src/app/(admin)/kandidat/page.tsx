"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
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
  Download,
  Trash2,
  MessageCircle,
  Sparkles,
  Info,
  RotateCcw,
  ChevronDown,
  FileSpreadsheet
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
import {
  ModalConfirmAction,
  ConfirmActionState,
} from "@/components/admin/modal-confirm-action";
import {
  ModalInvitationTemplate,
  formatWhatsAppInvitation,
  formatEmailInvitation,
} from "@/components/admin/modal-invitation-template";
import { useSiteDialog } from "@/components/providers/site-dialog-provider";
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

type StatusFilter = "all" | "invited" | "in_progress" | "completed" | "expired";

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function CandidateManagementPage() {
  const { showAlert } = useSiteDialog();
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);

  const [positionFilter, setPositionFilter] = useState<string>("all");
  const [isPositionOpen, setIsPositionOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [exportAnswersLoading, setExportAnswersLoading] = useState(false);

  const [confirmModal, setConfirmModal] = useState<ConfirmActionState>({
    open: false,
    type: "delete_candidate",
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [toastNotice, setToastNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToastNotice({ type, text });
    setTimeout(() => {
      setToastNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [newlyCreatedLink, setNewlyCreatedLink] = useState<string | null>(null);

  // Master preset posisi dari SPK dan mode posisi custom
  const [allPositionPresets, setAllPositionPresets] =
    useState<AllPositionPresets | null>(null);
  const [isCustomPosition, setIsCustomPosition] = useState(false);
  const [customPositionName, setCustomPositionName] = useState("");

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

  const loadCandidates = async () => {
    const res = await fetch("/api/candidates");
    const json: { success?: boolean; data?: CandidateItem[] } =
      await res.json();
    return json.success ? (json.data ?? null) : null;
  };

  const loadPackages = async () => {
    const res = await fetch("/api/packages");
    const json: { success?: boolean; data?: PackageItem[] } = await res.json();
    return json.success ? (json.data ?? null) : null;
  };

  const fetchCandidates = async () => {
    try {
      const data = await loadCandidates();
      if (data) setCandidates(data);
    } catch (err) {
      console.error("Gagal memuat kandidat:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      const [candidateResult, packageResult] = await Promise.allSettled([
        loadCandidates(),
        loadPackages(),
      ]);

      if (!isMounted) return;

      if (candidateResult.status === "fulfilled") {
        if (candidateResult.value) setCandidates(candidateResult.value);
      } else {
        console.error("Gagal memuat kandidat:", candidateResult.reason);
      }

      if (packageResult.status === "fulfilled") {
        if (packageResult.value) setPackages(packageResult.value);
      } else {
        console.error("Gagal memuat paket tes:", packageResult.reason);
      }

      setLoading(false);
    };

    void loadInitialData();
    return () => {
      isMounted = false;
    };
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
      void showAlert("Silakan pilih atau masukkan posisi pekerjaan untuk kandidat.");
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
        void showAlert(result.error || "Gagal mendaftarkan kandidat");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error tidak diketahui";
      void showAlert("Terjadi kesalahan: " + message);
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================================
  // DELETE CANDIDATE
  // =====================================================

  const handleDeleteCandidate = (
    candidateId: string,
    candidateName: string,
  ) => {
    setConfirmModal({
      open: true,
      type: "delete_candidate",
      candidateId,
      candidateName,
    });
  };

  // =====================================================
  // RESET EXAM CANDIDATE
  // =====================================================
  const handleResetExam = (
    candidateId: string,
    candidateName: string,
  ) => {
    setConfirmModal({
      open: true,
      type: "reset_exam",
      candidateId,
      candidateName,
    });
  };

  const handleExecuteConfirmAction = async () => {
    const { type, candidateId, candidateName } = confirmModal;
    setConfirmLoading(true);
    if (type === "bulk_delete" || type === "bulk_extend") {
      setBulkLoading(true);
    }

    try {
      if (type === "delete_candidate" && candidateId) {
        const res = await fetch(`/api/candidates/${candidateId}`, {
          method: "DELETE",
        });
        const result = await res.json();

        if (result.success) {
          setConfirmModal((prev) => ({ ...prev, open: false }));
          showToast(
            "success",
            `Kandidat "${candidateName || ""}" beserta riwayat ujiannya berhasil dihapus.`,
          );
          fetchCandidates();
        } else {
          showToast("error", result.error || "Gagal menghapus kandidat.");
        }
      } else if (type === "reset_exam" && candidateId) {
        const res = await fetch(`/api/candidates/${candidateId}/reset`, {
          method: "POST",
        });
        const result = await res.json();

        if (result.success) {
          setConfirmModal((prev) => ({ ...prev, open: false }));
          showToast("success", result.message || "Ujian kandidat berhasil di-reset.");
          fetchCandidates();
        } else {
          showToast("error", result.error || "Gagal me-reset ujian.");
        }
      } else if (type === "bulk_delete") {
        const res = await fetch("/api/candidates/bulk", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds }),
        });
        const json = await res.json();

        if (json.success) {
          setConfirmModal((prev) => ({ ...prev, open: false }));
          setSelectedIds([]);
          showToast("success", json.message);
          fetchCandidates();
        } else {
          showToast("error", json.error || "Gagal menghapus kandidat.");
        }
      } else if (type === "bulk_extend") {
        const res = await fetch("/api/candidates/bulk", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds, extend_days: 3 }),
        });
        const json = await res.json();

        if (json.success) {
          setConfirmModal((prev) => ({ ...prev, open: false }));
          setSelectedIds([]);
          showToast("success", json.message);
          fetchCandidates();
        } else {
          showToast("error", json.error || "Gagal memperpanjang token.");
        }
      }
    } catch (err) {
      console.error("Error executing confirm action:", err);
      showToast("error", "Terjadi kesalahan jaringan saat memproses permintaan.");
    } finally {
      setConfirmLoading(false);
      setBulkLoading(false);
    }
  };

  // =====================================================
  // EXPORT CSV
  // =====================================================

  const handleExportCSV = () => {
    if (filteredCandidates.length === 0) {
      void showAlert("Tidak ada data pelamar untuk diekspor.");
      return;
    }

    const headers = [
      "No",
      "Nama Kandidat",
      "Email",
      "Nomor Telepon",
      "Posisi Dilamar",
      "Status Asesmen",
      "Hasil Tiap Modul Tes",
      "Tipe Karakter DISC",
      "Integritas (Anti-Cheat)",
      "Tanggal Registrasi",
    ];

    const rows = filteredCandidates.map((cand, index) => {
      const sessions = cand.candidate_sessions || [];
      const overallStatus = getCandidateOverallStatus(sessions);
      const totalSwitches = sessions.reduce(
        (acc, s) => acc + (s.tab_switch_count || 0),
        0,
      );

      const moduleScores = sessions
        .map((s) => {
          const title = s.test_packages?.title || "Modul Tes";
          const score =
            s.status === "completed"
              ? s.total_score !== null
                ? `${s.total_score}%`
                : "Tuntas"
              : "Belum Selesai";
          return `${title}: ${score}`;
        })
        .join(" | ");

      const discSession = sessions.find(
        (s) =>
          s.test_packages?.category === "Kepribadian" ||
          s.result_summary?.type === "disc",
      );
      const discType = discSession?.result_summary?.dominant_trait
        ? `Tipe ${discSession.result_summary.dominant_trait}`
        : "-";

      let statusText = "Diundang";
      if (overallStatus === "completed") statusText = "Selesai Semua Modul";
      else if (overallStatus === "in_progress")
        statusText = "Sedang Mengerjakan";

      const dateStr = new Date(cand.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      return [
        index + 1,
        `"${cand.full_name.replace(/"/g, '""')}"`,
        `"${cand.email.replace(/"/g, '""')}"`,
        `"${(cand.phone_number || "-").replace(/"/g, '""')}"`,
        `"${cand.target_position.replace(/"/g, '""')}"`,
        `"${statusText}"`,
        `"${moduleScores.replace(/"/g, '""')}"`,
        `"${discType}"`,
        `"${totalSwitches === 0 ? "Bersih (0x)" : `${totalSwitches}x Pindah Tab`}"`,
        `"${dateStr}"`,
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const timestamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute("download", `Rekap_Pelamar_Psikotes_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = async () => {
    if (filteredCandidates.length === 0) {
      void showAlert("Tidak ada data pelamar untuk diekspor.");
      return;
    }

    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Rekap Pelamar", {
      views: [{ state: "frozen", xSplit: 2, ySplit: 1 }],
    });
    const columns = [
      { header: "No", key: "index", width: 6 },
      { header: "Nama Kandidat", key: "name", width: 26 },
      { header: "Email", key: "email", width: 30 },
      { header: "No. Telepon", key: "phone", width: 18 },
      { header: "Posisi Dilamar", key: "position", width: 24 },
      { header: "Status Asesmen", key: "status", width: 22 },
      ...packages.map((pkg, index) => ({
        header: pkg.title,
        key: `package_${index}`,
        width: 24,
      })),
      { header: "Pindah Tab", key: "tabSwitches", width: 16 },
      { header: "Tanggal Registrasi", key: "createdAt", width: 18 },
    ];
    sheet.columns = columns;

    filteredCandidates.forEach((candidate, index) => {
      const sessions = candidate.candidate_sessions || [];
      const status = getCandidateOverallStatus(sessions);
      const statusText =
        status === "completed"
          ? "Selesai Semua Modul"
          : status === "in_progress"
            ? "Sedang Mengerjakan"
            : status === "expired"
              ? "Kadaluarsa"
              : "Diundang";

      const moduleResults = packages.map((pkg) => {
        const session = sessions.find(
          (item) => item.test_packages?.id === pkg.id,
        );
        if (!session || session.status !== "completed") return "Belum Selesai";
        if (pkg.category === "Kepribadian") {
          return session.result_summary?.dominant_trait
            ? `Tipe ${session.result_summary.dominant_trait}`
            : "Selesai";
        }
        return session.total_score !== null
          ? `${session.total_score}%`
          : "Selesai";
      });

      sheet.addRow([
        index + 1,
        candidate.full_name,
        candidate.email,
        candidate.phone_number || "-",
        candidate.target_position,
        statusText,
        ...moduleResults,
        sessions.reduce(
          (total, session) => total + (session.tab_switch_count || 0),
          0,
        ),
        new Date(candidate.created_at),
      ]);
    });

    const header = sheet.getRow(1);
    header.height = 28;
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4338CA" },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };
    });
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length },
    };
    sheet.getColumn(columns.length).numFmt = "dd mmm yyyy";

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekap_Pelamar_Psikotes_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  //export jawaban per kandidat

  const handleExportCandidateAnswers = async () => {
    if (selectedIds.length === 0) {
      showToast("error", "Pilih minimal satu kandidat.");
      return;
    }

    setExportAnswersLoading(true);

    try {
      const results = await Promise.all(
        selectedIds.map(async (candidateId) => {
          const res = await fetch(
            `/api/candidates/${candidateId}/answers`
          );

          const json = await res.json();

          if (!res.ok || !json.success) {
            throw new Error(
              json.error || "Gagal mengambil jawaban kandidat."
            );
          }

          return json.data;
        })
      );

      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();

      workbook.creator = "PsychoTest HR System";
      workbook.created = new Date();

      const sheet = workbook.addWorksheet("Jawaban Kandidat", {
        views: [{ state: "frozen", ySplit: 1 }],
      });

      // ==========================================
      // 1. KUMPULKAN SEMUA SOAL DARI KANDIDAT
      // ==========================================

      const questionMap = new Map<string, any>();

      results.forEach((data: any) => {
        (data.packages || []).forEach((pkg: any) => {
          (pkg.questions || []).forEach((q: any) => {
            const key = `${pkg.package_id}_${q.id}`;

            if (!questionMap.has(key)) {
              const isDISC =
                String(q.question_type || "").toLowerCase() === "disc" ||
                (q.options || []).some(
                  (opt: any) => !!opt.disc_category
                );

              questionMap.set(key, {
                key,
                packageTitle: pkg.title,
                questionOrder: q.order,
                questionText: q.text || q.question_text || "-",
                isDISC,
              });
            }
          });
        });
      });

      const allQuestions = Array.from(questionMap.values());

      // ==========================================
      // 2. BUAT KOLOM IDENTITAS KANDIDAT
      // ==========================================

      const columns: any[] = [
        { header: "No", key: "no", width: 7 },
        { header: "Nama Kandidat", key: "name", width: 25 },
        { header: "Email", key: "email", width: 30 },
        { header: "No. Telepon", key: "phone", width: 18 },
        { header: "Posisi", key: "position", width: 22 },
      ];

      // ==========================================
      // 3. BUAT KOLOM BERDASARKAN PERTANYAAN
      // ==========================================

      allQuestions.forEach((q: any) => {
        const prefix = `${q.key}`;


        if (q.isDISC) {
          columns.push({
            header: `${q.packageTitle} - Soal ${q.questionOrder}: ${q.questionText} - Jawaban DISC`,
            key: `${prefix}_disc_answer`,
            width: 45,
          });
        } else {
          columns.push({
            header: `${q.packageTitle} - Soal ${q.questionOrder}: ${q.questionText}`,
            key: `${prefix}_answer`,
            width: 40,
          });
        }

      });

      sheet.columns = columns;

      // ==========================================
      // 4. BUAT SATU BARIS UNTUK SETIAP KANDIDAT
      // ==========================================

      results.forEach((data: any, index: number) => {
        const candidate = data.candidate;
        const rowData: Record<string, any> = {
          no: index + 1,
          name: candidate.full_name || "-",
          email: candidate.email || "-",
          phone: candidate.phone_number || "-",
          position: candidate.target_position || "-",
        };

        (data.packages || []).forEach((pkg: any) => {
          (pkg.questions || []).forEach((q: any) => {
            const prefix = `${pkg.package_id}_${q.id}`;

            // Cari deskripsi berdasarkan kategori DISC

            const findDISCOption = (value: string | null) => {
              if (!value) return null;

              return (q.options || []).find(
                (opt: any) =>
                  String(opt.id) === String(value) ||
                  opt.disc_category === value ||
                  opt.option_label === value ||
                  opt.option_text === value
              ) || null;
            };


            const isDISC =
              String(q.question_type || "").toLowerCase() === "disc" ||
              (q.options || []).some(
                (opt: any) => !!opt.disc_category
              );



            if (isDISC) {
              const mostOption = findDISCOption(q.selected_disc_most);
              const leastOption = findDISCOption(q.selected_disc_least);

              const mostAnswer =
                mostOption?.disc_category ||
                mostOption?.option_label ||
                "-";

              const leastAnswer =
                leastOption?.disc_category ||
                leastOption?.option_label ||
                "-";

              const mostDescription =
                mostOption?.option_text || "-";

              const leastDescription =
                leastOption?.option_text || "-";

              rowData[`${prefix}_disc_answer`] = [
                `Most (Paling): ${mostAnswer} - ${mostDescription}`,
                `Least (Paling Tidak): ${leastAnswer} - ${leastDescription}`,
              ].join("\n");

            } else {
              // Jawaban pilihan ganda beserta deskripsinya
              const answerLabel =
                q.selected_option?.option_label || "-";

              const answerDescription =
                q.selected_option?.option_text || "-";

              rowData[`${prefix}_answer`] =
                answerLabel === "-" && answerDescription === "-"
                  ? "-"
                  : `${answerLabel} - ${answerDescription}`;
            }


          });
        });

        sheet.addRow(rowData);
      });

      // ==========================================
      // 5. STYLING HEADER
      // ==========================================

      const header = sheet.getRow(1);
      header.height = 65;

      header.eachCell((cell) => {
        cell.font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
          size: 10,
        };

        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF4338CA" },
        };

        cell.alignment = {
          vertical: "middle",
          horizontal: "center",
          wrapText: true,
        };

        cell.border = {
          top: { style: "thin", color: { argb: "FFFFFFFF" } },
          bottom: { style: "thin", color: { argb: "FFFFFFFF" } },
          left: { style: "thin", color: { argb: "FFFFFFFF" } },
          right: { style: "thin", color: { argb: "FFFFFFFF" } },
        };
      });

      // Styling isi tabel
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          row.height = 45;

          row.eachCell((cell) => {
            cell.alignment = {
              vertical: "middle",
              horizontal: "left",
              wrapText: true,
            };

            cell.border = {
              bottom: {
                style: "thin",
                color: { argb: "FFE2E8F0" },
              },
            };
          });
        }
      });

      // Filter kolom
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columns.length },
      };

      // ==========================================
      // 6. DOWNLOAD FILE EXCEL
      // ==========================================

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `Jawaban_Kandidat_${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);

      showToast(
        "success",
        `Berhasil mengekspor ${results.length} kandidat.`
      );

    } catch (error) {
      console.error("Gagal export jawaban kandidat:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Gagal mengekspor jawaban kandidat."
      );
    } finally {
      setExportAnswersLoading(false);
    }
  };


  // =====================================================
  // WHATSAPP & EMAIL INVITATIONS
  // =====================================================

  const handleSendWhatsApp = (cand: CandidateItem) => {
    if (!cand.phone_number) {
      void showAlert("Kandidat ini belum memiliki nomor telepon/WhatsApp.");
      return;
    }

    let cleanedPhone = cand.phone_number.replace(/[^0-9]/g, "");
    if (cleanedPhone.startsWith("0")) {
      cleanedPhone = "62" + cleanedPhone.slice(1);
    }

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    // const examUrl = `${origin}/exam/${cand.access_token}`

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

    const message = formatWhatsAppInvitation(cand, origin, expiryText);
    window.open(
      `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  const handleSendEmail = (cand: CandidateItem) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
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

    const { subject, body } = formatEmailInvitation(cand, origin, expiryText);
    // tab baru gmail
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cand.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.open(gmailUrl, "_blank");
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
      void showAlert("Gagal menyalin tautan.");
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

    if (completed === total) {
      return "completed";
    }

    const now = new Date();
    const isExpired = sessions.some((s) => {
      if (s.status === "expired") return true;
      if (
        s.expires_at &&
        new Date(s.expires_at) < now &&
        s.status !== "completed"
      ) {
        return true;
      }
      return false;
    });

    if (isExpired) {
      return "expired";
    }

    const inProgress = sessions.filter(
      (s) => s.status === "in_progress",
    ).length;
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
  const expiredCount = candidates.filter(
    (c) => getCandidateOverallStatus(c.candidate_sessions) === "expired",
  ).length;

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
    {
      label: "Kadaluarsa",
      value: "expired",
      count: expiredCount,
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
      (cand.target_position || "").toLowerCase().includes(search);

    // filter posisi
    const matchesPosition =
      positionFilter === "all" ||
      (cand.target_position || "").trim().toLowerCase() ===
      positionFilter.trim().toLowerCase();

    const overallStatus = getCandidateOverallStatus(cand.candidate_sessions);
    const matchesStatus =
      statusFilter === "all" || overallStatus === statusFilter;

    // if (statusFilter === 'all') {
    //     return matchesSearch
    // }

    return matchesSearch && matchesPosition && matchesStatus;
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

  const isAllSelected =
    filteredCandidates.length > 0 &&
    filteredCandidates.every((c) => selectedIds.includes(c.id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCandidates.map((c) => c.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  // bulk hapus kandidat
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      open: true,
      type: "bulk_delete",
      selectedCount: selectedIds.length,
    });
  };

  // aksi masal: perpanjang token
  const handleBulkExtendToken = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      open: true,
      type: "bulk_extend",
      selectedCount: selectedIds.length,
    });
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-8">
      {/* NOTIFIKASI TOAST KUSTOM */}
      {toastNotice && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div
            className={`flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-lg ${toastNotice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
              }`}
          >
            {toastNotice.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <p className="text-xs font-medium leading-relaxed flex-1">
              {toastNotice.text}
            </p>
            <button
              type="button"
              onClick={() => setToastNotice(null)}
              className="text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI RESET UJIAN & HAPUS KANDIDAT */}
      <ModalConfirmAction
        state={confirmModal}
        loading={confirmLoading}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        onConfirm={handleExecuteConfirmAction}
      />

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
          <Button
            type="button"
            variant="outline"
            onClick={handleExportExcel}
            className="rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border-slate-200 flex items-center gap-2 shadow-xs h-11 px-4 transition-all"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </Button>

          {/* Tombol Pengaturan Template Undangan */}
          <ModalInvitationTemplate />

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

            <DialogContent className="sm:max-w-md bg-white rounded-2xl max-h-[92vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-slate-900">
                  Undang Kandidat Ujian
                </DialogTitle>

                <DialogDescription className="text-sm text-slate-500">
                  Lengkapi informasi kandidat untuk membuat tautan ujian unik.
                </DialogDescription>
              </DialogHeader>

              {newlyCreatedLink ? (
                <div className="py-4 space-y-5">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />

                    <div>
                      <p className="font-semibold text-sm text-emerald-800">
                        Kandidat berha sil didaftarkan!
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
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            `${window.location.origin}${newlyCreatedLink}`,
                          );
                          await showAlert("Tautan berhasil disalin!");
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 rounded-xl shrink-0"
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

                    <select
                      id="cand_pos_select"
                      value={
                        isCustomPosition
                          ? "__custom__"
                          : formData.target_position
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__custom__") {
                          setIsCustomPosition(true);
                          setFormData({
                            ...formData,
                            target_position: customPositionName,
                          });
                        } else {
                          setIsCustomPosition(false);
                          setFormData({ ...formData, target_position: val });
                        }
                      }}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                    >
                      <option value="" disabled>
                        -- Pilih Posisi Pekerjaan --
                      </option>

                      {/* Grup: Posisi dengan Standar SPK Khusus */}
                      {spkCustomPositions.length > 0 && (
                        <optgroup label="✨ Standar SPK Khusus (Terkonfigurasi)">
                          {spkCustomPositions.map((pos) => (
                            <option key={`spk-${pos}`} value={pos}>
                              {pos} (Standar Khusus)
                            </option>
                          ))}
                        </optgroup>
                      )}

                      {/* Grup: Posisi dari Data Pelamar Lainnya */}
                      {otherPositions.length > 0 && (
                        <optgroup label="📋 Posisi Terdaftar Lainnya (Standar Global)">
                          {otherPositions.map((pos) => (
                            <option key={`cand-${pos}`} value={pos}>
                              {pos}
                            </option>
                          ))}
                        </optgroup>
                      )}

                      {/* Saran Posisi Awal */}
                      {suggestionPositions.length > 0 && (
                        <optgroup label="💡 Saran Posisi">
                          {suggestionPositions.map((pos) => (
                            <option key={`sug-${pos}`} value={pos}>
                              {pos}
                            </option>
                          ))}
                        </optgroup>
                      )}

                      {/* Opsi Baru */}
                      <optgroup label="+ Opsi Baru">
                        <option value="__custom__">
                          + Tambah Posisi Baru / Ketik Manual...
                        </option>
                      </optgroup>
                    </select>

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
                              setFormData({ ...formData, target_position: "" });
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
                    <select
                      id="expiry"
                      value={formData.expiry_days}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          expiry_days: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="1">1 Hari</option>
                      <option value="3">3 Hari</option>
                      <option value="5">5 Hari</option>
                      <option value="7">7 Hari</option>
                    </select>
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

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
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

          {/* SEARCH dan filter posisi*/}
          <div className="flex items-center gap-3 w-full lg:w-auto flex-wrap sm:flex-nowrap">
            {/* dropdown filter posisi (kustom seperti Kategori Tes) */}
            <div className="relative min-w-[210px] w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsPositionOpen(!isPositionOpen)}
                className={`w-full h-11 px-4 flex items-center justify-between gap-2 rounded-xl border bg-white text-sm transition-all cursor-pointer ${isPositionOpen
                  ? "border-indigo-500 ring-4 ring-indigo-100"
                  : "border-slate-200 hover:border-indigo-300"
                  }`}
              >
                <span className="text-slate-800 font-medium truncate">
                  {positionFilter === "all"
                    ? `Semua Posisi (${candidates.length})`
                    : `${positionFilter} (${candidates.filter(
                      (c) =>
                        (c.target_position || "").trim().toLowerCase() ===
                        positionFilter.trim().toLowerCase(),
                    ).length
                    })`}
                </span>
                <ChevronDown
                  size={18}
                  className={`text-slate-500 shrink-0 transition-transform ${isPositionOpen ? "rotate-180" : ""
                    }`}
                />
              </button>

              {isPositionOpen && (
                <>
                  {/* Klik area luar untuk menutup dropdown */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsPositionOpen(false)}
                  />

                  <div className="absolute left-0 right-0 sm:min-w-[230px] top-full mt-2 z-50 rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70 max-h-72 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setPositionFilter("all");
                        setIsPositionOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 cursor-pointer ${positionFilter === "all"
                        ? "bg-indigo-100 text-indigo-700 font-semibold"
                        : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                        }`}
                    >
                      <span className="truncate">
                        Semua Posisi ({candidates.length})
                      </span>
                      {positionFilter === "all" && (
                        <Check size={16} className="shrink-0" />
                      )}
                    </button>

                    {existingCandidatePositions.map((pos) => {
                      const count = candidates.filter(
                        (c) => c.target_position === pos,
                      ).length;
                      const isSelected =
                        positionFilter.trim().toLowerCase() ===
                        pos.trim().toLowerCase();

                      return (
                        <button
                          type="button"
                          key={pos}
                          onClick={() => {
                            setPositionFilter(pos);
                            setIsPositionOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 cursor-pointer ${isSelected
                            ? "bg-indigo-100 text-indigo-700 font-semibold"
                            : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                            }`}
                        >
                          <span className="truncate">
                            {pos} ({count})
                          </span>
                          {isSelected && <Check size={16} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Kotak pencairan */}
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
                    ${isActive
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
                      ${isActive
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
            {/* bilah aksi masal (muncul jika ada yang dicentang) */}
            {selectedIds.length > 0 && (
              <div className="mx-6 mt-4 p-4 rounded-2xl bg-indigo-950 text-white flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-indigo-950/20 border border-indigo-900 animate-in fade-in duration-200">
                <div className="flex items-center gap-3">
                  <span className="bg-indigo-600 text-white text-xs px-3 py-1 rounded-lg font-bold">
                    {selectedIds.length} Kandidat Terpilih
                  </span>
                  <span className="text-xs text-indigo-200 hidden sm:inline">
                    Aksi cepat serentak untuk kandidat yang Anda centang
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleExportCandidateAnswers}
                    disabled={exportAnswersLoading || bulkLoading}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-xl h-9 px-3.5 flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    {exportAnswersLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>
                      {exportAnswersLoading
                        ? "Mengekspor..."
                        : "Export Jawaban Kandidat"}
                    </span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={handleBulkExtendToken}
                    disabled={bulkLoading}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-xl h-9 px-3.5 flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Perpanjang Token (+3 Hari)</span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={handleBulkDelete}
                    disabled={bulkLoading}
                    className="bg-rose-600 hover:bg-rose-500 text-white text-xs rounded-xl h-9 px-3.5 flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Terpilih</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="p-1.5 text-indigo-300 hover:text-white rounded-lg hover:bg-indigo-900 transition-colors ml-1"
                    title="Batalkan Pilihan"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
            {/* tabel kandidat */}
            <div className="mt-5">
              <table className="w-full text-left border-collapse min-w-[1050px]">
                <thead>
                  <tr className="bg-indigo-50/80 border-y border-indigo-100">
                    <th className="pl-6 pr-2 py-5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={handleToggleSelectAll}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </th>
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
                        <td className="pl-6 pr-2 py-5 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(cand.id)}
                            onChange={() => handleToggleSelect(cand.id)}
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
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
                                ${overallStatus === "completed"
                                    ? "bg-emerald-500"
                                    : overallStatus === "in_progress"
                                      ? "bg-indigo-500"
                                      : overallStatus === "expired"
                                        ? "bg-rose-400"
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

                              {overallStatus === "expired" && (
                                <span className="text-[10px] font-semibold text-rose-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> Waktu Habis /
                                  Kadaluarsa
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
                        <td className="py-5 px-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Tombol Rapor Psikogram */}
                            <ModalPsychogram candidate={cand} />

                            {/* Tombol Review Lembar Jawaban */}
                            <ModalReviewAnswers candidate={cand} />

                            {/* Tombol WhatsApp */}
                            <button
                              type="button"
                              onClick={() => handleSendWhatsApp(cand)}
                              title="Kirim Undangan via WhatsApp"
                              className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 flex items-center justify-center hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 transition-all duration-200"
                            >
                              <MessageCircle className="w-4 h-4 text-emerald-600" />
                            </button>

                            {/* Tombol Email */}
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
                              className={`
                              w-9 h-9 rounded-xl border
                              flex items-center justify-center
                              transition-all duration-200
                              ${copiedToken === cand.access_token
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

                            {/* tempelkan tombol reset di sini */}
                            <button
                              type="button"
                              onClick={() =>
                                handleResetExam(cand.id, cand.full_name)
                              }
                              title="Reset Ujian (Beri Kesempatan Ulang)"
                              className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all duration-200"
                            >
                              <RotateCcw className="w-4 h-4 text-amber-600" />
                            </button>

                            {/* Hapus Kandidat */}
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteCandidate(cand.id, cand.full_name)
                              }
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
          </div>
        )}

        {/* FOOTER TABEL */}
        {!loading && filteredCandidates.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl flex items-center justify-between">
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
