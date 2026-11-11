import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { candidates, expiry_days } = body

    if (!Array.isArray(candidates) || candidates.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Daftar kandidat tidak boleh kosong' },
        { status: 400 }
      )
    }

    // Tentukan tanggal kedaluwarsa (default 3 hari)
    const days = parseInt(expiry_days || '3')
    const expiryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()

    // Ambil semua paket tes yang aktif
    const { data: allPackages, error: pkgError } = await supabase
      .from('test_packages')
      .select('id')
      .eq('is_active', true)
      .order('created_at', { ascending: true })

    if (pkgError) throw pkgError

    let successCount = 0
    const registeredCandidates = []

    for (const cand of candidates) {
      if (!cand.full_name || !cand.email || !cand.target_position) continue

      // Simpan kandidat
      const { data: newCand, error: candError } = await supabase
        .from('candidates')
        .insert([
          {
            full_name: cand.full_name.trim(),
            email: cand.email.trim(),
            phone_number: cand.phone_number ? String(cand.phone_number).trim() : null,
            target_position: cand.target_position.trim(),
          },
        ])
        .select()
        .single()

      if (candError) {
        console.error(`Gagal mendaftarkan kandidat ${cand.email}:`, candError)
        continue
      }

      // Buat sesi ujian untuk setiap paket tes aktif
      if (allPackages && allPackages.length > 0) {
        const sessionsToInsert = allPackages.map((pkg) => ({
          candidate_id: newCand.id,
          package_id: pkg.id,
          status: 'invited',
          expires_at: expiryDate,
        }))

        await supabase.from('candidate_sessions').insert(sessionsToInsert)
      }

      registeredCandidates.push(newCand)
      successCount++
    }

    return NextResponse.json({
      success: true,
      message: `Berhasil mendaftarkan ${successCount} dari ${candidates.length} kandidat`,
      data: {
        registeredCount: successCount,
        candidates: registeredCandidates,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Gagal mengimpor kandidat massal' },
      { status: 500 }
    )
  }
}
