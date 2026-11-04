'use client'

import React from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ModalEditPackage } from './modal-edit-package'

export interface TestPackageItem {
  id: string
  title: string
  category: 'Kepribadian' | 'Kognitif' | 'Technical' | string
  description: string
  duration_minutes: number
  question_count: number
}

interface TestCardProps {
  packageData: TestPackageItem
  onUpdate?: () => void
}

export function TestCard({ packageData, onUpdate }: TestCardProps) {
  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Kepribadian':
        return 'bg-blue-50 text-blue-600 border-blue-200'
      case 'Kognitif':
        return 'bg-purple-50 text-purple-600 border-purple-200'
      case 'Technical':
        return 'bg-emerald-50 text-emerald-600 border-emerald-200'
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200'
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow duration-200">
      <div>
        {/* Header Card */}
        <div className="flex items-center justify-between mb-4">
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full border ${getCategoryBadgeClass(
              packageData.category
            )}`}
          >
            {packageData.category}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">
              {packageData.duration_minutes} menit
            </span>
            {/* Tombol Edit Modal */}
            <ModalEditPackage packageData={packageData} onSuccess={onUpdate} />
          </div>
        </div>

        {/* Judul dan Deskripsi Soal */}
        <h3 className="font-bold text-slate-900 text-base mb-2 leading-snug">
          {packageData.title}
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed mb-6 min-h-[3rem]">
          {packageData.description || 'Tidak ada deskripsi modul tes.'}
        </p>

        {/* Box abu info jumlah soal */}
        <div className="bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-4 text-center mb-4">
          <span className="text-xs font-bold text-slate-800">
            Jumlah Soal: {packageData.question_count || 0} Pertanyaan
          </span>
        </div>
      </div>

      {/* Tombol aksi kelola soal */}
      <Link href={`/bank-soal/${packageData.id}`} className="w-full">
        <Button
          variant="outline"
          className="w-full text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border-slate-200 rounded-xl py-2 h-auto"
        >
          Kelola Soal
        </Button>
      </Link>
    </div>
  )
}
