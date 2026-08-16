import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    useEffect(() => {
        const fetchMyOrders = async () => {
            try {
                const response = await fetch('http://127.0.0.1:8000/api/my-orders', {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json'
                    }
                });
                const result = await response.json();
                if (result.success) {
                    setOrders(result.data);
                }
            } catch (err) {
                console.error("Gagal memuat riwayat pesanan:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchMyOrders();
    }, [token]);

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Riwayat Pesanan...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Riwayat Pesanan 📦</h1>
                        <p className="text-gray-600">Pantau status pengiriman belanjaan sayurmu di sini.</p>
                    </div>
                    <Link to="/" className="text-green-600 font-semibold hover:text-green-700 bg-green-50 px-4 py-2 rounded-lg">
                        Belanja Lagi
                    </Link>
                </div>

                {orders.length === 0 ? (
                    <div className="bg-white p-12 text-center rounded-2xl shadow-sm border border-gray-200 text-gray-500">
                        Kamu belum pernah belanja nih. Yuk beli sayur segar sekarang!
                    </div>
                ) : (
                    <div className="space-y-6">
                        {orders.map(order => (
                            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                {/* Header Info Pesanan */}
                                <div className="bg-gray-50 p-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-4">
                                    <div>
                                        <div className="text-sm text-gray-500">
                                            Tanggal: <span className="font-semibold text-gray-700">{new Date(order.created_at).toLocaleDateString('id-ID')}</span>
                                        </div>
                                        <div className="text-xs text-gray-400 mt-1">Order ID: #{order.id}</div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider
                                            ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                                              order.status === 'dibayar' ? 'bg-blue-100 text-blue-700' : 
                                              order.status === 'dikirim' ? 'bg-purple-100 text-purple-700' : 
                                              'bg-green-100 text-green-700'}`}
                                        >
                                            {order.status === 'pending' ? 'Menunggu Pembayaran' : order.status}
                                        </span>
                                    </div>
                                </div>

                                {/* Body - Daftar Barang */}
                                <div className="p-6">
                                    <div className="space-y-4">
                                        {order.items.map(item => (
                                            <div key={item.id} className="flex justify-between items-center text-sm border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                                                <div className="flex gap-4 items-center">
                                                    <div className="w-12 h-12 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                                                        {item.product?.image ? (
                                                            <img src={`http://127.0.0.1:8000/storage/${item.product.image}`} alt={item.product.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span className="text-[8px] text-gray-400 flex h-full items-center justify-center">No Pic</span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-gray-800">{item.product?.name || 'Produk Dihapus'}</div>
                                                        <div className="text-gray-500">{item.quantity} x Rp {Number(item.price).toLocaleString('id-ID')}</div>
                                                    </div>
                                                </div>
                                                <div className="font-bold text-gray-700">
                                                    Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Footer - Total Harga & Tombol Nota */}
                                <div className="bg-white p-4 border-t border-gray-100 flex justify-between items-center">
                                    <div>
                                        <div className="text-xs text-gray-500">Total Belanja</div>
                                        <div className="text-lg font-bold text-green-600">Rp {order.total_price.toLocaleString('id-ID')}</div>
                                    </div>
                                    <Link 
                                        to={`/invoice/${order.id}`}
                                        className="text-sm font-semibold text-green-600 border border-green-600 hover:bg-green-50 py-2 px-4 rounded-lg transition-colors"
                                    >
                                        Lihat Nota Digital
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