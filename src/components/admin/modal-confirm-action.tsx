'use client'

import React from 'react'
import {
  AlertTriangle,
  Clock,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export type ConfirmActionType =
  | 'reset_exam'
  | 'delete_candidate'
  | 'bulk_delete'
  | 'bulk_extend'

export interface ConfirmActionState {
  open: boolean
  type: ConfirmActionType
  candidateId?: string
  candidateName?: string
  selectedCount?: number
}

interface ModalConfirmActionProps {
  state: ConfirmActionState
  loading?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ModalConfirmAction({
  state,
  loading = false,
  onClose,
  onConfirm,
}: ModalConfirmActionProps) {
  const { open, type, candidateName, selectedCount = 0 } = state

  const isReset = type === 'reset_exam'
  const isDelete = type === 'delete_candidate' || type === 'bulk_delete'
  const isExtend = type === 'bulk_extend'

  const iconWrapperClass = isReset
    ? 'bg-amber-50 border-amber-200 text-amber-600'
    : isDelete
      ? 'bg-rose-50 border-rose-200 text-rose-600'
      : 'bg-indigo-50 border-indigo-200 text-indigo-600'

  const confirmButtonClass = isReset
    ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-600/20'
    : isDelete
      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/20'
      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/20'

  const renderIcon = () => {
    if (isReset) return <RotateCcw className="w-5 h-5" />
    if (isDelete) return <Trash2 className="w-5 h-5" />
    return <Clock className="w-5 h-5" />
  }

  const getTitle = () => {
    switch (type) {
      case 'reset_exam':
        return 'Reset Ujian Kandidat'
      case 'delete_candidate':
        return 'Hapus Data Kandidat'
      case 'bulk_delete':
        return `Hapus ${selectedCount} Kandidat Terpilih`
      case 'bulk_extend':
        return 'Perpanjang Masa Aktif Token'
    }
  }

  const getDescription = () => {
    switch (type) {
      case 'reset_exam':
        return 'Kandidat akan diberikan kesempatan mengerjakan ulang ujian dari awal.'
      case 'delete_candidate':
      case 'bulk_delete':
        return 'Tindakan ini bersifat permanen dan data yang dihapus tidak dapat dikembalikan.'
      case 'bulk_extend':
        return 'Masa berlaku tautan ujian akan diperpanjang +3 hari dari sekarang.'
    }
  }

  const getConfirmLabel = () => {
    switch (type) {
      case 'reset_exam':
        return 'Ya, Reset Ujian'
      case 'delete_candidate':
        return 'Ya, Hapus Kandidat'
      case 'bulk_delete':
        return `Ya, Hapus (${selectedCount})`
      case 'bulk_extend':
        return 'Ya, Perpanjang (+3 Hari)'
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !loading) {
          onClose()
        }
      }}
    >
      <DialogContent
        showCloseButton={!loading}
        className="sm:max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-xl"
      >
        <DialogHeader className="space-y-3">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconWrapperClass}`}
            >
              {renderIcon()}
            </div>
            <div className="space-y-1 text-left">
              <DialogTitle className="text-lg font-bold text-slate-900">
                {getTitle()}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 leading-relaxed">
                {getDescription()}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Detail Konfirmasi */}
        <div className="py-1">
          {type === 'reset_exam' && (
            <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-800">
                Anda akan me-reset ujian milik{' '}
                <span className="font-bold text-amber-800">
                  {candidateName || 'kandidat ini'}
                </span>
                . Konsekuensi:
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Seluruh lembar jawaban yang tersimpan akan dikosongkan.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Status ujian akan kembali ke{' '}
                    <strong className="text-slate-800">&quot;Diundang&quot;</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    Catatan pelanggaran anti-cheat dan skor akan kembali ke{' '}
                    <strong className="text-slate-800">0</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    4
                  </span>
                  <span>
                    Masa berlaku token otomatis diperpanjang{' '}
                    <strong className="text-slate-800">+3 hari</strong> ke depan.
                  </span>
                </li>
              </ul>
              <p className="text-[11px] text-amber-800 bg-amber-100/70 rounded-xl px-3 py-2 font-medium">
                Kandidat dapat langsung mengerjakan ujian kembali melalui tautan yang sama.
              </p>
            </div>
          )}

          {type === 'delete_candidate' && (
            <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
                <p>
                  Apakah Anda yakin ingin menghapus kandidat{' '}
                  <strong className="text-rose-800">
                    &quot;{candidateName || 'ini'}&quot;
                  </strong>
                  ?
                </p>
                <p className="text-[11px] text-slate-500">
                  Seluruh riwayat sesi ujian, lembar jawaban, skor kognitif, dan profil DISC kandidat ini akan terhapus permanen.
                </p>
              </div>
            </div>
          )}

          {type === 'bulk_delete' && (
            <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-4 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
                <p>
                  Apakah Anda yakin ingin menghapus{' '}
                  <strong className="text-rose-800">
                    {selectedCount} data kandidat terpilih
                  </strong>
                  ?
                </p>
                <p className="text-[11px] text-slate-500">
                  Seluruh hasil ujian dan catatan asesmen dari semua kandidat yang dicentang juga akan ikut terhapus permanen.
                </p>
              </div>
            </div>
          )}

          {isExtend && (
            <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-4 flex items-start gap-3">
              <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
                <p>
                  Perpanjang masa aktif token (<strong>+3 hari</strong>) untuk{' '}
                  <strong className="text-indigo-800">
                    {selectedCount} kandidat terpilih
                  </strong>
                  ?
                </p>
                <p className="text-[11px] text-slate-500">
                  Kandidat yang statusnya kadaluarsa akan kembali aktif dan dapat mengakses tautan ujian mereka.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 h-10 px-4"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-xl text-xs font-bold h-10 px-4 flex items-center gap-2 transition-all ${confirmButtonClass}`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{loading ? 'Memproses...' : getConfirmLabel()}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
