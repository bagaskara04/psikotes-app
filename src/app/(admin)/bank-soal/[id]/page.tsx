"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Layers,
  FileQuestion,
  Loader2,
  Check,
  ChevronDown,
  AlertTriangle,
  Info,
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
import { ModalEditQuestion } from "@/components/admin/modal-edit-question";
import { ModalImportQuestions } from "@/components/admin/modal-import-questions";
import { ModalPreviewExam } from "@/components/admin/modal-preview-exam";

// =====================================================
// INTERFACES
// =====================================================

interface QuestionOption {
  id?: string;
  option_label: string;
  option_text: string;
  score_weight: number;
  disc_category?: string | null;
}

interface QuestionItem {
  id: string;
  question_order: number;
  question_text: string;
  question_type: string;
  image_url?: string | null;
  question_options: QuestionOption[];
}

interface PackageDetail {
  id: string;
  title: string;
  category: string;
  description: string;
  duration_minutes: number;
  questions?: QuestionItem[];
}

type NoticeType = "success" | "error" | "warning" | "info";

interface NoticeState {
  open: boolean;
  type: NoticeType;
  title: string;
  message: string;
}

// =====================================================
// KELAS SCROLLBAR (tipis, rounded, serasi dengan tema indigo/slate)
// Dipakai di area scroll modal dan daftar dropdown.
// =====================================================

const SCROLLBAR_CLASS = `
  [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]
  [&::-webkit-scrollbar]:w-1.5
  [&::-webkit-scrollbar-track]:bg-transparent
  [&::-webkit-scrollbar-thumb]:rounded-full
  [&::-webkit-scrollbar-thumb]:bg-slate-300
  [&::-webkit-scrollbar-thumb:hover]:bg-indigo-400
`;

// =====================================================
// KOMPONEN DROPDOWN CUSTOM (pengganti <select> bawaan browser)
// =====================================================

interface SelectOption {
  value: string;
  label: string;
  description?: string;
  dotClass?: string; // warna titik penanda (opsional)
}

