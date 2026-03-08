/* ============================================
   Sweet Layers — ร้านขนมเค้กโอมากาเสะ Main JS
   Supabase Backend Version
   ============================================ */

// === Data Layer (Supabase) ===

// Get workshops from Supabase
async function getWorkshops() {
  const { data, error } = await db
    .from('workshops')
    .select('*')
    .order('price', { ascending: true });
  
  if (error) {
    console.error('Error fetching workshops:', error);
    return [];
  }
  
  // Map DB columns to JS camelCase
  return data.map(w => ({
    id: w.id,
    title: w.title,
    price: w.price,
    description: w.description,
    duration: w.duration,
    level: w.level,
    maxStudents: w.max_students,
    menuCount: w.menu_count,
    menuItems: w.menu_items || [],
    image: w.image
  }));
}

// Get bookings from Supabase
async function getBookings() {
  const { data, error } = await db
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching bookings:', error);
    return [];
  }
  
  return data.map(b => ({
    id: b.id,
    name: b.name,
    phone: b.phone,
    course: b.course,
    date: b.date,
    time: b.time,
    status: b.status,
    createdAt: b.created_at
  }));
}

// Save booking to Supabase
async function saveBooking(booking) {
  const { data, error } = await db
    .from('bookings')
    .insert([{
      id: booking.id,
      name: booking.name,
      phone: booking.phone,
      course: booking.course,
      date: booking.date,
      time: booking.time,
      status: booking.status,
      created_at: booking.createdAt
    }])
    .select();
  
  if (error) {
    console.error('Error saving booking:', error);
    return null;
  }
  
  return data ? data[0] : booking;
}

// Delete booking from Supabase
async function deleteBookingById(bookingId) {
  const { error } = await db
    .from('bookings')
    .delete()
    .eq('id', bookingId);
  
  if (error) {
    console.error('Error deleting booking:', error);
    return false;
  }
  return true;
}

// Update booking in Supabase
async function updateBookingById(bookingId, updates) {
  const { error } = await db
    .from('bookings')
    .update(updates)
    .eq('id', bookingId);
  
  if (error) {
    console.error('Error updating booking:', error);
    return false;
  }
  return true;
}

// === Helper Functions ===

function generateId() {
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9);
}

// Format Thai date
function formatThaiDate(dateStr) {
  const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
    'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const days = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
  
  const d = new Date(dateStr);
  const dayName = days[d.getDay()];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  
  return `วัน${dayName}ที่ ${day} ${month} ${year}`;
}

// Format short date
function formatShortDate(dateStr) {
  const months = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.',
    'ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const d = new Date(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// Check if date is fully booked
async function isDateFullyBooked(date, courseName, workshops) {
  const { count, error } = await db
    .from('bookings')
    .select('*', { count: 'exact', head: true })
    .eq('date', date)
    .eq('course', courseName);
  
  if (error) return false;
  
  const ws = workshops ? workshops.find(w => w.title === courseName) : null;
  const maxStudents = ws ? ws.maxStudents : 12;
  return count >= maxStudents;
}

// Get booking count for a date/course
async function getBookingCount(date, courseName) {
  const { count, error } = await db
    .from('bookings')
    .select('*', { count: 'exact', head: true })
    .eq('date', date)
    .eq('course', courseName);
  
  return error ? 0 : count;
}

// Get next available date for a course
async function getNextAvailableDate(courseName, startDate, workshops) {
  let date = new Date(startDate);
  for (let i = 0; i < 30; i++) {
    date.setDate(date.getDate() + 1);
    const dateStr = date.toISOString().split('T')[0];
    const isFull = await isDateFullyBooked(dateStr, courseName, workshops);
    if (!isFull) {
      return dateStr;
    }
  }
  return null;
}


// === Homepage Functions ===

async function renderWorkshopCards() {
  const grid = document.getElementById('workshops-grid');
  if (!grid) return;

  // Show loading
  grid.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);">กำลังโหลด...</div>';

  const workshops = await getWorkshops();
  
  if (workshops.length === 0) {
    grid.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);">ไม่พบเมนูโอมากาเสะ</div>';
    return;
  }
  
  grid.innerHTML = workshops.map((ws, i) => `
    <article class="workshop-card animate-fadeInUp delay-${i + 1}" aria-labelledby="ws-title-${ws.id}">
      <div class="card-image-wrapper">
        <img src="${ws.image}" alt="${ws.title}" class="card-image" loading="lazy">
      </div>
      <div class="card-body">
        <div class="card-title-row">
          <h3 class="card-title" id="ws-title-${ws.id}">${ws.title}</h3>
          <span class="card-price">฿${ws.price.toLocaleString()}</span>
        </div>
        <div class="card-meta">${ws.menuCount} คำ โอมากาเสะ</div>
        <p class="card-desc">${ws.description}</p>
        <ul class="card-menu-list">
          ${ws.menuItems.map(item => `<li><span class="bullet" aria-hidden="true">🍰</span> ${item}</li>`).join('')}
        </ul>
        <div class="card-footer">
          <div class="card-footer-info">
            <span>🕐 ${ws.duration}</span>
            <span>👥 สูงสุด ${ws.maxStudents} คน</span>
            <span>📊 ${ws.level}</span>
          </div>
        </div>
        <div style="margin-top:16px;">
          <a href="booking.html?course=${encodeURIComponent(ws.id)}" class="btn btn-primary btn-block btn-sm" aria-label="จองคิว ${ws.title}">
            จองเลย
          </a>
        </div>
      </div>
    </article>
  `).join('');
}

