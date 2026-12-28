package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.dto.CabangRequest;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.exception.ResourceNotFoundException;
import com.budiluhur.angkringan.model.Cabang;
import com.budiluhur.angkringan.repository.CabangRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CabangService {

    private final CabangRepository repository;

    public CabangService(CabangRepository repository) {
        this.repository = repository;
    }

    public List<Cabang> findAll() {
        return repository.findAll();
    }

    public Cabang findByKode(String kode) {
        return repository.findByKode(kode.strip().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("Cabang '" + kode + "' tidak ditemukan."));
    }

    /**
     * Cabang yang sedang dipilih di aplikasi (dikirim frontend lewat header X-Cabang).
     * Kalau kosong, dipakai cabang pertama (Cabang Arya Putra).
     */
    public Cabang aktif(String kode) {
        if (kode == null || kode.isBlank()) {
            return findAll().stream().findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Belum ada cabang. Tambahkan cabang dulu."));
        }
        return findByKode(kode);
    }

    @Transactional
    public Cabang create(CabangRequest request) {
        String kode = request.kodeCabang().strip().toUpperCase(Locale.ROOT);
        String nama = request.namaCabang().strip();
        if (repository.findByKode(kode).isPresent()) {
            throw new BusinessRuleException("Kode cabang '" + kode + "' sudah dipakai.");
        }
        if (repository.namaDipakai(nama, null)) {
            throw new BusinessRuleException("Nama cabang '" + nama + "' sudah ada.");
        }
        repository.insert(kode, nama, request.alamat().strip(), request.upahHarian());
        return findByKode(kode);
    }

    /** Kode cabang adalah primary key, jadi yang bisa diubah hanya nama, alamat, dan upah harian. */
    @Transactional
    public Cabang update(String kode, CabangRequest request) {
        Cabang existing = findByKode(kode);
        String nama = request.namaCabang().strip();
        if (repository.namaDipakai(nama, existing.kodeCabang())) {
            throw new BusinessRuleException("Nama cabang '" + nama + "' sudah dipakai cabang lain.");
        }
        repository.update(existing.kodeCabang(), nama, request.alamat().strip(), request.upahHarian());
        return findByKode(existing.kodeCabang());
    }

    @Transactional
    public void delete(String kode) {
        Cabang existing = findByKode(kode);
        if (repository.findAll().size() <= 1) {
            throw new BusinessRuleException("Minimal harus ada satu cabang.");
        }
        if (repository.jumlahTransaksi(existing.kodeCabang()) > 0) {
            throw new BusinessRuleException("Cabang '" + existing.namaCabang()
                    + "' tidak bisa dihapus karena sudah punya catatan jualan.");
        }
        repository.delete(existing.kodeCabang());
    }
}
