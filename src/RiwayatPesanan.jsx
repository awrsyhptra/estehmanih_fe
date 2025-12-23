import { useState, useEffect } from "react";
import api from "./api";

export default function RiwayatPesanan() {
  const [transaksi, setTransaksi] = useState([]);
  const [filteredTransaksi, setFilteredTransaksi] = useState([]);
  const [loading, setLoading] = useState(true);

  // State untuk filter tanggal
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Total Pendapatan Harian (Default hari ini)
  const [pendapatanHariIni, setPendapatanHariIni] = useState(0);

  useEffect(() => {
    fetchRiwayat();
  }, []);

  const fetchRiwayat = async () => {
    try {
      // Panggil API backend (Pastikan endpoint GET /riwayat sudah ada di backend)
      const res = await api.get("/riwayat");
      const data = res.data;

      // 1. Urutkan dari yang terbaru
      // Pastikan backend mengirim field 'createdAt'
      const dataSorted = data.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      setTransaksi(dataSorted);
      setFilteredTransaksi(dataSorted); // Tampilkan semua di awal

      // 2. Hitung Pendapatan Harian (Hari Ini)
      hitungPendapatanHarian(dataSorted);
    } catch (error) {
      console.error("Gagal ambil data riwayat:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fungsi Hitung Pendapatan Hari Ini
  const hitungPendapatanHarian = (data) => {
    // Ambil tanggal hari ini dalam format YYYY-MM-DD (lokal)
    const today = new Date().toLocaleDateString("en-CA");

    const totalToday = data
      .filter((item) => {
        if (!item.createdAt) return false;
        // Ambil tanggal transaksi (Y-M-D)
        const itemDate = new Date(item.createdAt).toLocaleDateString("en-CA");
        return itemDate === today;
      })
      .reduce((acc, curr) => acc + parseFloat(curr.total_harga || 0), 0);

    setPendapatanHariIni(totalToday);
  };

  // Fungsi Filter Periode
  const handleFilter = () => {
    // Jika tanggal kosong, kembalikan semua data
    if (!startDate && !endDate) {
      setFilteredTransaksi(transaksi);
      return;
    }

    const filtered = transaksi.filter((item) => {
      if (!item.createdAt) return false;
      const itemDate = new Date(item.createdAt).toLocaleDateString("en-CA"); // Ambil YYYY-MM-DD

      // Logika Filter (Default rentang luas jika salah satu kosong)
      const start = startDate ? startDate : "0000-01-01";
      const end = endDate ? endDate : "9999-12-31";

      return itemDate >= start && itemDate <= end;
    });

    setFilteredTransaksi(filtered);
  };

  const formatRp = (angka) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const options = {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return new Date(dateString).toLocaleDateString("id-ID", options);
  };

  // Mendapatkan tanggal hari ini dalam format teks (Senin, 1 Desember 2023) untuk judul
  const getTodayDisplay = () => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return new Date().toLocaleDateString("id-ID", options);
  };

  return (
    <div className="riwayat-container">
      {/* 1. RINGKASAN PENDAPATAN */}
      <div className="summary-card">
        <div className="summary-text">
          <h3>Ringkasan Pendapatan Harian</h3>
          <p>{getTodayDisplay()}</p>
        </div>
        <div className="summary-total">{formatRp(pendapatanHariIni)}</div>
      </div>

      {/* 2. FILTER PERIODE */}
      <div className="filter-card">
        <h3>Filter Periode</h3>
        <div className="filter-inputs">
          <div className="date-group">
            <label>Dari Tanggal</label>
            <input
              type="date"
              className="date-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="date-group">
            <label>Sampai Tanggal</label>
            <input
              type="date"
              className="date-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <button className="btn-apply-filter" onClick={handleFilter}>
            Terapkan Filter
          </button>
        </div>
      </div>

      {/* 3. DAFTAR TRANSAKSI (TABEL) */}
      <div className="table-card">
        <h3>Daftar Transaksi</h3>
        <div className="table-wrapper">
          <table className="transaction-table">
            <thead>
              <tr>
                <th style={{ width: "50px" }}>No.</th>
                <th>Tanggal</th>
                <th>ID Transaksi</th>
                <th>Total Harga</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    style={{ textAlign: "center", padding: "20px" }}
                  >
                    Memuat data...
                  </td>
                </tr>
              ) : filteredTransaksi.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    style={{ textAlign: "center", padding: "20px" }}
                  >
                    Tidak ada data transaksi.
                  </td>
                </tr>
              ) : (
                filteredTransaksi.map((item, index) => (
                  <tr key={item.id_transaksi}>
                    <td>{index + 1}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>#{item.id_transaksi}</td>
                    <td style={{ fontWeight: "bold", color: "#385a42" }}>
                      {formatRp(item.total_harga)}
                    </td>
                    <td>
                      <span className="status-success">Berhasil</span>
                    </td>
                  </tr>
                ))
              )}

              {/* Spacer baris kosong agar tabel terlihat penuh (Opsional) */}
              {!loading &&
                filteredTransaksi.length > 0 &&
                filteredTransaksi.length < 5 &&
                [...Array(5 - filteredTransaksi.length)].map((_, i) => (
                  <tr key={`empty-${i}`} className="empty-row">
                    <td colSpan="5">&nbsp;</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TOMBOL CETAK (Floating Bottom Right) */}
      <div className="print-btn-container">
        <button className="btn-print" onClick={() => window.print()}>
          Cetak Laporan (PDF)
        </button>
      </div>
    </div>
  );
}
