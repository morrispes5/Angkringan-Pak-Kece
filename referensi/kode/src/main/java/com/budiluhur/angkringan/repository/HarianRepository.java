package com.budiluhur.angkringan.repository;

import com.budiluhur.angkringan.dto.RincianPengeluaran;
import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Akses tabel transaksi harian: pembelian (bawa), penjualan (laku + uang masuk),
 * retur (sisa dibalikin), dan pengeluaran. Satu cabang hanya punya satu catatan per tanggal.
 */
@Repository
public class HarianRepository {

    private final JdbcTemplate jdbc;

    public HarianRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ------------------------------------------------------------------ Baca satu hari

    public Optional<Header> header(String cabang, LocalDate tanggal) {
        return jdbc.query("""
                SELECT no_nota, username, uang_qris, uang_tunai FROM penjualan
                WHERE kode_cabang = ? AND tanggal = ?
                """, (rs, i) -> new Header(rs.getString("no_nota"), rs.getString("username"),
                rs.getBigDecimal("uang_qris"), rs.getBigDecimal("uang_tunai")), cabang, Date.valueOf(tanggal))
                .stream().findFirst();
    }

    /** kode_menu -> qty & harga beli yang dibawa hari itu. */
    public Map<String, Baris> bawa(String cabang, LocalDate tanggal) {
        Map<String, Baris> hasil = new HashMap<>();
        jdbc.query("""
                SELECT d.kode_menu, d.qty, d.harga_beli FROM detail_pembelian d
                JOIN pembelian p ON p.no_pembelian = d.no_pembelian
                WHERE p.kode_cabang = ? AND p.tanggal = ?
                """, rs -> {
            hasil.put(rs.getString("kode_menu"), new Baris(rs.getInt("qty"), null, rs.getBigDecimal("harga_beli")));
        }, cabang, Date.valueOf(tanggal));
        return hasil;
    }

    /** kode_menu -> qty laku, harga jual & harga beli (snapshot) hari itu. */
    public Map<String, Baris> laku(String cabang, LocalDate tanggal) {
        Map<String, Baris> hasil = new HashMap<>();
        jdbc.query("""
                SELECT d.kode_menu, d.qty, d.harga_jual, d.harga_beli FROM detail_penjualan d
                JOIN penjualan p ON p.no_nota = d.no_nota
                WHERE p.kode_cabang = ? AND p.tanggal = ?
                """, rs -> {
            hasil.put(rs.getString("kode_menu"),
                    new Baris(rs.getInt("qty"), rs.getBigDecimal("harga_jual"), rs.getBigDecimal("harga_beli")));
        }, cabang, Date.valueOf(tanggal));
        return hasil;
    }

    public List<Keluar> pengeluaran(String cabang, LocalDate tanggal) {
        return jdbc.query("""
                SELECT kategori, keterangan, nominal FROM pengeluaran
                WHERE kode_cabang = ? AND tanggal = ? ORDER BY no_pengeluaran
                """, (rs, i) -> new Keluar(rs.getString("kategori"), rs.getString("keterangan"),
                rs.getBigDecimal("nominal")), cabang, Date.valueOf(tanggal));
    }

    // ------------------------------------------------------------------ Tulis satu hari

    /** Menghapus catatan satu hari (detail ikut terhapus lewat ON DELETE CASCADE). */
    public int hapusHari(String cabang, LocalDate tanggal) {
        Date tgl = Date.valueOf(tanggal);
        int n = 0;
        for (String tabel : new String[]{"pembelian", "penjualan", "retur", "pengeluaran"}) {
            n += jdbc.update("DELETE FROM " + tabel + " WHERE kode_cabang = ? AND tanggal = ?", cabang, tgl);
        }
        return n;
    }

    public void insertPembelian(String no, String cabang, String username, LocalDate tanggal) {
        jdbc.update("INSERT INTO pembelian (no_pembelian, kode_cabang, username, tanggal) VALUES (?, ?, ?, ?)",
                no, cabang, username, Date.valueOf(tanggal));
    }

    public void insertDetailPembelian(String no, String kodeMenu, int qty, BigDecimal hargaBeli) {
        jdbc.update("""
                INSERT INTO detail_pembelian (no_pembelian, kode_menu, qty, harga_beli, subtotal)
                VALUES (?, ?, ?, ?, ?)
                """, no, kodeMenu, qty, hargaBeli, hargaBeli.multiply(BigDecimal.valueOf(qty)));
    }

