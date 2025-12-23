import { useState, useEffect } from "react";
import api from "./api";
import "./App.css";
import logoEsteh from "./assets/logoesteh.png";

const PLACEHOLDER_IMG = "https://cdn-icons-png.flaticon.com/512/931/931949.png";

export default function KelolaProduk() {
  const [produk, setProduk] = useState([]);

  // State Modals
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [form, setForm] = useState({
    nama_produk: "",
    harga: "",
    stok: "",
    foto: "",
    kategori: "esteh",
  });

  const [kategoriAktif, setKategoriAktif] = useState("semua");
  const [loading, setLoading] = useState(false);
  const [notif, setNotif] = useState({ show: false, message: "" });

  // Helper untuk memunculkan notifikasi selama 3 detik
  const showNotification = (msg) => {
    setNotif({ show: true, message: msg });
    setTimeout(() => {
      setNotif({ show: false, message: "" });
    }, 3000);
  };

  // Filter Categories (Untuk Tab)
  const categoriesFilter = [
    { id: "semua", label: "SEMUA" },
    { id: "esteh", label: "ES TEH" },
    { id: "teh", label: "TEH" },
    { id: "squash", label: "SQUASH" },
    { id: "latte", label: "LATTE" },
  ];

  // Form Categories (Untuk Dropdown di Modal, tanpa 'semua')
  const categoriesForm = categoriesFilter.filter((cat) => cat.id !== "semua");

  useEffect(() => {
    fetchProduk();
  }, []);

  const fetchProduk = async () => {
    try {
      const res = await api.get("/produk");
      setProduk(res.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const filteredProduk =
    kategoriAktif === "semua"
      ? produk
      : produk.filter((item) => item.kategori === kategoriAktif);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openDeleteModal = (id) => {
    setDeleteId(id);
    setShowDeleteModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Skenario 1: Jika user memilih/mengupload gambar baru
      if (form.imageFile) {
        const formData = new FormData();
        formData.append("nama_produk", form.nama_produk);
        formData.append("harga", form.harga);
        formData.append("stok", form.stok);
        formData.append("kategori", form.kategori);

        // Pastikan backend (route) menggunakan upload.single('foto')
        formData.append("foto", form.imageFile);

        if (isEditing) {
          // Edit dengan file baru (HAPUS headers manual disini)
          await api.patch(`/produk/${editId}`, formData);
          showNotification("Produk berhasil diperbarui");
        } else {
          // Tambah dengan file baru (HAPUS headers manual disini)
          await api.post("/produk", formData);
          showNotification("Produk berhasil ditambahkan");
        }
      }
      // Skenario 2: Jika user TIDAK mengganti gambar (hanya edit teks)
      else {
        const dataToSend = {
          nama_produk: form.nama_produk,
          harga: form.harga,
          stok: form.stok,
          kategori: form.kategori,
          foto: form.foto || "", // Kirim nama foto lama agar tidak hilang
        };

        if (isEditing) {
          await api.patch(`/produk/${editId}`, dataToSend);
          showNotification("Produk berhasil diperbarui");
        } else {
          await api.post("/produk", dataToSend);
          showNotification("Produk berhasil ditambahkan");
        }
      }

      setShowModal(false);
      fetchProduk();
    } catch (error) {
      console.error("Error submit:", error);
      alert("Gagal menyimpan produk. Cek koneksi atau backend.");
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/produk/${deleteId}`);
      setShowDeleteModal(false);
      fetchProduk();
      // Tampilkan notifikasi HAPUS sukses
      showNotification("Produk berhasil dihapus");
    } catch (error) {
      console.error(error);
      alert("Gagal menghapus produk");
    }
  };

  const formatRp = (angka) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);

  // State khusus untuk preview gambar
  const [imagePreview, setImagePreview] = useState(null);

  // Handler khusus untuk Input Gambar (File)
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // 1. Simpan object file ke form (untuk dikirim ke backend nanti)
      setForm({ ...form, imageFile: file });

      // 2. Buat URL sementara untuk preview di layar
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Update fungsi openAddModal untuk reset preview
  const openAddModal = () => {
    const defaultKat = kategoriAktif === "semua" ? "esteh" : kategoriAktif;
    setForm({
      nama_produk: "",
      harga: "",
      stok: "",
      foto: "",
      kategori: defaultKat,
      imageFile: null, // Reset file gambar
    });
    setImagePreview(null); // Reset preview
    setIsEditing(false);
    setShowModal(true);
  };

  // Update fungsi openEditModal untuk set preview dari data lama
  const openEditModal = (item) => {
    setForm({ ...item }); // Load data lama
    // Jika ada foto lama, set sebagai preview. Jika tidak, null.
    // Asumsi: foto berisi nama file, misal "teh.jpg"
    setImagePreview(item.foto ? item.foto : null);
    setEditId(item.id_produk);
    setIsEditing(true);
    setShowModal(true);
  };

  return (
    <div className="app-container">
      {/* --- NOTIFIKASI POPUP --- */}
      {notif.show && (
        <div className="notification-bar">
          <div className="notification-icon">✔</div>
          <span>{notif.message}</span>
        </div>
      )}
      {/* MAIN CONTAINER - 2 KOLOM */}
      <div className="main-container">
        {/* BAGIAN KIRI: DAFTAR PRODUK */}
        <div className="left-section">
          {/* Filter Kategori */}
          <div className="category-bar">
            {categoriesFilter.map((cat) => (
              <button
                key={cat.id}
                className={`cat-btn ${
                  kategoriAktif === cat.id ? "active" : ""
                }`}
                onClick={() => setKategoriAktif(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Grid Produk */}
          <div className="product-grid">
            {/* 1. KARTU TAMBAH PRODUK (Selalu di urutan pertama) */}
            <div
              className="product-card add-card"
              onClick={openAddModal}
              title="Tambah Produk Baru"
            >
              <div className="plus-circle">
                <span>+</span>
              </div>
            </div>

            {/* 2. LIST PRODUK DARI DATABASE */}
            {filteredProduk.map((item) => (
              <div key={item.id_produk} className="product-card">
                {/* Tombol Aksi (Edit & Hapus) */}
                <div className="card-actions">
                  <button
                    className="action-btn btn-edit"
                    onClick={() => openEditModal(item)}
                  >
                    ✏️
                  </button>
                  <button
                    className="action-btn btn-delete"
                    onClick={() => openDeleteModal(item.id_produk)}
                  >
                    ✕
                  </button>
                </div>

                {/* Gambar & Info Produk */}
                <img
                  src={item.foto || PLACEHOLDER_IMG}
                  alt={item.nama_produk}
                  className="product-img"
                  onError={(e) => {
                    e.target.src = PLACEHOLDER_IMG;
                  }}
                />
                <div className="product-info">
                  <div className="product-name">{item.nama_produk}</div>
                  <div className="product-price">{formatRp(item.harga)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. MODAL FORM INPUT (TAMBAH / EDIT) */}
      {/* 4. MODAL FORM INPUT (TAMBAH / EDIT) */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            {/* Header Hijau */}
            <div className="modal-header">
              {isEditing ? "Edit Produk" : "Tambah Produk Baru"}
            </div>

            <div className="modal-body">
              <form onSubmit={handleSubmit} className="admin-form">
                {/* INPUT NAMA */}
                <div className="form-group">
                  <label>Nama Produk :</label>
                  <input
                    name="nama_produk"
                    value={form.nama_produk}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="Masukkan nama Produk...."
                    required
                  />
                </div>

                {/* DROPDOWN KATEGORI */}
                <div className="form-group">
                  <label>Kategori Produk :</label>
                  <select
                    name="kategori"
                    value={form.kategori}
                    onChange={handleChange}
                    className="form-input form-select" // pastikan ada class form-select di CSS
                  >
                    {categoriesForm.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* HARGA & STOK (SEBARIS) */}
                <div className="form-row">
                  <div className="form-group">
                    <label>Harga (0) :</label>
                    <input
                      type="number"
                      name="harga"
                      value={form.harga}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    {/* Placeholder div untuk menjaga layout sebaris, jika stok ingin disembunyikan/dihapus */}
                    {/* Jika stok ingin ditampilkan, uncomment input dibawah ini */}
                    <label>Stok :</label>
                    <input
                      type="number"
                      name="stok"
                      value={form.stok}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="0"
                      required
                    />
                  </div>
                </div>

                {/* INPUT GAMBAR (UPLOAD) */}
                <div className="form-group">
                  <label>Gambar Produk :</label>

                  {/* Input File Tersembunyi */}
                  <input
                    type="file"
                    id="fileInput"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: "none" }}
                  />

                  {/* Area Kotak Abu-abu (Klik untuk upload) */}
                  <div
                    className="upload-placeholder"
                    onClick={() => document.getElementById("fileInput").click()}
                    style={{ cursor: "pointer" }}
                  >
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="upload-preview-img"
                        // Fallback jika load gagal (misal file lokal belum ke-load sempurna atau link rusak)
                        onError={(e) => {
                          e.target.style.display = "none";
                          e.target.parentElement.innerHTML = "Gagal Load";
                        }}
                      />
                    ) : (
                      // Ikon Placeholder (Gambar Gunung/Plus)
                      <div style={{ textAlign: "center", color: "#aaa" }}>
                        <svg
                          width="50"
                          height="50"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="2"
                            ry="2"
                          ></rect>
                          <circle cx="8.5" cy="8.5" r="1.5"></circle>
                          <polyline points="21 15 16 10 5 21"></polyline>
                          <line x1="12" y1="10" x2="12" y2="16"></line>
                          <line x1="9" y1="13" x2="15" y2="13"></line>
                        </svg>
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#888",
                      fontStyle: "italic",
                      marginTop: "5px",
                    }}
                  >
                    Format .jpg , Max 10MB
                  </div>
                </div>

                {/* TOMBOL AKSI */}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-cancel-modal"
                    onClick={() => setShowModal(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-save-modal"
                    disabled={loading}
                  >
                    Simpan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="delete-modal-content">
            <div className="delete-modal-header">Hapus Produk?</div>
            <div className="delete-modal-body">
              <div className="warning-icon">⚠️</div>
              <p className="delete-text">
                Apakah anda yakin ingin menghapus <br />
                Produk Yang dipilih?
                <br />
                Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="delete-modal-actions">
                <button
                  className="btn-cancel-delete"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Batal
                </button>
                <button className="btn-confirm-delete" onClick={confirmDelete}>
                  Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
