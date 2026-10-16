import {NextResponse} from 'next/server'
import {supabase}from '@/lib/supabase'

export async function GET(request: Request) {
    try {
        //Ambil token authorization
        const authHeader = request.headers.get('authorization')
        const token = authHeader?.replace('Bearer ', '')

        if(!token){
            return NextResponse.json(
                {success: false, error: 'Token otentikasi tidak ditemukan'},
                {status: 401}
            )
        }

        // validasi token
        const { data: {user}, error: userError} = await supabase.auth.getUser(token)

        if(userError || !user){
            return NextResponse.json(
                {success: false, error: 'Sesi login telah kedaluwarsa'},
                {status: 401}
            )
        }

        // data detail profil admin
        const {data: profile} = await supabase
            .from('admin_profiles')
            .select('full_name, company_name, role')
            .eq('user_id', user.id)
            .single()

        return NextResponse.json({
            success: true,
            data: {
                id: user.id,
                email: user.email,
                full_name: profile?.full_name || 'Recruitment Team',
                company_name: profile?.company_name || 'Perusahaan',
                role: profile?.role || 'HR Admin',
            },
        })
    } catch (err: any) {
        return NextResponse.json(
            {success: false, error: err.message},
            {status: 500}
        )
    }
}