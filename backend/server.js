const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { Pool } = require("pg");

const app = express();
app.use(cors());

const hasilDir = path.join(__dirname, "hasil_record");
if (!fs.existsSync(hasilDir)) {
  fs.mkdirSync(hasilDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, hasilDir),
  filename: (req, file, cb) => cb(null, file.originalname),
});

const upload = multer({ storage });

// Konfigurasi PostgreSQL
const pool = new Pool({
  host: "10.0.0.99",
  user: "masnamri",
  password: "4dM1NmRn@Mri.123?",
  database: "homelab",
  port: 5433,
});

app.post("/upload", upload.single("video"), async (req, res) => {
  const fileName = req.file.filename;
  console.log("Video uploaded:", fileName);

  const match = fileName.match(/^(.+)_([0-9]+)_\d{8}_\d{6}\.mp4$/);
  let nama_pengguna = null;
  let usia = null;
  if (match) {
    nama_pengguna = match[1];
    usia = parseInt(match[2], 10);
  }

  try {
    const query = `
      INSERT INTO labai01.face_recognition (nama_pengguna, usia, nama_video, created_at)
      VALUES ($1, $2, $3, NOW())
    `;
    await pool.query(query, [nama_pengguna, usia, fileName]);
    console.log("Data inserted into DB:", nama_pengguna, usia, fileName);
  } catch (err) {
    console.error("Database error:", err);
    return res.status(500).json({ message: "Database error", error: err });
  }

  res.json({ message: "Upload and DB insert success", file: fileName });
});

app.listen(5000, () => console.log("Server running on http://localhost:5000"));
