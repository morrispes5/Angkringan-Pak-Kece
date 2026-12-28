DROP TABLE IF EXISTS pengeluaran;
DROP TABLE IF EXISTS detail_retur;
DROP TABLE IF EXISTS retur;
DROP TABLE IF EXISTS detail_penjualan;
DROP TABLE IF EXISTS penjualan;
DROP TABLE IF EXISTS detail_pembelian;
DROP TABLE IF EXISTS pembelian;
DROP TABLE IF EXISTS menu;
DROP TABLE IF EXISTS kategori_menu;
DROP TABLE IF EXISTS admin;
DROP TABLE IF EXISTS pengaturan;
DROP TABLE IF EXISTS cabang;

CREATE TABLE cabang (
    kode_cabang VARCHAR(5) PRIMARY KEY,
    nama_cabang VARCHAR(100) NOT NULL,
    alamat VARCHAR(255) NOT NULL,
    CONSTRAINT uk_cabang_nama UNIQUE (nama_cabang)
);

CREATE TABLE pengaturan (
    kode_cabang VARCHAR(5) PRIMARY KEY,
    upah_harian DECIMAL(12,2) NOT NULL DEFAULT 50000,
    CONSTRAINT fk_pengaturan_cabang FOREIGN KEY (kode_cabang) REFERENCES cabang(kode_cabang)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_pengaturan_upah CHECK (upah_harian >= 0)
);

CREATE TABLE admin (
    username VARCHAR(50) PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE kategori_menu (
    nama_kategori VARCHAR(50) PRIMARY KEY
);

CREATE TABLE menu (
    kode_menu VARCHAR(20) PRIMARY KEY,
    nama_kategori VARCHAR(50) NOT NULL,
    nama_menu VARCHAR(100) NOT NULL,
    harga_beli DECIMAL(12,2) NOT NULL,
    harga_jual DECIMAL(12,2) NOT NULL,
    gambar VARCHAR(20) NOT NULL DEFAULT 'lainnya',
    CONSTRAINT uk_menu_nama UNIQUE (nama_menu),
    CONSTRAINT fk_menu_kategori FOREIGN KEY (nama_kategori) REFERENCES kategori_menu(nama_kategori)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_menu_harga_beli CHECK (harga_beli >= 0),
    CONSTRAINT chk_menu_harga_jual CHECK (harga_jual >= harga_beli)
);

CREATE TABLE pembelian (
    no_pembelian VARCHAR(20) PRIMARY KEY,
    kode_cabang VARCHAR(5) NOT NULL,
    username VARCHAR(50) NOT NULL,
    tanggal DATE NOT NULL,
    CONSTRAINT uk_pembelian_hari UNIQUE (kode_cabang, tanggal),
    CONSTRAINT fk_pembelian_cabang FOREIGN KEY (kode_cabang) REFERENCES cabang(kode_cabang)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_pembelian_admin FOREIGN KEY (username) REFERENCES admin(username)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE detail_pembelian (
    no_pembelian VARCHAR(20) NOT NULL,
    kode_menu VARCHAR(20) NOT NULL,
    qty INT NOT NULL,
    harga_beli DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (no_pembelian, kode_menu),
    CONSTRAINT fk_dpb_pembelian FOREIGN KEY (no_pembelian) REFERENCES pembelian(no_pembelian)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_dpb_menu FOREIGN KEY (kode_menu) REFERENCES menu(kode_menu)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_dpb_qty CHECK (qty > 0)
);

CREATE TABLE penjualan (
    no_nota VARCHAR(20) PRIMARY KEY,
    kode_cabang VARCHAR(5) NOT NULL,
    username VARCHAR(50) NOT NULL,
    tanggal DATE NOT NULL,
    total DECIMAL(12,2) NOT NULL,
    uang_qris DECIMAL(12,2) NOT NULL DEFAULT 0,
    uang_tunai DECIMAL(12,2) NOT NULL DEFAULT 0,
    CONSTRAINT uk_penjualan_hari UNIQUE (kode_cabang, tanggal),
    CONSTRAINT fk_penjualan_cabang FOREIGN KEY (kode_cabang) REFERENCES cabang(kode_cabang)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penjualan_admin FOREIGN KEY (username) REFERENCES admin(username)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_penjualan_uang CHECK (uang_qris >= 0 AND uang_tunai >= 0)
);

CREATE TABLE detail_penjualan (
    no_nota VARCHAR(20) NOT NULL,
    kode_menu VARCHAR(20) NOT NULL,
    qty INT NOT NULL,
    harga_jual DECIMAL(12,2) NOT NULL,
    harga_beli DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (no_nota, kode_menu),
    CONSTRAINT fk_dp_penjualan FOREIGN KEY (no_nota) REFERENCES penjualan(no_nota)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_dp_menu FOREIGN KEY (kode_menu) REFERENCES menu(kode_menu)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_dp_qty CHECK (qty > 0)
);

CREATE TABLE retur (
    no_retur VARCHAR(20) PRIMARY KEY,
    kode_cabang VARCHAR(5) NOT NULL,
    username VARCHAR(50) NOT NULL,
    tanggal DATE NOT NULL,
    CONSTRAINT uk_retur_hari UNIQUE (kode_cabang, tanggal),
    CONSTRAINT fk_retur_cabang FOREIGN KEY (kode_cabang) REFERENCES cabang(kode_cabang)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_retur_admin FOREIGN KEY (username) REFERENCES admin(username)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE detail_retur (
    no_retur VARCHAR(20) NOT NULL,
    kode_menu VARCHAR(20) NOT NULL,
    qty INT NOT NULL,
    harga_beli DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (no_retur, kode_menu),
    CONSTRAINT fk_dr_retur FOREIGN KEY (no_retur) REFERENCES retur(no_retur)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_dr_menu FOREIGN KEY (kode_menu) REFERENCES menu(kode_menu)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_dr_qty CHECK (qty > 0)
);

CREATE TABLE pengeluaran (
    no_pengeluaran VARCHAR(20) PRIMARY KEY,
    kode_cabang VARCHAR(5) NOT NULL,
    username VARCHAR(50) NOT NULL,
    tanggal DATE NOT NULL,
    kategori VARCHAR(10) NOT NULL,
    keterangan VARCHAR(100) NULL,
    nominal DECIMAL(12,2) NOT NULL,
    CONSTRAINT fk_pengeluaran_cabang FOREIGN KEY (kode_cabang) REFERENCES cabang(kode_cabang)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_pengeluaran_admin FOREIGN KEY (username) REFERENCES admin(username)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_pengeluaran_kategori CHECK (kategori IN ('UPAH', 'LAINNYA')),
    CONSTRAINT chk_pengeluaran_nominal CHECK (nominal > 0)
);
