import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Analytics() {
    const [stats, setStats] = useState({
        total_revenue: 0,
        total_orders: 0,
        pending_orders: 0,
        recent_orders: []
    });
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const response = await fetch('http://127.0.0.1:8000/api/farmer/analytics', {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json'
                    }
                });
                const result = await response.json();
                if (result.success) {
                    setStats(result.data);
                }
            } catch (err) {
                console.error("Gagal memuat statistik:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, [token]);

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Data Statistik...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-6xl mx-auto space-y-6">
                
                {/* Tombol Kembali */}
                <Link to="/" className="inline-flex items-center text-sm font-semibold text-gray-500 hover:text-green-600 transition-colors">
                    ← Kembali ke Beranda
                </Link>

                <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Statistik LapakTani 📊</h1>
                    <p className="text-gray-600">Pantau performa penjualan dan cuan yang masuk hari ini.</p>
                </div>

                {/* Deretan Kartu Statistik */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                    
                    {/* 👇 KARTU SULTAN: Total Pendapatan (Gradient Card) 👇 */}
                    <div className="bg-gradient-to-br from-green-500 to-emerald-700 p-6 rounded-2xl shadow-lg relative overflow-hidden text-white flex flex-col justify-center min-h-[140px]">
                        <div className="relative z-10">
                            <div className="text-green-100 font-medium mb-1">Total Pendapatan</div>
                            <div className="text-4xl font-extrabold tracking-tight">
                                {/* Dikonversi ke Number dulu agar .00 hilang dan format ribuan berfungsi */}
                                Rp {Math.floor(Number(stats.total_revenue || 0)).toLocaleString('id-ID')}
                            </div>
                        </div>
                        {/* Ikon Watermark Transparan di Background */}
                        <div className="absolute -right-4 -bottom-6 text-8xl opacity-20 pointer-events-none select-none">
                            💰
                        </div>
                    </div>

                    {/* Kartu Total Pesanan */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center min-h-[140px]">
                        <div className="flex items-center gap-3 mb-1">
                            <span className="p-2 bg-blue-50 text-blue-600 rounded-lg">📦</span>
                            <div className="text-sm text-gray-500 font-semibold">Pesanan Sukses</div>
                        </div>
                        <div className="text-3xl font-bold text-gray-900 mt-2">
                            {stats.total_orders} <span className="text-base font-medium text-gray-400">Transaksi</span>
                        </div>
                    </div>

                    {/* Kartu Menunggu Pembayaran */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center min-h-[140px]">
                        <div className="flex items-center gap-3 mb-1">
                            <span className="p-2 bg-yellow-50 text-yellow-600 rounded-lg">⏳</span>
                            <div className="text-sm text-gray-500 font-semibold">Menunggu Pembayaran</div>
                        </div>
                        <div className="text-3xl font-bold text-gray-900 mt-2">
                            {stats.pending_orders} <span className="text-base font-medium text-gray-400">Pesanan</span>
                        </div>
                    </div>
                </div>

                {/* Tabel 5 Pesanan Terakhir */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mt-8">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-800">5 Transaksi Terakhir</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 text-gray-500 text-sm">
                                    <th className="p-4 font-semibold">Order ID</th>
                                    <th className="p-4 font-semibold">Pembeli</th>
                                    <th className="p-4 font-semibold">Tanggal</th>
                                    <th className="p-4 font-semibold">Status</th>
                                    <th className="p-4 font-semibold text-right">Total Tagihan</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm text-gray-700">
                                {stats.recent_orders.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="p-8 text-center text-gray-400">Belum ada transaksi.</td>
                                    </tr>
                                ) : (
                                    stats.recent_orders.map(order => (
                                        <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                                            <td className="p-4 font-medium text-gray-900">#{order.id}</td>
                                            <td className="p-4">{order.user?.name || 'Misterius'}</td>
                                            <td className="p-4">{new Date(order.created_at).toLocaleDateString('id-ID')}</td>
                                            <td className="p-4">
                                                {/* 👇 BADGE STATUS DIPERBAIKI (Lebih rounded dan kontras) 👇 */}
                                                <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border
                                                    ${order.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 
                                                      order.status === 'dibayar' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                                                      order.status === 'dikirim' ? 'bg-purple-50 text-purple-700 border-purple-200' : 
                                                      'bg-green-50 text-green-700 border-green-200'}`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right font-bold text-green-600">
                                                {/* Format angka diperbaiki */}
                                                Rp {Math.floor(Number(order.total_price || 0)).toLocaleString('id-ID')}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
}