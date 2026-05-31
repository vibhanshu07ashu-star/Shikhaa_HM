const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'hostel.db');
let db;

function getDb() {
  return db;
}

function initDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) return reject(err);

      db.serialize(() => {
        db.run(`
          CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            phone TEXT NOT NULL,
            password TEXT NOT NULL,
            created_at TEXT NOT NULL
          )
        `);

        db.run(`
          CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            course TEXT NOT NULL,
            room_id INTEGER,
            registered_at TEXT NOT NULL
          )
        `);

        db.run(`
          CREATE TABLE IF NOT EXISTS rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room_number TEXT NOT NULL,
            type TEXT NOT NULL,
            occupied INTEGER DEFAULT 0
          )
        `);

        db.run(`
          CREATE TABLE IF NOT EXISTS fees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            amount REAL NOT NULL,
            status TEXT NOT NULL,
            due_date TEXT NOT NULL,
            created_at TEXT NOT NULL
          )
        `);

        db.run(`
          CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            subject TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
          )
        `);

        const roomData = [
          ['A101', 'Single'],
          ['A102', 'Single'],
          ['A103', 'Double'],
          ['B201', 'Double'],
          ['B202', 'Suite']
        ];

        db.all('SELECT COUNT(*) as count FROM rooms', [], (countErr, rows) => {
          if (countErr) return reject(countErr);
          if (rows[0].count === 0) {
            const stmt = db.prepare('INSERT INTO rooms (room_number, type, occupied) VALUES (?, ?, 0)');
            roomData.forEach((room) => stmt.run(room));
            stmt.finalize(resolve);
          } else {
            resolve();
          }
        });
      });
    });
  });
}

module.exports = { initDatabase, getDb };
