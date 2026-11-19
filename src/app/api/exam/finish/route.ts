import {NextResponse} from 'next/server'
import {supabase} from '@/lib/supabase'

export async function POST (request: Request) {
    try {
        const {token} = await request.json()

        if (!token) {
            return NextResponse.json(
                {success: false, error: 'Token akses tidak valid'},
                {status: 400}
            )
        }

        // 1. ambil data kandidat dan seluruh sesi tes
        const {data: candidate, error: candError} = await supabase
            .from('candidates')
            .select(`id, full_name, email, target_position, access_token,
                candidate_sessions (
                    id, package_id, status, started_at,
                    test_packages (
                    id, title, category, question_count
                    )
                )
            `)
                .eq('access_token', token)
                .single()

        if (candError || !candidate) {
            return NextResponse.json(
                {success: false, error: 'Data kandidat tidak ditemukan'},
                {status: 404}
            )
        }

        const sessions = candidate.candidate_sessions || []
        const now = new Date().toISOString()
        const evaluatedResults: any[] = []

        // 2. Lakukan evaluasi & skoring otomatis untuk setiap sesi
        for (const session of sessions) {
            const pkg = (Array.isArray(session.test_packages) ? session.test_packages[0] : session.test_packages) as any
            const packageCategory = pkg?.category
            const packageId = session.package_id

        // ambil seluruh jawaban kandidat di sesi ini dengan bobot dan kategori DISC
        const {data: answers, error: ansError} = await supabase
            .from('candidate_answers')
            .select(`id, question_id, selected_option_id,
                question_options (id, option_label, score_weight, disc_category)`)
                .eq('session_id', session.id)
                
        if (ansError) throw ansError

        // ambil total soal yang sebenarnya di paket ini
        const {count: totalQuestionsCount} = await supabase
                .from('questions')
                .select('*', {count: 'exact', head: true})
                .eq('package_id', packageId)
        
        const totalQuestions = totalQuestionsCount || 1

        // Skoring khusus tes kepribadian (DISC)
        if (packageCategory === 'Kepribadian') {
            const discCounts: {[key: string]: number} = {D: 0, I: 0, S: 0, C: 0}

            // hitung frekuensi karakter disc dari opsi yang terpilih
            ;(answers || []).forEach((ans: any) => {
                const category = ans.question_options?.disc_category
                if (category && discCounts[category] !== undefined) {
                    discCounts[category] += 1
                }
            })

            // Tentukan tipe karakter paling dominan
            let dominantTrait = 'D'
            let maxCount = -1
            for (const [trait, count] of Object.entries(discCounts)) {
                if (count > maxCount) {
                    maxCount = count
                    dominantTrait = trait
                }
            }

            // Interpretasi ringkas profile kepribadian
            const discProfiles: { [key: string]: { title: string; desc: string } } = {
          D: {
            title: 'Dominance (Pengambil Keputusan & Berorientasi Hasil)',
            desc: 'Cenderung tegas, menyukai tantangan baru, kompetitif, mandiri, dan berani mengambil keputusan secara cepat di situasi kritis.',
          },
          I: {
            title: 'Influence (Komunikator & Antusias)',
            desc: 'Mudah bergaul, persuasif, memiliki energi positif, senang berkolaborasi, dan pandai memotivasi tim kerja.',
          },
          S: {
            title: 'Steadiness (Pendengar Setia & Kolaborator Tim)',
            desc: 'Penyabar, loyal, dapat diandalkan, konsisten, serta mengutamakan keharmonisan dan stabilitas dalam lingkungan kerja.',
          },
          C: {
            title: 'Conscientiousness (Analitis & Taat Prosedur)',
            desc: 'Cermat, sistematis, teliti terhadap detail dan data, serta mematuhi prosedur baku (SOP) dengan standar kualitas tinggi.',
          },
        }

        const profileInfo = discProfiles[dominantTrait] || discProfiles['D']

        const summary = {
            type: 'disc',
            disc_scores: discCounts,
            dominant_trait: dominantTrait,
            profile_title: profileInfo.title,
            description: profileInfo.desc,
        }

        // simpan hasil ke db
        await supabase
            .from('candidate_sessions')
            .update({
                status: 'completed',
                submitted_at: now,
                total_score: 100,
                result_summary:  summary,
            })
            .eq('id', session.id)

        evaluatedResults.push({
            packageName: pkg?.title,
            category: packageCategory,
            summary,
        })
        }

        // Skorsing tes kognitif
        else {
            let rawScore = 0
            ;(answers || []).forEach((ans: any) => {
                const weight = ans.question_options?.score_weight || 0
                rawScore += weight
            })

            const percentage = Math.min(
                100,
                Math.round((rawScore / totalQuestions) * 100)
            )

            let grade = 'Kurang'
            if (percentage >= 85) grade = 'Sangat Baik'
            else if (percentage >= 70) grade = 'Baik'
            else if (percentage >= 50) grade = 'Cukup'

            const summary = {
                type: 'cognitive',
                score: rawScore,
                total_questions: totalQuestions,
                answered_count: answers?.length || 0,
                percentage: percentage,
                grade: grade,
            }

            // simpan hasil skor ke db
            await supabase
                .from('candidate_sessions')
                .update({
                    status: 'completed',
                    submitted_at: now,
                    total_score: percentage,
                    result_summary: summary,
                })
                .eq('id', session.id)
            
                evaluatedResults.push({
                    packageName: pkg?.title,
                    category: packageCategory,
                    summary,
                })
        }
        }

        return NextResponse.json({
            success: true,
            message: 'Ujian berhasil diselesaikan dan dinilai.',
            data: {
                candidateName: candidate.full_name,
                position: candidate.target_position,
                results: evaluatedResults,
            },
        })
    } catch (err: any) {
        return NextResponse.json(
            {success: false, error: err.message},
            {status: 500}
        )
    }
}