// Mobile menu
function initMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const links = document.getElementById('navbar-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    const isOpen = links.style.display === 'flex';
    links.style.display = isOpen ? 'none' : 'flex';
    links.style.flexDirection = 'column';
    links.style.position = 'absolute';
    links.style.top = '64px';
    links.style.left = '0';
    links.style.right = '0';
    links.style.background = 'white';
    links.style.padding = '16px 24px';
    links.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)';
    links.style.zIndex = '99';
    toggle.setAttribute('aria-expanded', !isOpen);
  });
}


// === Booking Form Functions ===

async function initBookingForm() {
  const form = document.getElementById('booking-form');
  const courseSelect = document.getElementById('course');
  const dateInput = document.getElementById('booking-date');
  const phoneInput = document.getElementById('phone');
  const submitBtn = document.getElementById('btn-confirm-booking');
  const dateStatus = document.getElementById('date-status');
  
  if (!form) return;

  // === Phone: digits only, max 10 ===
  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/[^0-9]/g, '').slice(0, 10);
  });

  // Populate course dropdown from Supabase
  const workshops = await getWorkshops();
  workshops.forEach(ws => {
    const option = document.createElement('option');
    option.value = ws.id;
    option.textContent = `${ws.title} — ฿${ws.price.toLocaleString()}`;
    courseSelect.appendChild(option);
  });

  // Pre-select course from URL
  const params = new URLSearchParams(window.location.search);
  const preselectedCourse = params.get('course');
  if (preselectedCourse) {
    courseSelect.value = preselectedCourse;
  }

  // Set min date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  dateInput.min = tomorrow.toISOString().split('T')[0];

  // === Real-time date availability check ===
  async function checkDateAvailability() {
    const courseId = courseSelect.value;
    const date = dateInput.value;
    if (!courseId || !date) {
      if (dateStatus) dateStatus.style.display = 'none';
      submitBtn.disabled = false;
      return;
    }
    const workshop = workshops.find(w => w.id === courseId);
    const courseName = workshop ? workshop.title : '';

    // Show loading
    dateStatus.innerHTML = '⏳ กำลังตรวจสอบ...';
    dateStatus.className = 'date-status-msg';
    dateStatus.style.display = 'block';

    const isFull = await isDateFullyBooked(date, courseName, workshops);
    
    if (isFull) {
      const nextDate = await getNextAvailableDate(courseName, date, workshops);
      const nextStr = nextDate ? formatShortDate(nextDate) : 'ไม่มี';
      dateStatus.innerHTML = `⚠️ วันที่เลือกเต็มแล้ว! วันที่ว่างถัดไป: <strong>${nextStr}</strong>`;
      dateStatus.classList.add('is-full');
      dateStatus.classList.remove('is-available');
      dateStatus.style.display = 'block';
      submitBtn.disabled = true;
    } else {
      const count = await getBookingCount(date, courseName);
      const maxStudents = workshop ? workshop.maxStudents : 12;
      const remaining = maxStudents - count;
      dateStatus.innerHTML = `✅ ว่าง — เหลืออีก ${remaining} ที่`;
      dateStatus.classList.remove('is-full');
      dateStatus.classList.add('is-available');
      dateStatus.style.display = 'block';
      submitBtn.disabled = false;
    }
  }

  dateInput.addEventListener('change', checkDateAvailability);
  courseSelect.addEventListener('change', checkDateAvailability);

  // Form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('fullname').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const courseId = courseSelect.value;
    const date = dateInput.value;

    // Validation
    if (!name || !phone || !courseId || !date) {
      showToast('กรุณากรอกข้อมูลให้ครบทุกช่อง', 'error');
      return;
    }

    if (!/^[0-9]{9,10}$/.test(phone)) {
      showToast('กรุณากรอกเบอร์โทรศัพท์ 10 หลัก', 'error');
      return;
    }

    const workshop = workshops.find(w => w.id === courseId);
    const courseName = workshop ? workshop.title : '';

    // Check if date is fully booked
    const isFull = await isDateFullyBooked(date, courseName, workshops);
    if (isFull) {
      sessionStorage.setItem('fb_course', courseName);
      sessionStorage.setItem('fb_date', date);
      sessionStorage.setItem('fb_image', workshop ? workshop.image : '');
      window.location.href = 'fully-booked.html';
      return;
    }

    // Disable button while saving
    submitBtn.disabled = true;
    submitBtn.textContent = 'กำลังบันทึก...';

    // Determine time based on course
    const time = workshop && workshop.id === 'ws-002' ? '14:00-16:00' : '14:00-15:30';

    // Create booking
    const booking = {
      id: generateId(),
      name,
      phone,
      course: courseName,
      date,
      time,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    const result = await saveBooking(booking);

    if (result) {
      // Save to sessionStorage for confirmed page
      sessionStorage.setItem('last_booking', JSON.stringify(booking));
      sessionStorage.setItem('last_booking_image', workshop ? workshop.image : '');
      window.location.href = 'confirmed.html';
    } else {
      showToast('เกิดข้อผิดพลาด กรุณาลองใหม่', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'ยืนยันการจอง →';
    }
  });
}


