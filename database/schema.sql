-- =========================================================
-- ISLOMJON TECH — Normalized MySQL 8+ Database Schema
-- =========================================================

CREATE DATABASE IF NOT EXISTS islomjon_tech
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE islomjon_tech;

CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_sessions (
  token CHAR(64) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name_uz VARCHAR(120) NOT NULL,
  name_ru VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  name_uz VARCHAR(180) NOT NULL,
  name_ru VARCHAR(180) NOT NULL,
  name_en VARCHAR(180) NOT NULL,
  description_uz TEXT NOT NULL,
  description_ru TEXT NOT NULL,
  description_en TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  image_url VARCHAR(400) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_category (category_id),
  INDEX idx_products_active (is_active),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS services (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  service_type ENUM('phone_service', 'web_studio') NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  title_uz VARCHAR(180) NOT NULL,
  title_ru VARCHAR(180) NOT NULL,
  title_en VARCHAR(180) NOT NULL,
  description_uz TEXT NOT NULL,
  description_ru TEXT NOT NULL,
  description_en TEXT NOT NULL,
  features_uz JSON NULL,
  features_ru JSON NULL,
  features_en JSON NULL,
  starting_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  estimated_time_uz VARCHAR(100) NOT NULL,
  estimated_time_ru VARCHAR(100) NOT NULL,
  estimated_time_en VARCHAR(100) NOT NULL,
  image_url VARCHAR(400) NOT NULL DEFAULT '',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_services_type (service_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(140) NOT NULL,
  phone VARCHAR(40) NOT NULL UNIQUE,
  preferred_contact ENUM('telegram', 'phone', 'whatsapp') NOT NULL DEFAULT 'telegram',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(24) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  order_category ENUM('phone_service', 'web_studio', 'phone_market') NOT NULL,
  service_id INT UNSIGNED NULL,
  status ENUM('new', 'confirmed', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'new',
  device_brand VARCHAR(100) NOT NULL DEFAULT '',
  device_model VARCHAR(120) NOT NULL DEFAULT '',
  problem_description TEXT NULL,
  preferred_contact ENUM('telegram', 'phone', 'whatsapp') NOT NULL DEFAULT 'telegram',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  internal_notes TEXT NULL,
  telegram_notified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_orders_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  item_name VARCHAR(200) NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  line_total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  payment_method VARCHAR(50) NOT NULL DEFAULT 'cash',
  status ENUM('pending', 'paid', 'refunded') NOT NULL DEFAULT 'pending',
  recorded_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_transactions_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_transactions_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title_uz VARCHAR(180) NOT NULL,
  title_ru VARCHAR(180) NOT NULL,
  title_en VARCHAR(180) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Business',
  description_uz TEXT NOT NULL,
  description_ru TEXT NOT NULL,
  description_en TEXT NOT NULL,
  technologies JSON NULL,
  live_url VARCHAR(400) NOT NULL DEFAULT '',
  image_url VARCHAR(400) NOT NULL DEFAULT '',
  status ENUM('Live', 'In Development', 'Case Study') NOT NULL DEFAULT 'Live',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trade_submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  submission_code VARCHAR(24) NOT NULL UNIQUE,
  customer_name VARCHAR(140) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  preferred_contact ENUM('telegram', 'phone', 'whatsapp') NOT NULL DEFAULT 'telegram',
  device_model VARCHAR(140) NOT NULL,
  storage_capacity VARCHAR(40) NOT NULL,
  condition_grade VARCHAR(40) NOT NULL,
  asking_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  description TEXT NULL,
  photo_urls JSON NULL,
  imei_acknowledged TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('new', 'reviewing', 'approved', 'declined') NOT NULL DEFAULT 'new',
  internal_notes TEXT NULL,
  telegram_notified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(140) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(160) NOT NULL DEFAULT '',
  subject VARCHAR(180) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status ENUM('new', 'replied', 'archived') NOT NULL DEFAULT 'new',
  telegram_notified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =========================================================
-- Initial Seed Data (No public/default admin password!)
-- Use the first-run /api/auth/setup endpoint to create Admin.
-- =========================================================

INSERT IGNORE INTO roles (name) VALUES ('admin'), ('manager'), ('customer');

INSERT IGNORE INTO categories (slug, name_uz, name_ru, name_en, sort_order) VALUES
  ('smartphones', 'Smartfonlar', 'Смартфоны', 'Smartphones', 1),
  ('cases', 'Gʻiloflar', 'Чехлы', 'Phone Cases', 2),
  ('screen-protectors', 'Himoya oynalari', 'Защитные стёкла', 'Screen Protectors', 3),
  ('chargers', 'Quvvatlagichlar', 'Зарядные устройства', 'Chargers', 4),
  ('cables', 'Zaryadlash kabellari', 'Кабели зарядки', 'Charging Cables', 5),
  ('headphones', 'Quloqchinlar', 'Наушники', 'Headphones', 6),
  ('holders', 'Telefon tutqichlar', 'Держатели для телефонов', 'Phone Holders', 7),
  ('other', 'Boshqa aksessuarlar', 'Другие аксессуары', 'Other Accessories', 8);

INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('business_name', 'ISLOMJON TECH'),
  ('slogan_uz', 'Texnologiya va ishonch — bitta manzilda.'),
  ('slogan_ru', 'Технологии и доверие — всё в одном месте.'),
  ('slogan_en', 'Technology and Trust — All in One Place.'),
  ('phone_number', ''),
  ('telegram_url', ''),
  ('instagram_url', ''),
  ('working_hours_uz', ''),
  ('working_hours_ru', ''),
  ('working_hours_en', ''),
  ('location_uz', ''),
  ('location_ru', ''),
  ('location_en', ''),
  ('default_language', 'uz');
