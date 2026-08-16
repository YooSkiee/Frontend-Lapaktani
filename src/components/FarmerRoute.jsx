import { Navigate } from 'react-router-dom';

export default function FarmerRoute({ children }) {
    // Ambil data user yang sedang login dari localStorage
    const user = JSON.parse(localStorage.getItem('user'));

    // Jika belum login, atau role-nya BUKAN petani, tendang ke Beranda!
    if (!user || user.role !== 'petani') {
        alert('⛔ Akses Ditolak! Halaman ini khusus untuk Petani.');
        return <Navigate to="/" replace />;
    }

    // Jika aman, silakan masuk ke komponen yang dituju
    return children;
}