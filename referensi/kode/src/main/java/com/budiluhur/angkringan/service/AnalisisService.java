package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.dto.AnalisisBulan;
import com.budiluhur.angkringan.dto.AnalisisBulan.Hari;
import com.budiluhur.angkringan.dto.AnalisisBulan.Kolom;
import com.budiluhur.angkringan.dto.AnalisisBulan.PolaHari;
import com.budiluhur.angkringan.dto.AnalisisBulan.Status;
import com.budiluhur.angkringan.dto.AnalisisTahun;
import com.budiluhur.angkringan.dto.MenuStat;
import com.budiluhur.angkringan.dto.Ringkasan;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.model.Cabang;
import com.budiluhur.angkringan.model.Menu;
import com.budiluhur.angkringan.repository.HarianRepository;
import com.budiluhur.angkringan.repository.MenuRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/**
 * Analisis keuntungan: per tahun (12 bulan) dan per bulan (hari ke-1 sampai akhir bulan).
 * Hari tanpa catatan yang diapit hari-hari jualan dihitung libur (tidak jualan); hari sesudah catatan
 * terakhir dianggap belum dicatat.
 */
@Service
public class AnalisisService {

    static final String[] BULAN = {"Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
            "Agustus", "September", "Oktober", "November", "Desember"};
    static final String[] HARI_PANJANG = {"Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"};

    private final HarianRepository repository;
    private final MenuRepository menuRepository;
    private final RekapService rekapService;

    public AnalisisService(HarianRepository repository, MenuRepository menuRepository, RekapService rekapService) {
        this.repository = repository;
        this.menuRepository = menuRepository;
        this.rekapService = rekapService;
    }

