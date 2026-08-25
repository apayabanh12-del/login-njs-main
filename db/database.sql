  -- =========================================
  -- database.sql
  -- Jalankan ini di HeidiSQL / phpMyAdmin bawaan Laragon
  -- (klik kanan Laragon > Database, atau buka phpmyadmin)
  -- =========================================

  CREATE DATABASE IF NOT EXISTS database_login
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

  USE database_login;

  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,   -- disimpan hash, bukan plain text
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- opsional: user contoh buat testing cepat
  -- password aslinya "password123" (di-hash di PHP, jangan insert manual kayak gini di real project)
  -- INSERT INTO users (username, email, password) VALUES
  -- ('demo', 'demo@mail.com', '$2y$10$examplehashwontwork');