    public void insertPenjualan(String no, String cabang, String username, LocalDate tanggal,
                                BigDecimal total, BigDecimal qris, BigDecimal tunai) {
        jdbc.update("""
                INSERT INTO penjualan (no_nota, kode_cabang, username, tanggal, total, uang_qris, uang_tunai)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, no, cabang, username, Date.valueOf(tanggal), total, qris, tunai);
    }

    public void insertDetailPenjualan(String no, String kodeMenu, int qty, BigDecimal hargaJual, BigDecimal hargaBeli) {
        jdbc.update("""
                INSERT INTO detail_penjualan (no_nota, kode_menu, qty, harga_jual, harga_beli, subtotal)
                VALUES (?, ?, ?, ?, ?, ?)
                """, no, kodeMenu, qty, hargaJual, hargaBeli, hargaJual.multiply(BigDecimal.valueOf(qty)));
    }

    public void insertRetur(String no, String cabang, String username, LocalDate tanggal) {
        jdbc.update("INSERT INTO retur (no_retur, kode_cabang, username, tanggal) VALUES (?, ?, ?, ?)",
                no, cabang, username, Date.valueOf(tanggal));
    }

    public void insertDetailRetur(String no, String kodeMenu, int qty, BigDecimal hargaBeli) {
        jdbc.update("""
                INSERT INTO detail_retur (no_retur, kode_menu, qty, harga_beli, subtotal)
                VALUES (?, ?, ?, ?, ?)
                """, no, kodeMenu, qty, hargaBeli, hargaBeli.multiply(BigDecimal.valueOf(qty)));
    }

    public void insertPengeluaran(String no, String cabang, String username, LocalDate tanggal,
                                  String kategori, String keterangan, BigDecimal nominal) {
        jdbc.update("""
                INSERT INTO pengeluaran (no_pengeluaran, kode_cabang, username, tanggal, kategori, keterangan, nominal)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, no, cabang, username, Date.valueOf(tanggal), kategori, keterangan, nominal);
    }

    // ------------------------------------------------------------------ Rekap rentang tanggal

    /** Angka per tanggal dalam rentang (hanya tanggal yang sudah dicatat). */
    public Map<LocalDate, Harian> perTanggal(String cabang, LocalDate dari, LocalDate sampai) {
        Map<LocalDate, Harian> hasil = new HashMap<>();
        Object[] args = {cabang, Date.valueOf(dari), Date.valueOf(sampai)};

        jdbc.query("""
                SELECT p.tanggal, p.uang_qris, p.uang_tunai,
                       COALESCE(SUM(d.qty), 0) AS laku,
                       COALESCE(SUM(d.qty * d.harga_jual), 0) AS omzet,
                       COALESCE(SUM(d.qty * d.harga_beli), 0) AS setor
                FROM penjualan p
                LEFT JOIN detail_penjualan d ON d.no_nota = p.no_nota
                WHERE p.kode_cabang = ? AND p.tanggal BETWEEN ? AND ?
                GROUP BY p.no_nota, p.tanggal, p.uang_qris, p.uang_tunai
                """, rs -> {
            Harian h = hasil.computeIfAbsent(rs.getDate("tanggal").toLocalDate(), t -> new Harian());
            h.laku = rs.getInt("laku");
            h.omzet = rs.getBigDecimal("omzet");
            h.setor = rs.getBigDecimal("setor");
            h.qris = rs.getBigDecimal("uang_qris");
            h.tunai = rs.getBigDecimal("uang_tunai");
        }, args);

        jdbc.query("""
                SELECT p.tanggal, SUM(d.qty) AS qty FROM pembelian p
                JOIN detail_pembelian d ON d.no_pembelian = p.no_pembelian
                WHERE p.kode_cabang = ? AND p.tanggal BETWEEN ? AND ?
                GROUP BY p.tanggal
                """, rs -> {
            hasil.computeIfAbsent(rs.getDate("tanggal").toLocalDate(), t -> new Harian()).bawa = rs.getInt("qty");
        }, args);

        jdbc.query("""
                SELECT r.tanggal, SUM(d.qty) AS qty FROM retur r
                JOIN detail_retur d ON d.no_retur = r.no_retur
                WHERE r.kode_cabang = ? AND r.tanggal BETWEEN ? AND ?
                GROUP BY r.tanggal
                """, rs -> {
            hasil.computeIfAbsent(rs.getDate("tanggal").toLocalDate(), t -> new Harian()).sisa = rs.getInt("qty");
        }, args);

        jdbc.query("""
                SELECT tanggal, SUM(nominal) AS total,
                       SUM(CASE WHEN kategori = 'LAINNYA' THEN nominal ELSE 0 END) AS lain
                FROM pengeluaran
                WHERE kode_cabang = ? AND tanggal BETWEEN ? AND ?
                GROUP BY tanggal
                """, rs -> {
            Harian h = hasil.computeIfAbsent(rs.getDate("tanggal").toLocalDate(), t -> new Harian());
            h.pengeluaran = rs.getBigDecimal("total");
            h.lain = rs.getBigDecimal("lain");
        }, args);
        return hasil;
    }

