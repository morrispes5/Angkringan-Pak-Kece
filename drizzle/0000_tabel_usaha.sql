CREATE TABLE "admin" (
	"username" varchar(30) PRIMARY KEY NOT NULL,
	"nama_lengkap" varchar(100) NOT NULL,
	"dibuat_pada" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cabang" (
	"kode_cabang" varchar(5) PRIMARY KEY NOT NULL,
	"nama_cabang" varchar(100) NOT NULL,
	"alamat" varchar(255) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detail_pembelian" (
	"no_pembelian" varchar(20) NOT NULL,
	"kode_menu" varchar(20) NOT NULL,
	"qty" integer NOT NULL,
	"harga_beli" bigint NOT NULL,
	CONSTRAINT "pk_detail_pembelian" PRIMARY KEY("no_pembelian","kode_menu"),
	CONSTRAINT "chk_detail_pembelian" CHECK ("detail_pembelian"."qty" > 0 and "detail_pembelian"."harga_beli" >= 0)
);
--> statement-breakpoint
CREATE TABLE "detail_penjualan" (
	"no_nota" varchar(20) NOT NULL,
	"kode_menu" varchar(20) NOT NULL,
	"qty" integer NOT NULL,
	"harga_jual" bigint NOT NULL,
	"harga_beli" bigint NOT NULL,
	CONSTRAINT "pk_detail_penjualan" PRIMARY KEY("no_nota","kode_menu"),
	CONSTRAINT "chk_detail_penjualan" CHECK ("detail_penjualan"."qty" >= 0 and "detail_penjualan"."harga_jual" >= 0 and "detail_penjualan"."harga_beli" >= 0)
);
--> statement-breakpoint
CREATE TABLE "detail_retur" (
	"no_retur" varchar(20) NOT NULL,
	"kode_menu" varchar(20) NOT NULL,
	"qty" integer NOT NULL,
	"harga_beli" bigint NOT NULL,
	CONSTRAINT "pk_detail_retur" PRIMARY KEY("no_retur","kode_menu"),
	CONSTRAINT "chk_detail_retur" CHECK ("detail_retur"."qty" > 0 and "detail_retur"."harga_beli" >= 0)
);
--> statement-breakpoint
CREATE TABLE "kategori_menu" (
	"nama_kategori" varchar(50) PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "menu" (
	"kode_menu" varchar(20) PRIMARY KEY NOT NULL,
	"nama_kategori" varchar(50) NOT NULL,
	"nama_menu" varchar(100) NOT NULL,
	"harga_beli" bigint NOT NULL,
	"harga_jual" bigint NOT NULL,
	"gambar" varchar(20) DEFAULT 'lainnya' NOT NULL,
	CONSTRAINT "chk_menu_harga_beli" CHECK ("menu"."harga_beli" >= 0),
	CONSTRAINT "chk_menu_harga_jual" CHECK ("menu"."harga_jual" >= "menu"."harga_beli")
);
--> statement-breakpoint
CREATE TABLE "pembelian" (
	"no_pembelian" varchar(20) PRIMARY KEY NOT NULL,
	"kode_cabang" varchar(5) NOT NULL,
	"username" varchar(30) NOT NULL,
	"tanggal" date NOT NULL,
	CONSTRAINT "uk_pembelian_hari" UNIQUE("kode_cabang","tanggal")
);
--> statement-breakpoint
CREATE TABLE "pengaturan" (
	"kode_cabang" varchar(5) PRIMARY KEY NOT NULL,
	"upah_harian" bigint DEFAULT 50000 NOT NULL,
	CONSTRAINT "chk_pengaturan_upah" CHECK ("pengaturan"."upah_harian" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pengeluaran" (
	"no_pengeluaran" varchar(20) PRIMARY KEY NOT NULL,
	"kode_cabang" varchar(5) NOT NULL,
	"username" varchar(30) NOT NULL,
	"tanggal" date NOT NULL,
	"kategori" varchar(10) NOT NULL,
	"keterangan" varchar(100) NOT NULL,
	"nominal" bigint NOT NULL,
	CONSTRAINT "chk_pengeluaran_kategori" CHECK ("pengeluaran"."kategori" in ('UPAH', 'LAINNYA')),
	CONSTRAINT "chk_pengeluaran_nominal" CHECK ("pengeluaran"."nominal" > 0)
);
--> statement-breakpoint
CREATE TABLE "penjualan" (
	"no_nota" varchar(20) PRIMARY KEY NOT NULL,
	"kode_cabang" varchar(5) NOT NULL,
	"username" varchar(30) NOT NULL,
	"tanggal" date NOT NULL,
	"uang_qris" bigint,
	"uang_tunai" bigint,
	"diubah_pada" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "uk_penjualan_hari" UNIQUE("kode_cabang","tanggal"),
	CONSTRAINT "chk_penjualan_uang" CHECK ("penjualan"."uang_qris" >= 0 and "penjualan"."uang_tunai" >= 0)
);
--> statement-breakpoint
CREATE TABLE "retur" (
	"no_retur" varchar(20) PRIMARY KEY NOT NULL,
	"kode_cabang" varchar(5) NOT NULL,
	"username" varchar(30) NOT NULL,
	"tanggal" date NOT NULL,
	CONSTRAINT "uk_retur_hari" UNIQUE("kode_cabang","tanggal")
);
--> statement-breakpoint
ALTER TABLE "detail_pembelian" ADD CONSTRAINT "detail_pembelian_no_pembelian_pembelian_no_pembelian_fk" FOREIGN KEY ("no_pembelian") REFERENCES "public"."pembelian"("no_pembelian") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detail_pembelian" ADD CONSTRAINT "detail_pembelian_kode_menu_menu_kode_menu_fk" FOREIGN KEY ("kode_menu") REFERENCES "public"."menu"("kode_menu") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detail_penjualan" ADD CONSTRAINT "detail_penjualan_no_nota_penjualan_no_nota_fk" FOREIGN KEY ("no_nota") REFERENCES "public"."penjualan"("no_nota") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detail_penjualan" ADD CONSTRAINT "detail_penjualan_kode_menu_menu_kode_menu_fk" FOREIGN KEY ("kode_menu") REFERENCES "public"."menu"("kode_menu") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detail_retur" ADD CONSTRAINT "detail_retur_no_retur_retur_no_retur_fk" FOREIGN KEY ("no_retur") REFERENCES "public"."retur"("no_retur") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detail_retur" ADD CONSTRAINT "detail_retur_kode_menu_menu_kode_menu_fk" FOREIGN KEY ("kode_menu") REFERENCES "public"."menu"("kode_menu") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "menu" ADD CONSTRAINT "menu_nama_kategori_kategori_menu_nama_kategori_fk" FOREIGN KEY ("nama_kategori") REFERENCES "public"."kategori_menu"("nama_kategori") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pembelian" ADD CONSTRAINT "pembelian_kode_cabang_cabang_kode_cabang_fk" FOREIGN KEY ("kode_cabang") REFERENCES "public"."cabang"("kode_cabang") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pembelian" ADD CONSTRAINT "pembelian_username_admin_username_fk" FOREIGN KEY ("username") REFERENCES "public"."admin"("username") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pengaturan" ADD CONSTRAINT "pengaturan_kode_cabang_cabang_kode_cabang_fk" FOREIGN KEY ("kode_cabang") REFERENCES "public"."cabang"("kode_cabang") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pengeluaran" ADD CONSTRAINT "pengeluaran_kode_cabang_cabang_kode_cabang_fk" FOREIGN KEY ("kode_cabang") REFERENCES "public"."cabang"("kode_cabang") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pengeluaran" ADD CONSTRAINT "pengeluaran_username_admin_username_fk" FOREIGN KEY ("username") REFERENCES "public"."admin"("username") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "penjualan" ADD CONSTRAINT "penjualan_kode_cabang_cabang_kode_cabang_fk" FOREIGN KEY ("kode_cabang") REFERENCES "public"."cabang"("kode_cabang") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "penjualan" ADD CONSTRAINT "penjualan_username_admin_username_fk" FOREIGN KEY ("username") REFERENCES "public"."admin"("username") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "retur" ADD CONSTRAINT "retur_kode_cabang_cabang_kode_cabang_fk" FOREIGN KEY ("kode_cabang") REFERENCES "public"."cabang"("kode_cabang") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "retur" ADD CONSTRAINT "retur_username_admin_username_fk" FOREIGN KEY ("username") REFERENCES "public"."admin"("username") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_admin_username" ON "admin" USING btree (lower("username"));--> statement-breakpoint
CREATE UNIQUE INDEX "uk_cabang_nama" ON "cabang" USING btree (lower("nama_cabang"));--> statement-breakpoint
CREATE INDEX "idx_detail_pembelian_menu" ON "detail_pembelian" USING btree ("kode_menu");--> statement-breakpoint
CREATE INDEX "idx_detail_penjualan_menu" ON "detail_penjualan" USING btree ("kode_menu");--> statement-breakpoint
CREATE INDEX "idx_detail_retur_menu" ON "detail_retur" USING btree ("kode_menu");--> statement-breakpoint
CREATE UNIQUE INDEX "uk_kategori_nama" ON "kategori_menu" USING btree (lower("nama_kategori"));--> statement-breakpoint
CREATE UNIQUE INDEX "uk_menu_nama" ON "menu" USING btree (lower("nama_menu"));--> statement-breakpoint
CREATE INDEX "idx_menu_kategori" ON "menu" USING btree ("nama_kategori");--> statement-breakpoint
CREATE INDEX "idx_pembelian_admin" ON "pembelian" USING btree ("username");--> statement-breakpoint
CREATE INDEX "idx_pengeluaran_hari" ON "pengeluaran" USING btree ("kode_cabang","tanggal");--> statement-breakpoint
CREATE INDEX "idx_pengeluaran_admin" ON "pengeluaran" USING btree ("username");--> statement-breakpoint
CREATE INDEX "idx_penjualan_admin" ON "penjualan" USING btree ("username");--> statement-breakpoint
CREATE INDEX "idx_retur_admin" ON "retur" USING btree ("username");