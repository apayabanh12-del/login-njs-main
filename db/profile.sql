-- ========================================================
-- FILE: profile.sql (Versi Fiks Lengkap)
-- Jalankan query ini di database yang sama dengan tabel users
-- ========================================================

CREATE TABLE IF NOT EXISTS user_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    bio TEXT NULL,
    gender VARCHAR(50) DEFAULT 'Laki-laki' NULL,
    birth_date DATE NULL,
    phone VARCHAR(20) NULL,
    location VARCHAR(150) NULL,
    alamat_lengkap TEXT NULL,
    instagram_url VARCHAR(255) NULL,
    linkedin_url VARCHAR(255) NULL,
    avatar VARCHAR(255) DEFAULT 'default-avatar.png',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    -- Otomatis menghapus profil jika akun user dihapus
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
