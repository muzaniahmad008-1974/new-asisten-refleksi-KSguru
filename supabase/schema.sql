-- Jalankan skrip ini SEKALI di Supabase Dashboard -> SQL Editor pada
-- project Supabase Anda, sebelum mengisi VITE_SUPABASE_URL dan
-- VITE_SUPABASE_ANON_KEY (lihat README.md).
--
-- Tabel ini menyimpan data "shared" aplikasi (riwayat refleksi semua
-- guru & kepala sekolah) sebagai pasangan key-value, meniru bentuk
-- penyimpanan yang sama seperti localStorage/window.storage yang
-- dipakai kode aplikasi -- jadi src/App.jsx tidak perlu diubah sama
-- sekali untuk memakai tabel ini.

create table if not exists public.app_storage (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_storage enable row level security;

-- CATATAN KEAMANAN:
-- Aplikasi ini tidak memiliki sistem login pengguna -- gerbang admin
-- hanya berupa kode akses di sisi tampilan (konstanta ADMIN_PASSCODE
-- di src/App.jsx), bukan autentikasi sungguhan. Agar aplikasi dapat
-- berfungsi tanpa backend tambahan, kebijakan di bawah ini mengizinkan
-- siapa pun yang memegang "anon public key" (kunci yang memang publik
-- dan tertanam di kode frontend) untuk membaca/menulis tabel ini.
-- Ini cukup untuk pemakaian internal sekolah dengan tingkat kepercayaan
-- tinggi. Jika Anda butuh keamanan lebih ketat (mis. mencegah orang
-- luar mengakses data lewat API Supabase secara langsung), tambahkan
-- Supabase Auth dan ganti kebijakan berikut agar mensyaratkan sesi
-- pengguna yang sudah masuk.

drop policy if exists "Public read" on public.app_storage;
drop policy if exists "Public insert" on public.app_storage;
drop policy if exists "Public update" on public.app_storage;
drop policy if exists "Public delete" on public.app_storage;

create policy "Public read" on public.app_storage
  for select using (true);

create policy "Public insert" on public.app_storage
  for insert with check (true);

create policy "Public update" on public.app_storage
  for update using (true);

create policy "Public delete" on public.app_storage
  for delete using (true);
