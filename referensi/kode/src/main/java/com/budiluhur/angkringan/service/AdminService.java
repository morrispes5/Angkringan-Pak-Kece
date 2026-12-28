package com.budiluhur.angkringan.service;

import com.budiluhur.angkringan.auth.PasswordHasher;
import com.budiluhur.angkringan.dto.AdminRequest;
import com.budiluhur.angkringan.dto.LoginRequest;
import com.budiluhur.angkringan.exception.BusinessRuleException;
import com.budiluhur.angkringan.exception.ResourceNotFoundException;
import com.budiluhur.angkringan.model.Admin;
import com.budiluhur.angkringan.repository.AdminRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AdminService {

    private static final int MIN_PASSWORD = 6;

    private final AdminRepository adminRepository;
    private final PasswordHasher passwordHasher;

    public AdminService(AdminRepository adminRepository, PasswordHasher passwordHasher) {
        this.adminRepository = adminRepository;
        this.passwordHasher = passwordHasher;
    }

    /** Mengembalikan admin bila username & password cocok; selain itu 401 dengan pesan umum. */
    public Admin authenticate(LoginRequest request) {
        var credential = adminRepository.findCredential(request.username().strip());
        boolean valid = credential.isPresent()
                && passwordHasher.matches(request.password(), credential.get().passwordHash());
        if (!valid) {
            throw new BusinessRuleException(HttpStatus.UNAUTHORIZED, "Username atau password salah.");
        }
        return findByUsername(credential.get().username());
    }

    public boolean exists(String username) {
        return adminRepository.exists(username);
    }

    public List<Admin> findAll() {
        return adminRepository.findAll();
    }

    public Admin findByUsername(String username) {
        return adminRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Admin '" + username + "' tidak ditemukan."));
    }

    public Admin create(AdminRequest request) {
        String username = request.username().strip().toLowerCase(Locale.ROOT);
        String password = request.password() == null ? "" : request.password();
        if (password.length() < MIN_PASSWORD) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST, "Password minimal " + MIN_PASSWORD + " karakter.");
        }
        if (adminRepository.findCredential(username).isPresent()) {
            throw new BusinessRuleException("Username '" + username + "' sudah dipakai.");
        }
        adminRepository.insert(username, request.namaLengkap().strip(), passwordHasher.hash(password));
        return findByUsername(username);
    }

    /** Username adalah primary key, jadi yang bisa diubah hanya nama dan password. */
    public Admin update(String username, AdminRequest request) {
        findByUsername(username);
        String password = request.password();
        boolean gantiPassword = password != null && !password.isEmpty();
        if (gantiPassword && password.length() < MIN_PASSWORD) {
            throw new BusinessRuleException(HttpStatus.BAD_REQUEST,
                    "Password baru minimal " + MIN_PASSWORD + " karakter.");
        }
        adminRepository.updateNama(username, request.namaLengkap().strip());
        if (gantiPassword) {
            adminRepository.updatePassword(username, passwordHasher.hash(password));
        }
        return findByUsername(username);
    }

    public void delete(String username, String usernameLogin) {
        Admin existing = findByUsername(username);
        if (existing.username().equals(usernameLogin)) {
            throw new BusinessRuleException("Akun yang sedang dipakai login tidak bisa dihapus.");
        }
        if (existing.jumlahCatatan() > 0) {
            throw new BusinessRuleException("Admin '" + username + "' tidak bisa dihapus karena sudah mencatat "
                    + existing.jumlahCatatan() + " hari jualan.");
        }
        adminRepository.delete(username);
    }
}
