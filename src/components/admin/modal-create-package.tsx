"use client";

import React, { useState } from "react";
import { Plus, ChevronDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSiteDialog } from "@/components/providers/site-dialog-provider";

interface ModalCreatePackageProps {
  onSuccess?: () => void;
}

const CATEGORY_OPTIONS = ["Kepribadian", "Kognitif", "Technical", "Lainnya"];

export function ModalCreatePackage({ onSuccess }: ModalCreatePackageProps) {
  const { showAlert } = useSiteDialog();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    category: "Kepribadian",
    description: "",
    duration_minutes: 30,
  });

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) setIsCategoryOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();
      if (result.success) {
        handleOpenChange(false);
        setFormData({
          title: "",
          category: "Kepribadian",
          description: "",
          duration_minutes: 30,
        });
        if (onSuccess) onSuccess();
      } else {
        void showAlert(result.error || "Gagal menambahkan paket");
      }
    } catch (err: any) {
      void showAlert("Terjadi kesalahan: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl px-4 py-2 flex items-center gap-2 shadow-sm shadow-indigo-600/20">
          <Plus className="w-4 h-4" />
          <span>Buat Paket Tes Baru</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-white rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900">
            Buat Paket Tes Baru
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Tambahkan modul asesmen baru untuk tes awal pelamar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Judul Paket */}
          <div className="space-y-1.5">
            <Label
              htmlFor="title"
              className="text-xs font-semibold text-slate-700"
            >
              Nama Paket Tes
            </Label>
            <Input
              id="title"
              placeholder="Contoh: Tes Penalaran Logika"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="rounded-xl text-sm"
            />
          </div>

          {/* Kategori (dropdown kustom) */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">
              Kategori Tes
            </Label>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                className={`w-full h-11 px-4 flex items-center justify-between rounded-xl border bg-white text-sm transition-all ${
                  isCategoryOpen
                    ? "border-indigo-500 ring-4 ring-indigo-100"
                    : "border-slate-200 hover:border-indigo-300"
                }`}
              >
                <span className="text-slate-800 font-medium">
                  {formData.category}
                </span>
                <ChevronDown
                  size={18}
                  className={`text-slate-500 transition-transform ${
                    isCategoryOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isCategoryOpen && (
                <>
                  {/* Klik area luar untuk menutup dropdown */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsCategoryOpen(false)}
                  />

                  <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const isSelected = formData.category === cat;

                      return (
                        <button
                          type="button"
                          key={cat}
                          onClick={() => {
                            setFormData({ ...formData, category: cat });
                            setIsCategoryOpen(false);
                          }}
                          className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 cursor-pointer ${
                            isSelected
                              ? "bg-indigo-100 text-indigo-700 font-semibold"
                              : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:pl-4"
                          }`}
                        >
                          {cat}
                          {isSelected && <Check size={16} />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Durasi */}
          <div className="space-y-1.5">
            <Label
              htmlFor="duration"
              className="text-xs font-semibold text-slate-700"
            >
              Durasi Pengerjaan (Menit)
            </Label>
            <Input
              id="duration"
              type="number"
              min={5}
              max={180}
              required
              value={formData.duration_minutes}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  duration_minutes: Number(e.target.value),
                })
              }
              className="rounded-xl text-sm"
            />
          </div>

          {/* Deskripsi */}
          <div className="space-y-1.5">
            <Label
              htmlFor="desc"
              className="text-xs font-semibold text-slate-700"
            >
              Deskripsi Singkat
            </Label>
            <textarea
              id="desc"
              rows={3}
              placeholder="Deskripsi kompetensi yang diukur..."
              className="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="rounded-xl text-sm"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm"
            >
              {loading ? "Menyimpan..." : "Simpan Paket"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
