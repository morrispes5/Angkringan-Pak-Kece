package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.dto.MenuRequest;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.exception.ResourceNotFoundException;
import com.budiluhur.angkringan.model.Menu;
import com.budiluhur.angkringan.repository.KategoriMenuRepository;
import com.budiluhur.angkringan.repository.MenuRepository;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class MenuService {

    /** Gambar ilustrasi yang tersedia di frontend (js/gambar.js). */
    public static final Set<String> GAMBAR = Set.of(
            "nasi", "sate", "bacem", "gorengan", "kepala", "sosis", "mie", "telur", "minuman", "lainnya");

    private final MenuRepository repository;
    private final KategoriMenuRepository kategoriRepository;

    public MenuService(MenuRepository repository, KategoriMenuRepository kategoriRepository) {
        this.repository = repository;
        this.kategoriRepository = kategoriRepository;
    }

    public List<Menu> findAll() {
        return repository.findAll();
    }

    public Menu findByKode(String kode) {
        return repository.findByKode(kode.strip().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("Menu '" + kode + "' tidak ditemukan."));
    }

    /** Kode berikutnya: MN-001, MN-002, ... */
    public String kodeBerikutnya() {
        int max = repository.semuaKode().stream()
                .filter(k -> k.matches("MN-\\d+"))
                .mapToInt(k -> Integer.parseInt(k.substring(3)))
                .max().orElse(0);
        return "MN-%03d".formatted(max + 1);
    }

    public Menu create(MenuRequest request) {
        String kode = request.kodeMenu().strip().toUpperCase(Locale.ROOT);
        if (repository.findByKode(kode).isPresent()) {
            throw new BusinessRuleException("Kode menu '" + kode + "' sudah dipakai.");
        }
        validasi(request, null);
        repository.insert(kode, kategori(request), request.namaMenu().strip(),
                request.hargaBeli(), request.hargaJual(), gambar(request.gambar()));
        return findByKode(kode);
    }

    /** Kode menu adalah primary key, jadi tidak ikut diubah. */
    public Menu update(String kode, MenuRequest request) {
        Menu existing = findByKode(kode);
        validasi(request, existing.kodeMenu());
        repository.update(existing.kodeMenu(), kategori(request), request.namaMenu().strip(),
                request.hargaBeli(), request.hargaJual(), gambar(request.gambar()));
        return findByKode(existing.kodeMenu());
    }

    public void delete(String kode) {
        Menu existing = findByKode(kode);
        if (existing.pernahDijual()) {
            throw new BusinessRuleException("Menu '" + existing.namaMenu()
                    + "' tidak bisa dihapus karena sudah ada di catatan jualan.");
        }
        repository.delete(existing.kodeMenu());
    }

    private void validasi(MenuRequest request, String kecualiKode) {
        if (request.hargaJual().compareTo(request.hargaBeli()) < 0) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Harga jual tidak boleh lebih kecil dari harga beli.");
        }
        if (repository.namaDipakai(request.namaMenu().strip(), kecualiKode)) {
            throw new BusinessRuleException("Menu '" + request.namaMenu().strip() + "' sudah ada.");
        }
    }

    /** Nama kategori persis seperti di tabel kategori_menu (huruf besar/kecil disesuaikan). */
    private String kategori(MenuRequest request) {
        return kategoriRepository.findByNama(request.namaKategori().strip())
                .orElseThrow(() -> new BusinessRuleException(HttpStatus.BAD_REQUEST, "Kategori yang dipilih tidak ditemukan."))
                .namaKategori();
    }

    private static String gambar(String value) {
        String g = value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
        return GAMBAR.contains(g) ? g : "lainnya";
    }
}
