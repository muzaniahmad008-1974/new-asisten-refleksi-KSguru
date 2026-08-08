# Refleksi Guru & Kepala Sekolah

Aplikasi web untuk input mandiri refleksi guru dan kepala sekolah, dengan
bantuan AI, mode admin, dan unduhan PDF/Word — versi siap deploy (di luar
lingkungan Claude Artifacts).

## Menjalankan di komputer lokal

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan (biasanya `http://localhost:5173`). Fitur AI
belum berfungsi sampai Anda menjalankan proxy API — lihat bagian *Fitur AI*
di bawah, atau `npm run dev` lalu deploy dulu ke Vercel/Netlify untuk
mencobanya secara penuh.

## Deploy ke Vercel (disarankan, paling sederhana)

1. Unggah folder ini ke repository GitHub Anda.
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih
   repository tadi. Vercel otomatis mengenali proyek Vite (build command
   `npm run build`, output `dist`) dan folder `api/` sebagai serverless
   function.
3. Di pengaturan project → **Environment Variables**, tambahkan:
   - `ANTHROPIC_API_KEY` = API key Anda dari
     [console.anthropic.com](https://console.anthropic.com/)
4. Klik **Deploy**. Selesai — aplikasi beserta fitur AI langsung aktif.

Atau lewat CLI:

```bash
npm i -g vercel
vercel
vercel env add ANTHROPIC_API_KEY
vercel --prod
```

## Deploy ke Netlify

1. Unggah folder ini ke GitHub, lalu **Add new site → Import an existing
   project** di Netlify.
2. Build command: `npm run build`, publish directory: `dist` (sudah diatur
   otomatis lewat `netlify.toml`, termasuk folder `netlify/functions`).
3. Di **Site settings → Environment variables**, tambahkan
   `ANTHROPIC_API_KEY`.
4. Deploy. Endpoint `/api/claude` otomatis diarahkan ke fungsi Netlify lewat
   redirect di `netlify.toml`, jadi kode frontend tidak perlu diubah.

## Fitur AI (Bantuan isi, Dapatkan Bantuan AI)

Di versi Claude Artifacts, panggilan ke Claude tidak memerlukan API key di
frontend karena diproses lewat Claude.ai. Di luar Claude Artifacts, memanggil
API Anthropic langsung dari browser **tidak aman** (API key akan terlihat
oleh siapa pun yang membuka DevTools). Karena itu, versi ini sudah diarahkan
untuk memanggil `/api/claude` — sebuah fungsi serverless (`api/claude.js`
untuk Vercel, `netlify/functions/claude.js` untuk Netlify) yang menyimpan API
key hanya di server dan meneruskan permintaan ke Anthropic API.

Jika Anda ingin memakai model Claude lain, ubah baris
`model: "claude-sonnet-4-6"` di `src/App.jsx` (ada dua tempat: fungsi
`getAiHelp` dan `composeField`).

## ⚠️ Penyimpanan data: mode default vs. mode tersinkron (Supabase)

Secara bawaan (tanpa langkah tambahan apa pun), aplikasi ini memakai
`localStorage` browser (lihat `src/lib/storage.js`) untuk menyimpan riwayat
refleksi. Ini berarti:

- Data refleksi tersimpan **hanya di browser/perangkat tempat aplikasi
  dibuka** — tidak otomatis tersinkron ke perangkat lain.
- **Mode Admin tidak akan melihat refleksi dari guru/kepsek yang membuka
  aplikasi dari perangkat berbeda**, karena masing-masing device punya
  penyimpanan lokalnya sendiri.

Mode bawaan ini cocok dipakai apa adanya jika:
- Semua pengguna mengisi dari **satu komputer/perangkat bersama** (mis.
  komputer di ruang guru), sehingga data tetap dalam satu `localStorage`
  yang sama, **atau**
- Aplikasi dipakai sebagai jurnal refleksi pribadi per orang tanpa perlu
  fitur admin lintas-perangkat.

Untuk pemakaian sekolah yang sesungguhnya (guru/kepsek mengisi dari HP atau
laptop masing-masing, dan admin perlu melihat semuanya), ikuti langkah di
bawah untuk mengaktifkan mode tersinkron lewat Supabase — cukup dengan
mengatur dua environment variable, tanpa mengubah kode.

### Menghubungkan ke Supabase agar Mode Admin bekerja lintas perangkat

Secara default (tanpa langkah tambahan), data refleksi tersimpan di
`localStorage` browser — lihat keterbatasannya di atas. Untuk membuat Mode
Admin benar-benar melihat data dari **semua perangkat**, hubungkan aplikasi
ke [Supabase](https://supabase.com) (gratis untuk skala sekolah):

1. Buat akun & project baru di [supabase.com](https://supabase.com) (proses
   ini beberapa menit, project gratis sudah cukup).
2. Buka **SQL Editor** di dashboard project Anda, tempel seluruh isi file
   `supabase/schema.sql` dari paket ini, lalu jalankan (**Run**). Ini
   membuat satu tabel penyimpanan yang dipakai aplikasi.
3. Buka **Project Settings → API**, salin nilai **Project URL** dan
   **anon public key**.
4. Tambahkan sebagai environment variable di hosting Anda (Vercel/Netlify)
   — dan juga di file `.env.local` untuk pengembangan lokal:
   ```
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```
5. Deploy ulang. Aplikasi otomatis mendeteksi kedua variabel ini dan mulai
   memakai Supabase untuk data refleksi (bukan lagi localStorage) — Mode
   Admin sekarang menampilkan data dari perangkat mana pun yang dipakai
   mengisi refleksi.

Jika kedua variabel di atas tidak diisi, aplikasi otomatis kembali memakai
`localStorage` seperti biasa (fallback), jadi tetap berjalan normal tanpa
Supabase — hanya saja tanpa sinkronisasi lintas perangkat.

**Catatan keamanan:** aplikasi ini tidak memiliki sistem login pengguna
sungguhan — gerbang Mode Admin hanya berupa kode akses di sisi tampilan
(`ADMIN_PASSCODE`). Agar tetap bisa berjalan tanpa backend tambahan,
kebijakan akses (RLS) pada tabel Supabase dibuat terbuka bagi siapa pun yang
memegang *anon key* (kunci yang memang publik dan tertanam di kode
frontend). Ini wajar untuk pemakaian internal sekolah dengan kepercayaan
tinggi, tapi bukan keamanan tingkat enterprise — lihat komentar di
`supabase/schema.sql` jika ingin memperketatnya dengan Supabase Auth.


## Kode akses Admin

Kode akses mode Admin diatur lewat konstanta `ADMIN_PASSCODE` di bagian atas
`src/App.jsx`. Ganti nilainya sebelum deploy ke penggunaan sungguhan. Ingat,
ini hanya gerbang ringan di sisi tampilan, bukan sistem autentikasi
sesungguhnya (lihat catatan di dalam aplikasi pada mode Admin).

## Struktur proyek

```
├── api/claude.js               # proxy AI untuk Vercel
├── netlify/functions/claude.js # proxy AI untuk Netlify
├── netlify.toml                # redirect /api/* -> fungsi Netlify
├── supabase/schema.sql         # skema tabel untuk data shared (Mode Admin lintas perangkat)
├── src/
│   ├── App.jsx                 # seluruh aplikasi (form, admin, AI, dsb.)
│   ├── main.jsx                # entry point React
│   └── lib/storage.js          # penyimpanan: Supabase (jika dikonfigurasi) / localStorage (fallback)
├── index.html
├── package.json
└── vite.config.js
```
