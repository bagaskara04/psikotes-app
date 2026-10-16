import {NextResponse} from 'next/server'
import {supabase} from '@/lib/supabase'

export async function POST() {
    try {
        await supabase.auth.signOut()

        return NextResponse.json({
            success: true,
            message: 'Logout berhasil',
        })
    } catch (err: any) {
        return NextResponse.json(
            {success: false, error: err.message},
            {status: 500}
        )
    }
}