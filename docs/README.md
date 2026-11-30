# ISLOMJON TECH — Business Platform Documentation

**Slogan:** Technology and Trust — All in One Place. (`Texnologiya va ishonch — bitta manzilda.`)
**Founder:** Ne'matov Islomjon (Founder and Web Developer)

---

## 1. Architecture Overview

This repository includes:
- **React + Vite + TypeScript Frontend** (`/src`) — Multilingual (`uz` default, `ru`, `en`), responsive, React Router DOM, shopping cart, service booking, trade-in upload, portfolio showcase, and Admin Dashboard.
- **Full-Stack Express Server** (`/server.ts` + `/src/server/*`) — Powers the live Node.js runtime with SQLite (`better-sqlite3`), scrypt password hashing, Bearer token RBAC sessions, `multer` image upload validation, and Telegram Bot API alerts.
- **PHP 8+ & MySQL 8+ Backend Deliverables** (`/backend` & `/database/schema.sql`) — Normalized MySQL schema and PHP PDO REST API for traditional Apache/Nginx + PHP + MySQL hosting.

---

## 2. Local Development on Windows 11 (VS Code)

### Option A: Node.js + Vite Full-Stack Mode (Recommended for Instant Launch)
1. Install **Node.js 20+ LTS** and **Visual Studio Code**.
2. Open the project folder in VS Code and run:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in optional secrets:
   ```env
   TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
   TELEGRAM_CHAT_ID=your_numeric_chat_id
   ```
4. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000` in your browser.
6. Visit `http://localhost:3000/admin` to complete the **First-Run Administrator Setup** (no default password is hardcoded).

### Option B: PHP 8+ & MySQL 8+ Backend Mode (Windows 11)
1. Install **PHP 8.2+** (enable `pdo_mysql`, `curl`, `fileinfo` in `php.ini`) and **MySQL 8.0+**.
2. Import the normalized schema:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
3. Configure environment variables (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
4. Run the PHP API server:
   ```bash
   php -S 127.0.0.1:8000 backend/api/index.php
   ```
5. Build the React frontend (`npm run build`) and serve `dist/` via Nginx/Apache, proxying `/api/*` to PHP.

---

## 3. Telegram Bot Setup Guide

1. Open Telegram and message `@BotFather`.
2. Run `/newbot`, choose a name (e.g., `ISLOMJON TECH Orders`), and copy the HTTP API token.
3. Add the token to your server `.env` as `TELEGRAM_BOT_TOKEN` (never expose it in frontend `VITE_*` variables).
4. Get your numeric chat ID (via `@userinfobot` or a private group chat ID) and set `TELEGRAM_CHAT_ID` in `.env` or inside **Admin Dashboard → Site Settings → Telegram Chat ID**.

---

## 4. Security Configuration Checklist

- **No Default Admin Password:** First-run `/api/auth/setup` creates the administrator account with `scrypt` (Node.js) or `ARGON2ID` (PHP) and locks itself immediately once claimed.
- **Session Storage:** Admin Bearer tokens are kept strictly in React memory (never stored in `localStorage` or `sessionStorage`).
- **Prepared Statements:** Every SQL query uses parameterized bindings.
- **File Uploads:** Restricted to `image/jpeg`, `image/png`, and `image/webp` up to 5MB with randomized filenames and `X-Content-Type-Options: nosniff`.
- **Secrets Isolation:** `TELEGRAM_BOT_TOKEN` and `ADMIN_SETUP_PASSCODE` remain exclusively on the server.
