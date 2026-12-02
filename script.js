const STORAGE_KEY = "clinic_care_appointments";

// Lấy danh sách từ localStorage
function getAppointments() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

// Lưu danh sách vào localStorage
function saveAppointments(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// --- CHUYỂN ĐỔI TAB GIAO DIỆN (SPA) ---
const tabClient = document.getElementById("tab-client");
const tabAdmin = document.getElementById("tab-admin");
const clientPortal = document.getElementById("client-portal");
const adminPortal = document.getElementById("admin-portal");

tabClient.addEventListener("click", () => {
  tabClient.classList.add("active");
  tabAdmin.classList.remove("active");
  clientPortal.classList.add("active");
  adminPortal.classList.remove("active");
});

tabAdmin.addEventListener("click", () => {
  tabAdmin.classList.add("active");
  tabClient.classList.remove("active");
  adminPortal.classList.add("active");
  clientPortal.classList.remove("active");
  renderTable();
});

// --- THIẾT LẬP NGÀY TỐI THIỂU (KHÔNG CHO CHỌN NGÀY QUÁ KHỨ) ---
const examDateInput = document.getElementById("exam-date");
const todayStr = new Date().toISOString().split("T")[0];
examDateInput.setAttribute("min", todayStr);

// --- HÀM TẠO MÃ LỊCH HẸN: CC-[4 số ngẫu nhiên]-[NgàyThángNăm] ---
function generateBookingCode(dateString) {
  // Tạo 4 chữ số ngẫu nhiên (từ 1000 đến 9999)
  const random4Digits = Math.floor(1000 + Math.random() * 9000);
  // dateString có dạng YYYY-MM-DD -> chuyển thành DDMMYYYY
  const [year, month, day] = dateString.split("-");
  const formattedDate = `${day}${month}${year}`;
  return `CC-${random4Digits}-${formattedDate}`;
}

// --- VALIDATION & SUBMIT FORM ---
const bookingForm = document.getElementById("booking-form");
const modal = document.getElementById("success-modal");
const modalCodeEl = document.getElementById("modal-booking-code");
const closeModalBtn = document.getElementById("close-modal-btn");

bookingForm.addEventListener("submit", (e) => {
  e.preventDefault();

  // Lấy giá trị các trường
  const name = document.getElementById("patient-name").value.trim();
  const phone = document.getElementById("patient-phone").value.trim();
  const email = document.getElementById("patient-email").value.trim();
  const department = document.getElementById("department").value;
  const examDate = examDateInput.value;
  const examTime = document.getElementById("exam-time").value;
  const symptoms = document.getElementById("symptoms").value.trim();

  // Xóa lỗi cũ
  document.querySelectorAll(".error-msg").forEach((el) => (el.textContent = ""));
  let isValid = true;

  // 1. Kiểm tra Họ tên
  if (!name) {
    document.getElementById("err-name").textContent = "Vui lòng nhập họ tên bệnh nhân.";
    isValid = false;
  }

  // 2. Kiểm tra SĐT Việt Nam (10 số, bắt đầu bằng 03, 05, 07, 08, 09)
  const vnPhoneRegex = /^(0[3|5|7|8|9])+([0-9]{8})$/;
  if (!phone) {
    document.getElementById("err-phone").textContent = "Vui lòng nhập số điện thoại.";
    isValid = false;
  } else if (!vnPhoneRegex.test(phone)) {
    document.getElementById("err-phone").textContent = "SĐT phải gồm 10 chữ số hợp lệ tại Việt Nam (VD: 0912345678).";
    isValid = false;
  }

  // 3. Kiểm tra Email (nếu có nhập)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.getElementById("err-email").textContent = "Định dạng email không hợp lệ.";
    isValid = false;
  }

  // 4. Kiểm tra Khoa khám
  if (!department) {
    document.getElementById("err-dept").textContent = "Vui lòng chọn khoa khám.";
    isValid = false;
  }

  // 5. Kiểm tra Ngày khám (không được nhỏ hơn hôm nay)
  if (!examDate) {
    document.getElementById("err-date").textContent = "Vui lòng chọn ngày khám.";
    isValid = false;
  } else if (examDate < todayStr) {
    document.getElementById("err-date").textContent = "Không được chọn ngày trong quá khứ.";
    isValid = false;
  }

  // 6. Kiểm tra Khung giờ
  if (!examTime) {
    document.getElementById("err-time").textContent = "Vui lòng chọn khung giờ khám.";
    isValid = false;
  }

  // 7. Kiểm tra Triệu chứng
  if (!symptoms) {
    document.getElementById("err-symptoms").textContent = "Vui lòng nhập triệu chứng bệnh.";
    isValid = false;
  }

  if (!isValid) return;

  // Tạo đối tượng lịch hẹn mới
  const bookingCode = generateBookingCode(examDate);
  const newAppointment = {
    code: bookingCode,
    name,
    phone,
    email,
    department,
    examDate,
    examTime,
    symptoms,
    status: "Chờ xác nhận"
  };

  // Lưu vào localStorage
  const appointments = getAppointments();
  appointments.push(newAppointment);
  saveAppointments(appointments);

  // Hiển thị Modal thông báo thành công
  modalCodeEl.textContent = bookingCode;
  modal.classList.add("show");
  bookingForm.reset();
});

