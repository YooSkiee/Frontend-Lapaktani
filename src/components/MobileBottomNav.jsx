import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { loadSharedNotifications, subscribeNotifCache } from './NotificationBell';

export default function MobileBottomNav() {
    const location = useLocation();
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    const [unreadNotif, setUnreadNotif] = useState(0);

    useEffect(() => {
        if (!token) return;

        const unsubscribe = subscribeNotifCache((cache) => {
            setUnreadNotif(cache.unreadCount);
        });

        const initialTimer = setTimeout(() => {
            loadSharedNotifications(token);
        }, 600);

        return () => {
            unsubscribe();
            clearTimeout(initialTimer);
        };
    }, [token]);

    const isActive = (path) => location.pathname === path;

    // Tab tengah menyesuaikan role user (Admin / Petani / Pembeli)
    const middleTab =
        user?.role === 'admin'
            ? { to: '/admin', icon: '🛡️', label: 'Admin' }
            : user?.role === 'petani'
            ? { to: '/manage-products', icon: '🏪', label: 'Toko Saya' }
            : { to: '/open-shop', icon: '🏪', label: 'Buka Toko' };

    return (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
            <div className="grid grid-cols-5 h-14 items-center text-[10px] font-semibold">
                <Link
                    to="/"
                    className={`flex flex-col items-center justify-center gap-0.5 ${
                        isActive('/') ? 'text-emerald-600 font-bold' : 'text-slate-500'
                    }`}
                >
                    <span className="text-lg leading-none">🏠</span>
                    <span>Beranda</span>
                </Link>

                <Link
                    to="/my-orders"
                    className={`flex flex-col items-center justify-center gap-0.5 ${
                        isActive('/my-orders') ? 'text-emerald-600 font-bold' : 'text-slate-500'
                    }`}
                >
                    <span className="text-lg leading-none">📦</span>
                    <span>Pesanan</span>
                </Link>

                <Link
                    to={middleTab.to}
                    className={`flex flex-col items-center justify-center gap-0.5 ${
                        isActive(middleTab.to) ? 'text-emerald-600 font-bold' : 'text-slate-500'
                    }`}
                >
                    <span className="text-lg leading-none">{middleTab.icon}</span>
                    <span>{middleTab.label}</span>
                </Link>

                <Link
                    to="/chat"
                    className={`relative flex flex-col items-center justify-center gap-0.5 ${
                        location.pathname.startsWith('/chat') ? 'text-emerald-600 font-bold' : 'text-slate-500'
                    }`}
                >
                    <span className="text-lg leading-none">💬</span>
                    <span>Chat</span>
                </Link>

                <Link
                    to="/profile"
                    className={`relative flex flex-col items-center justify-center gap-0.5 ${
                        isActive('/profile') ? 'text-emerald-600 font-bold' : 'text-slate-500'
                    }`}
                >
                    <span className="text-lg leading-none">👤</span>
                    <span>Saya</span>
                    {unreadNotif > 0 && (
                        <span className="absolute top-1 right-4 bg-red-500 text-white text-[9px] font-black px-1 rounded-full leading-tight">
                            {unreadNotif > 9 ? '9+' : unreadNotif}
                        </span>
                    )}
                </Link>
            </div>
        </nav>
    );
}