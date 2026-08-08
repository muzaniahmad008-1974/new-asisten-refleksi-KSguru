// Modul penyimpanan aplikasi. Meniru bentuk API `window.storage` dari versi
// Claude Artifacts (get/set/delete/list dengan flag `shared`), sehingga
// src/App.jsx tidak perlu tahu atau berubah sama sekali soal dari mana
// data sebenarnya berasal.
//
// - Data PERSONAL (shared=false) -- misalnya profil nama & sekolah untuk
//   pengisian otomatis -- selalu memakai localStorage. Ini memang wajar
//   bersifat per-perangkat: hanya kenyamanan pengisian ulang, bukan data
//   yang perlu disinkronkan.
//
// - Data SHARED (shared=true) -- riwayat refleksi semua guru & kepala
//   sekolah, yang dibaca oleh mode Admin -- akan otomatis memakai
//   Supabase (basis data nyata, tersinkron ke semua perangkat) BILA
//   Anda sudah mengatur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
//   (lihat README.md dan supabase/schema.sql). Jika kedua variabel itu
//   belum diatur, aplikasi otomatis kembali (fallback) ke localStorage,
//   sehingga tetap bisa dipakai dan dicoba tanpa Supabase -- hanya saja
//   mode Admin tidak akan melihat data dari perangkat lain.

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export const isSupabaseConfigured = Boolean(supabase);

const PREFIX_PERSONAL = "refleksi:personal:";
const PREFIX_SHARED = "refleksi:shared:"; // hanya dipakai untuk fallback localStorage

function nsKey(key, shared) {
  return (shared ? PREFIX_SHARED : PREFIX_PERSONAL) + key;
}

// ---- fallback / mode personal: localStorage browser ----
const localImpl = {
  async get(key, shared) {
    try {
      const raw = window.localStorage.getItem(nsKey(key, shared));
      if (raw === null) return null;
      return { key, value: raw, shared };
    } catch {
      return null;
    }
  },
  async set(key, value, shared) {
    try {
      window.localStorage.setItem(nsKey(key, shared), value);
      return { key, value, shared };
    } catch {
      return null;
    }
  },
  async delete(key, shared) {
    try {
      window.localStorage.removeItem(nsKey(key, shared));
      return { key, deleted: true, shared };
    } catch {
      return null;
    }
  },
  async list(prefixArg, shared) {
    try {
      const nsPrefix = shared ? PREFIX_SHARED : PREFIX_PERSONAL;
      const keys = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const fullKey = window.localStorage.key(i);
        if (fullKey && fullKey.startsWith(nsPrefix)) {
          const bare = fullKey.slice(nsPrefix.length);
          if (bare.startsWith(prefixArg)) keys.push(bare);
        }
      }
      return { keys, prefix: prefixArg, shared };
    } catch {
      return null;
    }
  },
};

// ---- mode shared sungguhan: tabel key-value di Supabase ----
const supabaseImpl = {
  async get(key, shared) {
    try {
      const { data, error } = await supabase
        .from("app_storage")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      if (error || !data) return null;
      return { key, value: data.value, shared };
    } catch {
      return null;
    }
  },
  async set(key, value, shared) {
    try {
      const { error } = await supabase
        .from("app_storage")
        .upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) return null;
      return { key, value, shared };
    } catch {
      return null;
    }
  },
  async delete(key, shared) {
    try {
      const { error } = await supabase.from("app_storage").delete().eq("key", key);
      if (error) return null;
      return { key, deleted: true, shared };
    } catch {
      return null;
    }
  },
  async list(prefixArg, shared) {
    try {
      const { data, error } = await supabase
        .from("app_storage")
        .select("key")
        .like("key", `${prefixArg}%`);
      if (error) return null;
      return { keys: (data || []).map((r) => r.key), prefix: prefixArg, shared };
    } catch {
      return null;
    }
  },
};

export const storage = {
  async get(key, shared = false) {
    if (shared && supabase) return supabaseImpl.get(key, shared);
    return localImpl.get(key, shared);
  },
  async set(key, value, shared = false) {
    if (shared && supabase) return supabaseImpl.set(key, value, shared);
    return localImpl.set(key, value, shared);
  },
  async delete(key, shared = false) {
    if (shared && supabase) return supabaseImpl.delete(key, shared);
    return localImpl.delete(key, shared);
  },
  async list(prefixArg = "", shared = false) {
    if (shared && supabase) return supabaseImpl.list(prefixArg, shared);
    return localImpl.list(prefixArg, shared);
  },
};
