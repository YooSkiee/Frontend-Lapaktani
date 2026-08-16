import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

export default function Invoice() {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    useEffect(() => {
        fetch(`http://127.0.0.1:8000/api/orders/${id}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        })
        .then(res => res.json())
        .then(result => {
            if (result.success) {
                setOrder(result.data);
            }
        })
        .catch(err => console.error("Error memuat nota:", err))
        .finally(() => setLoading(false));
    }, [id, token]);

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Mencetak Nota...</div>;
    
    if (!order) return (
        <div className="min-h-screen flex flex-col items-center justify-center">
            <h2 className="text-2xl font-bold text-gray-700 mb-4">Yah, Nota tidak ditemukan 😢</h2>
            <Link to="/" className="text-green-600 font-semibold hover:underline">Kembali ke Beranda</Link>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-100 py-12 px-4 font-sans">
            <div className="max-w-2xl mx-auto">
                {/* Tombol Navigasi */}
                <div className="flex justify-between items-center mb-6">
                    <Link to="/" className="text-gray-600 font-semibold hover:text-green-600 transition-colors">
                        ← Kembali Belanja
                    </Link>
                    <button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors shadow-sm">
                        🖨️ Cetak Nota
                    </button>
                </div>

                {/* Kertas Nota */}
                <div className="bg-white p-8 md:p-12 rounded-2xl shadow-lg border border-gray-200">
                    
                    {/* Header Nota */}
                    <div className="border-b-2 border-dashed border-gray-300 pb-8 mb-8 text-center">
                        <h1 className="text-3xl font-black text-green-700 tracking-tight mb-2">LapakTani</h1>
                        <p className="text-gray-500 font-medium">Nota Pembelian Digital</p>
                    </div>

                    {/* Info Status & ID */}
                    <div className="flex justify-between items-center mb-8 bg-gray-50 p-4 rounded-xl border border-gray-100">
                        <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Order ID</p>
                            <p className="text-lg font-black text-gray-900">#{order.id}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Status</p>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                order.status === 'dibayar' ? 'bg-blue-100 text-blue-700' :
                                order.status === 'dikirim' ? 'bg-purple-100 text-purple-700' :
                                'bg-green-100 text-green-700'
                            }`}>
                                {order.status}
                            </span>
                        </div>
                    </div>

                    {/* Info Pembeli & Pembayaran */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <div>
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Dikirim Ke:</h3>
                            <p className="font-bold text-gray-800">{order.user?.name}</p>
                            <p className="text-sm text-gray-600 mt-1">{order.user?.phone}</p>
                            <p className="text-sm text-gray-600 mt-1 leading-relaxed">{order.user?.address}</p>
                        </div>
                        <div className="md:text-right">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Metode Pembayaran:</h3>
                            <p className="font-bold text-gray-800 uppercase">{order.payment_method || 'Tunai'}</p>
                            <p className="text-sm text-gray-600 mt-1">{order.payment_provider || 'Bayar di tempat'}</p>
                            <p className="text-xs text-gray-400 mt-3">{new Date(order.created_at).toLocaleString('id-ID')}</p>
                        </div>
                    </div>

                    {/* Daftar Belanjaan */}
                    <div className="border-t border-b border-gray-200 py-6 mb-6">
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Rincian Pesanan:</h3>
                        <div className="space-y-4">
                            {order.items?.map(item => (
                                <div key={item.id} className="flex justify-between items-center">
                                    <div className="flex-1">
                                        <p className="font-bold text-gray-800">{item.product?.name}</p>
                                        <p className="text-sm text-gray-500">{item.quantity} x Rp {Number(item.price).toLocaleString('id-ID')}</p>
                                    </div>
                                    <p className="font-bold text-gray-900">
                                        Rp {(item.quantity * item.price).toLocaleString('id-ID')}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Total Akhir */}
                    <div className="flex justify-between items-center bg-green-50 p-6 rounded-xl border border-green-100">
                        <span className="font-black text-green-900 text-lg">TOTAL TAGIHAN</span>
                        <span className="font-black text-green-700 text-3xl">
                            Rp {Number(order.total_price).toLocaleString('id-ID')}
                        </span>
                    </div>

                </div>
            </div>
        </div>
    );
}