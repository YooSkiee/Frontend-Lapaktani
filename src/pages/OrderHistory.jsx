import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function OrderHistory() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    useEffect(() => {
        fetch('http://127.0.0.1:8000/api/orders', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        })
        .then(res => res.json())
        .then(result => {
            if (result.success) {
                setOrders(result.data);
            }
        })
        .catch(err => console.error("Gagal memuat riwayat:", err))
        .finally(() => setLoading(false));
    }, [token]);

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Riwayat Pesanan...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Riwayat Pesanan 📦</h1>
                    <Link to="/" className="text-green-600 font-semibold hover:text-green-700">Kembali ke Beranda</Link>
                </div>

                {orders.length === 0 ? (
                    <div className="bg-white p-12 text-center rounded-2xl shadow-sm border border-gray-200 text-gray-500">
                        Kamu belum pernah berbelanja. Yuk mulai pesan sayur segar!
                    </div>
                ) : (
                    <div className="space-y-4">
                        {orders.map(order => (
                            <div key={order.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-shadow">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="font-bold text-gray-800">Order #{order.id}</span>
                                        {/* Warna Badge Status Otomatis */}
                                        <span className={`text-xs font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                                            order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                            order.status === 'dibayar' ? 'bg-blue-100 text-blue-700' :
                                            'bg-green-100 text-green-700'
                                        }`}>
                                            {order.status}
                                        </span>
                                    </div>
                                    <div className="text-sm text-gray-500">
                                        Tanggal: {new Date(order.created_at).toLocaleDateString('id-ID')}
                                    </div>
                                    <div className="text-sm text-gray-500 mt-1">
                                        Metode: {order.payment_method === 'tunai' ? 'Tunai (COD)' : `${order.payment_provider}`}
                                    </div>
                                </div>

                                <div className="flex flex-col md:items-end w-full md:w-auto gap-3">
                                    <div className="text-xl font-black text-green-600">
                                        Rp {Number(order.total_price).toLocaleString('id-ID')}
                                    </div>
                                    <Link 
                                        to={`/invoice/${order.id}`} 
                                        className="w-full md:w-auto text-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
                                    >
                                        Lihat Detail / Tagihan
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}