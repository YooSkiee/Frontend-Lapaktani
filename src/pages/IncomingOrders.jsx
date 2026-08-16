import { useState, useEffect } from 'react';

export default function IncomingOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    // Fungsi untuk mengambil data pesanan masuk dari Laravel
    const fetchOrders = async () => {
        try {
            const response = await fetch('http://127.0.0.1:8000/api/farmer/orders', {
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
            console.error("Gagal mengambil pesanan:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, [token]);

    // Fungsi untuk mengubah status pesanan (Kirim/Selesai)
    const handleUpdateStatus = async (id, newStatus) => {
        if (!window.confirm(`Yakin ingin mengubah status pesanan ini menjadi "${newStatus.toUpperCase()}"?`)) return;

        try {
            const response = await fetch(`http://127.0.0.1:8000/api/orders/${id}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            });
            
            const data = await response.json();
            if (response.ok && data.success) {
                alert(`✅ Status pesanan berhasil diubah menjadi ${newStatus}!`);
                fetchOrders(); // Langsung refresh data tabel
            } else {
                alert('Gagal update status: ' + data.message);
            }
        } catch (err) {
            console.error("Error update:", err);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Pesanan Masuk...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Dapur Petani 👨‍🌾</h1>
                <p className="text-gray-600 mb-8">Kelola dan pantau semua pesanan masuk dari pembeli di sini.</p>

                {orders.length === 0 ? (
                    <div className="bg-white p-12 text-center rounded-2xl shadow-sm border border-gray-200 text-gray-500">
                        Belum ada pesanan masuk yang sudah dibayar nih.
                    </div>
                ) : (
                    <div className="space-y-6">
                        {orders.map(order => (
                            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                {/* Header Info Pesanan */}
                                <div className="bg-green-50 p-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-4">
                                    <div>
                                        <div className="text-sm text-gray-500">Order ID: <span className="font-bold text-gray-800">#{order.id}</span></div>
                                        <div className="text-sm text-gray-500">Tanggal: {new Date(order.created_at).toLocaleDateString('id-ID')}</div>
                                    </div>
                                    <div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                                            ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                                              order.status === 'dibayar' ? 'bg-blue-100 text-blue-700' : 
                                              order.status === 'dikirim' ? 'bg-purple-100 text-purple-700' : 
                                              'bg-green-100 text-green-700'}`}
                                        >
                                            {order.status}
                                        </span>
                                    </div>
                                </div>

                                {/* Body - Info Pembeli & Barang */}
                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h3 className="font-bold text-gray-800 mb-3 border-b pb-2">Informasi Pembeli</h3>
                                        <div className="text-sm text-gray-700 space-y-1">
                                            <p><span className="font-semibold">Nama:</span> {order.user?.name}</p>
                                            <p><span className="font-semibold">No HP:</span> {order.user?.phone}</p>
                                            <p><span className="font-semibold">Alamat:</span> {order.user?.address}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="font-bold text-gray-800 mb-3 border-b pb-2">Daftar Belanjaan</h3>
                                        <div className="space-y-2">
                                            {order.items.map(item => (
                                                <div key={item.id} className="flex justify-between text-sm">
                                                    <span>{item.product?.name} <span className="text-gray-500">(x{item.quantity})</span></span>
                                                    <span className="font-medium">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between font-bold text-green-600">
                                            <span>Total Tagihan</span>
                                            <span>Rp {order.total_price.toLocaleString('id-ID')}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Footer - Tombol Aksi */}
                                <div className="bg-gray-50 p-4 border-t border-gray-200 flex justify-end gap-3">
                                    {order.status === 'dibayar' && (
                                        <button 
                                            onClick={() => handleUpdateStatus(order.id, 'dikirim')}
                                            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold py-2 px-4 rounded-lg transition-colors"
                                        >
                                            📦 Tandai Sedang Dikirim
                                        </button>
                                    )}
                                    {order.status === 'dikirim' && (
                                        <button 
                                            onClick={() => handleUpdateStatus(order.id, 'selesai')}
                                            className="bg-green-600 hover:bg-green-700 text-white text-sm font-bold py-2 px-4 rounded-lg transition-colors"
                                        >
                                            ✅ Tandai Pesanan Selesai
                                        </button>
                                    )}
                                    {order.status === 'selesai' && (
                                        <span className="text-sm font-bold text-green-600 italic px-4 py-2">
                                            Transaksi Selesai
                                        </span>
                                    )}
                                    {order.status === 'pending' && (
                                        <span className="text-sm font-bold text-gray-500 italic px-4 py-2">
                                            Menunggu Pembeli Bayar...
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}