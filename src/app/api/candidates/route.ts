import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { error } from 'console'

// Get daftar pelamar
export async function GET() {
    try {
        const { data, error } = await supabase
            .from('candidates')
            .select(`
            *,
            candidate_sessions (
            id,
            package_id,
            status,
            started_at,
            submitted_at,
            total_score,
            result_summary,
            tab_switch_count,
            test_packages (
                id, title, category)
            )
            `).order('created_at', { ascending: false })

        if (error) throw error

        return NextResponse.json({ success: true, data })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}

// POST /api/candidate - Daftarkan kandidat untuk semua paket tes aktif dengan batas waktu kadaluarsa
export async function POST(request: Request) {
    try {
        const { full_name, email, phone_number, target_position, expires_at } = await request.json()
        if (!full_name || !email || !target_position) {
            return NextResponse.json(
                { success: false, error: 'Nama, email, dan posisi wajib diisi' },
                { status: 400 }
            )
        }

        // menentukan batas waktu
        const expiryDate = expires_at
            ? new Date(expires_at).toISOString()
            : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()

        //Simpan kandidat dan generate token
        const { data: candidate, error: candError } = await supabase
            .from('candidates')
            .insert([{ full_name, email, phone_number, target_position }])
            .select()
            .single()

        if (candError) throw candError

        // ambil paket tes
        const { data: allPackages, error: pkgError } = await supabase
            .from('test_packages')
            .select('id')
            .eq('is_active', true)
            .order('created_at', { ascending: true })

        if (pkgError) throw pkgError

        //Buat sesi ujian kandidat ke semua tes
        if (allPackages && allPackages.length > 0) {
            const sessionsToInsert = allPackages.map((pkg) => ({
                candidate_id: candidate.id,
                package_id: pkg.id,
                status: 'invited',
                expires_at: expiryDate,
            }))

            const { error: sessError } = await supabase
                .from('candidate_sessions')
                .insert(sessionsToInsert)

            if (sessError) throw sessError
        }

        return NextResponse.json(
            {
                success: true,
                message: 'Kandidat berhasil diundang untuk semua paket tes',
                data: {
                    candidate, exam_link: `/exam/${candidate.access_token}`,
                    expires_at: expiryDate,
                },
            },
            { status: 201 }
        )
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}   