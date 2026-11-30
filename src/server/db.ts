import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'database');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'islomjon_tech.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name_uz TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      name_en TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      slug TEXT NOT NULL UNIQUE,
      name_uz TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_uz TEXT NOT NULL,
      description_ru TEXT NOT NULL,
      description_en TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_type TEXT NOT NULL CHECK (service_type IN ('phone_service', 'web_studio')),
      slug TEXT NOT NULL UNIQUE,
      title_uz TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_en TEXT NOT NULL,
      description_uz TEXT NOT NULL,
      description_ru TEXT NOT NULL,
      description_en TEXT NOT NULL,
      features_uz TEXT NOT NULL DEFAULT '[]',
      features_ru TEXT NOT NULL DEFAULT '[]',
      features_en TEXT NOT NULL DEFAULT '[]',
      starting_price REAL NOT NULL CHECK (starting_price >= 0),
      estimated_time_uz TEXT NOT NULL,
      estimated_time_ru TEXT NOT NULL,
      estimated_time_en TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      preferred_contact TEXT NOT NULL DEFAULT 'telegram',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      order_category TEXT NOT NULL CHECK (order_category IN ('phone_service', 'web_studio', 'phone_market')),
      service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'in_progress', 'completed', 'cancelled')),
      device_brand TEXT NOT NULL DEFAULT '',
      device_model TEXT NOT NULL DEFAULT '',
      problem_description TEXT NOT NULL DEFAULT '',
      preferred_contact TEXT NOT NULL DEFAULT 'telegram',
      total_amount REAL NOT NULL DEFAULT 0,
      internal_notes TEXT NOT NULL DEFAULT '',
      telegram_notified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL CHECK (unit_price >= 0),
      line_total REAL NOT NULL CHECK (line_total >= 0)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      amount REAL NOT NULL CHECK (amount >= 0),
      currency TEXT NOT NULL DEFAULT 'USD',
      payment_method TEXT NOT NULL DEFAULT 'cash',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded')),
      recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_uz TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      title_en TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Business',
      description_uz TEXT NOT NULL,
      description_ru TEXT NOT NULL,
      description_en TEXT NOT NULL,
      technologies TEXT NOT NULL DEFAULT '[]',
      live_url TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Live' CHECK (status IN ('Live', 'In Development', 'Case Study')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trade_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      preferred_contact TEXT NOT NULL DEFAULT 'telegram',
      device_model TEXT NOT NULL,
      storage_capacity TEXT NOT NULL,
      condition_grade TEXT NOT NULL,
      asking_price REAL NOT NULL CHECK (asking_price >= 0),
      description TEXT NOT NULL DEFAULT '',
      photo_urls TEXT NOT NULL DEFAULT '[]',
      imei_acknowledged INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'approved', 'declined')),
      internal_notes TEXT NOT NULL DEFAULT '',
      telegram_notified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'archived')),
      telegram_notified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_name TEXT NOT NULL,
      service_area TEXT NOT NULL,
      order_code TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL,
      is_approved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      setting_key TEXT PRIMARY KEY,
      setting_value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_services_type ON services(service_type);
  `);

  seedInitialData();
}

function seedInitialData(): void {
  // Roles
  const insertRole = db.prepare(`INSERT OR IGNORE INTO roles (name) VALUES (?)`);
  insertRole.run('admin');
  insertRole.run('manager');
  insertRole.run('customer');

  // Default settings (no invented phone numbers, addresses, or social links)
  const settingsDefaults: Array<[string, string]> = [
    ['business_name', 'ISLOMJON TECH'],
    ['slogan_uz', 'Texnologiya va ishonch — bitta manzilda.'],
    ['slogan_ru', 'Технологии и доверие — всё в одном месте.'],
    ['slogan_en', 'Technology and Trust — All in One Place.'],
    ['hero_headline_uz', 'ISLOMJON TECH — Aqlli Texnologiya. Ishonchli Yechimlar.'],
    ['hero_headline_ru', 'ISLOMJON TECH — Умные технологии. Надёжные решения.'],
    ['hero_headline_en', 'ISLOMJON TECH — Smart Technology. Reliable Solutions.'],
    ['phone_number', ''],
    ['telegram_url', ''],
    ['instagram_url', ''],
    ['working_hours_uz', ''],
    ['working_hours_ru', ''],
    ['working_hours_en', ''],
    ['location_uz', ''],
    ['location_ru', ''],
    ['location_en', ''],
    ['telegram_chat_id', ''],
    ['default_language', 'uz'],
  ];
  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO site_settings (setting_key, setting_value) VALUES (?, ?)`
  );
  for (const [k, v] of settingsDefaults) {
    insertSetting.run(k, v);
  }

  // Categories
  const catCount = (db.prepare(`SELECT COUNT(*) AS cnt FROM categories`).get() as { cnt: number }).cnt;
  if (catCount === 0) {
    const insertCat = db.prepare(
      `INSERT INTO categories (slug, name_uz, name_ru, name_en, sort_order) VALUES (?, ?, ?, ?, ?)`
    );
    const categoriesData = [
      ['smartphones', 'Smartfonlar', 'Смартфоны', 'Smartphones', 1],
      ['cases', 'Gʻiloflar', 'Чехлы', 'Phone Cases', 2],
      ['screen-protectors', 'Himoya oynalari', 'Защитные стёкла', 'Screen Protectors', 3],
      ['chargers', 'Quvvatlagichlar', 'Зарядные устройства', 'Chargers', 4],
      ['cables', 'Zaryadlash kabellari', 'Кабели зарядки', 'Charging Cables', 5],
      ['headphones', 'Quloqchinlar', 'Наушники', 'Headphones', 6],
      ['holders', 'Telefon tutqichlar', 'Держатели для телефонов', 'Phone Holders', 7],
      ['other', 'Boshqa aksessuarlar', 'Другие аксессуары', 'Other Accessories', 8],
    ];
    for (const c of categoriesData) {
      insertCat.run(...c);
    }
  }

  // Services (7 Phone Services + 8 Web Studio Services)
  const svcCount = (db.prepare(`SELECT COUNT(*) AS cnt FROM services`).get() as { cnt: number }).cnt;
  if (svcCount === 0) {
    const insertSvc = db.prepare(`
      INSERT INTO services (
        service_type, slug, title_uz, title_ru, title_en,
        description_uz, description_ru, description_en,
        features_uz, features_ru, features_en,
        starting_price, estimated_time_uz, estimated_time_ru, estimated_time_en,
        image_url, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const phoneServices = [
      [
        'phone_service',
        'smartphone-diagnostics',
        'Smartfon diagnostikasi',
        'Диагностика смартфона',
        'Smartphone Diagnostics',
        'Batareya holati, quvvat tizimi, sensorlar, mikrofon, karnay va dasturiy barqarorlikni toʻliq tekshirish.',
        'Полная проверка состояния аккумулятора, системы питания, датчиков, микрофона, динамиков и стабильности ПО.',
        'Comprehensive inspection of battery health, charging circuitry, sensors, audio modules, and system stability.',
        '[]',
        '[]',
        '[]',
        5,
        '20–40 daqiqa',
        '20–40 минут',
        '20–40 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        1,
      ],
      [
        'phone_service',
        'software-configuration',
        'Dasturiy taʼminotni sozlash',
        'Настройка программного обеспечения',
        'Software Configuration',
        'Qurilmani boshlangʻich sozlash, hisoblar, xavfsizlik parametrlari va kerakli dasturlarni tartibli oʻrnatish.',
        'Первичная настройка устройства, учётных записей, параметров безопасности и установка необходимых приложений.',
        'Clean device setup, account configuration, privacy hardening, and essential application setup.',
        '[]',
        '[]',
        '[]',
        8,
        '30–60 daqiqa',
        '30–60 минут',
        '30–60 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        2,
      ],
      [
        'phone_service',
        'official-os-updates',
        'Rasmiy OT yangilanishlari',
        'Официальные обновления ОС',
        'Official OS Updates',
        'Ishlab chiqaruvchi tomonidan rasman qoʻllab-quvvatlanadigan qurilmalarda operatsion tizimni xavfsiz yangilash.',
        'Безопасное обновление операционной системы на устройствах, официально поддерживаемых производителем.',
        'Safe operating system updates exclusively where officially supported by the device manufacturer.',
        '[]',
        '[]',
        '[]',
        10,
        '45–90 daqiqa',
        '45–90 минут',
        '45–90 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        3,
      ],
      [
        'phone_service',
        'authorized-data-transfer',
        'Mijoz ruxsati bilan maʼlumot koʻchirish',
        'Перенос данных с согласия клиента',
        'Authorized Data Transfer',
        'Kontaktlar, rasmlar, videolar va muhim hujjatlarni mijoz roziligi bilan yangi telefonga xavfsiz koʻchirish.',
        'Безопасный перенос контактов, фото, видео и важных документов на новое устройство с согласия владельца.',
        'Secure migration of contacts, photos, media, and documents between devices with explicit owner authorization.',
        '[]',
        '[]',
        '[]',
        10,
        '30–90 daqiqa',
        '30–90 минут',
        '30–90 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        4,
      ],
      [
        'phone_service',
        'external-phone-cleaning',
        'Telefonni tashqi tozalash',
        'Внешняя чистка смартфона',
        'External Phone Cleaning',
        'Zaryadlash porti, karnay panjaralari, kamera oynasi va korpusni maxsus antistatika vositalari bilan ehtiyotkor tozalash.',
        'Бережная чистка разъёма зарядки, сеток динамиков, блока камер и корпуса специальными антистатическими средствами.',
        'Careful cleaning of charging port, speaker grilles, camera housing, and chassis using anti-static tools.',
        '[]',
        '[]',
        '[]',
        6,
        '15–25 daqiqa',
        '15–25 минут',
        '15–25 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        5,
      ],
      [
        'phone_service',
        'screen-protector-installation',
        'Himoya oynasini oʻrnatish',
        'Установка защитного стекла',
        'Screen Protector Installation',
        'Changdan tozalangan muhitda pufakchasiz va aniq markazlashtirilgan holda sifatli himoya oynasini yopishtirish.',
        'Точная установка защитного стекла без пузырей и пыли с идеальным выравниванием по рамкам экрана.',
        'Dust-free, bubble-free precision alignment and installation of tempered or matte screen protection.',
        '[]',
        '[]',
        '[]',
        5,
        '10–15 daqiqa',
        '10–15 минут',
        '10–15 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        6,
      ],
      [
        'phone_service',
        'repair-consultation',
        'Smartfon taʼmiri boʻyicha konsultatsiya',
        'Консультация по ремонту смартфона',
        'Smartphone Repair Consultation',
        'Nosozlik sababini aniqlash, taʼmirlash maqsadga muvofiqligini baholash va ehtiyot qismlar boʻyicha shaffof maslahat.',
        'Определение причины неисправности, оценка целесообразности ремонта и прозрачная консультация по комплектующим.',
        'Honest technical assessment of hardware symptoms, repair feasibility, and transparent part options.',
        '[]',
        '[]',
        '[]',
        0,
        '15–30 daqiqa',
        '15–30 минут',
        '15–30 minutes',
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
        7,
      ],
    ];

    const webServices = [
      [
        'web_studio',
        'landing-pages',
        'Landing Page saytlar',
        'Лендинг-страницы',
        'Landing Pages',
        'Mahsulot yoki xizmatni taqdim etuvchi tezkor, konversiyaga yoʻnaltirilgan zamonaviy bir sahifali veb-sayt.',
        'Быстрый, конверсионный одностраничный сайт для презентации продукта, услуги или рекламной кампании.',
        'Fast, conversion-focused single-page website engineered for product launches and lead generation.',
        JSON.stringify(['Responsive Mobile Design', 'Contact & Telegram Lead Form', 'SEO Meta Setup']),
        JSON.stringify(['Адаптивный дизайн', 'Форма заявок в Telegram', 'Базовое SEO']),
        JSON.stringify(['Responsive Mobile Design', 'Telegram Lead Capture', 'Technical SEO Ready']),
        150,
        '3–5 kun',
        '3–5 дней',
        '3–5 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        1,
      ],
      [
        'web_studio',
        'personal-portfolio',
        'Shaxsiy portfolio saytlar',
        'Персональные сайты-портфолио',
        'Personal Portfolio Websites',
        'Mutaxassislar, dizaynerlar va dasturchilar uchun shaxsiy brend va loyihalar koʻrgazmasini jamlagan sayt.',
        'Персональный сайт для специалистов, дизайнеров и разработчиков с презентацией опыта и проектов.',
        'Tailored personal showcase websites for engineers, designers, and independent consultants.',
        JSON.stringify(['Project Case Studies', 'Multilingual Option', 'Fast Static/React Build']),
        JSON.stringify(['Галерея проектов', 'Мультиязычность', 'Высокая скорость загрузки']),
        JSON.stringify(['Project Case Studies', 'Multilingual Option', 'Custom Visual Identity']),
        180,
        '4–7 kun',
        '4–7 дней',
        '4–7 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        2,
      ],
      [
        'web_studio',
        'business-websites',
        'Biznes veb-saytlar',
        'Корпоративные бизнес-сайты',
        'Business Websites',
        'Kompaniyaning xizmatlari, jamoasi, afzalliklari va mijozlar bilan aloqa tizimini birlashtirgan koʻp sahifali sayt.',
        'Многостраничный сайт компании с каталогом услуг, информацией о бренде и системой приёма заявок.',
        'Multi-page company platform presenting services, trust credentials, and structured inquiry workflows.',
        JSON.stringify(['Multi-page Architecture', 'Admin Content Control', 'Telegram Integration']),
        JSON.stringify(['Многостраничная структура', 'Админ-панель', 'Интеграция с Telegram']),
        JSON.stringify(['Multi-page Architecture', 'Admin Dashboard Ready', 'Telegram Notifications']),
        300,
        '7–14 kun',
        '7–14 дней',
        '7–14 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        3,
      ],
      [
        'web_studio',
        'ecommerce-websites',
        'Internet-doʻkonlar (E-commerce)',
        'Интернет-магазины (E-commerce)',
        'E-Commerce Websites',
        'Mahsulot katalogi, filtrlar, savatcha, buyurtma boshqaruvi va admin panelga ega toʻliq savdo platformasi.',
        'Полноценный интернет-магазин с каталогом, фильтрами, корзиной, оформлением заказов и панелью администратора.',
        'Full online storefront with searchable catalog, category filters, shopping cart, and order management.',
        JSON.stringify(['Catalog & Cart Engine', 'Order & Stock Admin', 'SEO & Mobile Checkout']),
        JSON.stringify(['Каталог и корзина', 'Управление заказами и остатками', 'Мобильное оформление']),
        JSON.stringify(['Catalog & Cart Engine', 'Order & Stock Admin', 'Mobile-First Checkout']),
        550,
        '14–21 kun',
        '14–21 день',
        '14–21 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        4,
      ],
      [
        'web_studio',
        'restaurant-menu-websites',
        'Restoran va kafe menyu saytlari',
        'Сайты-меню для ресторанов и кафе',
        'Restaurant Menu Websites',
        'QR-kod orqali ochiladigan, toifalarga boʻlingan, tezkor va qulay raqamli menyu hamda bron qilish sahifasi.',
        'Быстрое цифровое меню с категориями блюд, поддержкой QR-кодов и формой бронирования столиков.',
        'QR-ready digital restaurant menu with categorized dishes, clear pricing, and table inquiry support.',
        JSON.stringify(['QR Menu Ready', 'Multi-language Menu', 'Instant Price Updates']),
        JSON.stringify(['Готово для QR-кода', 'Меню на нескольких языках', 'Быстрое обновление цен']),
        JSON.stringify(['QR Code Compatible', 'UZ / RU / EN Menu', 'Easy Category Updates']),
        200,
        '4–6 kun',
        '4–6 дней',
        '4–6 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        5,
      ],
      [
        'web_studio',
        'react-applications',
        'React veb-ilovalar',
        'Веб-приложения на React',
        'React Applications',
        'Murakkab biznes mantiqi, REST API integratsiyasi va zamonaviy SPA arxitekturasiga ega interaktiv veb-ilovalar.',
        'Интерактивные веб-приложения со сложной бизнес-логикой, интеграцией REST API и современной SPA-архитектурой.',
        'Custom interactive single-page web applications with structured state management and REST API backends.',
        JSON.stringify(['Modern React JS Architecture', 'REST API & Database', 'Role-Based Access']),
        JSON.stringify(['Архитектура React JS', 'REST API и база данных', 'Разграничение доступа']),
        JSON.stringify(['Modern React Architecture', 'REST API & Database', 'Role-Based Security']),
        450,
        '10–20 kun',
        '10–20 дней',
        '10–20 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        6,
      ],
      [
        'web_studio',
        'website-redesign',
        'Veb-sayt redizayni',
        'Редизайн веб-сайтов',
        'Website Redesign',
        'Eskirgan veb-saytlarni zamonaviy UI/UX standartlari asosida yangilash, tezlik va mobil moslashuvni yaxshilash.',
        'Обновление устаревшего сайта до современных стандартов UI/UX, повышение скорости и мобильной адаптивности.',
        'Modernizing existing websites with crisp UI/UX hierarchy, faster load performance, and mobile responsiveness.',
        JSON.stringify(['UI/UX Audit & Refresh', 'Mobile Responsiveness', 'Performance Tuning']),
        JSON.stringify(['Аудит и обновление UI/UX', 'Адаптация под мобильные', 'Оптимизация скорости']),
        JSON.stringify(['UI/UX Modernization', 'Mobile Optimization', 'Core Vitals Cleanup']),
        220,
        '5–10 kun',
        '5–10 дней',
        '5–10 days',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        7,
      ],
      [
        'web_studio',
        'website-maintenance',
        'Saytni texnik qoʻllab-quvvatlash',
        'Техническая поддержка сайтов',
        'Website Maintenance',
        'Mavjud saytlarni doimiy yangilab borish, zaxira nusxalash, xatoliklarni tuzatish va xavfsizlik nazorati.',
        'Регулярное обновление, резервное копирование, исправление ошибок и контроль безопасности действующих сайтов.',
        'Ongoing content updates, security patching, backup verification, and uptime monitoring for live sites.',
        JSON.stringify(['Regular Backups', 'Bug & Security Fixes', 'Content Updates']),
        JSON.stringify(['Резервное копирование', 'Исправление ошибок', 'Обновление контента']),
        JSON.stringify(['Scheduled Backups', 'Security & Bug Fixes', 'Content Updates']),
        80,
        'Oylik xizmat',
        'Ежемесячно',
        'Monthly retainer',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        8,
      ],
    ];

    for (const s of [...phoneServices, ...webServices]) {
      insertSvc.run(...s);
    }
  }

  // Products
  const prodCount = (db.prepare(`SELECT COUNT(*) AS cnt FROM products`).get() as { cnt: number }).cnt;
  if (prodCount === 0) {
    const getCatId = (slug: string) =>
      (db.prepare(`SELECT id FROM categories WHERE slug = ?`).get(slug) as { id: number }).id;

    const insertProd = db.prepare(`
      INSERT INTO products (
        category_id, slug, name_uz, name_ru, name_en,
        description_uz, description_ru, description_en,
        price, stock_quantity, is_featured, is_active, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const productsData = [
      [
        getCatId('smartphones'),
        'titanium-pro-flagship-256',
        'Titanium Pro Smartfon 256GB',
        'Смартфон Titanium Pro 256GB',
        'Titanium Pro Smartphone 256GB',
        'Toʻliq diagnostikadan oʻtgan, rasmiy tekshirilgan titanium korpusli flagman smartfon.',
        'Флагманский смартфон в титановом корпусе, прошедший полную диагностику и проверку.',
        'Diagnostics-verified flagship smartphone in brushed titanium housing with 256GB storage.',
        790,
        4,
        1,
        '/src/assets/images/product_flagship_smartphone_1796059510556.jpg',
      ],
      [
        getCatId('headphones'),
        'studio-anc-wireless-headphones',
        'Studio ANC Simsiz Quloqchin',
        'Беспроводные наушники Studio ANC',
        'Studio ANC Wireless Headphones',
        'Faol shovqinni kamaytirish (ANC) va USB-C tezkor quvvatlashga ega qulay simsiz quloqchin.',
        'Беспроводные наушники с активным шумоподавлением и быстрой зарядкой через USB-C.',
        'Active noise cancelling over-ear wireless headphones with balanced studio tuning and USB-C charging.',
        115,
        8,
        1,
        '/src/assets/images/product_accessories_bundle_1796059511573.jpg',
      ],
      [
        getCatId('chargers'),
        'gan-65w-dual-usb-c-charger',
        'GaN 65W Tezkor Quvvatlagich',
        'Быстрая зарядка GaN 65W',
        'GaN 65W Dual USB-C Charger',
        'Smartfon va noutbuklarni xavfsiz hamda tez quvvatlash uchun ixcham GaN PD 3.0 adapteri.',
        'Компактный сетевой адаптер GaN PD 3.0 для безопасной и быстрой зарядки смартфонов и ноутбуков.',
        'Compact Gallium Nitride 65W PD 3.0 fast charger with thermal protection for phones and laptops.',
        32,
        14,
        1,
        '/src/assets/images/product_accessories_bundle_1796059511573.jpg',
      ],
      [
        getCatId('cases'),
        'aramid-slim-protective-case',
        'Aramid Himoya Gʻilofi',
        'Защитный чехол Aramid',
        'Aramid Fiber Slim Case',
        'Yengil va mustahkam aramid tolali yupqa gʻilof, kamera blokini qirralardan himoya qiladi.',
        'Тонкий и прочный чехол из арамидного волокна с приподнятой защитой блока камер.',
        'Lightweight woven aramid fiber protective case with raised camera bezel and tactile grip.',
        24,
        18,
        0,
        '/src/assets/images/product_accessories_bundle_1796059511573.jpg',
      ],
      [
        getCatId('cables'),
        'braided-usbc-100w-cable',
        'Toʻqilgan USB-C 100W Kabel (1.5m)',
        'Плетёный кабель USB-C 100W (1.5 м)',
        'Braided USB-C 100W Cable (1.5m)',
        'E-Marker chipli mustahkam neylon qoplamali yuqori quvvatli maʼlumot va quvvatlash kabeli.',
        'Прочный кабель в нейлоновой оплётке со встроенным чипом E-Marker для быстрой зарядки до 100 Вт.',
        'Heavy-duty braided USB-C to USB-C 100W PD cable with E-Marker chip and aluminum connectors.',
        14,
        25,
        0,
        '/src/assets/images/product_accessories_bundle_1796059511573.jpg',
      ],
      [
        getCatId('screen-protectors'),
        'sapphire-tempered-glass-kit',
        'Toʻliq Qoplamali 9H Himoya Oynasi',
        'Закалённое защитное стекло 9H',
        'Edge-to-Edge 9H Tempered Glass',
        'Oleofob qoplamali va barmoq iziga chidamli tiniq himoya oynasi (oʻrnatish ramkasi bilan).',
        'Прозрачное закалённое стекло 9H с олеофобным покрытием и рамкой для точной установки.',
        'Ultra-clear 9H tempered glass protector with oleophobic coating and precision alignment tray.',
        12,
        30,
        0,
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
      ],
      [
        getCatId('holders'),
        'magnetic-aluminum-desk-stand',
        'Alyuminiy Magnit Stol Tutqichi',
        'Алюминиевая магнитная подставка',
        'Aluminum Magnetic Desk Holder',
        'Ish stoli va video qoʻngʻiroqlar uchun burchagi sozlanadigan mustahkam alyuminiy tutqich.',
        'Устойчивая алюминиевая подставка с регулируемым углом наклона для рабочего стола.',
        'Weighted anodized aluminum magnetic phone stand with multi-angle hinge for desk setups.',
        22,
        10,
        0,
        '/src/assets/images/product_flagship_smartphone_1796059510556.jpg',
      ],
      [
        getCatId('other'),
        'precision-microfiber-cleaning-kit',
        'Optik Tozalash Toʻplami',
        'Набор для чистки экранов и портов',
        'Precision Screen & Port Care Kit',
        'Ekran spreyi, yumshoq mikrofibra salfetka va port choʻtkasidan iborat parvarish toʻplami.',
        'Набор для ухода за гаджетами: безопасный спрей, плотная микрофибра и щёточка для разъёмов.',
        'Alcohol-free screen mist, high-density microfiber cloth, and anti-static port detailing brush.',
        10,
        20,
        0,
        '/src/assets/images/service_phone_diagnostics_1796059510479.jpg',
      ],
    ];

    for (const p of productsData) {
      insertProd.run(...p);
    }
  }

  // Portfolio Projects
  const portCount = (db.prepare(`SELECT COUNT(*) AS cnt FROM portfolio_projects`).get() as { cnt: number }).cnt;
  if (portCount === 0) {
    const insertPort = db.prepare(`
      INSERT INTO portfolio_projects (
        title_uz, title_ru, title_en, category,
        description_uz, description_ru, description_en,
        technologies, live_url, image_url, status, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const portfolioData = [
      [
        'ISLOMJON TECH Platforma',
        'Платформа ISLOMJON TECH',
        'ISLOMJON TECH Business Platform',
        'React',
        'Smartfon servisi, elektron doʻkon, trade-in va veb-studiya buyurtmalarini boshqaruvchi koʻp tilli platforma.',
        'Мультиязычная бизнес-платформа для сервиса смартфонов, интернет-магазина, trade-in и веб-студии.',
        'Full-stack multilingual business platform uniting phone service booking, online catalog, trade-in, and admin analytics.',
        JSON.stringify(['React JS', 'TypeScript', 'Tailwind CSS', 'REST API', 'SQL']),
        '',
        '/src/assets/images/studio_web_showcase_1796059513035.jpg',
        'Live',
        1,
      ],
      [
        'Bistro QR Raqamli Menyu',
        'Цифровое QR-меню Bistro',
        'Bistro QR Digital Menu System',
        'Landing Page',
        'Restoranlar uchun tezkor mobil menyu, toifalar boʻyicha qidiruv va stol band qilish interfeysi.',
        'Быстрое мобильное меню для ресторанов с фильтром категорий, мультиязычностью и бронированием.',
        'Mobile-first digital dining menu with instant category switching, multilingual items, and reservation inquiry flow.',
        JSON.stringify(['HTML5', 'SCSS', 'JavaScript', 'React JS']),
        '',
        '/src/assets/images/hero_islomjon_tech_1796059510847.jpg',
        'Case Study',
        1,
      ],
      [
        'Moda & Aksessuar E-Commerce',
        'Интернет-магазин аксессуаров',
        'Tech & Gear Storefront Architecture',
        'E-Commerce',
        'Katalog, narx filtri, savatcha va buyurtma bildirishnomalariga ega zamonaviy savdo tizimi.',
        'Современный интернет-магазин с каталогом, фильтрацией цен, корзиной и уведомлениями о заказах.',
        'Responsive retail storefront featuring inventory-linked cart checkout, price sorting, and Telegram order alerts.',
        JSON.stringify(['React JS', 'PHP 8', 'MySQL', 'CSS']),
        '',
        '/src/assets/images/product_accessories_bundle_1796059511573.jpg',
        'Case Study',
        1,
      ],
    ];

    for (const pr of portfolioData) {
      insertPort.run(...pr);
    }
  }
}
