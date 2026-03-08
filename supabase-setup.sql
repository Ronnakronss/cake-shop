-- ============================================
-- Sweet Layers — Supabase Database Setup
-- รันใน Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ============================================

-- 1. ตาราง workshops (เมนูโอมากาเสะ)
CREATE TABLE IF NOT EXISTS workshops (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  price INTEGER NOT NULL,
  description TEXT,
  duration TEXT,
  level TEXT,
  max_students INTEGER DEFAULT 12,
  menu_count INTEGER DEFAULT 6,
  menu_items TEXT[] DEFAULT '{}',
  image TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ตาราง bookings (รายการจอง)
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  course TEXT NOT NULL,
  date DATE NOT NULL,
  time TEXT,
  status TEXT DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ตาราง admin_users (แอดมิน)
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- เปิด RLS (Row Level Security) แต่อนุญาตทุกคนอ่าน/เขียน
-- (สำหรับ production ควรตั้ง policies ที่เข้มงวดกว่านี้)
-- ============================================

ALTER TABLE workshops ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- อนุญาตทุกคนอ่าน workshops
CREATE POLICY "Allow public read workshops" ON workshops FOR SELECT USING (true);
-- อนุญาตทุกคนเพิ่ม/แก้ workshops (สำหรับ admin)
CREATE POLICY "Allow public insert workshops" ON workshops FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update workshops" ON workshops FOR UPDATE USING (true);
CREATE POLICY "Allow public delete workshops" ON workshops FOR DELETE USING (true);

-- อนุญาตทุกคนอ่าน/เพิ่ม/แก้/ลบ bookings
CREATE POLICY "Allow public read bookings" ON bookings FOR SELECT USING (true);
CREATE POLICY "Allow public insert bookings" ON bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update bookings" ON bookings FOR UPDATE USING (true);
CREATE POLICY "Allow public delete bookings" ON bookings FOR DELETE USING (true);

-- อนุญาตทุกคนอ่าน admin_users (สำหรับ login check)
CREATE POLICY "Allow public read admin" ON admin_users FOR SELECT USING (true);

-- ============================================
-- ข้อมูลเริ่มต้น
-- ============================================

-- เมนูโอมากาเสะ 2 เซ็ต
INSERT INTO workshops (id, title, price, description, duration, level, max_students, menu_count, menu_items, image) VALUES
(
  'ws-001',
  'เค้กโอมากาเสะ คลาสสิก',
  1290,
  'เซ็ตขนมเค้กโอมากาเสะคัดสรรพิเศษ 6 คำ เสิร์ฟทีละคำ ตั้งแต่เค้กนุ่มละมุนไปจนถึงเค้กรสเข้มข้น เลือกสรรวัตถุดิบชั้นดีตามฤดูกาล',
  '1.5 ชั่วโมง',
  'แนะนำ',
  12,
  6,
  ARRAY['มัทฉะโรลเค้กนุ่มละมุน (Matcha Roll Cake)', 'สตรอว์เบอร์รีชอร์ตเค้ก (Strawberry Shortcake)', 'ยูซุทาร์ตสุดสดชื่น (Yuzu Tart)', 'มาการองราสป์เบอร์รี (Raspberry Macaron)', 'ช็อกโกแลตมูสเค้กเข้มข้น (Rich Chocolate Mousse)', 'ชาเก็นไมฉะร้อน (Hot Genmaicha Tea)'],
  'images/omakase-regular.png'
),
(
  'ws-002',
  'เค้กโอมากาเสะ × ขนมเพชรบุรี',
  1590,
  'ประสบการณ์สุดพิเศษ! ผสมผสานเค้กสไตล์ตะวันตกกับขนมไทยเพชรบุรีขึ้นชื่อ อาทิ หม้อแกง ทองหยิบ ทองหยอด ฝอยทอง ในรูปแบบโอมากาเสะ 8 คำ',
  '2 ชั่วโมง',
  'ซิกเนเจอร์',
  10,
  8,
  ARRAY['สปอนจ์เค้กฝอยทอง (Foi Thong Sponge Cake)', 'ชีสเค้กหน้าหม้อแกงเผือก (Taro Mor Kaeng Cheesecake)', 'ทาร์ตทองหยอดครีมสด (Thong Yod Fresh Cream Tart)', 'มูสเค้กชาไทยไข่มุก (Thai Tea Boba Mousse)', 'มาการองรสกะทิอบควันเทียน (Smoked Coconut Macaron)', 'ชูครีมไส้สังขยาใบเตย (Pandan Custard Choux)', 'เค้กมะพร้าวน้ำหอมอ่อน (Young Coconut Cake)', 'ชากุหลาบออร์แกนิคร้อน (Hot Organic Rose Tea)'],
  'images/omakase-phetchaburi.png'
)
ON CONFLICT (id) DO NOTHING;

-- แอดมิน (password แบบ plain text สำหรับ demo — production ควรใช้ hash)
INSERT INTO admin_users (email, password) VALUES
('admin@sweetlayers.com', 'admin123')
ON CONFLICT (email) DO NOTHING;

-- ข้อมูลจองตัวอย่าง
INSERT INTO bookings (id, name, phone, course, date, time, status, created_at) VALUES
('demo-001', 'สมใจ วงษ์ประเสริฐ', '0891234567', 'เค้กโอมากาเสะ คลาสสิก', '2026-03-24', '14:00-15:30', 'confirmed', NOW()),
('demo-002', 'ประภาส สุขสมบูรณ์', '0919876543', 'เค้กโอมากาเสะ × ขนมเพชรบุรี', '2026-03-25', '14:00-16:00', 'confirmed', NOW()),
('demo-003', 'นภัสสร แสงทอง', '0854567890', 'เค้กโอมากาเสะ คลาสสิก', '2026-03-26', '14:00-15:30', 'confirmed', NOW()),
('demo-004', 'วิชัย รักเรียน', '0623217654', 'เค้กโอมากาเสะ × ขนมเพชรบุรี', '2026-03-28', '14:00-16:00', 'confirmed', NOW())
ON CONFLICT (id) DO NOTHING;