function CustomSelect({
  value,
  options,
  onChange,
  placeholder = "Pilih...",
  dropUp = false,
  compact = false,
}: {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  dropUp?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-white text-left transition-all ${
          compact ? "h-9 px-3 text-xs" : "h-11 px-4 text-sm"
        } ${
          open
            ? "border-indigo-500 ring-4 ring-indigo-100"
            : "border-slate-200 hover:border-indigo-300"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected?.dotClass && (
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClass}`}
            />
          )}
          <span
            className={`truncate ${
              selected ? "font-medium text-slate-800" : "text-slate-400"
            }`}
          >
            {selected?.label || placeholder}
          </span>
        </span>
        <ChevronDown
          size={compact ? 14 : 18}
          className={`shrink-0 text-slate-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-[60] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-200/70 ${
            dropUp ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className={`max-h-60 overflow-y-auto pr-0.5 ${SCROLLBAR_CLASS}`}>
            {options.map((opt) => {
              const isActive = opt.value === value;
              return (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-all duration-200 ${
                    isActive
                      ? "bg-indigo-100 text-indigo-700"
                      : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {opt.dotClass && (
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`}
                      />
                    )}
                    <span className="min-w-0">
                      <span
                        className={`block truncate ${
                          compact ? "text-xs" : "text-sm"
                        } ${isActive ? "font-semibold" : "font-medium"}`}
                      >
                        {opt.label}
                      </span>
                      {opt.description && (
                        <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                          {opt.description}
                        </span>
                      )}
                    </span>
                  </span>
                  {isActive && <Check size={16} className="shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Opsi untuk dropdown Format Soal
const QUESTION_TYPE_OPTIONS: SelectOption[] = [
  {
    value: "multiple_choice",
    label: "Pilihan Ganda",
    description: "TPA / Logika / Kognitif / Teknis",
  },
  {
    value: "disc_matrix",
    label: "Matriks Kepribadian",
    description: "DISC - Karakter Kerja",
  },
];

// Opsi untuk dropdown kategori DISC
const DISC_OPTIONS: SelectOption[] = [
  { value: "D", label: "D (Dominance)", dotClass: "bg-rose-500" },
  { value: "I", label: "I (Influence)", dotClass: "bg-amber-500" },
  { value: "S", label: "S (Steadiness)", dotClass: "bg-emerald-500" },
  { value: "C", label: "C (Compliance)", dotClass: "bg-sky-500" },
];

const DEFAULT_OPTIONS = [
  { option_label: "A", option_text: "", score_weight: 1, disc_category: "D" },
  { option_label: "B", option_text: "", score_weight: 0, disc_category: "I" },
  { option_label: "C", option_text: "", score_weight: 0, disc_category: "S" },
  { option_label: "D", option_text: "", score_weight: 0, disc_category: "C" },
];

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function KelolaSoalPage() {
  const params = useParams();
  const packageId = params?.id as string;

  const [pkg, setPkg] = useState<PackageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Dialog notifikasi (pengganti alert bawaan browser)
  const [notice, setNotice] = useState<NoticeState>({
    open: false,
    type: "info",
    title: "",
    message: "",
  });

  const showNotice = (type: NoticeType, title: string, message: string) => {
    setNotice({ open: true, type, title, message });
  };

  // Dialog konfirmasi hapus (pengganti confirm bawaan browser)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    number: number;
    text: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // State Form Soal Baru
  const [questionText, setQuestionText] = useState("");
  const [questionType, setQuestionType] = useState("multiple_choice");
  const [imageUrl, setImageUrl] = useState("");
  const [correctOptionIdx, setCorrectOptionIdx] = useState(0); // Default opsi A benar

  const [options, setOptions] = useState(DEFAULT_OPTIONS);

  // Muat Detail Paket & Seluruh Soal
  const fetchPackageDetail = async () => {
    try {
      const res = await fetch(`/api/packages/${packageId}`);
      const json = await res.json();
      if (json.success && json.data) {
        // Urutkan pertanyaan berdasarkan nomor urut
        if (json.data.questions) {
          json.data.questions.sort(
            (a: any, b: any) => a.question_order - b.question_order,
          );
        }
        setPkg(json.data);
      }
    } catch (err) {
      console.error("Gagal memuat detail paket soal:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (packageId) {
      fetchPackageDetail();
    }
  }, [packageId]);

  // Tangani Perubahan Opsi Jawaban
  const handleOptionChange = (idx: number, field: string, value: any) => {
    setOptions((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  // Pilih Kunci Jawaban Benar (khusus Multiple Choice)
  const handleSelectCorrectOption = (selectedIdx: number) => {
    setCorrectOptionIdx(selectedIdx);
    setOptions((prev) =>
      prev.map((opt, i) => ({
        ...opt,
        score_weight: i === selectedIdx ? 1 : 0,
      })),
    );
  };

  // Submit Soal Baru
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        question_text: questionText,
        question_type: questionType,
        image_url: imageUrl.trim() || null,
        options: options.map((opt, idx) => ({
          option_label: opt.option_label,
          option_text: opt.option_text,
          score_weight:
            questionType === "multiple_choice"
              ? idx === correctOptionIdx
                ? 1
                : 0
              : 0,
          disc_category:
            questionType === "disc_matrix" ? opt.disc_category : null,
        })),
      };

      const res = await fetch(`/api/packages/${packageId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (result.success) {
        setIsModalOpen(false);
        setQuestionText("");
        setImageUrl("");
        setCorrectOptionIdx(0);
        setOptions(DEFAULT_OPTIONS);
        fetchPackageDetail();
      } else {
        showNotice(
          "error",
          "Gagal menambahkan soal",
          result.error || "Terjadi kesalahan saat menyimpan butir soal.",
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

  // Hapus Soal (dipanggil dari dialog konfirmasi)
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);

    try {
      const res = await fetch(`/api/questions/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const result = await res.json().catch(() => null);

      setDeleteTarget(null);

      if (res.ok && result?.success) {
        await fetchPackageDetail();
      } else {
        showNotice(
          "error",
          "Gagal menghapus soal",
          result?.error || `Server mengembalikan error (${res.status}).`,
        );
      }
    } catch (err: any) {
      setDeleteTarget(null);
      showNotice(
        "error",
        "Koneksi bermasalah",
        "Tidak dapat terhubung ke server saat menghapus soal.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Memuat bank soal...</p>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <p className="text-sm text-slate-600 mb-4">
          Paket tes tidak ditemukan.
        </p>
        <Link href="/bank-soal">
          <Button variant="outline" className="rounded-xl">
            Kembali ke Bank Soal
          </Button>
        </Link>
      </div>
    );
  }

  const questionList = pkg.questions || [];

  // Gaya dialog notifikasi berdasarkan tipe
  const noticeStyle = {
    success: {
      iconBg: "bg-emerald-50",
      button: "bg-emerald-600 hover:bg-emerald-700",
    },
    error: { iconBg: "bg-rose-50", button: "bg-rose-600 hover:bg-rose-700" },
    warning: {
      iconBg: "bg-amber-50",
      button: "bg-amber-600 hover:bg-amber-700",
    },
    info: {
      iconBg: "bg-indigo-50",
      button: "bg-indigo-600 hover:bg-indigo-700",
    },
  }[notice.type];

  return (
    <div className="space-y-8">
      {/* Tombol Kembali & Breadcrumb */}
      <div>
        <Link
          href="/bank-soal"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Bank Soal</span>
        </Link>

        {/* Header Paket Tes */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              <span className="text-xs font-bold px-3 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {pkg.category}
              </span>
              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {pkg.duration_minutes} Menit
              </span>
              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                {questionList.length} Butir Soal Terdaftar
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {pkg.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              {pkg.description ||
                "Kelola butir soal dan kunci jawaban untuk modul asesmen ini."}
            </p>
          </div>

          {/* Preview + Import CSV + Tambah Butir Soal */}
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {/* Tombol Preview Exam */}
            <ModalPreviewExam
              packageId={pkg.id}
              packageTitle={pkg.title}
              packageCategory={pkg.category}
              durationMinutes={pkg.duration_minutes}
              questions={(pkg.questions as any) || []}
            />

            {/* import csv */}
            <ModalImportQuestions
              packageId={pkg.id}
              packageCategory={pkg.category}
              onSuccess={fetchPackageDetail}
            />

            {/* Modal Tambah Soal Baru */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
              <DialogTrigger asChild>
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl px-4 py-2.5 flex items-center gap-2 shadow-sm shadow-indigo-600/20 shrink-0">
                  <Plus className="w-4 h-4" />
                  <span>Tambah Butir Soal</span>
                </Button>
              </DialogTrigger>

              {/* Layout: header tetap, isi form scroll, footer tetap */}
              <DialogContent className="sm:max-w-xl w-[calc(100%-2rem)] bg-white rounded-2xl max-h-[90vh] overflow-hidden flex flex-col gap-0 p-0">
                <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b border-slate-100">
                  <DialogTitle className="text-lg font-bold text-slate-900">
                    Tambah Butir Soal Baru
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    Masukkan teks pertanyaan dan tentukan opsi pilihan jawaban.
                  </DialogDescription>
                </DialogHeader>

                <form
                  onSubmit={handleAddQuestion}
                  className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                  {/* Area isi yang bisa di-scroll */}
                  <div
                    className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 space-y-4 ${SCROLLBAR_CLASS}`}
                  >
                    {/* Tipe Soal (dropdown custom) */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Format Soal
                      </Label>
                      <CustomSelect
                        value={questionType}
                        options={QUESTION_TYPE_OPTIONS}
                        onChange={setQuestionType}
                      />
                    </div>

                    {/* Teks Pertanyaan */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="q_text"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Teks Pertanyaan
                      </Label>
                      <textarea
                        id="q_text"
                        required
                        rows={3}
                        placeholder="Tuliskan butir soal atau studi kasus di sini..."
                        value={questionText}
                        onChange={(e) => setQuestionText(e.target.value)}
                        className={`w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 resize-y ${SCROLLBAR_CLASS}`}
                      />
                    </div>

                    {/* URL Gambar Opsional */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="q_img"
                        className="text-xs font-semibold text-slate-700"
                      >
                        URL Gambar Lampiran (Opsional untuk Pola Spasial)
                      </Label>
                      <Input
                        id="q_img"
                        placeholder="https://example.com/pola-soal.png"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="rounded-xl text-sm"
                      />
                    </div>

                    {/* Pilihan Opsi Jawaban */}
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          {questionType === "multiple_choice"
                            ? "Pilihan Jawaban & Kunci Benar"
                            : "Pernyataan Karakter DISC"}
                        </Label>
                        {questionType === "multiple_choice" && (
                          <span className="text-[11px] text-slate-400 text-right">
                            Klik radio untuk memilih kunci jawaban benar
                          </span>
                        )}
                      </div>

                      {options.map((opt, idx) => (
                        <div
                          key={opt.option_label}
                          className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                            questionType === "multiple_choice" &&
                            correctOptionIdx === idx
                              ? "border-emerald-300 bg-emerald-50/40"
                              : "border-slate-200 bg-slate-50/50"
                          }`}
                        >
                          {/* Radio Kunci Jawaban untuk Multiple Choice */}
                          {questionType === "multiple_choice" && (
                            <input
                              type="radio"
                              name="correct_option"
                              checked={correctOptionIdx === idx}
                              onChange={() => handleSelectCorrectOption(idx)}
                              className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 shrink-0 cursor-pointer"
                            />
                          )}

                          <span className="w-6 font-bold text-sm text-slate-700 shrink-0 text-center">
                            {opt.option_label}.
                          </span>

                          <Input
                            required
                            placeholder={`Teks pilihan jawaban ${opt.option_label}...`}
                            value={opt.option_text}
                            onChange={(e) =>
                              handleOptionChange(
                                idx,
                                "option_text",
                                e.target.value,
                              )
                            }
                            className="bg-white rounded-lg text-sm flex-1 h-9"
                          />

                          {/* Dropdown Kategori Khusus DISC (custom) */}
                          {questionType === "disc_matrix" && (
                            <div className="w-40 shrink-0">
                              <CustomSelect
                                compact
                                dropUp={idx >= 2}
                                value={opt.disc_category || "D"}
                                options={DISC_OPTIONS}
                                onChange={(val) =>
                                  handleOptionChange(idx, "disc_category", val)
                                }
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer tetap di bawah */}
                  <div className="shrink-0 flex justify-end items-center gap-3 border-t border-slate-200 bg-white px-6 py-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsModalOpen(false)}
                      className="rounded-xl text-sm"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Menyimpan Soal...
                        </>
                      ) : (
                        "Simpan Butir Soal"
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Daftar Butir Pertanyaan */}
      <div className="space-y-4">
        {questionList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <FileQuestion className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-base">
              Belum Ada Soal
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto mb-6">
              Paket ini belum memiliki butir soal asesmen. Klik tombol di bawah
              untuk menambahkan pertanyaan pertama Anda.
            </p>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Tambah Soal Pertama
            </Button>
          </div>
        ) : (
          questionList.map((q, idx) => (
            <div
              key={q.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Header Soal */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                    #{idx + 1}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {q.question_type === "disc_matrix"
                      ? "Matriks DISC"
                      : "Pilihan Ganda"}
                  </span>
                </div>

                {/* Tombol Aksi Edit & Hapus */}
                <div className="flex items-center gap-1">
                  <ModalEditQuestion
                    question={q}
                    onSuccess={fetchPackageDetail}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        id: q.id,
                        number: idx + 1,
                        text: q.question_text,
                      })
                    }
                    title="Hapus Soal"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Teks Pertanyaan */}
              <p className="text-sm font-semibold text-slate-900 mb-4 whitespace-pre-wrap">
                {q.question_text}
              </p>

              {/* Gambar jika ada */}
              {q.image_url && (
                <div className="mb-4">
                  <img
                    src={q.image_url}
                    alt="Lampiran Soal"
                    className="max-h-56 rounded-xl border border-slate-200 object-contain"
                  />
                </div>
              )}

              {/* Daftar Opsi Jawaban */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                {q.question_options?.map((opt) => {
                  const isCorrect = (opt.score_weight || 0) > 0;

                  return (
                    <div
                      key={opt.id || opt.option_label}
                      className={`flex items-center justify-between p-3 rounded-xl border text-xs transition-colors ${
                        isCorrect
                          ? "border-emerald-300 bg-emerald-50/60 text-emerald-950 font-medium"
                          : "border-slate-100 bg-slate-50/50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className="font-bold text-slate-900 shrink-0">
                          {opt.option_label}.
                        </span>
                        <span className="truncate">{opt.option_text}</span>
                      </div>
                      {/* Badge Kunci Jawaban Benar */}
                      {isCorrect && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 shrink-0 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Kunci Benar (+1)
                        </span>
                      )}
                      {/* Badge Tipe DISC */}
                      {opt.disc_category && (
                        <span className="ml-2 shrink-0 whitespace-nowrap text-[10px] font-extrabold text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full">
                          Tipe {opt.disc_category}
                        </span>
                      )}{" "}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ============================================= */}
      {/* MODAL KONFIRMASI HAPUS SOAL */}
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
                Hapus butir soal?
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed text-slate-500">
              Butir soal beserta seluruh opsi jawabannya akan dihapus permanen.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <p className="text-xs font-bold text-slate-500">
              Soal #{deleteTarget?.number}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 line-clamp-3 whitespace-pre-wrap">
              {deleteTarget?.text}
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="text-xs leading-relaxed text-rose-900">
              Tindakan ini <strong>tidak dapat dibatalkan</strong>.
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
                  Hapus Soal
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
