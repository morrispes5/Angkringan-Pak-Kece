package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.dto.BerandaResponse;
import com.budiluhur.angkringan.dto.ItemHarian;
import com.budiluhur.angkringan.dto.RekapBaris;
import com.budiluhur.angkringan.dto.RekapResponse;
import com.budiluhur.angkringan.dto.Ringkasan;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.model.Cabang;
import com.budiluhur.angkringan.model.Menu;
import com.budiluhur.angkringan.repository.HarianRepository;
import com.budiluhur.angkringan.repository.HarianRepository.Harian;
import com.budiluhur.angkringan.repository.MenuRepository;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/** Rekap untung per hari, minggu, bulan, dan tahun (seperti sheet "Ringkasan Tahun" di Excel). */
@Service
public class RekapService {

    public enum Periode { HARIAN, MINGGUAN, BULANAN, TAHUNAN }

    private static final String[] BULAN = {"Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
            "Agustus", "September", "Oktober", "November", "Desember"};
    private static final String[] BULAN_PENDEK = {"Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul",
            "Agu", "Sep", "Okt", "Nov", "Des"};
    private static final String[] HARI = {"Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"};
    private static final long MAKS_HARI = 366L * 10;

    private final HarianRepository repository;
    private final MenuRepository menuRepository;

    public RekapService(HarianRepository repository, MenuRepository menuRepository) {
        this.repository = repository;
        this.menuRepository = menuRepository;
    }

    public static Periode periode(String value) {
        try {
            return Periode.valueOf(value == null ? "HARIAN" : value.strip().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST,
                    "Periode harus harian, mingguan, bulanan, atau tahunan.");
        }
    }

