import { useState, useEffect } from "react";
import api from "./api";
import "./App.css";
import logoEsteh from "./assets/logoesteh.png";
import KelolaProduk from "./KelolaProduk";
import RiwayatPesanan from "./RiwayatPesanan";

// Placeholder
const PLACEHOLDER_IMG = "https://cdn-icons-png.flaticon.com/512/931/931949.png";

function App() {
  const [halamanAktif, setHalamanAktif] = useState("kasir");
  const [produk, setProduk] = useState([]);
  const [keranjang, setKeranjang] = useState([]);
  const [loading, setLoading] = useState(false);
  const [kategoriAktif, setKategoriAktif] = useState("semua");
  
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);

  const categories = [
    { id: "semua", label: "SEMUA" },
    { id: "esteh", label: "ES TEH" },
    { id: "teh", label: "TEH" },
    { id: "squash", label: "SQUASH" },
    { id: "latte", label: "LATTE" },
  ];

  useEffect(() => {
    if (halamanAktif === "kasir") fetchProduk();
  }, [halamanAktif]);

  const fetchProduk = async () => {
    try {
      const res = await api.get("/produk");
      setProduk(res.data);
    } catch (error) {
      console.error("Gagal ambil produk", error);
    }
  };

  const filteredProduk = kategoriAktif === "semua" 
    ? produk 
    : produk.filter((item) => item.kategori === kategoriAktif);

  const tambahKeKeranjang = (item) => {
    if (item.stok <= 0) {
      setShowStockModal(true);
      return;
    }
    const adaDiKeranjang = keranjang.find((k) => k.id_produk === item.id_produk);
    if (adaDiKeranjang) {
      if (adaDiKeranjang.jumlah >= item.stok) {
        setShowStockModal(true);
        return;
      }
      setKeranjang(
        keranjang.map((k) =>
          k.id_produk === item.id_produk ? { ...k, jumlah: k.jumlah + 1 } : k
        )
      );
    } else {
      setKeranjang([...keranjang, { ...item, jumlah: 1 }]);
    }
  };

  const ubahJumlah = (id_produk, delta) => {
    setKeranjang((prev) =>
      prev.map((item) =>
          item.id_produk === id_produk ? { ...item, jumlah: item.jumlah + delta } : item
        ).filter((item) => item.jumlah > 0)
    );
  };

  const totalHarga = keranjang.reduce((total, item) => total + (item.harga * item.jumlah), 0);

  const handleCheckout = async () => {
    if (keranjang.length === 0) return alert("Keranjang kosong!");
    setLoading(true);
    const payload = {
      id_pengguna: 1,
      metode_pembayaran: "Tunai",
      items: keranjang.map((item) => ({
        id_produk: item.id_produk,
        jumlah: item.jumlah,
        harga: item.harga,
      })),
    };
    try {
      await api.post("/transaksi", payload);
      setKeranjang([]);
      fetchProduk();
      setShowSuccessModal(true);
    } catch (error) {
      alert("Gagal Transaksi");
    } finally {
      setLoading(false);
    }
  };

  const formatRp = (angka) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);

  return (
    <div className="app-container">
      {/* HEADER */}
      <header className="header">
        <div className="logo-area" onClick={() => setHalamanAktif("kasir")} style={{ cursor: "pointer" }}>
          <img src={logoEsteh} alt="Logo" className="logo-img" />
          <span>ES.TEHMANIH</span>
        </div>
        <nav className="nav-links">
          <span 
            onClick={() => setHalamanAktif("admin")} 
            style={{ fontWeight: halamanAktif === "admin" ? "bold" : "normal" }}
          >
            Kelola Produk
          </span>
          {/* UPDATED: Menambahkan onClick untuk pindah ke halaman riwayat */}
          <span 
            onClick={() => setHalamanAktif("riwayat")}
            style={{ fontWeight: halamanAktif === "riwayat" ? "bold" : "normal" }}
          >
            Riwayat Pesanan
          </span>
        </nav>
      </header>

      {/* KONTEN UTAMA */}
      {halamanAktif === "admin" ? (
        <KelolaProduk />
      ) : halamanAktif === "riwayat" ? (  
        // UPDATED: Menampilkan komponen Riwayat Pesanan
        <RiwayatPesanan />
      ) : (
        // TAMPILAN KASIR (DEFAULT)
        <div className="main-container">
          <div className="left-section">
            <div className="category-bar">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  className={`cat-btn ${kategoriAktif === cat.id ? "active" : ""}`}
                  onClick={() => setKategoriAktif(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="product-grid">
              {filteredProduk.map((item) => (
                <div key={item.id_produk} className="product-card" onClick={() => tambahKeKeranjang(item)}>
                  <img
                    src={item.foto || PLACEHOLDER_IMG}
                    alt={item.nama_produk}
                    className="product-img"
                    onError={(e) => { e.target.src = PLACEHOLDER_IMG; }}
                  />
                  <div className="product-info">
                    <div className="product-name">{item.nama_produk}</div>
                    <div className="product-price">{formatRp(item.harga)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="right-section">
            <div className="cart-card">
              <div className="cart-title">DETAIL PESANAN</div>
              <div className="cart-header">
                <span style={{ flex: 2 }}>Nama</span>
                <span style={{ flex: 1.5, textAlign: "center" }}>Jumlah</span>
                <span style={{ flex: 1, textAlign: "right" }}>Harga</span>
              </div>
              <div className="cart-items-container">
                {keranjang.length === 0 ? (
                  <div className="empty-cart">Belum ada pesanan</div>
                ) : (
                  keranjang.map((item, index) => (
                    <div key={index} className="cart-item">
                      <div style={{ flex: 2, fontWeight: "500" }}>{item.nama_produk}</div>
                      <div style={{ flex: 1.5 }} className="qty-control">
                        <button className="btn-qty" onClick={() => ubahJumlah(item.id_produk, -1)}>-</button>
                        <span>{item.jumlah}</span>
                        <button className="btn-qty plus" onClick={() => ubahJumlah(item.id_produk, 1)}>+</button>
                      </div>
                      <div style={{ flex: 1, textAlign: "right" }}>{formatRp(item.harga * item.jumlah)}</div>
                    </div>
                  ))
                )}
              </div>
              <div className="cart-footer">
                <span>Total Harga :</span>
                <span style={{ fontSize: '18px' }}>{formatRp(totalHarga)}</span>
              </div>
            </div>
            <button className="btn-checkout" onClick={handleCheckout} disabled={loading}>
              {loading ? "Memproses..." : "Buat Pesanan"}
            </button>
          </div>
        </div>
      )}

      {/* Modal Components */}
      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="success-modal-content">
            <div className="success-header">Transaksi Berhasil</div>
            <div className="success-body">
              <div className="check-icon-circle"><span className="check-mark">✓</span></div>
              <p className="success-text">Pesanan telah berhasil diproses<br/>dan disimpan ke Riwayat Pesanan</p>
              <button className="btn-new-order" onClick={() => setShowSuccessModal(false)}>Pesanan Baru</button>
            </div>
          </div>
        </div>
      )}

      {showStockModal && (
        <div className="modal-overlay">
          <div className="stock-modal-content">
            <div className="stock-header">Stok Habis</div>
            <div className="stock-body">
              <div className="warning-icon">⚠️</div>
              <p className="stock-text">Silakan Pilih Produk lain</p>
              <button className="btn-back" onClick={() => setShowStockModal(false)}>Kembali</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;