    /** Total per menu dalam rentang tanggal (seperti tabel per menu di Excel). */
    public Map<String, PerMenu> perMenu(String cabang, LocalDate dari, LocalDate sampai) {
        Map<String, PerMenu> hasil = new HashMap<>();
        Object[] args = {cabang, Date.valueOf(dari), Date.valueOf(sampai)};
        jdbc.query("""
                SELECT d.kode_menu, SUM(d.qty) AS qty FROM detail_pembelian d
                JOIN pembelian p ON p.no_pembelian = d.no_pembelian
                WHERE p.kode_cabang = ? AND p.tanggal BETWEEN ? AND ?
                GROUP BY d.kode_menu
                """, rs -> {
            hasil.computeIfAbsent(rs.getString("kode_menu"), k -> new PerMenu()).bawa = rs.getInt("qty");
        }, args);
        jdbc.query("""
                SELECT d.kode_menu, SUM(d.qty) AS qty, SUM(d.qty * d.harga_jual) AS omzet,
                       SUM(d.qty * d.harga_beli) AS setor
                FROM detail_penjualan d
                JOIN penjualan p ON p.no_nota = d.no_nota
                WHERE p.kode_cabang = ? AND p.tanggal BETWEEN ? AND ?
                GROUP BY d.kode_menu
                """, rs -> {
            PerMenu m = hasil.computeIfAbsent(rs.getString("kode_menu"), k -> new PerMenu());
            m.laku = rs.getInt("qty");
            m.omzet = rs.getBigDecimal("omzet");
            m.setor = rs.getBigDecimal("setor");
        }, args);
        jdbc.query("""
                SELECT d.kode_menu, SUM(d.qty) AS qty FROM detail_retur d
                JOIN retur r ON r.no_retur = d.no_retur
                WHERE r.kode_cabang = ? AND r.tanggal BETWEEN ? AND ?
                GROUP BY d.kode_menu
                """, rs -> {
            hasil.computeIfAbsent(rs.getString("kode_menu"), k -> new PerMenu()).sisa = rs.getInt("qty");
        }, args);
        return hasil;
    }

    /** tanggal -> (kode_menu -> qty laku), untuk tabel analisis harian per menu. */
    public Map<LocalDate, Map<String, Integer>> lakuPerTanggalPerMenu(String cabang, LocalDate dari, LocalDate sampai) {
        Map<LocalDate, Map<String, Integer>> hasil = new HashMap<>();
        jdbc.query("""
                SELECT p.tanggal, d.kode_menu, SUM(d.qty) AS qty FROM detail_penjualan d
                JOIN penjualan p ON p.no_nota = d.no_nota
                WHERE p.kode_cabang = ? AND p.tanggal BETWEEN ? AND ?
                GROUP BY p.tanggal, d.kode_menu
                """, rs -> {
            hasil.computeIfAbsent(rs.getDate("tanggal").toLocalDate(), t -> new HashMap<>())
                    .put(rs.getString("kode_menu"), rs.getInt("qty"));
        }, cabang, Date.valueOf(dari), Date.valueOf(sampai));
        return hasil;
    }

