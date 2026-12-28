package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.dto.KategoriRequest;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.exception.ResourceNotFoundException;
import com.budiluhur.angkringan.model.KategoriMenu;
import com.budiluhur.angkringan.repository.KategoriMenuRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class KategoriMenuService {

    private final KategoriMenuRepository repository;

    public KategoriMenuService(KategoriMenuRepository repository) {
        this.repository = repository;
    }

    public List<KategoriMenu> findAll() {
        return repository.findAll();
    }

    public KategoriMenu findByNama(String nama) {
        return repository.findByNama(nama.strip())
                .orElseThrow(() -> new ResourceNotFoundException("Kategori menu '" + nama + "' tidak ditemukan."));
    }

    public KategoriMenu create(KategoriRequest request) {
        String nama = request.namaKategori().strip();
        if (repository.findByNama(nama).isPresent()) {
            throw new BusinessRuleException("Kategori menu '" + nama + "' sudah ada.");
        }
        repository.insert(nama);
        return new KategoriMenu(nama);
    }

    /** Ganti nama kategori; menu yang memakainya ikut berganti (ON UPDATE CASCADE). */
    @Transactional
    public KategoriMenu update(String namaLama, KategoriRequest request) {
        KategoriMenu existing = findByNama(namaLama);
        String nama = request.namaKategori().strip();
        if (repository.namaDipakai(nama, existing.namaKategori())) {
            throw new BusinessRuleException("Kategori menu '" + nama + "' sudah digunakan kategori lain.");
        }
        repository.rename(existing.namaKategori(), nama);
        return new KategoriMenu(nama);
    }

    public void delete(String nama) {
        KategoriMenu existing = findByNama(nama);
        int usedCount = repository.countUsedByMenu(existing.namaKategori());
        if (usedCount > 0) {
            throw new BusinessRuleException(
                    "Kategori '" + existing.namaKategori() + "' tidak dapat dihapus karena masih digunakan oleh "
                            + usedCount + " menu."
            );
        }
        repository.delete(existing.namaKategori());
    }
}