closeModalBtn.addEventListener("click", () => {
  modal.classList.remove("show");
});

// --- GIAO DIỆN 2: RENDER BẢNG, TÌM KIẾM, SẮP XẾP & ĐỔI TRẠNG THÁI ---
const tbody = document.getElementById("appointments-tbody");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-date");

function formatDateDisplay(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

function renderTable() {
  let list = getAppointments();
  const keyword = searchInput.value.trim().toLowerCase();
  const sortOrder = sortSelect.value;

  // 1. Lọc theo Số điện thoại hoặc Mã lịch hẹn
  if (keyword) {
    list = list.filter(
      (item) =>
        item.code.toLowerCase().includes(keyword) ||
        item.phone.includes(keyword)
    );
  }

  // 2. Sắp xếp theo Ngày khám
  if (sortOrder === "asc") {
    list.sort((a, b) => a.examDate.localeCompare(b.examDate));
  } else if (sortOrder === "desc") {
    list.sort((a, b) => b.examDate.localeCompare(a.examDate));
  }

  tbody.innerHTML = "";

  if (list.length === 0) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  list.forEach((item) => {
    let badgeClass = "badge-pending";
    if (item.status === "Đã xác nhận") badgeClass = "badge-confirmed";
    if (item.status === "Đã hủy") badgeClass = "badge-cancelled";

    const isProcessed = item.status !== "Chờ xác nhận";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${item.code}</strong></td>
      <td>${item.name}</td>
      <td>${item.phone}</td>
      <td>${item.department}</td>
      <td>${formatDateDisplay(item.examDate)}<br><small>${item.examTime}</small></td>
      <td><span class="badge ${badgeClass}">${item.status}</span></td>
      <td>
        <div class="action-btns">
          <button class="btn-sm btn-confirm" ${isProcessed ? "disabled" : ""} onclick="updateStatus('${item.code}', 'Đã xác nhận')">Xác nhận</button>
          <button class="btn-sm btn-cancel" ${isProcessed ? "disabled" : ""} onclick="updateStatus('${item.code}', 'Đã hủy')">Hủy</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Cập nhật trạng thái và lưu lại localStorage
window.updateStatus = function (code, newStatus) {
  const appointments = getAppointments();
  const target = appointments.find((item) => item.code === code);
  if (target) {
    target.status = newStatus;
    saveAppointments(appointments);
    renderTable();
  }
};
searchInput.addEventListener("input", renderTable);
sortSelect.addEventListener("change", renderTable);

// Render lần đầu
renderTable();