    public RekapResponse rekap(Cabang cabang, Periode periode, LocalDate dari, LocalDate sampai) {
        LocalDate hariIni = LocalDate.now();
        if (dari == null || sampai == null) {
            LocalDate[] bawaan = rentangBawaan(cabang, periode, hariIni);
            dari = dari == null ? bawaan[0] : dari;
            sampai = sampai == null ? bawaan[1] : sampai;
        }
        if (sampai.isBefore(dari)) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Tanggal akhir tidak boleh sebelum tanggal awal.");
        }
        if (ChronoUnit.DAYS.between(dari, sampai) > MAKS_HARI) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Rentang rekap maksimal 10 tahun.");
        }

        TreeMap<LocalDate, Ringkasan> harian = harian(cabang.kodeCabang(), dari, sampai);
        List<RekapBaris> baris = new ArrayList<>();
        if (periode == Periode.HARIAN) {
            harian.forEach((tgl, r) -> baris.add(new RekapBaris(labelHari(tgl), tgl, tgl, r)));
        } else {
            for (LocalDate mulai = awalPeriode(periode, dari); !mulai.isAfter(sampai); mulai = berikutnya(periode, mulai)) {
                LocalDate akhir = berikutnya(periode, mulai).minusDays(1);
                LocalDate a = mulai.isBefore(dari) ? dari : mulai;
                LocalDate b = akhir.isAfter(sampai) ? sampai : akhir;
                Ringkasan.Akumulasi acc = new Ringkasan.Akumulasi();
                harian.subMap(a, true, b, true).values().forEach(acc::tambah);
                baris.add(new RekapBaris(label(periode, mulai, akhir), a, b, acc.hasil()));
            }
        }
        Ringkasan.Akumulasi total = new Ringkasan.Akumulasi();
        harian.values().forEach(total::tambah);
        return new RekapResponse(periode.name().toLowerCase(Locale.ROOT), dari, sampai, cabang,
                baris, total.hasil(), perMenu(cabang.kodeCabang(), dari, sampai));
    }

    public BerandaResponse beranda(Cabang cabang) {
        LocalDate hariIni = LocalDate.now();
        LocalDate awalTahun = hariIni.withDayOfYear(1);
        LocalDate awalPekan = hariIni.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate awalBulan = hariIni.withDayOfMonth(1);
        LocalDate awal = awalPekan.isBefore(awalTahun) ? awalPekan : awalTahun;
        LocalDate tujuhHari = hariIni.minusDays(6);
        if (tujuhHari.isBefore(awal)) {
            awal = tujuhHari;
        }
        TreeMap<LocalDate, Ringkasan> harian = harian(cabang.kodeCabang(), awal, hariIni);

        List<RekapBaris> tujuh = new ArrayList<>();
        for (LocalDate t = tujuhHari; !t.isAfter(hariIni); t = t.plusDays(1)) {
            tujuh.add(new RekapBaris(labelHari(t), t, t, harian.getOrDefault(t, Ringkasan.KOSONG)));
        }
        return new BerandaResponse(cabang, hariIni, harian.containsKey(hariIni),
                harian.getOrDefault(hariIni, Ringkasan.KOSONG),
                jumlah(harian, awalPekan, hariIni),
                jumlah(harian, awalBulan, hariIni),
                jumlah(harian, awalTahun, hariIni),
                tujuh);
    }

    // ------------------------------------------------------------------ bantu

    TreeMap<LocalDate, Ringkasan> harian(String cabang, LocalDate dari, LocalDate sampai) {
        TreeMap<LocalDate, Ringkasan> hasil = new TreeMap<>();
        for (Map.Entry<LocalDate, Harian> e : repository.perTanggal(cabang, dari, sampai).entrySet()) {
            Harian h = e.getValue();
            hasil.put(e.getKey(), new Ringkasan.Akumulasi().hari(1).bawa(h.bawa).laku(h.laku).sisa(h.sisa)
                    .omzet(h.omzet).setor(h.setor).qris(h.qris).tunai(h.tunai).pengeluaran(h.pengeluaran).lain(h.lain).hasil());
        }
        return hasil;
    }

    List<ItemHarian> perMenu(String cabang, LocalDate dari, LocalDate sampai) {
        Map<String, HarianRepository.PerMenu> data = repository.perMenu(cabang, dari, sampai);
        List<ItemHarian> hasil = new ArrayList<>();
        for (Menu m : menuRepository.findAll()) {
            HarianRepository.PerMenu p = data.get(m.kodeMenu());
            if (p == null) {
                hasil.add(new ItemHarian(m.kodeMenu(), m.namaMenu(), m.gambar(), m.hargaJual(), m.hargaBeli(),
                        m.untungPerPorsi(), 0, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO));
            } else {
                hasil.add(new ItemHarian(m.kodeMenu(), m.namaMenu(), m.gambar(), m.hargaJual(), m.hargaBeli(),
                        m.untungPerPorsi(), p.bawa, p.laku, p.sisa, p.omzet, p.setor, p.omzet.subtract(p.setor)));
            }
        }
        return hasil;
    }

    private static Ringkasan jumlah(TreeMap<LocalDate, Ringkasan> harian, LocalDate dari, LocalDate sampai) {
        Ringkasan.Akumulasi acc = new Ringkasan.Akumulasi();
        harian.subMap(dari, true, sampai, true).values().forEach(acc::tambah);
        return acc.hasil();
    }

    private LocalDate[] rentangBawaan(Cabang cabang, Periode periode, LocalDate hariIni) {
        return switch (periode) {
            case HARIAN, MINGGUAN -> new LocalDate[]{hariIni.withDayOfMonth(1), hariIni.with(TemporalAdjusters.lastDayOfMonth())};
            case BULANAN -> new LocalDate[]{hariIni.withDayOfYear(1), hariIni.with(TemporalAdjusters.lastDayOfYear())};
            case TAHUNAN -> {
                LocalDate pertama = repository.tanggalPertama(cabang.kodeCabang()).orElse(hariIni);
                yield new LocalDate[]{pertama.withDayOfYear(1), hariIni.with(TemporalAdjusters.lastDayOfYear())};
            }
        };
    }

    private static LocalDate awalPeriode(Periode periode, LocalDate tgl) {
        return switch (periode) {
            case HARIAN -> tgl;
            case MINGGUAN -> tgl.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case BULANAN -> tgl.withDayOfMonth(1);
            case TAHUNAN -> tgl.withDayOfYear(1);
        };
    }

    private static LocalDate berikutnya(Periode periode, LocalDate mulai) {
        return switch (periode) {
            case HARIAN -> mulai.plusDays(1);
            case MINGGUAN -> mulai.plusWeeks(1);
            case BULANAN -> mulai.plusMonths(1);
            case TAHUNAN -> mulai.plusYears(1);
        };
    }

    static String label(Periode periode, LocalDate mulai, LocalDate akhir) {
        return switch (periode) {
            case HARIAN -> labelHari(mulai);
            case MINGGUAN -> mulai.getMonth() == akhir.getMonth()
                    ? mulai.getDayOfMonth() + "–" + akhir.getDayOfMonth() + " " + BULAN_PENDEK[akhir.getMonthValue() - 1]
                    + " " + akhir.getYear()
                    : mulai.getDayOfMonth() + " " + BULAN_PENDEK[mulai.getMonthValue() - 1] + " – "
                    + akhir.getDayOfMonth() + " " + BULAN_PENDEK[akhir.getMonthValue() - 1] + " " + akhir.getYear();
            case BULANAN -> BULAN[mulai.getMonthValue() - 1] + " " + mulai.getYear();
            case TAHUNAN -> String.valueOf(mulai.getYear());
        };
    }

    static String labelHari(LocalDate t) {
        return HARI[t.getDayOfWeek().getValue() - 1] + ", " + t.getDayOfMonth() + " "
                + BULAN_PENDEK[t.getMonthValue() - 1] + " " + t.getYear();
    }

    public static String labelTanggal(LocalDate t) {
        return t.getDayOfMonth() + " " + BULAN[t.getMonthValue() - 1] + " " + t.getYear();
    }
}
