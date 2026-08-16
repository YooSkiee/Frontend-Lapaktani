import { useState, useEffect } from 'react';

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

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-purple-600">Memuat Data Statistik...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-6xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Statistik LapakTani 📊</h1>
                    <p className="text-gray-600">Pantau performa penjualan dan cuan yang masuk hari ini.</p>
                </div>

                {/* Deretan Kartu Statistik */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Kartu Omzet */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-green-100 border-l-4 border-l-green-500">
                        <div className="text-sm text-gray-500 font-semibold mb-1">Total Pendapatan Kutu</div>
                        <div className="text-3xl font-bold text-gray-900">
                            Rp {stats.total_revenue.toLocaleString('id-ID')}
                        </div>
                    </div>

                    {/* Kartu Total Pesanan */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-100 border-l-4 border-l-blue-500">
                        <div className="text-sm text-gray-500 font-semibold mb-1">Pesanan Sukses</div>
                        <div className="text-3xl font-bold text-gray-900">
                            {stats.total_orders} <span className="text-lg font-medium text-gray-400">Transaksi</span>
                        </div>
                    </div>

                    {/* Kartu Menunggu Pembayaran */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-yellow-100 border-l-4 border-l-yellow-500">
                        <div className="text-sm text-gray-500 font-semibold mb-1">Menunggu Pembayaran</div>
                        <div className="text-3xl font-bold text-gray-900">
                            {stats.pending_orders} <span className="text-lg font-medium text-gray-400">Pesanan</span>
                        </div>
                    </div>
                </div>

                {/* Tabel 5 Pesanan Terakhir */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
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
                                                <span className={`px-2 py-1 rounded text-xs font-bold uppercase
                                                    ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                                                      order.status === 'dibayar' ? 'bg-blue-100 text-blue-700' : 
                                                      order.status === 'dikirim' ? 'bg-purple-100 text-purple-700' : 
                                                      'bg-green-100 text-green-700'}`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right font-bold text-green-600">
                                                Rp {order.total_price.toLocaleString('id-ID')}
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