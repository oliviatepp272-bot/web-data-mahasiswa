const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const APP_ENV = process.env.APP_ENV || "development";
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "mahasiswa.json");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), "utf8");
  }
}

function readMahasiswa() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw);
}

function writeMahasiswa(list) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
}

app.get("/mahasiswa", (req, res) => {
  const { nim, q } = req.query;
  let data = readMahasiswa();

  if (nim) {
    data = data.filter((m) =>
      m.nim.toLowerCase().includes(String(nim).trim().toLowerCase())
    );
  } else if (q) {
    const keyword = String(q).trim().toLowerCase();
    data = data.filter(
      (m) =>
        m.nim.toLowerCase().includes(keyword) ||
        m.nama.toLowerCase().includes(keyword)
    );
  }

  res.json(data);
});

app.post("/mahasiswa", (req, res) => {
  const { nim, nama, prodi, semester, email } = req.body;

  if (!nim || !nama || !prodi || !semester || !email) {
    return res.status(400).json({
      message: "Semua field (nim, nama, prodi, semester, email) wajib diisi."
    });
  }

  const cleanNim = String(nim).trim();
  const list = readMahasiswa();

  const duplikat = list.some((m) => m.nim === cleanNim);
  if (duplikat) {
    return res.status(409).json({
      message: "NIM " + cleanNim + " sudah terdaftar."
    });
  }

  const baru = {
    nim: cleanNim,
    nama: String(nama).trim(),
    prodi: String(prodi).trim(),
    semester: Number(semester),
    email: String(email).trim()
  };

  list.push(baru);
  writeMahasiswa(list);

  if (
    req.headers.accept &&
    req.headers.accept.includes("text/html") &&
    !req.is("application/json")
  ) {
    return res.redirect("/");
  }

  return res.status(201).json({
    message: "Data mahasiswa berhasil ditambahkan.",
    data: baru
  });
});

app.get("/", (req, res) => {
  const nimCari = (req.query.nim || "").trim();
  const semuaData = readMahasiswa();
  const hasilData = nimCari
    ? semuaData.filter((m) =>
        m.nim.toLowerCase().includes(nimCari.toLowerCase())
      )
    : semuaData;

  const rowsHtml =
    hasilData.length > 0
      ? hasilData
          .map(
            (m) =>
              "<tr>" +
              "<td>" + escapeHtml(m.nim) + "</td>" +
              "<td>" + escapeHtml(m.nama) + "</td>" +
              "<td>" + escapeHtml(m.prodi) + "</td>" +
              "<td>" + escapeHtml(String(m.semester)) + "</td>" +
              "<td>" + escapeHtml(m.email) + "</td>" +
              "</tr>"
          )
          .join("")
      : '<tr><td colspan="5" style="text-align:center;">Tidak ada data mahasiswa yang cocok.</td></tr>';

  const resetBtn = nimCari
    ? '<a href="/" style="padding:9px 14px;border-radius:6px;background:#64748b;color:#fff;text-decoration:none;font-size:13px;">Reset</a>'
    : "";

  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aplikasi Data Mahasiswa Berbasis Cloud</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 900px; margin: 32px auto; padding: 0 16px; background: #f8fafc; color: #0f172a; }
    h1 { margin-bottom: 4px; }
    .meta { color: #475569; font-size: 14px; margin-bottom: 24px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    label { display: block; font-size: 13px; font-weight: bold; margin-bottom: 4px; }
    input { width: 100%; box-sizing: border-box; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; }
    button { padding: 9px 16px; border: none; border-radius: 6px; background: #2563eb; color: #fff; cursor: pointer; font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 14px; }
    th { background: #f1f5f9; }
    .search-row { display: flex; gap: 8px; align-items: center; }
    .search-row input { max-width: 280px; }
    #pesan { margin-top: 10px; font-size: 14px; font-weight: bold; }
  </style>
</head>
<body>
  <h1>Aplikasi Data Mahasiswa Berbasis Cloud</h1>
  <div class="meta">Environment: <strong>${escapeHtml(APP_ENV)}</strong> | Port: <strong>${escapeHtml(String(PORT))}</strong></div>

  <div class="card">
    <h2>Tambah Data Mahasiswa</h2>
    <form id="formMahasiswa" method="POST" action="/mahasiswa">
      <div class="grid">
        <div>
          <label for="nim">NIM</label>
          <input id="nim" name="nim" type="text" required placeholder="Contoh: 2026003" />
        </div>
        <div>
          <label for="nama">Nama</label>
          <input id="nama" name="nama" type="text" required placeholder="Nama lengkap" />
        </div>
        <div>
          <label for="prodi">Program Studi</label>
          <input id="prodi" name="prodi" type="text" required placeholder="Contoh: Informatika" />
        </div>
        <div>
          <label for="semester">Semester</label>
          <input id="semester" name="semester" type="number" min="1" max="14" required placeholder="1-14" />
        </div>
        <div>
          <label for="email">Email</label>
          <input id="email" name="email" type="email" required placeholder="nama@kampus.ac.id" />
        </div>
      </div>
      <div style="margin-top: 14px;">
        <button type="submit">Simpan Data</button>
      </div>
      <div id="pesan"></div>
    </form>
  </div>

  <div class="card">
    <h2>Daftar Mahasiswa</h2>
    <form method="GET" action="/" class="search-row">
      <input type="text" name="nim" value="${escapeHtml(nimCari)}" placeholder="Cari berdasarkan NIM..." />
      <button type="submit">Cari NIM</button>
      ${resetBtn}
    </form>

    <table>
      <thead>
        <tr>
          <th>NIM</th>
          <th>Nama</th>
          <th>Program Studi</th>
          <th>Semester</th>
          <th>Email</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  </div>

  <script>
    const form = document.getElementById("formMahasiswa");
    const pesan = document.getElementById("pesan");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(form).entries());
      const res = await fetch("/mahasiswa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const body = await res.json();
      if (res.ok) {
        pesan.style.color = "#15803d";
        pesan.textContent = body.message;
        setTimeout(() => window.location.reload(), 500);
      } else {
        pesan.style.color = "#b91c1c";
        pesan.textContent = body.message || "Gagal menyimpan data.";
      }
    });
  </script>
</body>
</html>`);
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server berjalan pada port ${PORT} (env: ${APP_ENV})`);
});