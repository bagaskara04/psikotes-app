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
            status,
            total_score,
            tab_switch_count
            )
            `).order('created_at', { ascending: false })

        if (error) throw error

        return NextResponse.json({ success: true, data })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}

// POST /api/candidate - Daftarkan kandidat dan buat sesi tes
export async function POST(request: Request) {
    try {
        const { full_name, email, phone_number, target_position, package_id } = await request.json()
        if (!full_name || !email || !target_position || !package_id) {
            return NextResponse.json(
                { success: false, error: 'Data kandidat belum lengkap' },
                { status: 400 }
            )
        }

        //Simpan kandidat dan generate token
        const { data: candidate, error: candError } = await supabase
            .from('candidates')
            .insert([{ full_name, email, phone_number, target_position }])
            .select()
            .single()

        if (candError) throw candError

        //Buat sesi ujian
        const { error: sessError } = await supabase
            .from('candidate_sessions')
            .insert([{ candidate_id: candidate.id, package_id, status: 'invited' }])

        if (sessError) throw sessError

        return NextResponse.json({
            success: true,
            message: 'Kandidat berhasil diundang',
            data: {
                candidate,
                exam_link: `/exam/${candidate.access_token}`
            }
        }, { status: 201 })
    } catch (err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
}   