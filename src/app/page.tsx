import { supabase } from '@/lib/supabase'

export default async function TestConnectionPage() {
  // Coba ambil data test_packages dari Supabase
  const { data: packages, error } = await supabase
    .from('test_packages')
    .select('*')

  if (error) {
    return (
      <div className="p-8 max-w-xl mx-auto mt-10 bg-red-50 border border-red-200 rounded-lg text-red-800">
        <h2 className="text-xl font-bold mb-2">❌ Gagal Terhubung ke Supabase</h2>
        <p className="text-sm font-mono">{error.message}</p>
        <p className="mt-2 text-xs text-gray-600">Pastikan URL dan Publishable Key di .env.local sudah benar.</p>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-2xl mx-auto mt-10 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
      <h2 className="text-2xl font-bold mb-4">✅ Koneksi Supabase Berhasil!</h2>
      <p className="mb-4 text-sm text-emerald-700">
        Berhasil mengambil {packages?.length || 0} paket tes dari database Supabase:
      </p>

      <ul className="space-y-2">
        {packages?.map((pkg) => (
          <li key={pkg.id} className="p-3 bg-white rounded border border-emerald-100 shadow-sm">
            <span className="font-semibold text-gray-900">{pkg.title}</span>
            <span className="ml-2 text-xs px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full">
              {pkg.category}
            </span>
            <span className="ml-2 text-xs text-gray-500">⏱️ {pkg.duration_minutes} Menit</span>
          </li>
        ))}
      </ul>
    </div>
  )
}