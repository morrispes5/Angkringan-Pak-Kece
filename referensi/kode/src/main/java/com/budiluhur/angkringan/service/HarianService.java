package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.dto.CatatanHarian;
import com.budiluhur.angkringan.dto.CatatanHarianRequest;
import com.budiluhur.angkringan.dto.ItemHarian;
import com.budiluhur.angkringan.dto.Ringkasan;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.exception.ResourceNotFoundException;
import com.budiluhur.angkringan.model.Cabang;
import com.budiluhur.angkringan.model.Menu;
import com.budiluhur.angkringan.repository.HarianRepository;
import com.budiluhur.angkringan.repository.HarianRepository.Baris;
import com.budiluhur.angkringan.repository.HarianRepository.Keluar;
import com.budiluhur.angkringan.repository.MenuRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Logika "Catat Harian", sama seperti satu sheet harian di Excel pengelola:
 * isi Bawa dan Laku per menu, Sisa = Bawa - Laku otomatis dibalikin ke pusat.
 * Sekali simpan langsung menulis pembelian, penjualan, retur, dan pengeluaran hari itu.
 */
@Service
public class HarianService {

    private static final DateTimeFormatter KODE_TANGGAL = DateTimeFormatter.ofPattern("yyMMdd");

    private final HarianRepository repository;
    private final MenuRepository menuRepository;

    public HarianService(HarianRepository repository, MenuRepository menuRepository) {
        this.repository = repository;
        this.menuRepository = menuRepository;
    }

    public CatatanHarian ambil(Cabang cabang, LocalDate tanggal) {
        String kode = cabang.kodeCabang();
        var header = repository.header(kode, tanggal);
        Map<String, Baris> bawa = repository.bawa(kode, tanggal);
        Map<String, Baris> laku = repository.laku(kode, tanggal);
        List<Keluar> keluar = repository.pengeluaran(kode, tanggal);
        boolean dicatat = header.isPresent() || !bawa.isEmpty();

        List<ItemHarian> items = new ArrayList<>();
        Ringkasan.Akumulasi total = new Ringkasan.Akumulasi().hari(dicatat ? 1 : 0);
        for (Menu m : menuRepository.findAll()) {
            Baris b = bawa.get(m.kodeMenu());
            Baris l = laku.get(m.kodeMenu());
            // Harga diambil dari catatan hari itu (snapshot) supaya angka lama tidak berubah kalau harga menu diganti.
            BigDecimal hargaJual = l != null ? l.hargaJual() : m.hargaJual();
            BigDecimal hargaBeli = l != null ? l.hargaBeli() : b != null ? b.hargaBeli() : m.hargaBeli();
            ItemHarian item = item(m, hargaJual, hargaBeli, b == null ? 0 : b.qty(), l == null ? 0 : l.qty());
            items.add(item);
            total.bawa(item.bawa()).laku(item.laku()).sisa(item.sisa()).omzet(item.omzet()).setor(item.setor());
        }

        BigDecimal upah = BigDecimal.ZERO;
        BigDecimal lain = BigDecimal.ZERO;
        List<String> ketLain = new ArrayList<>();
        for (Keluar k : keluar) {
            if ("UPAH".equals(k.kategori())) {
                upah = upah.add(k.nominal());
            } else {
                lain = lain.add(k.nominal());
                if (k.keterangan() != null && !k.keterangan().isBlank()) {
                    ketLain.add(k.keterangan());
                }
            }
        }
        BigDecimal qris = header.map(HarianRepository.Header::uangQris).orElse(BigDecimal.ZERO);
        BigDecimal tunai = header.map(HarianRepository.Header::uangTunai).orElse(BigDecimal.ZERO);
        total.qris(qris).tunai(tunai).pengeluaran(upah).pengeluaran(lain).lain(lain);

        return new CatatanHarian(tanggal, kode, dicatat,
                header.map(HarianRepository.Header::username).orElse(null),
                items, qris, tunai,
                dicatat ? upah : cabang.upahHarian(),
                lain, String.join(", ", ketLain), total.hasil());
    }

    @Transactional
    public CatatanHarian simpan(Cabang cabang, CatatanHarianRequest request, String username) {
        LocalDate tanggal = request.tanggal();
        if (tanggal.isAfter(LocalDate.now())) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Tanggal tidak boleh lebih dari hari ini.");
        }
        Map<String, Menu> menu = menuRepository.findAll().stream()
                .collect(Collectors.toMap(Menu::kodeMenu, Function.identity()));