    public static YearMonth bulan(String value) {
        if (value == null || value.isBlank()) {
            return YearMonth.now();
        }
        try {
            return YearMonth.parse(value.strip());
        } catch (DateTimeParseException ex) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Format bulan harus yyyy-MM, misalnya 2026-11.");
        }
    }

    // ------------------------------------------------------------------ tahun

    public AnalisisTahun tahun(Cabang cabang, Integer tahunDiminta) {
        LocalDate hariIni = LocalDate.now();
        int tahun = tahunDiminta == null ? hariIni.getYear() : tahunDiminta;
        if (tahun < 2000 || tahun > 2100) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Tahun tidak valid.");
        }
        String kode = cabang.kodeCabang();
        LocalDate awal = LocalDate.of(tahun, 1, 1);
        LocalDate akhir = LocalDate.of(tahun, 12, 31);
        LocalDate mulaiCatat = repository.tanggalPertama(kode).orElse(hariIni);
        LocalDate akhirCatat = repository.tanggalTerakhir(kode).orElse(mulaiCatat.minusDays(1));
        TreeMap<LocalDate, Ringkasan> harian = rekapService.harian(kode, awal, akhir);

        List<AnalisisTahun.Bulan> bulan = new ArrayList<>();
        int liburSetahun = 0;
        for (int m = 1; m <= 12; m++) {
            YearMonth ym = YearMonth.of(tahun, m);
            LocalDate a = ym.atDay(1);
            LocalDate b = ym.atEndOfMonth();
            Ringkasan.Akumulasi acc = new Ringkasan.Akumulasi();
            harian.subMap(a, true, b, true).values().forEach(acc::tambah);
            Ringkasan r = acc.hasil();
            int libur = hariLibur(a, b, harian, mulaiCatat, akhirCatat);
            liburSetahun += libur;
            String terlaris = null;
            if (r.hariDicatat() > 0) {
                terlaris = statMenu(kode, a, b, r.hariDicatat()).stream()
                        .max(Comparator.comparingInt(MenuStat::laku)).map(MenuStat::namaMenu).orElse(null);
            }
            bulan.add(new AnalisisTahun.Bulan(ym.toString(), BULAN[m - 1] + " " + tahun, r, r.hariDicatat(), libur,
                    bagi(r.untungBersih(), r.hariDicatat()), terlaris, a.isAfter(hariIni)));
        }
        Ringkasan.Akumulasi total = new Ringkasan.Akumulasi();
        harian.values().forEach(total::tambah);
        List<Integer> tersedia = new ArrayList<>(repository.tahunTercatat(kode));
        if (!tersedia.contains(hariIni.getYear())) {
            tersedia.add(0, hariIni.getYear());
        }
        return new AnalisisTahun(tahun, cabang, tersedia, bulan, total.hasil(), liburSetahun,
                statMenu(kode, awal, akhir, harian.size()));
    }

    // ------------------------------------------------------------------ bulan

    public AnalisisBulan bulan(Cabang cabang, YearMonth ym) {
        LocalDate hariIni = LocalDate.now();
        String kode = cabang.kodeCabang();
        LocalDate dari = ym.atDay(1);
        LocalDate sampai = ym.atEndOfMonth();
        LocalDate mulaiCatat = repository.tanggalPertama(kode).orElse(hariIni);
        LocalDate akhirCatat = repository.tanggalTerakhir(kode).orElse(mulaiCatat.minusDays(1));
        TreeMap<LocalDate, Ringkasan> harian = rekapService.harian(kode, dari, sampai);
        Map<LocalDate, Map<String, Integer>> laku = repository.lakuPerTanggalPerMenu(kode, dari, sampai);
        List<Menu> menu = menuRepository.findAll();
        List<Kolom> kolom = menu.stream().map(m -> new Kolom(m.kodeMenu(), m.namaMenu(), m.gambar())).toList();

        List<Hari> hari = new ArrayList<>();
        for (LocalDate t = dari; !t.isAfter(sampai); t = t.plusDays(1)) {
            Ringkasan r = harian.get(t);
            Status status;
            if (r != null) {
                status = Status.JUALAN;
            } else if (t.isAfter(akhirCatat) || t.isBefore(mulaiCatat)) {
                status = Status.NANTI;
            } else {
                status = Status.LIBUR;
            }
            Map<String, Integer> lakuHari = laku.getOrDefault(t, Map.of());
            List<Integer> perKolom = menu.stream().map(m -> lakuHari.getOrDefault(m.kodeMenu(), 0)).toList();
            hari.add(new Hari(t, t.getDayOfMonth(), HARI_PANJANG[t.getDayOfWeek().getValue() - 1],
                    RekapService.labelHari(t), status, perKolom, r == null ? Ringkasan.KOSONG : r));
        }

        Ringkasan.Akumulasi total = new Ringkasan.Akumulasi();
        harian.values().forEach(total::tambah);
        Ringkasan t = total.hasil();
        List<Hari> jualan = hari.stream().filter(h -> h.status() == Status.JUALAN).toList();
        Comparator<Hari> untung = Comparator.comparing(h -> h.ringkasan().untungBersih());
        Hari terbaik = jualan.stream().max(untung).orElse(null);
        Hari terendah = jualan.stream().min(untung).orElse(null);
        int libur = (int) hari.stream().filter(h -> h.status() == Status.LIBUR).count();

        List<PolaHari> pola = new ArrayList<>();
        for (int d = 1; d <= 7; d++) {
            final int dow = d;
            List<Hari> sama = jualan.stream().filter(h -> h.tanggal().getDayOfWeek().getValue() == dow).toList();
            BigDecimal sumUntung = sama.stream().map(h -> h.ringkasan().untungBersih())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            int sumLaku = sama.stream().mapToInt(h -> h.ringkasan().laku()).sum();
            pola.add(new PolaHari(HARI_PANJANG[d - 1], sama.size(), bagi(sumUntung, sama.size()),
                    bagi(BigDecimal.valueOf(sumLaku), sama.size())));
        }

        YearMonth lalu = ym.minusMonths(1);
        Ringkasan.Akumulasi accLalu = new Ringkasan.Akumulasi();
        rekapService.harian(kode, lalu.atDay(1), lalu.atEndOfMonth()).values().forEach(accLalu::tambah);

        return new AnalisisBulan(ym.toString(), BULAN[ym.getMonthValue() - 1] + " " + ym.getYear(), cabang,
                dari, sampai, kolom, hari, t, t.hariDicatat(), libur, bagi(t.untungBersih(), t.hariDicatat()),
                terbaik, terendah, pola, statMenu(kode, dari, sampai, t.hariDicatat()), accLalu.hasil(),
                repository.rincianPengeluaran(kode, dari, sampai));
    }

    // ------------------------------------------------------------------ bantu

    /** Hari libur = hari tanpa catatan di antara catatan pertama dan catatan terakhir. */
    private static int hariLibur(LocalDate a, LocalDate b, TreeMap<LocalDate, Ringkasan> harian,
                                 LocalDate mulaiCatat, LocalDate akhirCatat) {
        LocalDate mulai = a.isBefore(mulaiCatat) ? mulaiCatat : a;
        LocalDate akhir = b.isBefore(akhirCatat) ? b : akhirCatat;
        int libur = 0;
        for (LocalDate t = mulai; !t.isAfter(akhir); t = t.plusDays(1)) {
            if (!harian.containsKey(t)) {
                libur++;
            }
        }
        return libur;
    }

    private List<MenuStat> statMenu(String kode, LocalDate dari, LocalDate sampai, int hariJualan) {
        var items = rekapService.perMenu(kode, dari, sampai);
        int totalLaku = items.stream().mapToInt(i -> i.laku()).sum();
        List<MenuStat> hasil = new ArrayList<>();
        for (var i : items) {
            hasil.add(new MenuStat(i.kodeMenu(), i.namaMenu(), i.gambar(), i.bawa(), i.laku(), i.sisa(),
                    persen(i.laku(), totalLaku), persen(i.laku(), i.bawa()), i.untung(),
                    bagi(BigDecimal.valueOf(i.laku()), hariJualan)));
        }
        hasil.sort(Comparator.comparingInt(MenuStat::laku).reversed());
        return hasil;
    }

    private static BigDecimal persen(int bagian, int total) {
        if (total == 0) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(bagian * 100L).divide(BigDecimal.valueOf(total), 1, RoundingMode.HALF_UP);
    }

    private static BigDecimal bagi(BigDecimal nilai, int n) {
        if (n == 0) {
            return BigDecimal.ZERO;
        }
        return nilai.divide(BigDecimal.valueOf(n), 0, RoundingMode.HALF_UP);
    }
}
