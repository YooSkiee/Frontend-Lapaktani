import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Cart() {
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [checkoutLoading, setCheckoutLoading] = useState(false);
    
    // State baru untuk Pembayaran
    const [paymentMethod, setPaymentMethod] = useState('tunai');
    const [paymentProvider, setPaymentProvider] = useState('');
    const navigate = useNavigate(); 
    const token = localStorage.getItem('token');

    useEffect(() => {
        fetch('http://127.0.0.1:8000/api/cart', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        })
        .then(res => res.json())
        .then(result => {
            if (result.success) {
                setCartItems(result.data);
            }
        })
        .catch(err => console.error("Gagal memuat keranjang:", err))
        .finally(() => setLoading(false));
    }, [token]);

    const handleRemoveItem = async (id) => {
        try {
            const response = await fetch(`http://127.0.0.1:8000/api/cart/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            const data = await response.json();
            if (response.ok && data.success) {
                setCartItems(cartItems.filter(item => item.id !== id));
            }
        } catch (err) {
            alert('Gagal menghapus item');
        }
    };

    const totalPrice = cartItems.reduce((total, item) => {
        return total + (item.product.price * item.quantity);
    }, 0);

    const handleCheckout = async () => {
        // --- AWAL KODE SATPAM KERANJANG ---
        const user = JSON.parse(localStorage.getItem('user'));
        
        if (!user?.phone || !user?.address) {
            alert('🛑 Tunggu dulu! Kamu wajib melengkapi Nomor HP dan Alamat Pengiriman di Profil sebelum bisa Checkout.');
            navigate('/profile');
            return; // Hentikan eksekusi checkout sampai sini
        }
        // --- AKHIR KODE SATPAM KERANJANG ---

        if (!window.confirm('Selesaikan pesanan ini sekarang?')) return;

        setCheckoutLoading(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/api/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    payment_method: paymentMethod,
                    payment_provider: paymentMethod === 'tunai' ? 'Cash' : paymentProvider
                })
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                // 👇 Jaring Penangkap Snap Token Midtrans 👇
                window.snap.pay(data.snap_token, {
                    onSuccess: async function(result) {
                        // --- AWAL JALAN PINTAS (CHEAT CODE) ---
                        try {
                            await fetch(`http://127.0.0.1:8000/api/orders/${data.order_id}/status`, {
                                method: 'PUT', // Pakai PUT karena kita merombak/mengupdate data
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`,
                                    'Accept': 'application/json'
                                },
                                body: JSON.stringify({ status: 'dibayar' }) // Ubah status secara paksa!
                            });
                        } catch (error) {
                            console.error('Gagal update status:', error);
                        }
                        // --- AKHIR JALAN PINTAS ---

                        alert('🎉 Pembayaran berhasil!');
                        setCartItems([]);
                        navigate(`/invoice/${data.order_id}`); 
                    },
                    onPending: function(result) {
                        alert('⏳ Pesanan dibuat! Silakan selesaikan pembayaranmu.');
                        setCartItems([]);
                        navigate(`/invoice/${data.order_id}`); 
                    },
                    onError: function(result) {
                        alert('❌ Transaksi gagal!');
                    },
                    onClose: function() {
                        alert('⚠️ Kamu menutup jendela sebelum pembayaran selesai.');
                    }
                });
                
            } else {
                alert('Gagal checkout: ' + data.message);
            }
        } catch (err) {
            console.error("Detail Error Sakti:", err);
            alert('Error dari React: ' + err.message);
        } finally {
            setCheckoutLoading(false);
        }
    };

    // Logika agar tombol beli hanya aktif jika form pembayaran lengkap
    const isCheckoutDisabled = checkoutLoading || cartItems.length === 0 || (paymentMethod !== 'tunai' && !paymentProvider);

    if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-green-600">Memuat Keranjang...</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Keranjang Belanja 🛒</h1>
                    <Link to="/" className="text-green-600 font-semibold hover:text-green-700">Lanjut Belanja</Link>
                </div>

                {cartItems.length === 0 ? (
                    <div className="bg-white p-12 text-center rounded-2xl shadow-sm border border-gray-200 text-gray-500">
                        Keranjangmu masih kosong nih. Yuk belanja sayur segar!
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-4">
                            {cartItems.map(item => (
                                <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
                                    <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                        {item.product.image ? (
                                            <img src={`http://127.0.0.1:8000/storage/${item.product.image}`} alt={item.product.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-[10px] text-gray-400 flex h-full items-center justify-center">No Pic</span>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-gray-800">{item.product.name}</h3>
                                        <div className="text-sm text-gray-500">Rp {item.product.price.toLocaleString('id-ID')} x {item.quantity}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-green-600 mb-2">Rp {(item.product.price * item.quantity).toLocaleString('id-ID')}</div>
                                        <button onClick={() => handleRemoveItem(item.id)} className="text-xs text-red-500 hover:text-red-700 font-semibold">Hapus</button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Ringkasan Belanja (Checkout Box) */}
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit sticky top-24">
                            <h3 className="font-bold text-gray-800 mb-4 text-lg">Ringkasan Belanja</h3>
                            <div className="flex justify-between text-gray-600 mb-2">
                                <span>Total Item</span>
                                <span>{cartItems.length} Barang</span>
                            </div>
                            <div className="flex justify-between font-bold text-xl text-gray-900 mt-4 pt-4 border-t border-gray-100">
                                <span>Total Harga</span>
                                <span className="text-green-600">Rp {totalPrice.toLocaleString('id-ID')}</span>
                            </div>

                            {/* --- BAGIAN PEMBAYARAN BARU --- */}
                            <div className="mt-6 pt-4 border-t border-gray-100">
                                <h4 className="font-bold text-sm text-gray-800 mb-3">Pilih Metode Pembayaran</h4>
                                
                                <select 
                                    className="w-full p-2.5 border border-gray-300 rounded-lg mb-3 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
                                    value={paymentMethod}
                                    onChange={(e) => {
                                        setPaymentMethod(e.target.value);
                                        setPaymentProvider(''); // Reset pilihan bank/ewallet kalau ganti metode
                                    }}
                                >
                                    <option value="tunai">Tunai (Bayar di Tempat)</option>
                                    <option value="bank">Transfer Antar Bank</option>
                                    <option value="ewallet">E-Wallet</option>
                                </select>

                                {/* Muncul jika pilih Bank */}
                                {paymentMethod === 'bank' && (
                                    <select 
                                        className="w-full p-2.5 border border-gray-300 rounded-lg mb-3 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none bg-blue-50"
                                        value={paymentProvider}
                                        onChange={(e) => setPaymentProvider(e.target.value)}
                                    >
                                        <option value="">-- Pilih Bank --</option>
                                        <option value="Mandiri">Bank Mandiri</option>
                                        <option value="BNI">Bank BNI</option>
                                        <option value="BRI">Bank BRI</option>
                                        <option value="BCA">Bank BCA</option>
                                    </select>
                                )}

                                {/* Muncul jika pilih E-Wallet */}
                                {paymentMethod === 'ewallet' && (
                                    <select 
                                        className="w-full p-2.5 border border-gray-300 rounded-lg mb-3 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none bg-blue-50"
                                        value={paymentProvider}
                                        onChange={(e) => setPaymentProvider(e.target.value)}
                                    >
                                        <option value="">-- Pilih E-Wallet --</option>
                                        <option value="DANA">DANA</option>
                                        <option value="GOPAY">GoPay</option>
                                    </select>
                                )}
                            </div>
                            {/* --- AKHIR BAGIAN PEMBAYARAN --- */}

                            <button 
                                onClick={handleCheckout}
                                disabled={isCheckoutDisabled}
                                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-500 text-white font-bold py-3 rounded-lg mt-4 transition-colors"
                            >
                                {checkoutLoading ? 'Memproses...' : 'Beli Sekarang'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}