        Set<String> sudah = new HashSet<>();
        List<CatatanHarianRequest.Item> dibawa = new ArrayList<>();
        for (CatatanHarianRequest.Item item : request.items()) {
            String kodeMenu = item.kodeMenu().strip().toUpperCase(Locale.ROOT);
            Menu m = menu.get(kodeMenu);
            if (m == null) {
                throw new ResourceNotFoundException("Menu '" + item.kodeMenu() + "' tidak ditemukan.");
            }
            if (!sudah.add(kodeMenu)) {
                throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Menu " + m.namaMenu() + " diisi dua kali.");
            }
            if (item.laku() > item.bawa()) {
                throw new BusinessRuleException(HttpStatus.BAD_REQUEST,
                        m.namaMenu() + ": laku (" + item.laku() + ") tidak boleh lebih dari bawa (" + item.bawa() + ").");
            }
            if (item.bawa() > 0) {
                dibawa.add(new CatatanHarianRequest.Item(kodeMenu, item.bawa(), item.laku()));
            }
        }
        if (dibawa.isEmpty()) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Isi jumlah bawa minimal untuk satu menu.");
        }

        String kode = cabang.kodeCabang();
        // Harga lama dipertahankan kalau hari ini sedang diedit ulang.
        Map<String, Baris> hargaLamaLaku = repository.laku(kode, tanggal);
        Map<String, Baris> hargaLamaBawa = repository.bawa(kode, tanggal);
        repository.hapusHari(kode, tanggal);

        String akhiran = kode + "-" + tanggal.format(KODE_TANGGAL);
        String noPembelian = "PB-" + akhiran;
        String noNota = "PJ-" + akhiran;
        String noRetur = "RT-" + akhiran;

        repository.insertPembelian(noPembelian, kode, username, tanggal);
        BigDecimal totalJual = BigDecimal.ZERO;
        boolean adaSisa = false;
        for (CatatanHarianRequest.Item item : dibawa) {
            Menu m = menu.get(item.kodeMenu());
            Baris lama = hargaLamaLaku.getOrDefault(item.kodeMenu(), hargaLamaBawa.get(item.kodeMenu()));
            BigDecimal hargaBeli = lama != null ? lama.hargaBeli() : m.hargaBeli();
            repository.insertDetailPembelian(noPembelian, item.kodeMenu(), item.bawa(), hargaBeli);
            BigDecimal hargaJual = lama != null && lama.hargaJual() != null ? lama.hargaJual() : m.hargaJual();
            totalJual = totalJual.add(hargaJual.multiply(BigDecimal.valueOf(item.laku())));
            adaSisa |= item.bawa() > item.laku();
        }

        repository.insertPenjualan(noNota, kode, username, tanggal, totalJual,
                nol(request.uangQris()), nol(request.uangTunai()));
        if (adaSisa) {
            repository.insertRetur(noRetur, kode, username, tanggal);
        }
        for (CatatanHarianRequest.Item item : dibawa) {
            Menu m = menu.get(item.kodeMenu());
            Baris lama = hargaLamaLaku.getOrDefault(item.kodeMenu(), hargaLamaBawa.get(item.kodeMenu()));
            BigDecimal hargaBeli = lama != null ? lama.hargaBeli() : m.hargaBeli();
            BigDecimal hargaJual = lama != null && lama.hargaJual() != null ? lama.hargaJual() : m.hargaJual();
            if (item.laku() > 0) {
                repository.insertDetailPenjualan(noNota, item.kodeMenu(), item.laku(), hargaJual, hargaBeli);
            }
            int sisa = item.bawa() - item.laku();
            if (sisa > 0) {
                repository.insertDetailRetur(noRetur, item.kodeMenu(), sisa, hargaBeli);
            }
        }

        int urut = 1;
        if (nol(request.upahHarian()).signum() > 0) {
            repository.insertPengeluaran("KL-" + akhiran + "-" + urut++, kode, username, tanggal,
                    "UPAH", "Upah harian", request.upahHarian());
        }
        if (nol(request.pengeluaranLain()).signum() > 0) {
            String ket = request.keteranganLain() == null || request.keteranganLain().isBlank()
                    ? "Pengeluaran lain" : request.keteranganLain().strip();
            repository.insertPengeluaran("KL-" + akhiran + "-" + urut, kode, username, tanggal,
                    "LAINNYA", ket, request.pengeluaranLain());
        }
        return ambil(cabang, tanggal);
    }

    @Transactional
    public void hapus(Cabang cabang, LocalDate tanggal) {
        if (repository.hapusHari(cabang.kodeCabang(), tanggal) == 0) {
            throw new ResourceNotFoundException("Belum ada catatan di tanggal itu.");
        }
    }

    static ItemHarian item(Menu m, BigDecimal hargaJual, BigDecimal hargaBeli, int bawa, int laku) {
        BigDecimal qty = BigDecimal.valueOf(laku);
        BigDecimal omzet = hargaJual.multiply(qty);
        BigDecimal setor = hargaBeli.multiply(qty);
        return new ItemHarian(m.kodeMenu(), m.namaMenu(), m.gambar(), hargaJual, hargaBeli,
                hargaJual.subtract(hargaBeli), bawa, laku, Math.max(0, bawa - laku), omzet, setor, omzet.subtract(setor));
    }

    private static BigDecimal nol(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }
}
