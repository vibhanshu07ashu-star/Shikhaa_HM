const express = require('express');
const path = require('path');
const { initDatabase, getDb } = require('./db');
const { router: authRouter } = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Import auth routes
app.use('/api/auth', authRouter);

initDatabase()
  .then(() => console.log('Database initialized.'))
  .catch((err) => {
    console.error('Database initialization failed:', err);
    process.exit(1);
  });

app.get('/api/students', async (req, res) => {
  const db = getDb();
  db.all('SELECT * FROM students ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/students', (req, res) => {
  const { name, email, phone, course, roomId } = req.body;
  if (!name || !email || !phone || !course) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  const db = getDb();
  const query = `INSERT INTO students (name, email, phone, course, room_id, registered_at)
                 VALUES (?, ?, ?, ?, ?, datetime('now'))`;
  db.run(query, [name, email, phone, course, roomId || null], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    if (roomId) {
      db.run('UPDATE rooms SET occupied = 1 WHERE id = ?', [roomId]);
    }

    res.json({ id: this.lastID, name, email, phone, course, roomId });
  });
});

app.get('/api/rooms', (req, res) => {
  const db = getDb();
  db.all('SELECT * FROM rooms ORDER BY id', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/rooms/allocate', (req, res) => {
  const { studentId, roomId } = req.body;
  if (!studentId || !roomId) {
    return res.status(400).json({ error: 'studentId and roomId are required.' });
  }

  const db = getDb();
  db.run('UPDATE students SET room_id = ? WHERE id = ?', [roomId, studentId], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    db.run('UPDATE rooms SET occupied = 1 WHERE id = ?', [roomId], function (roomErr) {
      if (roomErr) return res.status(500).json({ error: roomErr.message });
      res.json({ success: true });
    });
  });
});

app.get('/api/fees', (req, res) => {
  const db = getDb();
  const query = `SELECT fees.id, fees.student_id, fees.amount, fees.status, fees.due_date, students.name as student_name
                 FROM fees
                 LEFT JOIN students ON students.id = fees.student_id
                 ORDER BY fees.id DESC`;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/fees', (req, res) => {
  const { studentId, amount, dueDate } = req.body;
  if (!studentId || !amount || !dueDate) {
    return res.status(400).json({ error: 'studentId, amount, and dueDate are required.' });
  }

  const db = getDb();
  db.run(
    'INSERT INTO fees (student_id, amount, status, due_date, created_at) VALUES (?, ?, ?, ?, datetime(\'now\'))',
    [studentId, amount, 'pending', dueDate],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, studentId, amount, dueDate, status: 'pending' });
    }
  );
});

app.post('/api/fees/pay', (req, res) => {
  const { feeId } = req.body;
  if (!feeId) {
    return res.status(400).json({ error: 'feeId is required.' });
  }

  const db = getDb();
  db.run('UPDATE fees SET status = ? WHERE id = ?', ['paid', feeId], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

app.get('/api/complaints', (req, res) => {
  const db = getDb();
  db.all('SELECT * FROM complaints ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/complaints', (req, res) => {
  const { studentId, subject, description } = req.body;
  if (!studentId || !subject || !description) {
    return res.status(400).json({ error: 'studentId, subject, and description are required.' });
  }

  const db = getDb();
  db.run(
    'INSERT INTO complaints (student_id, subject, description, status, created_at) VALUES (?, ?, ?, ?, datetime(\'now\'))',
    [studentId, subject, description, 'open'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, studentId, subject, description, status: 'open' });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Hostel Management System running at http://localhost:${PORT}`);
});
