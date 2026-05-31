const tabs = document.querySelectorAll('nav button');
const sections = document.querySelectorAll('.tab');

function switchTab(target) {
  tabs.forEach((button) => button.classList.toggle('active', button.dataset.tab === target));
  sections.forEach((section) => section.id === target ? section.classList.add('active') : section.classList.remove('active'));
}

tabs.forEach((button) => button.addEventListener('click', () => switchTab(button.dataset.tab)));

const studentForm = document.getElementById('student-form');
const feeForm = document.getElementById('fee-form');
const complaintForm = document.getElementById('complaint-form');

const studentsTable = document.getElementById('students-table');
const roomsTable = document.getElementById('rooms-table');
const feesTable = document.getElementById('fees-table');
const complaintsTable = document.getElementById('complaints-table');

const studentRoomSelect = document.getElementById('student-room');
const feeStudentSelect = document.getElementById('fee-student');
const complaintStudentSelect = document.getElementById('complaint-student');

const cardStudents = document.getElementById('card-students strong');
const cardRooms = document.getElementById('card-rooms strong');
const cardFees = document.getElementById('card-fees strong');
const cardComplaints = document.getElementById('card-complaints strong');

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Request failed');
  }
  return response.json();
}

async function loadStudents() {
  const students = await fetchJson('/api/students');
  studentsTable.innerHTML = students.map((student) => `
    <tr>
      <td>${student.id}</td>
      <td>${student.name}</td>
      <td>${student.email}</td>
      <td>${student.phone}</td>
      <td>${student.course}</td>
      <td>${student.room_id || 'Unallocated'}</td>
      <td>${student.registered_at}</td>
    </tr>
  `).join('');

  const options = students.map((student) => `<option value="${student.id}">${student.name} (#${student.id})</option>`).join('');
  feeStudentSelect.innerHTML = options;
  complaintStudentSelect.innerHTML = options;
  cardStudents.textContent = students.length;
}

async function loadRooms() {
  const rooms = await fetchJson('/api/rooms');
  roomsTable.innerHTML = rooms.map((room) => `
    <tr>
      <td>${room.id}</td>
      <td>${room.room_number}</td>
      <td>${room.type}</td>
      <td>${room.occupied ? 'Occupied' : 'Available'}</td>
    </tr>
  `).join('');

  studentRoomSelect.innerHTML = ['<option value="">Select available room</option>', ...rooms.filter((room) => !room.occupied).map((room) => `<option value="${room.id}">${room.room_number} (${room.type})</option>`)];
  cardRooms.textContent = rooms.length;
}

async function loadFees() {
  const fees = await fetchJson('/api/fees');
  feesTable.innerHTML = fees.map((fee) => `
    <tr>
      <td>${fee.id}</td>
      <td>${fee.student_name || 'Unknown'}</td>
      <td>${fee.amount.toFixed(2)}</td>
      <td>${fee.status}</td>
      <td>${fee.due_date}</td>
      <td>${fee.status === 'pending' ? `<button class="small" data-fee="${fee.id}">Mark Paid</button>` : '—'}</td>
    </tr>
  `).join('');
  cardFees.textContent = fees.length;

  document.querySelectorAll('[data-fee]').forEach((button) => {
    button.addEventListener('click', async () => {
      await fetchJson('/api/fees/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feeId: Number(button.dataset.fee) })
      });
      await loadFees();
    });
  });
}

async function loadComplaints() {
  const complaints = await fetchJson('/api/complaints');
  complaintsTable.innerHTML = complaints.map((item) => `
    <tr>
      <td>${item.id}</td>
      <td>${item.student_id}</td>
      <td>${item.subject}</td>
      <td>${item.description}</td>
      <td>${item.status}</td>
    </tr>
  `).join('');
  cardComplaints.textContent = complaints.length;
}

studentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    name: document.getElementById('student-name').value.trim(),
    email: document.getElementById('student-email').value.trim(),
    phone: document.getElementById('student-phone').value.trim(),
    course: document.getElementById('student-course').value.trim(),
    roomId: document.getElementById('student-room').value || null
  };
  await fetchJson('/api/students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  studentForm.reset();
  await refreshAll();
});

feeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    studentId: Number(feeStudentSelect.value),
    amount: parseFloat(document.getElementById('fee-amount').value),
    dueDate: document.getElementById('fee-due-date').value
  };
  if (!data.studentId) return alert('Select a student first.');
  await fetchJson('/api/fees', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  feeForm.reset();
  await loadFees();
});

complaintForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    studentId: Number(complaintStudentSelect.value),
    subject: document.getElementById('complaint-subject').value.trim(),
    description: document.getElementById('complaint-description').value.trim()
  };
  if (!data.studentId) return alert('Select a student first.');
  await fetchJson('/api/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  complaintForm.reset();
  await loadComplaints();
});

async function refreshAll() {
  await Promise.all([loadStudents(), loadRooms(), loadFees(), loadComplaints()]);
}

// Display user info and setup logout
function setupUserInfo() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userNameElement = document.getElementById('user-name');
  const logoutBtn = document.getElementById('logout-btn');

  if (user.name) {
    userNameElement.textContent = `Welcome, ${user.name}`;
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }
}

window.addEventListener('load', () => {
  setupUserInfo();
  refreshAll();
});