    /** Setiap baris pengeluaran (upah dan lain-lain) dalam rentang tanggal, urut tanggal. */
    public List<RincianPengeluaran> rincianPengeluaran(String cabang, LocalDate dari, LocalDate sampai) {
        return jdbc.query("""
                SELECT no_pengeluaran, tanggal, kategori, keterangan, nominal FROM pengeluaran
                WHERE kode_cabang = ? AND tanggal BETWEEN ? AND ?
                ORDER BY tanggal, no_pengeluaran
                """, (rs, i) -> new RincianPengeluaran(rs.getString("no_pengeluaran"),
                rs.getDate("tanggal").toLocalDate(), rs.getString("kategori"), rs.getString("keterangan"),
                rs.getBigDecimal("nominal")), cabang, Date.valueOf(dari), Date.valueOf(sampai));
    }

    /**
     * Satu baris per tanggal per menu yang dibawa: bawa, laku, dan harga yang tercatat hari itu.
     * Sisa = bawa - laku (sama dengan detail_retur).
     */
    public List<BarangHarian> barangHarian(String cabang, LocalDate dari, LocalDate sampai) {
        return jdbc.query("""
                SELECT pb.tanggal, db.kode_menu, m.nama_menu, db.qty AS bawa, COALESCE(dp.qty, 0) AS laku,
                       COALESCE(dp.harga_jual, m.harga_jual) AS harga_jual,
                       COALESCE(dp.harga_beli, db.harga_beli) AS harga_beli
                FROM pembelian pb
                JOIN detail_pembelian db ON db.no_pembelian = pb.no_pembelian
                JOIN menu m ON m.kode_menu = db.kode_menu
                LEFT JOIN penjualan pj ON pj.kode_cabang = pb.kode_cabang AND pj.tanggal = pb.tanggal
                LEFT JOIN detail_penjualan dp ON dp.no_nota = pj.no_nota AND dp.kode_menu = db.kode_menu
                WHERE pb.kode_cabang = ? AND pb.tanggal BETWEEN ? AND ?
                ORDER BY pb.tanggal, db.kode_menu
                """, (rs, i) -> new BarangHarian(rs.getDate("tanggal").toLocalDate(), rs.getString("kode_menu"),
                rs.getString("nama_menu"), rs.getInt("bawa"), rs.getInt("laku"), rs.getBigDecimal("harga_jual"),
                rs.getBigDecimal("harga_beli")), cabang, Date.valueOf(dari), Date.valueOf(sampai));
    }

    /** Tahun-tahun yang punya catatan jualan. */
    public List<Integer> tahunTercatat(String cabang) {
        return jdbc.queryForList("""
                SELECT DISTINCT YEAR(tanggal) FROM penjualan WHERE kode_cabang = ? ORDER BY 1 DESC
                """, Integer.class, cabang);
    }

    public Optional<LocalDate> tanggalPertama(String cabang) {
        Date d = jdbc.queryForObject("SELECT MIN(tanggal) FROM penjualan WHERE kode_cabang = ?", Date.class, cabang);
        return Optional.ofNullable(d).map(Date::toLocalDate);
    }

    public Optional<LocalDate> tanggalTerakhir(String cabang) {
        Date d = jdbc.queryForObject("SELECT MAX(tanggal) FROM penjualan WHERE kode_cabang = ?", Date.class, cabang);
        return Optional.ofNullable(d).map(Date::toLocalDate);
    }

    // ------------------------------------------------------------------ Tipe bantu

    public record Header(String noNota, String username, BigDecimal uangQris, BigDecimal uangTunai) {
    }

    public record Baris(int qty, BigDecimal hargaJual, BigDecimal hargaBeli) {
    }

    public record Keluar(String kategori, String keterangan, BigDecimal nominal) {
    }

    public record BarangHarian(LocalDate tanggal, String kodeMenu, String namaMenu, int bawa, int laku,
                               BigDecimal hargaJual, BigDecimal hargaBeli) {
    }

    public static final class Harian {
        public int bawa;
        public int laku;
        public int sisa;
        public BigDecimal omzet = BigDecimal.ZERO;
        public BigDecimal setor = BigDecimal.ZERO;
        public BigDecimal qris = BigDecimal.ZERO;
        public BigDecimal tunai = BigDecimal.ZERO;
        public BigDecimal pengeluaran = BigDecimal.ZERO;
        public BigDecimal lain = BigDecimal.ZERO;
    }

    public static final class PerMenu {
        public int bawa;
        public int laku;
        public int sisa;
        public BigDecimal omzet = BigDecimal.ZERO;
        public BigDecimal setor = BigDecimal.ZERO;
    }
}
