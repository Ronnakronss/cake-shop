/* ============================================
   Sweet Layers — Admin JS (Supabase Version)
   ============================================ */

// === Admin Login ===

function initAdminLogin() {
  const form = document.getElementById('admin-login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;

    if (!email || !password) {
      showToast('กรุณากรอกอีเมลและรหัสผ่าน', 'error');
      return;
    }

    const btn = document.getElementById('btn-admin-login');
    btn.disabled = true;
    btn.textContent = 'กำลังเข้าสู่ระบบ...';

    // Check admin credentials from Supabase
    const { data, error } = await db
      .from('admin_users')
      .select('*')
      .eq('email', email)
      .eq('password', password)
      .single();

    if (error || !data) {
      showToast('อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'error');
      btn.disabled = false;
      btn.textContent = 'เข้าสู่ระบบ →';
      return;
    }

    // Store auth in sessionStorage
    sessionStorage.setItem('sl_auth', JSON.stringify({ email: data.email, loggedIn: true }));
    showToast('เข้าสู่ระบบสำเร็จ!', 'success');
    
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 500);
  });
}

// === Admin Auth Check ===

function checkAdminAuth() {
  const auth = sessionStorage.getItem('sl_auth');
  if (!auth) {
    window.location.href = 'login.html';
    return false;
  }
  const parsed = JSON.parse(auth);
  if (!parsed.loggedIn) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

function adminLogout() {
  sessionStorage.removeItem('sl_auth');
  window.location.href = 'login.html';
}


// === Dashboard ===

let allBookings = [];
let allWorkshops = [];
let currentPage = 1;
const perPage = 8;
let searchTerm = '';

async function initDashboard() {
  allWorkshops = await getWorkshops();
  await loadBookings();
  renderStats();
  initSearch();
  initEditBookingForm();
  initNewWorkshopForm();
  initSidebarNav();
  initCalendar();
}

// === Stats ===

function renderStats() {
  const totalEl = document.getElementById('stat-total');
  const workshopsEl = document.getElementById('stat-workshops');
  const changeEl = document.getElementById('stat-change');
  const nextEl = document.getElementById('stat-next');

  // Count this month's bookings
  const now = new Date();
  const thisMonth = allBookings.filter(b => {
    const d = new Date(b.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  if (totalEl) animateCounter(totalEl, thisMonth.length);
  if (workshopsEl) animateCounter(workshopsEl, allWorkshops.length);
  if (changeEl) changeEl.textContent = '↑ เพิ่มขึ้นจากเดือนก่อน';
  if (nextEl && allWorkshops.length > 0) {
    nextEl.textContent = `ถัดไป: ${allWorkshops[0].title}`;
  }
}

function animateCounter(el, target) {
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 20));
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = current;
  }, 40);
}

// === Bookings ===

async function loadBookings() {
  allBookings = await getBookings();
  
  // Filter by search
  let filtered = allBookings;
  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    filtered = allBookings.filter(b =>
      b.name.toLowerCase().includes(term) ||
      b.phone.includes(term) ||
      b.course.toLowerCase().includes(term)
    );
  }

  renderBookingsTable(filtered);
}

