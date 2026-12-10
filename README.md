# sis_smk — Sistem Informasi Sekolah SMK

Prototipe platform terpadu untuk SMK: website publik sekolah, dashboard
administrasi, portal siswa/orang tua, dan mode display TV jadwal — dalam satu
aplikasi multi-tenant.

Data contoh (seed) memakai **SMKN 2 Luwu Timur**
([smkn2luwutimur.sch.id](https://smkn2luwutimur.sch.id/)): 5 program keahlian
(TJKT, ATP, AKL, DKV, ATU), 15 rombel, Perpustakaan Bina Ilmu, RPS/lab per
jurusan, mitra DUDI, dan prestasi. Tenant kedua adalah sekolah swasta fiktif
untuk membuktikan isolasi data dan perbedaan konfigurasi keuangan
negeri vs swasta. Jumlah siswa/guru pada seed adalah data dummy prototipe,
bukan data sebenarnya.

Demo prototipe: https://kolomarsiteknis.github.io/sis-smk/

Dokumen kebutuhan lengkap: [PRD sis_smk](public/assets/aistudio/prd-sis-smk_2719f52e.pdf).

## Permukaan aplikasi

| Permukaan | Isi |
|---|---|
| Website publik | Beranda, jurusan & unit praktik, GTK & fasilitas, PPDB online, BKK & berita, pengumuman berjangka waktu |
| Dashboard admin | Master data & PPDB, CMS, kurikulum & jadwal anti-bentrok, presensi QR, nilai & rapor, LMS & CBT, keunggulan SMK (DUDI/MoU, PKL, UKK, BKK/tracer, unit praktik, perpustakaan, BK, keuangan opsional), multi-tenant & audit log |
| Portal siswa/orang tua | Jadwal, nilai, presensi, tugas LMS, CBT, jurnal PKL, pengajuan izin |
| Display TV | Jadwal pembelajaran real-time layar penuh |

Peran dapat diganti melalui pemilih peran di dashboard untuk menguji cakupan
data RBAC (kepala sekolah, waka, kaprog, guru, wali kelas, BK, TU, bendahara,
koordinator PKL/BKK, kepala lab, pustakawan, mentor DUDI, siswa, orang tua,
alumni, super admin).

## Menjalankan lokal (dengan server)

```bash
npm install
npm run dev        # http://localhost:3000 (PORT=3101 npm run dev untuk port lain)
```

Server Express menyimpan database prototipe ke `data/sis_smk_db.json`
(dibuat otomatis dari seed, tidak ikut ter-commit). Endpoint API:

- `GET /api/health`
- `GET /api/tenants` — ringkasan tenant
- `GET|PUT /api/tenant/:schoolId/data` — data tenant terisolasi `school_id`
- `POST /api/tenants` — buat tenant sekolah baru
- `GET /api/tenant/:schoolId/export-json`
- `POST /api/reset-seed`

## Demo statis (GitHub Pages)

Push ke `main` menjalankan workflow `.github/workflows/pages.yml` yang
mem-build demo statis ke subpath `/sis-smk/`. Tanpa server, aplikasi berjalan
penuh dari seed dan menyimpan perubahan di `localStorage` peramban
(kunci `sis-smk-demo-db-v1`), sehingga perubahan tidak hilang saat halaman
dimuat ulang. Reset tersedia di dashboard admin → Multi-Tenant → Reset ke
Seed Awal.

Aktifkan sekali di GitHub: **Settings → Pages → Source: GitHub Actions**.

## Pemeriksaan

```bash
npm run lint       # tsc --noEmit
npm run build      # vite build
```

## Struktur

```
server.ts                  Express + API tenant + penyimpanan JSON lokal
src/App.tsx                Pengatur permukaan, peran, dan persistensi
src/data/seedData.ts       Seed SMKN 2 Luwu Timur + tenant swasta fiktif
src/types/sis.ts           Tipe domain
src/utils/sisHelpers.ts    Peran/RBAC, predikat nilai, helper
src/components/            Website publik, dashboard, portal, display TV
src/components/admin/      Panel modul admin
```

## Batasan prototipe (penting)

Ini prototipe untuk validasi alur dan tampilan, **belum siap produksi**:

- Belum ada autentikasi sungguhan; pemilih peran hanya untuk pengujian RBAC.
- Penyimpanan masih berkas JSON lokal / `localStorage`, bukan PostgreSQL.
- API belum dilindungi otorisasi; jangan isi data siswa sebenarnya.
- Langkah berikutnya sesuai PRD: autentikasi + RBAC server-side,
  PostgreSQL multi-tenant dengan Row Level Security (`school_id`),
  penyimpanan berkas S3-compatible, dan background jobs.
