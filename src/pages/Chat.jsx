import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";

export default function Chat() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const currentUser = JSON.parse(localStorage.getItem("user"));

  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [searchChat, setSearchChat] = useState("");

  const [activePartner, setActivePartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const chatContainerRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // 1. Ambil daftar kontak lawan bicara
  const fetchContacts = async (autoSelectFirst = false) => {
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/chat/contacts",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await res.json();
      if (result.success && Array.isArray(result.data)) {
        const validContacts = result.data.filter(
          (c) => Number(c.id) !== Number(currentUser?.id)
        );
        setContacts(validContacts);

        if (
          autoSelectFirst &&
          !userId &&
          validContacts.length > 0 &&
          window.innerWidth >= 768
        ) {
          navigate(`/chat/${validContacts[0].id}`, { replace: true });
        }
      }
    } catch (err) {
      console.error("Gagal memuat daftar kontak:", err);
    } finally {
      setLoadingContacts(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchContacts(true);
  }, [token]);

  // 2. Tarik riwayat obrolan 2 arah dengan userId yang dipilih
  const fetchMessages = async (showLoader = false) => {
    if (!userId) return;

    if (Number(userId) === Number(currentUser?.id)) {
      navigate("/chat", { replace: true });
      return;
    }

    if (showLoader) setLoadingMessages(true);
    try {
      const res = await fetch(
        `https://lapaktani-backend.wasmer.app/api/chat/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await res.json();
      if (result.success) {
        setMessages(result.data || []);
        if (result.partner) {
          setActivePartner(result.partner);

          setContacts((prev) => {
            const exists = prev.some(
              (c) => Number(c.id) === Number(result.partner.id)
            );
            if (exists) return prev;
            return [
              {
                id: result.partner.id,
                name: result.partner.name,
                role: result.partner.role,
                avatar: result.partner.avatar,
                last_message: "Mulai percakapan baru...",
                last_time: null,
              },
              ...prev,
            ];
          });
        }
      }
    } catch (err) {
      console.error("Gagal menarik pesan:", err);
    } finally {
      if (showLoader) setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (!userId) {
      setActivePartner(null);
      setMessages([]);
      return;
    }
    fetchMessages(true);
    const radar = setInterval(() => {
      fetchMessages(false);
      fetchContacts(false);
    }, 3000);
    return () => clearInterval(radar);
  }, [userId]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // 3. Kirim pesan baru
  const handleSendMessage = async (e, customText = null) => {
    if (e) e.preventDefault();
    const textToSend = customText !== null ? customText : newMessage;
    if (!textToSend.trim() || !userId || isSending) return;

    setIsSending(true);
    try {
      const res = await fetch("https://lapaktani-backend.wasmer.app/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify({
          receiver_id: Number(userId),
          message: textToSend,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setMessages((prev) => [...prev, result.data]);
        if (customText === null) setNewMessage("");
        fetchContacts(false);
      } else {
        alert(result.message || "Pesan gagal terkirim.");
      }
    } catch (err) {
      alert("Gagal mengirim pesan. Periksa koneksi server.");
    } finally {
      setIsSending(false);
    }
  };

  const filteredContacts = contacts.filter((c) =>
    (c.name || "").toLowerCase().includes(searchChat.toLowerCase())
  );

  const getRoleLabel = (role) => {
    if (role === "admin") return "Admin";
    if (role === "petani") return "Seller";
    return "Pembeli";
  };

  const hasWarningThread = messages.some((m) =>
    (m.message || "").toLowerCase().includes("surat peringatan")
  );

  const isAdminConversation =
    currentUser?.role === "admin" ||
    activePartner?.role === "admin" ||
    hasWarningThread;

  const quickReplies = (() => {
    if (currentUser?.role === "admin") {
      return [
        "Mohon segera lakukan perbaikan kualitas produk & pengemasan sesuai Surat Peringatan.",
        "Silakan sampaikan kendala atau bukti perbaikan toko Anda di sini.",
        "Tim Admin akan terus memantau hasil evaluasi pada transaksi berikutnya.",
      ];
    }

    if (isAdminConversation) {
      return [
        "Baik Admin, kami siap segera memperbaiki kualitas produk & pengemasan sesuai Surat Peringatan.",
        "Mohon arahan terkait detail evaluasi pada Surat Peringatan ini.",
        "Perbaikan kualitas dan pengemasan sudah mulai kami terapkan, terima kasih Admin.",
      ];
    }

    if (currentUser?.role === "petani") {
      return [
        "Halo, stok tanaman hias masih segar dan tersedia!",
        "Pesanan segera kami kemas dan kirim ya!",
        "Terima kasih sudah berbelanja di kebun kami!",
      ];
    }

    return [
      "Halo, apakah stok bunga/tanaman ini masih tersedia?",
      "Bisa dikirim hari ini ya?",
      "Terima kasih!",
    ];
  })();

  const topLink = "hover:opacity-75 transition-opacity";

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#f5f5f5] text-[#222] flex flex-col">
      {/* HEADER */}
      <header
        className={`${
          userId ? "hidden md:block" : "block"
        } shrink-0 relative z-30 bg-[#2e7d4f] text-white`}
      >
        <div className="hidden md:block">
          <div className="max-w-[1200px] mx-auto px-4 h-8 flex justify-between items-center text-[12px]">
            <div className="flex items-center gap-4">
              <Link to="/" className={topLink}>
                Beranda
              </Link>
              {currentUser?.role === "admin" && (
                <Link to="/admin" className={topLink}>
                  Admin Centre
                </Link>
              )}
              {currentUser?.role === "petani" && (
                <>
                  <Link to="/manage-products" className={topLink}>
                    Seller Centre
                  </Link>
                  <Link to="/incoming-orders" className={topLink}>
                    Pesanan Masuk
                  </Link>
                </>
              )}
            </div>

            <div className="flex items-center gap-5">
              {currentUser?.role !== "admin" && (
                <Link to="/my-orders" className={topLink}>
                  Pesanan Saya
                </Link>
              )}
              <NotificationBell />
              <Link to="/profile" className={topLink}>
                {currentUser?.name || "Akun"}
              </Link>
              <button type="button" onClick={handleLogout} className={topLink}>
                Keluar
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-3 md:px-4 py-2.5 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:gap-3">
            <Link
              to={currentUser?.role === "admin" ? "/admin" : "/"}
              className="md:hidden w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-base shrink-0"
              title="Kembali"
            >
              ←
            </Link>
            <Link
              to="/"
              className="hidden md:inline-block text-[28px] font-bold tracking-tight leading-none text-white"
            >
              KebunKita
            </Link>
            <span className="hidden md:inline-block h-6 w-px bg-white/30"></span>
            <span className="text-[16px] md:text-[18px] text-white md:text-white/90">
              KebunKita Chat
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={currentUser?.role === "admin" ? "/admin" : "/"}
              className="hidden md:inline-block text-[13px] border border-white/50 hover:bg-white/10 px-4 py-1.5 rounded-[3px] transition-colors"
            >
              {currentUser?.role === "admin"
                ? "Kembali ke Admin Centre"
                : "Kembali ke Beranda"}
            </Link>
          </div>
        </div>
      </header>

      {/* KONTAINER CHAT */}
      <main className="flex-1 min-h-0 relative z-10 max-w-[1200px] w-full mx-auto px-0 md:px-4 py-0 md:py-4">
        <div className="bg-white md:rounded-[3px] md:border md:border-[#ececec] grid grid-cols-1 md:grid-cols-12 h-full min-h-0 overflow-hidden">
          {/* PANEL KIRI: DAFTAR KONTAK */}
          <div
            className={`md:col-span-4 border-r border-[#ececec] flex-col min-h-0 bg-white ${
              userId ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="shrink-0 p-3 border-b border-[#efefef]">
              <div className="relative">
                <input
                  type="text"
                  placeholder={
                    currentUser?.role === "admin"
                      ? "Cari nama seller / pengguna..."
                      : currentUser?.role === "petani"
                      ? "Cari nama pembeli / admin..."
                      : "Cari nama toko / seller..."
                  }
                  value={searchChat}
                  onChange={(e) => setSearchChat(e.target.value)}
                  className="w-full bg-[#f5f5f5] border border-transparent focus:bg-white focus:border-[#2e7d4f] rounded-[3px] pl-9 pr-3 py-2 text-[13px] text-[#222] placeholder-[#999] focus:outline-none transition-colors"
                />
                <svg
                  className="w-4 h-4 text-[#aaa] absolute left-3 top-2.5 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#f0f0f0]">
              {loadingContacts ? (
                <div className="p-4 space-y-3 animate-pulse">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex gap-3 items-center">
                      <div className="w-11 h-11 rounded-full bg-[#e9e9e9]"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 bg-[#e9e9e9] rounded w-1/2"></div>
                        <div className="h-3 bg-[#e9e9e9] rounded w-3/4"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredContacts.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-[#999] space-y-2">
                  <p>Belum ada riwayat obrolan.</p>
                  {currentUser?.role === "pembeli" && (
                    <Link
                      to="/"
                      className="inline-block text-[#2e7d4f] hover:underline"
                    >
                      Jelajahi produk & chat seller
                    </Link>
                  )}
                </div>
              ) : (
                filteredContacts.map((contact) => {
                  const isSelected = String(contact.id) === String(userId);
                  const roleLabel = getRoleLabel(contact.role);

                  return (
                    <Link
                      key={contact.id}
                      to={`/chat/${contact.id}`}
                      className={`p-3.5 flex items-center gap-3 transition-colors border-l-[3px] ${
                        isSelected
                          ? "bg-[#e6f2ea] border-l-[#2e7d4f]"
                          : "hover:bg-[#fafafa] border-l-transparent"
                      }`}
                    >
                      {contact.avatar ? (
                        <img
                          src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${contact.avatar}`}
                          alt={contact.name}
                          className="w-11 h-11 rounded-full object-cover border border-[#ececec] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-[#e6f2ea] text-[#2e7d4f] font-semibold text-[15px] flex items-center justify-center shrink-0">
                          {(contact.name || "U").charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-[14px] text-[#222] truncate">
                            {contact.name}
                          </span>
                          <span
                            className={`text-[11px] px-1.5 leading-5 rounded-[2px] shrink-0 ${
                              contact.role === "admin"
                                ? "bg-[#fdf2f7] text-[#c2336f]"
                                : "bg-[#e6f2ea] text-[#2e7d4f]"
                            }`}
                          >
                            {roleLabel}
                          </span>
                        </div>
                        <div className="text-[13px] text-[#888] truncate mt-0.5">
                          {contact.last_message || "Klik untuk mulai chat"}
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          {/* PANEL KANAN: RUANG OBROLAN */}
          <div
            className={`md:col-span-8 flex-col min-h-0 bg-[#f5f5f5] ${
              !userId ? "hidden md:flex" : "flex"
            }`}
          >
            {!userId || (!activePartner && !loadingMessages) ? (
              <div className="m-auto text-center p-6">
                <h3 className="text-[16px] font-medium text-[#555]">
                  Pilih percakapan di sebelah kiri
                </h3>
                <p className="text-[13px] text-[#999] mt-1 max-w-xs mx-auto">
                  {currentUser?.role === "admin"
                    ? "Pilih kontak seller atau pengguna untuk menindaklanjuti evaluasi toko dan surat peringatan."
                    : currentUser?.role === "petani"
                    ? "Pesan dari pembeli atau pemberitahuan evaluasi dari Admin KebunKita akan muncul di sini."
                    : 'Pilih kontak seller di sebelah kiri, atau klik "Chat Penjual" pada halaman detail produk.'}
                </p>
              </div>
            ) : (
              <>
                {/* Header lawan bicara */}
                <div className="shrink-0 bg-[#2e7d4f] md:bg-white text-white md:text-[#222] px-3 md:px-4 py-3 md:border-b md:border-[#ececec] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
                    <Link
                      to="/chat"
                      className="md:hidden w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white text-base shrink-0"
                      title="Daftar Chat"
                    >
                      ←
                    </Link>
                    {activePartner?.avatar ? (
                      <img
                        src={`https://jmghqreetbpxojsbbceu.supabase.co/storage/v1/object/public/lapaktani/${activePartner.avatar}`}
                        alt={activePartner.name}
                        className="w-9 h-9 rounded-full object-cover border border-white/40 md:border-[#ececec] shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-white text-[#2e7d4f] md:bg-[#2e7d4f] md:text-white font-semibold text-[14px] flex items-center justify-center shrink-0">
                        {(activePartner?.name || "U").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-[14px] truncate flex items-center gap-2">
                        <span>{activePartner?.name || "Memuat..."}</span>
                        <span
                          className={`text-[11px] px-1.5 leading-5 rounded-[2px] shrink-0 ${
                            activePartner?.role === "admin"
                              ? "bg-white/20 text-white md:bg-[#fdf2f7] md:text-[#c2336f]"
                              : "bg-white/20 text-white md:bg-[#e6f2ea] md:text-[#2e7d4f]"
                          }`}
                        >
                          {getRoleLabel(activePartner?.role)}
                        </span>
                      </div>
                      <div className="text-[12px] text-white/80 md:text-[#2e7d4f] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-white md:bg-[#2e7d4f] inline-block"></span>
                        Online
                      </div>
                    </div>
                  </div>

                  <Link
                    to={currentUser?.role === "admin" ? "/admin" : "/"}
                    className="md:hidden text-[12px] border border-white/50 px-2.5 py-1 rounded-[3px] text-white shrink-0"
                  >
                    {currentUser?.role === "admin" ? "Admin" : "Beranda"}
                  </Link>
                </div>

                {/* Area pesan */}
                <div
                  ref={chatContainerRef}
                  className="flex-1 min-h-0 p-3.5 md:p-4 overflow-y-auto flex flex-col gap-3"
                >
                  {loadingMessages ? (
                    <div className="m-auto text-[13px] text-[#999]">
                      Memuat obrolan...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="m-auto text-center px-4">
                      <p className="text-[13px] text-[#777]">
                        Belum ada riwayat pesan dengan{" "}
                        <strong>{activePartner?.name}</strong>.<br />
                        Kirim pesan pertama kamu di bawah!
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe =
                        Number(msg.sender_id) === Number(currentUser?.id);
                      const msgTime = msg.created_at
                        ? new Date(msg.created_at).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "";

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col max-w-[78%] md:max-w-[70%] ${
                            isMe
                              ? "self-end items-end"
                              : "self-start items-start"
                          }`}
                        >
                          {!isMe && (
                            <span className="text-[11px] text-[#888] mb-1 px-1">
                              {activePartner?.name}
                            </span>
                          )}
                          <div
                            className={`px-3.5 py-2 rounded-[6px] text-[13px] md:text-[14px] leading-relaxed ${
                              isMe
                                ? "bg-[#d9f0e3] text-[#222] rounded-br-none"
                                : "bg-white border border-[#ececec] text-[#222] rounded-bl-none"
                            }`}
                          >
                            <div>{msg.message}</div>
                            {msgTime && (
                              <div className="text-[11px] text-[#999] mt-0.5 text-right">
                                {msgTime}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Balasan cepat */}
                <div className="shrink-0 relative z-20 pointer-events-auto bg-white px-3 pt-2.5 pb-1.5 border-t border-[#efefef] flex flex-wrap gap-1.5">
                  {quickReplies.map((text, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isSending}
                      onClick={() => handleSendMessage(null, text)}
                      className="px-3 py-1 bg-white hover:bg-[#e6f2ea] active:bg-[#d9f0e3] text-[#555] hover:text-[#2e7d4f] border border-[#dcdcdc] hover:border-[#2e7d4f] rounded-full text-[12px] text-left transition-colors cursor-pointer"
                    >
                      {text}
                    </button>
                  ))}
                </div>

                {/* Kolom ketik pesan */}
                <form
                  onSubmit={(e) => handleSendMessage(e)}
                  className="shrink-0 relative z-20 pointer-events-auto p-2.5 md:p-3 bg-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder={
                      isAdminConversation
                        ? "Tulis tanggapan terkait Surat Peringatan / evaluasi..."
                        : "Tulis pesan di sini..."
                    }
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    disabled={isSending}
                    className="flex-1 bg-[#f5f5f5] border border-transparent focus:bg-white focus:border-[#2e7d4f] rounded-[3px] px-3.5 py-2.5 text-[13px] md:text-[14px] text-[#222] placeholder-[#999] focus:outline-none transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !newMessage.trim()}
                    className="bg-[#2e7d4f] hover:bg-[#276b43] disabled:bg-[#e5e5e5] disabled:text-[#aaa] text-white rounded-[3px] px-5 h-10 text-[13px] md:text-[14px] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Kirim
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="hidden md:block shrink-0 bg-white border-t border-[#ececec] py-2.5 px-4 text-center text-[12px] text-[#999]">
        © {new Date().getFullYear()} KebunKita. Bunga dan tanaman hias langsung
        dari kebun penjualnya.
      </footer>
    </div>
  );
}