function renderBookingsTable(bookings) {
  const tbody = document.getElementById('bookings-tbody');
  const paginationInfo = document.getElementById('pagination-info');
  if (!tbody) return;

  // Pagination
  const total = bookings.length;
  const start = (currentPage - 1) * perPage;
  const end = Math.min(start + perPage, total);
  const pageBookings = bookings.slice(start, end);

  if (paginationInfo) {
    paginationInfo.textContent = `แสดง ${total > 0 ? start + 1 : 0}-${end} จาก ${total} รายการ`;
  }

  tbody.innerHTML = pageBookings.map(b => {
    const initials = b.name.substring(0, 2);
    const colors = ['#E91E63', '#4CAF50', '#2196F3', '#FF9800', '#9C27B0'];
    const color = colors[b.name.charCodeAt(0) % colors.length];

    return `
      <tr data-id="${b.id}">
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:32px;height:32px;border-radius:50%;background:${color};color:white;display:flex;align-items:center;justify-content:center;font-size:0.7rem;font-weight:600;">${initials}</div>
            <span>${b.name}</span>
          </div>
        </td>
        <td>${b.phone}</td>
        <td>${formatShortDate(b.date)}</td>
        <td><span class="course-badge">${b.course}</span></td>
        <td>
          <button class="table-action-btn edit" onclick="openEditModal('${b.id}')" title="แก้ไข">✏️</button>
          <button class="table-action-btn delete" onclick="deleteBooking('${b.id}')" title="ลบ">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');

  // Update pagination buttons
  const prevBtn = document.getElementById('btn-prev');
  const nextBtn = document.getElementById('btn-next');
  if (prevBtn) prevBtn.disabled = currentPage <= 1;
  if (nextBtn) nextBtn.disabled = end >= total;
}

function prevPage() {
  if (currentPage > 1) {
    currentPage--;
    loadBookings();
  }
}

function nextPage() {
  currentPage++;
  loadBookings();
}

// === Search ===

function initSearch() {
  const searchInput = document.getElementById('search-bookings');
  if (!searchInput) return;

  let debounceTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      searchTerm = e.target.value.trim();
      currentPage = 1;
      loadBookings();
    }, 300);
  });
}

// === Delete Booking ===

async function deleteBooking(bookingId) {
  if (!confirm('ต้องการลบรายการจองนี้ใช่หรือไม่?')) return;

  const success = await deleteBookingById(bookingId);
  if (success) {
    showToast('ลบรายการจองสำเร็จ', 'success');
    await loadBookings();
    renderStats();
  } else {
    showToast('เกิดข้อผิดพลาดในการลบ', 'error');
  }
}

// === Edit Booking Modal ===

function openEditModal(bookingId) {
  const booking = allBookings.find(b => b.id === bookingId);
  if (!booking) return;

  document.getElementById('edit-id').value = booking.id;
  document.getElementById('edit-name').value = booking.name;
  document.getElementById('edit-phone').value = booking.phone;
  document.getElementById('edit-date').value = booking.date;

  // Populate course dropdown
  const courseSelect = document.getElementById('edit-course');
  courseSelect.innerHTML = '';
  allWorkshops.forEach(ws => {
    const option = document.createElement('option');
    option.value = ws.title;
    option.textContent = ws.title;
    if (ws.title === booking.course) option.selected = true;
    courseSelect.appendChild(option);
  });

  document.getElementById('edit-modal').classList.add('active');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('active');
}

function initEditBookingForm() {
  const form = document.getElementById('edit-booking-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const name = document.getElementById('edit-name').value.trim();
    const phone = document.getElementById('edit-phone').value.trim();
    const course = document.getElementById('edit-course').value;
    const date = document.getElementById('edit-date').value;

    const success = await updateBookingById(id, { name, phone, course, date });
    
    if (success) {
      showToast('แก้ไขรายการจองสำเร็จ', 'success');
      closeEditModal();
      await loadBookings();
    } else {
      showToast('เกิดข้อผิดพลาด', 'error');
    }
  });
}

// === New Workshop Modal ===

function openNewWorkshopModal() {
  document.getElementById('workshop-modal').classList.add('active');
}

function closeNewWorkshopModal() {
  document.getElementById('workshop-modal').classList.remove('active');
}

function initNewWorkshopForm() {
  const form = document.getElementById('new-workshop-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('ws-title').value.trim();
    const price = parseInt(document.getElementById('ws-price').value);
    const description = document.getElementById('ws-desc').value.trim();
    const duration = document.getElementById('ws-duration').value.trim();
    const maxStudents = parseInt(document.getElementById('ws-max').value);
    const level = document.getElementById('ws-level').value;

    const newWorkshop = {
      id: 'ws-' + Date.now().toString(36),
      title,
      price,
      description,
      duration,
      level,
      max_students: maxStudents,
      menu_count: 0,
      menu_items: [],
      image: 'images/omakase-regular.png'
    };

    const { error } = await db
      .from('workshops')
      .insert([newWorkshop]);

    if (error) {
      showToast('เกิดข้อผิดพลาดในการบันทึก: ' + error.message, 'error');
      return;
    }

    showToast('เพิ่มเซ็ตโอมากาเสะสำเร็จ!', 'success');
    closeNewWorkshopModal();
    form.reset();
    
    allWorkshops = await getWorkshops();
    renderStats();
  });
}


// ============================================
//   Sidebar Navigation (Tab Switching)
// ============================================

function initSidebarNav() {
  const navBookings = document.getElementById('nav-bookings');
  const navCalendar = document.getElementById('nav-calendar');
  const navSettings = document.getElementById('nav-settings');

  if (navBookings) navBookings.addEventListener('click', (e) => { e.preventDefault(); switchView('bookings'); });
  if (navCalendar) navCalendar.addEventListener('click', (e) => { e.preventDefault(); switchView('calendar'); });
  if (navSettings) navSettings.addEventListener('click', (e) => { e.preventDefault(); switchView('settings'); });
}

function switchView(view) {
  // Hide all sections
  const topbar = document.querySelector('.admin-topbar');
  const statsGrid = document.querySelector('.stats-grid');
  const bookingsSection = document.querySelector('.bookings-section');
  const calendarSection = document.getElementById('calendar-section');
  const settingsSection = document.getElementById('settings-section');

  if (topbar) topbar.style.display = 'none';
  if (statsGrid) statsGrid.style.display = 'none';
  if (bookingsSection) bookingsSection.style.display = 'none';
  if (calendarSection) calendarSection.style.display = 'none';
  if (settingsSection) settingsSection.style.display = 'none';

  // Update sidebar active
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));

  if (view === 'bookings') {
    if (topbar) topbar.style.display = 'flex';
    if (statsGrid) statsGrid.style.display = 'grid';
    if (bookingsSection) bookingsSection.style.display = 'block';
    document.getElementById('nav-bookings')?.classList.add('active');
  } else if (view === 'calendar') {
    if (calendarSection) calendarSection.style.display = 'block';
    document.getElementById('nav-calendar')?.classList.add('active');
    renderCalendar();
  } else if (view === 'settings') {
    if (settingsSection) settingsSection.style.display = 'block';
    document.getElementById('nav-settings')?.classList.add('active');
  }
}


// ============================================
//   Calendar View
// ============================================

let calYear, calMonth, calSelectedDate = null;

const THAI_MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
  'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];

const THAI_MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.',
  'ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];

const THAI_DAYS = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];

function initCalendar() {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
}

function calPrevMonth() {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  calSelectedDate = null;
  renderCalendar();
}

function calNextMonth() {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  calSelectedDate = null;
  renderCalendar();
}

function calGoToday() {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  calSelectedDate = now.toISOString().split('T')[0];
  renderCalendar();
  showDayDetail(calSelectedDate);
}

function renderCalendar() {
  const grid = document.getElementById('calendar-grid');
  const label = document.getElementById('cal-month-label');
  if (!grid || !label) return;

  label.textContent = `${THAI_MONTHS[calMonth]} ${calYear}`;

  // Build booking count map { "2026-03-24": 3, ... }
  const bookingMap = {};
  allBookings.forEach(b => {
    if (!bookingMap[b.date]) bookingMap[b.date] = [];
    bookingMap[b.date].push(b);
  });

  // Get max students for each workshop
  const wsMaxMap = {};
  allWorkshops.forEach(ws => {
    wsMaxMap[ws.title] = ws.maxStudents || 12;
  });

  // Calendar math
  const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  let html = '';

  // Empty cells before 1st
  for (let i = 0; i < firstDay; i++) {
    html += '<div class="cal-day empty"></div>';
  }

  // Day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const bookings = bookingMap[dateStr] || [];
    const count = bookings.length;
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === calSelectedDate;

    // Check if any course is full for this date
    let isFull = false;
    if (count > 0) {
      const courseGroups = {};
      bookings.forEach(b => {
        if (!courseGroups[b.course]) courseGroups[b.course] = 0;
        courseGroups[b.course]++;
      });
      for (const course in courseGroups) {
        const max = wsMaxMap[course] || 12;
        if (courseGroups[course] >= max) { isFull = true; break; }
      }
    }

    let classes = 'cal-day';
    if (isToday) classes += ' today';
    if (isSelected) classes += ' selected';

    // Dots
    let dotsHtml = '';
    if (count > 0) {
      const dotColors = ['pink', 'green', 'orange', 'purple'];
      const uniqueCourses = [...new Set(bookings.map(b => b.course))];
      dotsHtml = '<div class="cal-day-dots">';
      uniqueCourses.slice(0, 4).forEach((_, i) => {
        dotsHtml += `<div class="cal-dot ${dotColors[i % dotColors.length]}"></div>`;
      });
      dotsHtml += '</div>';
    } else {
      dotsHtml = '<div class="cal-day-dots"></div>';
    }

    // Badge
    let badgeHtml = '';
    if (count > 0) {
      const badgeClass = isFull ? 'is-full' : 'has-bookings';
      badgeHtml = `<div class="cal-day-badge ${badgeClass}">${count}</div>`;
    }

    html += `
      <div class="${classes}" onclick="calSelectDay('${dateStr}')" data-date="${dateStr}">
        ${badgeHtml}
        <span>${day}</span>
        ${dotsHtml}
      </div>
    `;
  }

  grid.innerHTML = html;

  // If a day is selected, refresh detail
  if (calSelectedDate) {
    showDayDetail(calSelectedDate);
  }
}

function calSelectDay(dateStr) {
  calSelectedDate = dateStr;

  // Update selected visual
  document.querySelectorAll('.cal-day').forEach(el => {
    el.classList.remove('selected');
    if (el.dataset.date === dateStr) el.classList.add('selected');
  });

  showDayDetail(dateStr);
}

function showDayDetail(dateStr) {
  const headerEl = document.getElementById('cal-detail-date');
  const countEl = document.getElementById('cal-detail-count');
  const listEl = document.getElementById('cal-detail-list');
  if (!headerEl || !listEl) return;

  // Parse date for display
  const d = new Date(dateStr);
  const dayName = THAI_DAYS[d.getDay()];
  const dayNum = d.getDate();
  const monthName = THAI_MONTHS_SHORT[d.getMonth()];
  headerEl.textContent = `วัน${dayName}ที่ ${dayNum} ${monthName} ${d.getFullYear()}`;

  // Filter bookings for this date
  const dayBookings = allBookings.filter(b => b.date === dateStr);

  if (countEl) {
    countEl.textContent = dayBookings.length > 0 ? `${dayBookings.length} รายการ` : '';
  }

  if (dayBookings.length === 0) {
    listEl.innerHTML = `
      <div class="detail-empty">
        <span>✨</span>
        <p>ไม่มีรายการจองในวันนี้</p>
      </div>
    `;
    return;
  }

  const colors = ['#E91E63', '#4CAF50', '#2196F3', '#FF9800', '#9C27B0'];

  listEl.innerHTML = dayBookings.map(b => {
    const initials = b.name.substring(0, 2);
    const color = colors[b.name.charCodeAt(0) % colors.length];

    return `
      <div class="detail-booking-card">
        <div class="detail-booking-name">
          <div class="avatar-mini" style="background:${color};">${initials}</div>
          ${b.name}
        </div>
        <div class="detail-booking-info">
          <span>📞 ${b.phone}</span>
          <span>🕐 ${b.time || '14:00'}</span>
        </div>
        <div class="detail-booking-course">${b.course}</div>
      </div>
    `;
  }).join('');
}