// === Confirmed Page Functions ===

function renderConfirmedPage() {
  const bookingData = sessionStorage.getItem('last_booking');
  const bookingImage = sessionStorage.getItem('last_booking_image');
  
  if (!bookingData) return;

  const booking = JSON.parse(bookingData);

  const courseNameEl = document.getElementById('detail-course-name');
  const dateEl = document.getElementById('detail-date');
  const timeEl = document.getElementById('detail-time');
  const imageEl = document.getElementById('detail-image');

  if (courseNameEl) courseNameEl.textContent = booking.course;
  if (dateEl) dateEl.textContent = formatThaiDate(booking.date);
  if (timeEl) timeEl.textContent = booking.time + ' น.';
  if (imageEl && bookingImage) imageEl.src = bookingImage;
}

function downloadTicket() {
  const bookingData = sessionStorage.getItem('last_booking');
  if (!bookingData) return;

  const booking = JSON.parse(bookingData);
  
  const ticketText = `
╔══════════════════════════════════════╗
║     Sweet Layers                    ║
║     ตั๋วจองคิวโอมากาเสะเค้ก           ║
╠══════════════════════════════════════╣
║  ชื่อ: ${booking.name.padEnd(28)}║
║  คอร์ส: ${booking.course.padEnd(26)}║
║  วันที่: ${formatShortDate(booking.date).padEnd(25)}║
║  เวลา: ${booking.time.padEnd(27)}║
║  สถานที่: Sweet Layers ร้านขนมเค้ก   ║
║  รหัสจอง: ${booking.id.substring(0,16).padEnd(24)}║
╠══════════════════════════════════════╣
║  แสดงตั๋วนี้ที่หน้าร้าน               ║
╚══════════════════════════════════════╝
  `.trim();

  const blob = new Blob([ticketText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ticket-${booking.id.substring(0,8)}.txt`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('ดาวน์โหลดตั๋วสำเร็จ!', 'success');
}


// === Fully Booked Page Functions ===

async function renderFullyBookedPage() {
  const courseName = sessionStorage.getItem('fb_course') || 'เค้กโอมากาเสะ คลาสสิก';
  const date = sessionStorage.getItem('fb_date') || new Date().toISOString().split('T')[0];
  const image = sessionStorage.getItem('fb_image') || 'images/omakase-regular.png';

  const courseLink = document.getElementById('course-name-link');
  const slotImage = document.getElementById('slot-image');
  const slotDate = document.getElementById('next-slot-date');

  if (courseLink) courseLink.textContent = courseName;
  if (slotImage) slotImage.src = image;

  // Get next available date from Supabase
  const workshops = await getWorkshops();
  const nextDate = await getNextAvailableDate(courseName, date, workshops);
  if (slotDate && nextDate) {
    slotDate.textContent = `${formatShortDate(nextDate)} • 14:00 น.`;
  }
}


// === Toast Notification ===

function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    padding: 14px 24px;
    border-radius: 12px;
    font-family: var(--font-th);
    font-size: 0.9rem;
    font-weight: 500;
    color: white;
    z-index: 9999;
    animation: fadeInUp 0.3s ease;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
    max-width: 360px;
  `;

  if (type === 'success') {
    toast.style.background = 'linear-gradient(135deg, #4CAF50, #66BB6A)';
  } else if (type === 'error') {
    toast.style.background = 'linear-gradient(135deg, #F44336, #EF5350)';
  } else {
    toast.style.background = 'linear-gradient(135deg, #2196F3, #42A5F5)';
  }

  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'fadeIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
