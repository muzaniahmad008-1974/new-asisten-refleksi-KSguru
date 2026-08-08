import { useState, useEffect } from "react";
import {
  Home, History, Sparkles, ArrowLeft, ArrowRight, Plus, Trash2,
  ChevronDown, ChevronUp, ChevronRight, Loader2, BookOpen, Users,
  PenLine, AlertCircle, ShieldCheck, Download, Wand2, FileText,
} from "lucide-react";
import { storage, isSupabaseConfigured } from "./lib/storage.js";

/* ---------------------------------------------------------------- */
/*  Content model — derived from "Panduan Refleksi Guru dan Kepala   */
/*  Sekolah": the two official reflection formats (slide 13 & 14),   */
/*  the guiding questions (slide 6 & 9), the five principles          */
/*  (slide 4), and the five-stage reflection cycle (slide 11/18).     */
/* ---------------------------------------------------------------- */

// Kode akses sederhana untuk membuka mode admin. Ganti sesuai kebijakan
// sekolah — ini hanya gerbang ringan di sisi aplikasi, bukan sistem
// keamanan/otentikasi penuh.
const ADMIN_PASSCODE = "refleksi-admin";

const GURU_FIELDS = [
  { key: "kegiatan", label: "Kegiatan", helper: "Pembelajaran atau kegiatan yang sedang direfleksikan.", type: "text", quickHelp: true },
  { key: "tujuan", label: "Tujuan", helper: "Hasil yang ingin dicapai dari kegiatan tersebut.", type: "textarea", quickHelp: true },
  { key: "keberhasilan", label: "Keberhasilan", helper: "Hal-hal yang sudah berjalan dengan baik.", type: "textarea", quickHelp: true },
  { key: "bukti", label: "Bukti", helper: "Data konkret yang menunjukkan keberhasilan tersebut.", type: "textarea", hint: "Contoh: modul ajar, hasil asesmen, portofolio murid, jurnal refleksi, umpan balik murid atau rekan sejawat.", quickHelp: true },
  { key: "tantangan", label: "Tantangan", helper: "Hal yang belum berjalan sesuai harapan.", type: "textarea", quickHelp: true },
  { key: "penyebab", label: "Penyebab", helper: "Faktor-faktor yang memengaruhi munculnya tantangan.", type: "textarea", ai: true },
  { key: "perbaikan", label: "Perbaikan", helper: "Tindakan konkret yang akan dilakukan sebagai respons.", type: "textarea", ai: true },
  { key: "waktu_indikator", label: "Waktu & Indikator", helper: "Jadwal pelaksanaan dan ukuran keberhasilan tindak lanjut.", type: "textarea", quickHelp: true },
];

const KEPSEK_FIELDS = [
  { key: "program", label: "Program/Aspek", helper: "Program sekolah atau aspek pengelolaan yang dievaluasi.", type: "text", quickHelp: true },
  { key: "target", label: "Target", helper: "Hasil yang telah direncanakan sebelumnya.", type: "textarea", quickHelp: true },
  { key: "capaian", label: "Capaian", helper: "Kondisi atau hasil aktual yang terjadi di lapangan.", type: "textarea", quickHelp: true },
  { key: "bukti", label: "Bukti", helper: "Data pendukung yang memvalidasi capaian tersebut.", type: "textarea", hint: "Contoh: Rapor Pendidikan, hasil supervisi akademik, data kehadiran, survei murid & orang tua, notulen rapat.", quickHelp: true },
  { key: "kesenjangan", label: "Kesenjangan", helper: "Perbedaan antara target yang ditetapkan dan capaian nyata.", type: "textarea", quickHelp: true },
  { key: "akar_masalah", label: "Akar Masalah", helper: "Penyebab utama terjadinya kesenjangan.", type: "textarea", ai: true },
  { key: "tindak_lanjut", label: "Tindak Lanjut", helper: "Coaching, mentoring, pelatihan, atau revisi program yang diperlukan.", type: "textarea", ai: true },
  { key: "pj_waktu_indikator", label: "PJ, Waktu & Indikator", helper: "Penanggung jawab, jadwal, dan ukuran keberhasilan perbaikan.", type: "textarea", quickHelp: true },
];

const GURU_QUESTIONS = [
  "Apakah tujuan pembelajaran tercapai?",
  "Apakah seluruh murid terlibat secara aktif?",
  "Apakah metode yang digunakan sesuai kebutuhan murid?",
  "Apa yang ditunjukkan oleh hasil asesmen?",
  "Strategi apa yang akan digunakan selanjutnya?",
];

const KEPSEK_QUESTIONS = [
  "Apakah program sekolah selaras dengan visi dan misi? Bukti apa yang menunjukkan keberhasilan program?",
  "Apakah guru memperoleh pendampingan yang dibutuhkan? Apakah supervisi telah mendorong perbaikan pembelajaran?",
  "Bagaimana suara murid dan orang tua digunakan dalam pengambilan keputusan?",
  "Sumber daya apa yang belum dimanfaatkan secara optimal? Apa prioritas perbaikan sekolah berikutnya?",
];

const PRINCIPLES = [
  { title: "Jujur", desc: "Menggambarkan kondisi sebenarnya, tanpa melebih-lebihkan." },
  { title: "Berbasis Bukti", desc: "Menggunakan data yang dapat diverifikasi, bukan asumsi." },
  { title: "Kolaboratif", desc: "Melibatkan semua pihak yang relevan." },
  { title: "Berpusat pada Murid", desc: "Mengutamakan kebutuhan peserta didik." },
  { title: "Solutif & Berkelanjutan", desc: "Diarahkan pada perbaikan konkret dan rutin." },
];

const CYCLE_STEPS = [
  { title: "Rencanakan", desc: "Tetapkan tujuan dan indikator yang ingin dicapai." },
  { title: "Laksanakan", desc: "Jalankan pembelajaran atau program sesuai rencana." },
  { title: "Kumpulkan Bukti", desc: "Dokumentasikan hasil dan kumpulkan data yang relevan." },
  { title: "Refleksikan", desc: "Analisis temuan dengan jujur dan berbasis bukti." },
  { title: "Perbaiki & Pantau", desc: "Tindaklanjuti dan evaluasi kembali dampak perbaikan." },
];

const GURU_KEGIATAN_PRESETS = [
  "Pembelajaran Bahasa Indonesia kelas V",
  "Pembelajaran Matematika kelas VIII",
  "Kegiatan proyek Profil Pelajar Pancasila (P5)",
  "Asesmen formatif akhir bab",
  "Pembelajaran berdiferensiasi di kelas",
  "Kegiatan remedial dan pengayaan",
];

const KEPSEK_KEGIATAN_PRESETS = [
  "Supervisi akademik guru kelas",
  "Evaluasi pelaksanaan Kurikulum Satuan Pendidikan",
  "Rapat koordinasi guru mingguan",
  "Program penguatan literasi dan numerasi",
  "Evaluasi hasil Rapor Pendidikan",
  "Pengembangan komunitas belajar guru",
];

const UNIFIED_LABELS = [
  "Kegiatan / Program",
  "Tujuan / Target",
  "Keberhasilan / Capaian",
  "Bukti",
  "Tantangan / Kesenjangan",
  "Penyebab / Akar Masalah",
  "Perbaikan / Tindak Lanjut",
  "Waktu & Indikator / PJ",
];

// Rotasi lima warna yang harmonis (teal, kuning keemasan, koral, ungu, hijau daun)
// dipakai untuk menandai lima tahap siklus dan lima prinsip refleksi.
const SWATCHES = ["sage", "brass", "brick", "violet", "leaf"];
const swatchAt = (i) => SWATCHES[i % SWATCHES.length];

const fieldsFor = (role) => (role === "guru" ? GURU_FIELDS : KEPSEK_FIELDS);
const questionsFor = (role) => (role === "guru" ? GURU_QUESTIONS : KEPSEK_QUESTIONS);
const kegiatanPresetsFor = (role) => (role === "guru" ? GURU_KEGIATAN_PRESETS : KEPSEK_KEGIATAN_PRESETS);
const roleLabel = (role) => (role === "guru" ? "Guru" : "Kepala Sekolah");
const causeKey = (role) => (role === "guru" ? "penyebab" : "akar_masalah");
const actionKey = (role) => (role === "guru" ? "perbaikan" : "tindak_lanjut");
const titleKey = (role) => (role === "guru" ? "kegiatan" : "program");
const gapKey = (role) => (role === "guru" ? "tantangan" : "kesenjangan");

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function emptyForm(role) {
  const obj = { role, tanggal: new Date().toISOString().slice(0, 10), nama: "", sekolah: "" };
  fieldsFor(role).forEach((f) => (obj[f.key] = ""));
  return obj;
}

function fmtDate(d) {
  if (!d) return "";
  try {
    return new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return d;
  }
}

function escapeHtml(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\n/g, "<br/>");
}

function reportMeta(list) {
  const generated = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  return { generated, count: list.length };
}

function reportEntriesHTML(list, entryTag) {
  return list
    .map((item) => {
      const fields = fieldsFor(item.role);
      const fieldsHtml = fields
        .map((f, i) => `<div class="pr-field"><div class="pr-field-label">${escapeHtml(UNIFIED_LABELS[i])}</div><div class="pr-field-value">${escapeHtml(item[f.key] || "-")}</div></div>`)
        .join("");
      return `<${entryTag} class="pr-entry">
        <div class="pr-entry-header"><span>${escapeHtml(roleLabel(item.role))}</span><span>${escapeHtml(fmtDate(item.tanggal))}</span></div>
        <div class="pr-entry-title">${escapeHtml(item[titleKey(item.role)] || "(Tanpa judul)")}</div>
        <div class="pr-entry-meta">${escapeHtml(item.nama || "-")} &middot; ${escapeHtml(item.sekolah || "-")}</div>
        ${fieldsHtml}
      </${entryTag}>`;
    })
    .join("");
}

// Laporan untuk dicetak/disimpan sebagai PDF lewat dialog print bawaan browser.
function buildPrintHTML(list) {
  const meta = reportMeta(list);
  return `<div class="pr-report">
    <div class="pr-report-header">
      <h1>Riwayat Refleksi Guru &amp; Kepala Sekolah</h1>
      <div class="pr-report-sub">Diunduh pada ${meta.generated} &middot; ${meta.count} entri</div>
    </div>
    ${reportEntriesHTML(list, "div")}
  </div>`;
}

// Dokumen HTML bergaya Word (dibuka langsung oleh Microsoft Word) untuk unduhan format .doc.
function buildWordHTML(list) {
  const meta = reportMeta(list);
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>Riwayat Refleksi</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
  body{font-family:Calibri,Arial,sans-serif;color:#211C33;font-size:11pt;}
  h1{font-family:Georgia,serif;font-size:18pt;margin:0 0 4px;}
  .pr-report-sub{font-size:9pt;color:#5C5773;margin-bottom:22px;}
  .pr-entry{border:1px solid #ccc;padding:12px 14px;margin-bottom:16px;}
  .pr-entry-header{font-size:9pt;text-transform:uppercase;color:#666;margin-bottom:4px;}
  .pr-entry-header span{margin-right:14px;}
  .pr-entry-title{font-weight:bold;font-size:13pt;margin-bottom:2px;}
  .pr-entry-meta{font-size:10pt;color:#555;margin-bottom:10px;}
  .pr-field{margin-bottom:8px;}
  .pr-field-label{font-weight:bold;font-size:9pt;text-transform:uppercase;color:#444;}
  .pr-field-value{font-size:10.5pt;}
</style>
</head>
<body>
  <h1>Riwayat Refleksi Guru &amp; Kepala Sekolah</h1>
  <div class="pr-report-sub">Diunduh pada ${meta.generated} &middot; ${meta.count} entri</div>
  ${reportEntriesHTML(list, "div")}
</body>
</html>`;
}

/* ---------------------------------------------------------------- */
/*  Small presentational components                                  */
/* ---------------------------------------------------------------- */

function CycleDiagram() {
  return (
    <div className="rf-cycle">
      {CYCLE_STEPS.map((s, i) => (
        <div key={s.title} style={{ display: "contents" }}>
          <div className="rf-cycle-step">
            <div className={`rf-cycle-num sw-${swatchAt(i)}`}>{i + 1}</div>
            <div>
              <div className="rf-cycle-title">{s.title}</div>
              <div className="rf-cycle-desc">{s.desc}</div>
            </div>
          </div>
          {i < CYCLE_STEPS.length - 1 && (
            <div className="rf-cycle-connector"><ArrowRight size={16} /></div>
          )}
        </div>
      ))}
    </div>
  );
}

function RoleCard({ variant, icon, title, desc, onClick }) {
  return (
    <button className="rf-role-card" onClick={onClick}>
      <div className={`rf-role-icon ${variant}`}>{icon}</div>
      <div className="rf-role-title">{title}</div>
      <div className="rf-role-desc">{desc}</div>
      <div className={`rf-role-cta ${variant}`}>Mulai refleksi <ArrowRight size={14} /></div>
    </button>
  );
}

function LedgerRow({ item, onOpen, onDelete, confirming, onRequestDelete, onCancelDelete, showIdentity }) {
  const title = item[titleKey(item.role)] || "(Tanpa judul)";
  const excerpt = item[gapKey(item.role)] || "";
  if (confirming) {
    return (
      <div className="rf-confirm-row">
        <span className="rf-confirm-text">Hapus refleksi "{title}"? Tindakan ini tidak dapat dibatalkan.</span>
        <button className="rf-btn rf-btn-ghost" style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem" }} onClick={onCancelDelete}>Batal</button>
        <button
          className="rf-btn"
          style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem", background: "#C0392B", color: "#fff" }}
          onClick={() => onDelete(item.id)}
        >
          Ya, hapus
        </button>
      </div>
    );
  }
  return (
    <div className="rf-ledger-row" onClick={() => onOpen(item)}>
      <div className="rf-ledger-date">{fmtDate(item.tanggal)}</div>
      <span className={`rf-ledger-tag ${item.role}`}>{roleLabel(item.role)}</span>
      <div className="rf-ledger-body">
        <div className="rf-ledger-title">{title}</div>
        {showIdentity && (item.nama || item.sekolah) && (
          <div className={`rf-ledger-byline ${item.role}`}>{item.nama || "—"} · {item.sekolah || "—"}</div>
        )}
        {excerpt && <div className="rf-ledger-excerpt">{excerpt}</div>}
      </div>
      <div className="rf-ledger-actions">
        <button
          className="rf-icon-btn danger"
          title="Hapus"
          onClick={(e) => { e.stopPropagation(); onRequestDelete(item.id); }}
        >
          <Trash2 size={14} />
        </button>
        <ChevronRight size={16} color="#B6AFCB" />
      </div>
    </div>
  );
}

function FieldRow({ index, field, value, onChange }) {
  return (
    <div className="rf-field-row">
      <div className="rf-field-num">{String(index + 1).padStart(2, "0")}</div>
      <div className="rf-field-main">
        <div className="rf-field-label">{field.label}</div>
        <div className="rf-field-helper">{field.helper}</div>
        {field.type === "textarea" ? (
          <textarea className="rf-textarea" rows={3} value={value} onChange={(e) => onChange(field.key, e.target.value)} />
        ) : (
          <input className="rf-input" type="text" value={value} onChange={(e) => onChange(field.key, e.target.value)} />
        )}
        {field.hint && <div className="rf-field-hint">{field.hint}</div>}
      </div>
    </div>
  );
}

function FieldHelper({ presets, open, onToggle, onPickPreset, note, onNoteChange, onCompose, composing, error }) {
  return (
    <div className="rf-field-helper">
      <button className="rf-helper-toggle" onClick={onToggle}>
        <Wand2 size={13} /> Bantuan isi {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && (
        <div className="rf-helper-panel">
          {presets && presets.length > 0 && (
            <>
              <div className="rf-helper-label">Pilih contoh cepat</div>
              <div className="rf-preset-chips">
                {presets.map((p) => (
                  <button key={p} className="rf-preset-chip" onClick={() => onPickPreset(p)}>{p}</button>
                ))}
              </div>
            </>
          )}
          <div className="rf-helper-label" style={presets && presets.length > 0 ? { marginTop: "0.9rem" } : undefined}>
            {presets && presets.length > 0 ? "Atau susun dengan AI dari catatan singkat" : "Susun dengan AI dari catatan singkat"}
          </div>
          <div className="rf-helper-compose">
            <input
              className="rf-input"
              placeholder="Tulis catatan singkat, mis. poin-poin kasar…"
              value={note}
              onChange={(e) => onNoteChange(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") onCompose(); }}
            />
            <button className="rf-btn rf-btn-outline-violet rf-btn-sm" onClick={onCompose} disabled={composing || !note.trim()}>
              {composing ? <Loader2 size={14} className="rf-spin" /> : <Sparkles size={14} />} Susun
            </button>
          </div>
          {error && <div className="rf-note-error" style={{ marginTop: "0.5rem" }}>{error}</div>}
        </div>
      )}
    </div>
  );
}

function AiPanel({ role, loading, error, result, onApply }) {
  const cLabel = role === "guru" ? "Dugaan Penyebab" : "Dugaan Akar Masalah";
  const aLabel = role === "guru" ? "Saran Perbaikan" : "Saran Tindak Lanjut";
  return (
    <div className="rf-note">
      <div className="rf-note-title"><PenLine size={13} /> Catatan Pendamping AI</div>
      {loading && (
        <div className="rf-note-loading"><Loader2 size={16} className="rf-spin" /> AI sedang menganalisis refleksi Anda…</div>
      )}
      {!loading && error && (
        <div className="rf-note-error"><AlertCircle size={14} style={{ marginRight: 4, verticalAlign: "-2px" }} />{error}</div>
      )}
      {!loading && !error && !result && (
        <div className="rf-note-empty">
          Isi kolom kegiatan/tantangan (atau target/kesenjangan) lalu tekan "Dapatkan Bantuan AI" untuk mendapatkan
          dugaan penyebab, saran tindak lanjut, dan catatan singkat berdasarkan prinsip refleksi.
        </div>
      )}
      {!loading && !error && result && (
        <>
          {Array.isArray(result.penyebab) && result.penyebab.length > 0 && (
            <>
              <div className="rf-note-subtitle">{cLabel}</div>
              {result.penyebab.map((t, i) => (
                <div className="rf-note-item" key={"c" + i}>
                  <span>{t}</span>
                  <button className="rf-note-apply" title="Tambahkan ke kolom" onClick={() => onApply(causeKey(role), t)}>
                    <Plus size={13} />
                  </button>
                </div>
              ))}
            </>
          )}
          {Array.isArray(result.tindak_lanjut) && result.tindak_lanjut.length > 0 && (
            <>
              <div className="rf-note-subtitle">{aLabel}</div>
              {result.tindak_lanjut.map((t, i) => (
                <div className="rf-note-item" key={"a" + i}>
                  <span>{t}</span>
                  <button className="rf-note-apply" title="Tambahkan ke kolom" onClick={() => onApply(actionKey(role), t)}>
                    <Plus size={13} />
                  </button>
                </div>
              ))}
            </>
          )}
          {result.catatan && (
            <>
              <div className="rf-note-subtitle">Catatan Refleksi</div>
              <div className="rf-note-text">"{result.catatan}"</div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  Main app                                                          */
/* ---------------------------------------------------------------- */

export default function ReflectionApp() {
  const [view, setView] = useState("home");
  const [role, setRole] = useState("guru");
  const [reflections, setReflections] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [form, setForm] = useState(emptyForm("guru"));
  const [editingId, setEditingId] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailReturnView, setDetailReturnView] = useState("history");
  const [toast, setToast] = useState(null);
  const [historyFilter, setHistoryFilter] = useState("semua");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [questionsOpen, setQuestionsOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const [printHtml, setPrintHtml] = useState("");

  // Identitas pengguna
  const [profile, setProfile] = useState({ nama: "", sekolah: "" });
  const [namaDraft, setNamaDraft] = useState("");
  const [sekolahDraft, setSekolahDraft] = useState("");

  // Bantuan isi per kolom — state map: { [fieldKey]: { open, note, loading, error } }
  const [helperState, setHelperState] = useState({});
  const emptyHelper = { open: false, note: "", loading: false, error: null };

  function toggleHelper(key) {
    setHelperState((prev) => {
      const cur = prev[key] || emptyHelper;
      return { ...prev, [key]: { ...cur, open: !cur.open } };
    });
  }
  function setHelperNote(key, note) {
    setHelperState((prev) => ({ ...prev, [key]: { ...(prev[key] || emptyHelper), note } }));
  }
  function patchHelper(key, patch) {
    setHelperState((prev) => ({ ...prev, [key]: { ...(prev[key] || emptyHelper), ...patch } }));
  }

  // Mode admin
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPasscodeInput, setAdminPasscodeInput] = useState("");
  const [adminError, setAdminError] = useState(null);
  const [adminRoleFilter, setAdminRoleFilter] = useState("semua");
  const [adminSearch, setAdminSearch] = useState("");
  const [adminSchoolFilter, setAdminSchoolFilter] = useState("semua");

  useEffect(() => { loadReflections(); loadProfile(); }, []);

  useEffect(() => {
    if (!printHtml) return;
    const t = setTimeout(() => { window.print(); }, 80);
    return () => clearTimeout(t);
  }, [printHtml]);

  async function loadReflections() {
    setLoadingData(true);
    try {
      const res = await storage.get("reflections", true);
      const arr = res && res.value ? JSON.parse(res.value) : [];
      setReflections(Array.isArray(arr) ? arr : []);
    } catch {
      setReflections([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function persist(newArr) {
    setReflections(newArr);
    try {
      const ok = await storage.set("reflections", JSON.stringify(newArr), true);
      if (!ok) showToast("Gagal menyimpan data. Coba lagi.");
    } catch {
      showToast("Gagal menyimpan data. Coba lagi.");
    }
  }

  async function loadProfile() {
    try {
      const res = await storage.get("profile", false);
      const p = res && res.value ? JSON.parse(res.value) : { nama: "", sekolah: "" };
      setProfile(p);
      setNamaDraft(p.nama || "");
      setSekolahDraft(p.sekolah || "");
    } catch {
      setProfile({ nama: "", sekolah: "" });
    }
  }

  async function saveProfile() {
    const nama = namaDraft.trim();
    const sekolah = sekolahDraft.trim();
    if (!nama || !sekolah) { showToast("Isi nama dan sekolah terlebih dahulu."); return; }
    const p = { nama, sekolah };
    setProfile(p);
    try {
      await storage.set("profile", JSON.stringify(p), false);
      showToast("Identitas tersimpan.");
    } catch {
      showToast("Gagal menyimpan identitas.");
    }
  }

  async function syncProfileIfChanged(nama, sekolah) {
    if (!nama || !sekolah) return;
    if (nama === profile.nama && sekolah === profile.sekolah) return;
    const p = { nama, sekolah };
    setProfile(p);
    setNamaDraft(nama);
    setSekolahDraft(sekolah);
    try { await storage.set("profile", JSON.stringify(p), false); } catch { /* noop */ }
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function goHome() { setView("home"); }
  function goHistory() { setConfirmDeleteId(null); setView("history"); }
  function goAdmin() { setConfirmDeleteId(null); setAdminError(null); setView("admin"); }

  function startNew(r) {
    if (!profile.nama || !profile.nama.trim() || !profile.sekolah || !profile.sekolah.trim()) {
      showToast("Isi nama dan sekolah Anda terlebih dahulu di beranda.");
      setView("home");
      return;
    }
    setRole(r);
    setForm({ ...emptyForm(r), nama: profile.nama, sekolah: profile.sekolah });
    setEditingId(null);
    setAiResult(null);
    setAiError(null);
    setQuestionsOpen(true);
    setHelperState({});
    setView("form");
  }

  function openDetail(item, from) {
    setSelected(item);
    setDetailReturnView(from === "admin" ? "admin" : "history");
    setView("detail");
  }

  function editExisting(item) {
    setRole(item.role);
    setForm(item);
    setEditingId(item.id);
    setAiResult(null);
    setAiError(null);
    setHelperState({});
    setView("form");
  }

  function updateField(key, val) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  async function saveForm() {
    const nama = (form.nama || "").trim();
    const sekolah = (form.sekolah || "").trim();
    const tKey = titleKey(role);
    if (!nama) { showToast("Isi kolom Nama terlebih dahulu."); return; }
    if (!sekolah) { showToast("Isi kolom Sekolah terlebih dahulu."); return; }
    if (!form[tKey] || !form[tKey].trim()) {
      showToast(`Isi kolom "${fieldsFor(role)[0].label}" terlebih dahulu.`);
      return;
    }

    setSaving(true);
    let latest = reflections;
    try {
      const res = await storage.get("reflections", true);
      const arr = res && res.value ? JSON.parse(res.value) : [];
      latest = Array.isArray(arr) ? arr : [];
    } catch {
      latest = reflections;
    }

    const cleanForm = { ...form, nama, sekolah };
    let newArr;
    if (editingId) {
      newArr = latest.map((r) => (r.id === editingId ? { ...cleanForm, id: editingId, updatedAt: Date.now() } : r));
    } else {
      const item = { ...cleanForm, id: uid(), createdAt: Date.now(), updatedAt: Date.now(), aiNote: aiResult && aiResult.catatan ? aiResult.catatan : null };
      newArr = [item, ...latest];
    }
    await persist(newArr);
    await syncProfileIfChanged(nama, sekolah);
    setSaving(false);
    showToast("Refleksi tersimpan.");
    setView("history");
  }

  function requestDelete(id) { setConfirmDeleteId(id); }
  function cancelDelete() { setConfirmDeleteId(null); }

  function deleteReflection(id) {
    const newArr = reflections.filter((r) => r.id !== id);
    persist(newArr);
    setConfirmDeleteId(null);
    if (selected && selected.id === id) { setSelected(null); setView(detailReturnView); }
    showToast("Refleksi dihapus.");
  }

  async function getAiHelp() {
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    const fields = fieldsFor(role);
    const summaryLines = fields
      .map((f) => `${f.label}: ${form[f.key] && form[f.key].trim() ? form[f.key].trim() : "(belum diisi)"}`)
      .join("\n");
    const rLabel = role === "guru" ? "guru" : "kepala sekolah";
    const prompt = `Anda adalah pendamping refleksi untuk ${rLabel} di sekolah Indonesia, berdasarkan kerangka "Panduan Refleksi Guru dan Kepala Sekolah". Prinsip refleksi yang dipegang: jujur, berbasis bukti, kolaboratif, berpusat pada murid, serta solutif & berkelanjutan.

Berikut data refleksi yang sedang disusun:
${summaryLines}

Tugas Anda:
1. Berikan 2-3 dugaan ${role === "guru" ? "penyebab tantangan" : "akar masalah kesenjangan"} yang spesifik berdasarkan data di atas (bukan saran generik).
2. Berikan 2-3 saran ${role === "guru" ? "perbaikan" : "tindak lanjut"} yang konkret, dapat diukur, dan realistis untuk dilaksanakan.
3. Tuliskan catatan singkat (2-3 kalimat, nada mendukung dan membangun, bukan menghakimi) yang menilai sejauh mana refleksi ini sudah jujur, berbasis bukti, dan berpusat pada murid.

Balas HANYA dengan JSON valid tanpa markdown atau teks lain, dengan struktur persis:
{"penyebab": ["...", "..."], "tindak_lanjut": ["...", "..."], "catatan": "..."}`;

    try {
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const textBlocks = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
      const clean = textBlocks.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setAiResult(parsed);
    } catch {
      setAiError("AI tidak dapat memproses saat ini. Coba lagi sebentar lagi.");
    } finally {
      setAiLoading(false);
    }
  }

  function applySuggestion(targetKey, text) {
    setForm((prev) => ({
      ...prev,
      [targetKey]: prev[targetKey] && prev[targetKey].trim() ? prev[targetKey] + "\n" + text : text,
    }));
  }

  async function composeField(field) {
    const st = helperState[field.key] || emptyHelper;
    const note = (st.note || "").trim();
    if (!note) return;
    patchHelper(field.key, { loading: true, error: null });
    const rLabel = role === "guru" ? "guru" : "kepala sekolah";
    const lengthInstruction = field.type === "text"
      ? "maksimal 16 kata dalam satu kalimat singkat"
      : "maksimal 3 kalimat yang jelas dan konkret";
    const hintPart = field.hint ? ` Contoh referensi: ${field.hint}` : "";
    const prompt = `Tuliskan isi (${lengthInstruction}, dalam Bahasa Indonesia, nada profesional) untuk kolom "${field.label}" pada formulir refleksi ${rLabel}. Kolom ini dimaksudkan untuk: "${field.helper}".${hintPart} Gunakan catatan berikut dari pengguna sebagai dasar: "${note}". Balas HANYA dengan isi kolom tersebut, tanpa tanda kutip dan tanpa penjelasan tambahan.`;
    try {
      const response = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join(" ").trim();
      const clean = text.replace(/^"+|"+$/g, "").replace(/\n+/g, " ").trim();
      if (clean) {
        updateField(field.key, clean);
        patchHelper(field.key, { open: false, note: "", loading: false, error: null });
      } else {
        patchHelper(field.key, { loading: false, error: "AI tidak memberikan hasil. Coba lagi." });
      }
    } catch {
      patchHelper(field.key, { loading: false, error: "AI tidak dapat memproses saat ini. Coba lagi." });
    }
  }

  function tryUnlockAdmin() {
    if (adminPasscodeInput === ADMIN_PASSCODE) {
      setAdminUnlocked(true);
      setAdminError(null);
    } else {
      setAdminError("Kode akses salah.");
    }
  }

  function handleDownloadPDF(list) {
    if (!list || list.length === 0) { showToast("Tidak ada data untuk diunduh."); return; }
    setPrintHtml(buildPrintHTML(list));
  }

  function handleDownloadWord(list) {
    if (!list || list.length === 0) { showToast("Tidak ada data untuk diunduh."); return; }
    const html = buildWordHTML(list);
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `riwayat-refleksi-${new Date().toISOString().slice(0, 10)}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Unduhan Word dimulai.");
  }

  const profileSet = Boolean(profile.nama && profile.nama.trim() && profile.sekolah && profile.sekolah.trim());
  const myReflections = profileSet
    ? reflections.filter((r) => (r.nama || "").trim().toLowerCase() === profile.nama.trim().toLowerCase() && (r.sekolah || "").trim().toLowerCase() === profile.sekolah.trim().toLowerCase())
    : [];
  const myGuruCount = myReflections.filter((r) => r.role === "guru").length;
  const myKepsekCount = myReflections.filter((r) => r.role === "kepsek").length;
  const recent = myReflections.slice(0, 3);
  const filteredHistory = historyFilter === "semua" ? myReflections : myReflections.filter((r) => r.role === historyFilter);
  const canAskAi = form[gapKey(role)] && form[gapKey(role)].trim().length > 0;

  const globalGuruCount = reflections.filter((r) => r.role === "guru").length;
  const globalKepsekCount = reflections.filter((r) => r.role === "kepsek").length;
  const uniqueSchools = Array.from(new Set(reflections.map((r) => r.sekolah).filter(Boolean))).sort();
  const adminFiltered = reflections.filter((r) => {
    if (adminRoleFilter !== "semua" && r.role !== adminRoleFilter) return false;
    if (adminSchoolFilter !== "semua" && r.sekolah !== adminSchoolFilter) return false;
    if (adminSearch.trim()) {
      const q = adminSearch.trim().toLowerCase();
      const hay = `${r.nama || ""} ${r.sekolah || ""} ${r[titleKey(r.role)] || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="rf-root">
      <style>{`
        :root{--ink:#211C33;--ink-soft:#5C5773;--paper:#FAFAFC;--card:#FFFFFF;--line:#E7E3EF;--sage:#14B8AE;--sage-dark:#0B7A73;--sage-soft:#DEF5F2;--brass:#E8A33D;--brass-dark:#9A6A18;--brass-soft:#FBEED9;--brick:#F2665E;--brick-dark:#C0392B;--brick-soft:#FCE1DF;--violet:#8B7FD9;--violet-dark:#5B4FB0;--violet-soft:#ECE9FB;--leaf:#4CAF7D;--leaf-dark:#2F7A52;--leaf-soft:#E2F3E9;--shadow:0 1px 2px rgba(33,28,51,0.07),0 8px 22px rgba(33,28,51,0.09);}
        @import url('https://fonts.googleapis.com/css2?family=Newsreader:ital,wght@0,500;0,600;1,500;1,600&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap');
        *{box-sizing:border-box;}
        .rf-root{font-family:'Public Sans',-apple-system,BlinkMacSystemFont,sans-serif;background:var(--paper);color:var(--ink);min-height:100vh;line-height:1.5;}
        .rf-root h1,.rf-root h2,.rf-root h3,.rf-root blockquote{font-family:'Newsreader',Georgia,serif;margin:0;}
        .rf-header{position:sticky;top:0;z-index:20;background:var(--card);border-bottom:1px solid var(--line);}
        .rf-header-inner{max-width:920px;margin:0 auto;padding:0.9rem 1.25rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;}
        .rf-wordmark-wrap{display:flex;align-items:center;gap:0.6rem;cursor:pointer;background:none;border:none;padding:0;}
        .rf-wordmark-icon{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--sage-dark) 0%,var(--violet-dark) 100%);color:#fff;display:flex;align-items:center;justify-content:center;flex:0 0 34px;}
        .rf-wordmark{font-style:italic;font-weight:600;font-size:1.25rem;color:var(--ink);line-height:1;text-align:left;}
        .rf-subtitle{font-family:'IBM Plex Mono',monospace;font-size:0.6rem;letter-spacing:0.1em;text-transform:uppercase;color:var(--ink-soft);margin-top:3px;}
        .rf-nav{display:flex;gap:0.4rem;}
        .rf-nav-btn{display:flex;align-items:center;gap:0.35rem;font-family:'Public Sans';font-weight:600;font-size:0.83rem;padding:0.5rem 0.85rem;border-radius:999px;border:1px solid transparent;background:transparent;color:var(--ink-soft);cursor:pointer;transition:all .15s ease;}
        .rf-nav-btn:hover{background:var(--sage-soft);color:var(--sage-dark);}
        .rf-nav-btn.active{background:var(--ink);color:#FBEED9;}
        .rf-main{max-width:920px;margin:0 auto;padding:0 1.25rem 4rem;}
        .rf-hero{position:relative;overflow:hidden;background:linear-gradient(180deg,rgba(18,14,32,0.08) 0%,rgba(18,14,32,0.32) 100%),radial-gradient(circle at 12% 18%,rgba(255,255,255,0.20),transparent 42%),radial-gradient(circle at 88% 82%,rgba(255,255,255,0.14),transparent 46%),linear-gradient(135deg,#0EA79D 0%,#6C5CE7 52%,#F2665E 100%);color:#FFFFFF;margin:0 -1.25rem 2.5rem;padding:3rem 1.5rem 2.75rem;border-radius:0 0 22px 22px;}
        .rf-eyebrow{font-family:'IBM Plex Mono',monospace;font-size:0.66rem;letter-spacing:0.16em;text-transform:uppercase;color:#FDF3DD;margin-bottom:0.9rem;}
        .rf-hero-quote{font-style:italic;font-weight:500;font-size:clamp(1.3rem,3vw,2rem);line-height:1.32;max-width:34rem;color:#FFFFFF;}
        .rf-hero-sub{margin-top:1rem;max-width:32rem;color:rgba(255,255,255,0.92);font-size:0.92rem;}
        .rf-section{margin-bottom:2.75rem;}
        .rf-section-title{font-size:1.25rem;font-weight:600;color:var(--ink);margin-bottom:0.3rem;}
        .rf-section-sub{font-size:0.87rem;color:var(--ink-soft);margin-bottom:1.25rem;max-width:38rem;}
        .rf-identity-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1.5rem;box-shadow:var(--shadow);}
        .rf-identity-row{display:grid;grid-template-columns:1fr;gap:1rem;margin-bottom:1rem;}
        @media(min-width:560px){.rf-identity-row{grid-template-columns:1fr 1fr;}}
        .rf-identity-field label{display:block;font-weight:600;font-size:0.78rem;margin-bottom:0.35rem;color:var(--ink-soft);text-transform:uppercase;letter-spacing:0.04em;}
        .rf-identity-status{font-size:0.83rem;color:var(--sage-dark);margin-top:0.6rem;}
        .rf-identity-note{font-size:0.76rem;color:var(--ink-soft);margin-top:0.9rem;line-height:1.5;}
        .rf-roles-grid{display:grid;grid-template-columns:1fr;gap:1rem;}
        @media(min-width:680px){.rf-roles-grid{grid-template-columns:1fr 1fr;}}
        .rf-role-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1.5rem;box-shadow:var(--shadow);cursor:pointer;text-align:left;transition:transform .15s ease,box-shadow .15s ease;font-family:inherit;}
        .rf-role-card:hover{transform:translateY(-3px);box-shadow:0 10px 26px rgba(33,28,51,0.15);}
        .rf-role-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:1rem;}
        .rf-role-icon.guru{background:var(--sage-soft);color:var(--sage-dark);}
        .rf-role-icon.kepsek{background:var(--brass-soft);color:var(--brass-dark);}
        .rf-role-title{font-size:1.12rem;font-weight:600;margin-bottom:0.4rem;}
        .rf-role-desc{font-size:0.86rem;color:var(--ink-soft);margin-bottom:1rem;}
        .rf-role-cta{font-family:'IBM Plex Mono',monospace;font-size:0.73rem;font-weight:600;letter-spacing:0.03em;display:flex;align-items:center;gap:0.3rem;}
        .rf-role-cta.guru{color:var(--sage-dark);}
        .rf-role-cta.kepsek{color:var(--brass-dark);}
        .rf-cycle{display:flex;flex-wrap:wrap;gap:1.5rem 0.25rem;}
        .rf-cycle-step{display:flex;align-items:flex-start;gap:0.6rem;width:100%;}
        @media(min-width:680px){.rf-cycle-step{width:auto;flex-direction:column;align-items:center;text-align:center;flex:1;min-width:110px;}}
        .rf-cycle-num{font-family:'IBM Plex Mono',monospace;font-weight:600;font-size:0.82rem;width:34px;height:34px;border-radius:50%;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;flex:0 0 34px;}
        .rf-cycle-num.sw-sage{background:var(--sage-dark);}
        .rf-cycle-num.sw-brass{background:var(--brass-dark);}
        .rf-cycle-num.sw-brick{background:var(--brick-dark);}
        .rf-cycle-num.sw-violet{background:var(--violet-dark);}
        .rf-cycle-num.sw-leaf{background:var(--leaf-dark);}
        .rf-cycle-title{font-weight:600;font-size:0.9rem;margin-bottom:0.15rem;}
        .rf-cycle-desc{font-size:0.77rem;color:var(--ink-soft);}
        .rf-cycle-connector{display:none;color:var(--line);}
        @media(min-width:680px){.rf-cycle-connector{display:flex;align-items:center;color:var(--line);margin-top:16px;}}
        .rf-principles-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:0.75rem;}
        .rf-principle-chip{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:10px 12px 12px 10px;padding:0.85rem 1rem;}
        .rf-principle-chip.sw-sage{border-left-color:var(--sage);}
        .rf-principle-chip.sw-brass{border-left-color:var(--brass);}
        .rf-principle-chip.sw-brick{border-left-color:var(--brick);}
        .rf-principle-chip.sw-violet{border-left-color:var(--violet);}
        .rf-principle-chip.sw-leaf{border-left-color:var(--leaf);}
        .rf-principle-title{font-weight:600;font-size:0.86rem;margin-bottom:0.25rem;color:var(--sage-dark);}
        .rf-principle-chip.sw-sage .rf-principle-title{color:var(--sage-dark);}
        .rf-principle-chip.sw-brass .rf-principle-title{color:var(--brass-dark);}
        .rf-principle-chip.sw-brick .rf-principle-title{color:var(--brick-dark);}
        .rf-principle-chip.sw-violet .rf-principle-title{color:var(--violet-dark);}
        .rf-principle-chip.sw-leaf .rf-principle-title{color:var(--leaf-dark);}
        .rf-principle-desc{font-size:0.77rem;color:var(--ink-soft);}
        .rf-stats-row{display:flex;gap:1.5rem;margin-bottom:1.5rem;flex-wrap:wrap;}
        .rf-stat-value{font-family:'Newsreader',serif;font-size:1.75rem;font-weight:600;color:var(--ink);}
        .rf-stat-label{font-family:'IBM Plex Mono',monospace;font-size:0.66rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-soft);}
        .rf-ledger-row{display:flex;align-items:center;gap:1rem;padding:1rem 0;border-bottom:1px solid var(--line);cursor:pointer;}
        .rf-ledger-row:last-child{border-bottom:none;}
        .rf-ledger-date{font-family:'IBM Plex Mono',monospace;font-size:0.7rem;color:var(--ink-soft);width:74px;flex:0 0 74px;}
        .rf-ledger-tag{font-family:'IBM Plex Mono',monospace;font-size:0.6rem;text-transform:uppercase;letter-spacing:0.04em;padding:0.2rem 0.5rem;border-radius:999px;flex:0 0 auto;}
        .rf-ledger-tag.guru{background:var(--sage-soft);color:var(--sage-dark);}
        .rf-ledger-tag.kepsek{background:var(--brass-soft);color:var(--brass-dark);}
        .rf-ledger-body{flex:1;min-width:0;}
        .rf-ledger-title{font-weight:600;font-size:0.92rem;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .rf-ledger-byline{font-size:0.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .rf-ledger-byline.guru{color:var(--sage-dark);}
        .rf-ledger-byline.kepsek{color:var(--brass-dark);}
        .rf-ledger-excerpt{font-size:0.79rem;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .rf-ledger-actions{display:flex;align-items:center;gap:0.35rem;flex:0 0 auto;}
        .rf-icon-btn{width:32px;height:32px;border-radius:8px;border:1px solid var(--line);background:#fff;display:flex;align-items:center;justify-content:center;color:var(--ink-soft);cursor:pointer;}
        .rf-icon-btn:hover{background:var(--sage-soft);color:var(--sage-dark);}
        .rf-icon-btn.danger:hover{background:var(--brick-soft);color:var(--brick-dark);}
        .rf-empty{padding:2rem 1rem;text-align:center;color:var(--ink-soft);font-size:0.88rem;border:1px dashed var(--line);border-radius:12px;}
        .rf-confirm-row{display:flex;align-items:center;gap:0.6rem;padding:0.85rem 0.9rem;margin-bottom:0.4rem;background:var(--brick-soft);border-radius:10px;flex-wrap:wrap;}
        .rf-confirm-text{flex:1;font-size:0.83rem;color:#7A2820;}
        .rf-form-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;}
        .rf-form-header-left{display:flex;align-items:center;gap:0.7rem;flex-wrap:wrap;}
        .rf-role-pill{font-family:'IBM Plex Mono',monospace;font-size:0.66rem;text-transform:uppercase;letter-spacing:0.06em;padding:0.35rem 0.7rem;border-radius:999px;font-weight:600;}
        .rf-role-pill.guru{background:var(--sage-soft);color:var(--sage-dark);}
        .rf-role-pill.kepsek{background:var(--brass-soft);color:var(--brass-dark);}
        .rf-date-input{font-family:'IBM Plex Mono',monospace;font-size:0.8rem;border:1px solid var(--line);border-radius:8px;padding:0.4rem 0.6rem;background:#fff;color:var(--ink);}
        .rf-questions-box{background:#F1EEFA;border-radius:12px;padding:1rem 1.15rem;margin-bottom:1.5rem;}
        .rf-questions-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;background:none;border:none;cursor:pointer;font-family:'Public Sans';font-weight:600;font-size:0.86rem;color:var(--ink);padding:0;}
        .rf-questions-list{margin:0.75rem 0 0;padding-left:1.1rem;font-size:0.84rem;color:var(--ink-soft);}
        .rf-questions-list li{margin-bottom:0.35rem;}
        .rf-layout-grid{display:grid;grid-template-columns:1fr;gap:2rem;align-items:start;}
        @media(min-width:880px){.rf-layout-grid{grid-template-columns:1.55fr 1fr;}}
        .rf-notes-col{position:sticky;top:80px;display:flex;flex-direction:column;gap:1rem;}
        .rf-identity-form-row{display:grid;grid-template-columns:1fr;gap:1rem;padding:1.1rem 0;border-bottom:1px dashed var(--line);}
        @media(min-width:560px){.rf-identity-form-row{grid-template-columns:1fr 1fr;}}
        .rf-field-row{display:flex;gap:0.9rem;padding:1.1rem 0;border-bottom:1px dashed var(--line);}
        .rf-field-row:last-child{border-bottom:none;}
        .rf-field-num{font-family:'IBM Plex Mono',monospace;color:var(--violet-dark);font-weight:600;font-size:0.78rem;width:24px;flex:0 0 24px;padding-top:0.35rem;}
        .rf-field-main{flex:1;min-width:0;}
        .rf-field-label{font-weight:600;font-size:1rem;color:var(--ink);margin-bottom:0.15rem;}
        .rf-field-helper{font-size:0.79rem;font-style:italic;color:var(--ink-soft);margin-bottom:0.55rem;}
        .rf-field-hint{font-size:0.71rem;color:#8a7550;margin-top:0.35rem;}
        .rf-input,.rf-textarea{width:100%;font-family:'Public Sans';font-size:0.9rem;border:1px solid var(--line);border-radius:8px;padding:0.6rem 0.75rem;background:#fff;color:var(--ink);}
        .rf-textarea{resize:vertical;min-height:64px;}
        .rf-input:focus,.rf-textarea:focus{outline:none;border-color:var(--sage);box-shadow:0 0 0 3px rgba(20,184,174,0.18);}
        .rf-field-helper{margin:-0.4rem 0 0.9rem;}
        .rf-helper-toggle{display:inline-flex;align-items:center;gap:0.3rem;background:none;border:none;color:var(--violet-dark);font-family:'Public Sans';font-weight:600;font-size:0.78rem;cursor:pointer;padding:0;}
        .rf-helper-panel{margin-top:0.6rem;padding:0.9rem;background:var(--violet-soft);border-radius:10px;}
        .rf-helper-label{font-size:0.74rem;font-weight:600;color:var(--violet-dark);margin-bottom:0.5rem;text-transform:uppercase;letter-spacing:0.03em;}
        .rf-preset-chips{display:flex;flex-wrap:wrap;gap:0.4rem;}
        .rf-preset-chip{font-size:0.78rem;padding:0.35rem 0.7rem;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer;}
        .rf-preset-chip:hover{background:var(--violet-dark);color:#fff;border-color:var(--violet-dark);}
        .rf-helper-compose{display:flex;gap:0.5rem;flex-wrap:wrap;}
        .rf-helper-compose .rf-input{flex:1;min-width:180px;}
        .rf-btn-sm{padding:0.5rem 0.9rem;font-size:0.78rem;}
        .rf-ai-trigger{margin:1.5rem 0;}
        .rf-note{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--violet);border-radius:4px 10px 10px 4px;padding:1rem 1.1rem;box-shadow:var(--shadow);}
        .rf-note-title{display:flex;align-items:center;gap:0.4rem;font-family:'IBM Plex Mono',monospace;font-size:0.66rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--violet-dark);margin-bottom:0.7rem;font-weight:600;}
        .rf-note-subtitle{font-size:0.77rem;font-weight:600;color:var(--ink-soft);margin:0.85rem 0 0.4rem;}
        .rf-note-item{display:flex;align-items:flex-start;justify-content:space-between;gap:0.5rem;font-size:0.84rem;color:var(--ink);padding:0.4rem 0;border-bottom:1px solid var(--line);}
        .rf-note-item:last-child{border-bottom:none;}
        .rf-note-apply{flex:0 0 auto;background:none;border:1px solid var(--line);border-radius:6px;width:24px;height:24px;display:flex;align-items:center;justify-content:center;color:var(--violet-dark);cursor:pointer;margin-top:2px;}
        .rf-note-apply:hover{background:var(--violet-soft);}
        .rf-note-text{font-family:'Newsreader',serif;font-style:italic;font-size:0.94rem;line-height:1.5;color:#3F3568;transform:rotate(-0.4deg);}
        .rf-note-loading{display:flex;align-items:center;gap:0.5rem;font-size:0.84rem;color:var(--ink-soft);}
        .rf-note-error{font-size:0.84rem;color:var(--brick-dark);}
        .rf-note-empty{font-size:0.84rem;color:var(--ink-soft);line-height:1.5;}
        .rf-spin{animation:rf-spin 0.9s linear infinite;}
        @keyframes rf-spin{to{transform:rotate(360deg);}}
        .rf-form-actions{display:flex;gap:0.75rem;margin-top:1.5rem;flex-wrap:wrap;}
        .rf-btn{font-family:'Public Sans';font-weight:600;font-size:0.86rem;border-radius:999px;padding:0.65rem 1.3rem;border:1px solid transparent;cursor:pointer;display:inline-flex;align-items:center;gap:0.4rem;transition:all .15s ease;}
        .rf-btn:disabled{opacity:0.55;cursor:not-allowed;}
        .rf-btn-primary{background:var(--sage-dark);color:#fff;}
        .rf-btn-primary:hover:not(:disabled){background:#0A6560;}
        .rf-btn-ghost{background:transparent;border-color:var(--line);color:var(--ink);}
        .rf-btn-ghost:hover{background:#F1EEF9;}
        .rf-btn-outline-brass{background:var(--brass-soft);border-color:var(--brass-soft);color:var(--brass-dark);}
        .rf-btn-outline-brass:hover:not(:disabled){background:#F2DDAA;}
        .rf-btn-outline-violet{background:var(--violet-soft);border-color:var(--violet-soft);color:var(--violet-dark);}
        .rf-btn-outline-violet:hover:not(:disabled){background:#DAD2F6;}
        .rf-history-filters{display:flex;gap:0.5rem;margin-bottom:1.5rem;flex-wrap:wrap;}
        .rf-filter-btn{font-family:'IBM Plex Mono',monospace;font-size:0.71rem;text-transform:uppercase;letter-spacing:0.04em;padding:0.4rem 0.85rem;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink-soft);cursor:pointer;}
        .rf-filter-btn.active{background:var(--ink);border-color:var(--ink);color:var(--brass-soft);}
        .rf-detail-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem;}
        .rf-detail-actions{display:flex;gap:0.5rem;}
        .rf-detail-field{padding:1rem 0;border-bottom:1px dashed var(--line);}
        .rf-detail-field:last-child{border-bottom:none;}
        .rf-detail-label{font-weight:600;font-size:0.83rem;color:var(--brass-dark);font-family:'IBM Plex Mono',monospace;text-transform:uppercase;letter-spacing:0.03em;margin-bottom:0.35rem;}
        .rf-detail-value{font-size:0.94rem;color:var(--ink);white-space:pre-wrap;line-height:1.55;}
        .rf-detail-value.empty{color:#A8A2BC;font-style:italic;}
        .rf-admin-gate{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1.75rem;box-shadow:var(--shadow);max-width:32rem;}
        .rf-toast{position:fixed;bottom:1.5rem;left:50%;transform:translateX(-50%);background:var(--ink);color:#F5F3EC;padding:0.7rem 1.3rem;border-radius:999px;font-size:0.83rem;box-shadow:0 8px 24px rgba(0,0,0,0.25);z-index:50;max-width:88vw;text-align:center;}
        .rf-footnote{text-align:center;font-size:0.78rem;color:var(--ink-soft);font-style:italic;margin-top:2.5rem;}
        @media (prefers-reduced-motion: reduce){ .rf-spin{animation:none;} }
        .rf-print-area{display:none;}
        @media print{
          .rf-root > *:not(.rf-print-area){display:none !important;}
          .rf-print-area{display:block !important;background:#fff;color:#1a1730;padding:0.4in;}
          .pr-report-header{margin-bottom:1.1rem;border-bottom:2px solid #333;padding-bottom:0.5rem;}
          .pr-report-header h1{font-family:'Newsreader',Georgia,serif;font-size:1.35rem;margin:0 0 0.25rem;}
          .pr-report-sub{font-size:0.78rem;color:#555;}
          .pr-entry{page-break-inside:avoid;border:1px solid #ccc;border-radius:6px;padding:0.75rem 0.95rem;margin-bottom:0.75rem;}
          .pr-entry-header{display:flex;justify-content:space-between;font-size:0.7rem;text-transform:uppercase;letter-spacing:0.04em;color:#666;margin-bottom:0.25rem;}
          .pr-entry-title{font-weight:700;font-size:1rem;margin-bottom:0.1rem;}
          .pr-entry-meta{font-size:0.76rem;color:#555;margin-bottom:0.55rem;}
          .pr-field{margin-bottom:0.4rem;}
          .pr-field-label{font-weight:700;font-size:0.7rem;text-transform:uppercase;letter-spacing:0.03em;color:#444;}
          .pr-field-value{font-size:0.84rem;white-space:pre-wrap;}
        }
      `}</style>

      <header className="rf-header">
        <div className="rf-header-inner">
          <button className="rf-wordmark-wrap" onClick={goHome}>
            <div className="rf-wordmark-icon"><BookOpen size={17} /></div>
            <div>
              <div className="rf-wordmark">Refleksi</div>
              <div className="rf-subtitle">Guru &amp; Kepala Sekolah</div>
            </div>
          </button>
          <nav className="rf-nav">
            <button className={`rf-nav-btn ${view === "home" ? "active" : ""}`} onClick={goHome}>
              <Home size={15} /> Beranda
            </button>
            <button className={`rf-nav-btn ${view === "history" || (view === "detail" && detailReturnView === "history") ? "active" : ""}`} onClick={goHistory}>
              <History size={15} /> Riwayat Saya
            </button>
            <button className={`rf-nav-btn ${view === "admin" || (view === "detail" && detailReturnView === "admin") ? "active" : ""}`} onClick={goAdmin}>
              <ShieldCheck size={15} /> Admin
            </button>
          </nav>
        </div>
      </header>

      <main className="rf-main">
        {view === "home" && (
          <>
            <div className="rf-hero">
              <div className="rf-eyebrow">Panduan Refleksi Guru &amp; Kepala Sekolah</div>
              <blockquote className="rf-hero-quote">
                "Refleksi bukan kegiatan mencari kesalahan, melainkan proses belajar untuk menemukan perbaikan."
              </blockquote>
              <p className="rf-hero-sub">
                Ruang input mandiri bagi guru dan kepala sekolah untuk mendokumentasikan refleksi secara jujur dan
                berbasis bukti, dengan bantuan AI untuk menelusuri penyebab dan merumuskan tindak lanjut.
              </p>
            </div>

            <div className="rf-section">
              <div className="rf-section-title">Identitas Anda</div>
              <div className="rf-section-sub">Isi sekali di sini — nama dan sekolah akan otomatis terpakai setiap kali Anda membuat refleksi baru.</div>
              <div className="rf-identity-card">
                <div className="rf-identity-row">
                  <div className="rf-identity-field">
                    <label>Nama</label>
                    <input className="rf-input" type="text" value={namaDraft} onChange={(e) => setNamaDraft(e.target.value)} placeholder="Nama lengkap" />
                  </div>
                  <div className="rf-identity-field">
                    <label>Sekolah</label>
                    <input className="rf-input" type="text" value={sekolahDraft} onChange={(e) => setSekolahDraft(e.target.value)} placeholder="Nama sekolah" />
                  </div>
                </div>
                <button className="rf-btn rf-btn-primary" onClick={saveProfile}>Simpan Identitas</button>
                {profileSet && (
                  <div className="rf-identity-status">Tersimpan sebagai <strong>{profile.nama}</strong> — {profile.sekolah}</div>
                )}
                <div className="rf-identity-note">
                  Refleksi yang Anda simpan akan disertai nama dan sekolah ini, tersimpan bersama di aplikasi agar
                  admin sekolah dapat meninjau dan mengunduh rekapnya. Riwayat pribadi Anda ditampilkan berdasarkan
                  kecocokan nama &amp; sekolah di atas.
                </div>
              </div>
            </div>

            <div className="rf-section">
              <div className="rf-section-title">Mulai Refleksi</div>
              <div className="rf-section-sub">Pilih peran Anda untuk membuka format refleksi yang sesuai.</div>
              <div className="rf-roles-grid">
                <RoleCard
                  variant="guru"
                  icon={<BookOpen size={22} />}
                  title="Refleksi Guru"
                  desc="Refleksikan proses pembelajaran di kelas — dari perencanaan, pelaksanaan, hingga tindak lanjut bagi murid."
                  onClick={() => startNew("guru")}
                />
                <RoleCard
                  variant="kepsek"
                  icon={<Users size={22} />}
                  title="Refleksi Kepala Sekolah"
                  desc="Refleksikan kepemimpinan dan pengelolaan sekolah — dari visi, kurikulum, hingga pengembangan guru."
                  onClick={() => startNew("kepsek")}
                />
              </div>
            </div>

            {myReflections.length > 0 && (
              <div className="rf-stats-row">
                <div>
                  <div className="rf-stat-value" style={{ color: "var(--sage-dark)" }}>{myGuruCount}</div>
                  <div className="rf-stat-label">Refleksi Guru Saya</div>
                </div>
                <div>
                  <div className="rf-stat-value" style={{ color: "var(--brass-dark)" }}>{myKepsekCount}</div>
                  <div className="rf-stat-label">Refleksi Kepsek Saya</div>
                </div>
              </div>
            )}

            <div className="rf-section">
              <div className="rf-section-title">Siklus Refleksi</div>
              <div className="rf-section-sub">Refleksi yang efektif mengikuti lima tahap yang saling terhubung dan berulang.</div>
              <CycleDiagram />
            </div>

            <div className="rf-section">
              <div className="rf-section-title">Prinsip Refleksi</div>
              <div className="rf-section-sub">Setiap refleksi yang dicatat di sini sebaiknya berpijak pada lima prinsip berikut.</div>
              <div className="rf-principles-grid">
                {PRINCIPLES.map((p, i) => (
                  <div className={`rf-principle-chip sw-${swatchAt(i)}`} key={p.title}>
                    <div className="rf-principle-title">{p.title}</div>
                    <div className="rf-principle-desc">{p.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rf-section">
              <div className="rf-section-title">Refleksi Terbaru Saya</div>
              {loadingData && <div className="rf-empty">Memuat riwayat refleksi…</div>}
              {!loadingData && !profileSet && (
                <div className="rf-empty">Isi identitas Anda di atas untuk melihat riwayat refleksi pribadi Anda.</div>
              )}
              {!loadingData && profileSet && recent.length === 0 && (
                <div className="rf-empty">Belum ada refleksi tersimpan. Mulai refleksi pertama Anda di atas.</div>
              )}
              {!loadingData && profileSet && recent.length > 0 && (
                <div>
                  {recent.map((r) => (
                    <LedgerRow
                      key={r.id}
                      item={r}
                      onOpen={(it) => openDetail(it, "history")}
                      onDelete={deleteReflection}
                      confirming={confirmDeleteId === r.id}
                      onRequestDelete={requestDelete}
                      onCancelDelete={cancelDelete}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="rf-footnote">Disusun berdasarkan kerangka Panduan Refleksi Guru dan Kepala Sekolah.</div>
          </>
        )}

        {view === "form" && (
          <>
            <div className="rf-form-header">
              <div className="rf-form-header-left">
                <button className="rf-icon-btn" onClick={goHome}><ArrowLeft size={16} /></button>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 600 }}>{editingId ? "Edit Refleksi" : "Refleksi Baru"}</h2>
                <span className={`rf-role-pill ${role}`}>{roleLabel(role)}</span>
              </div>
              <input
                className="rf-date-input"
                type="date"
                value={form.tanggal || ""}
                onChange={(e) => updateField("tanggal", e.target.value)}
              />
            </div>

            <div className="rf-identity-form-row">
              <div>
                <div className="rf-field-label" style={{ fontSize: "0.85rem" }}>Nama</div>
                <input className="rf-input" type="text" value={form.nama || ""} onChange={(e) => updateField("nama", e.target.value)} placeholder="Nama lengkap" />
              </div>
              <div>
                <div className="rf-field-label" style={{ fontSize: "0.85rem" }}>Sekolah</div>
                <input className="rf-input" type="text" value={form.sekolah || ""} onChange={(e) => updateField("sekolah", e.target.value)} placeholder="Nama sekolah" />
              </div>
            </div>

            <div className="rf-questions-box">
              <button className="rf-questions-toggle" onClick={() => setQuestionsOpen((v) => !v)}>
                Pertanyaan pemandu sebelum mengisi
                {questionsOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {questionsOpen && (
                <ul className="rf-questions-list">
                  {questionsFor(role).map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              )}
            </div>

            <div className="rf-layout-grid">
              <div>
                {fieldsFor(role).map((f, i) => {
                  const hs = helperState[f.key] || emptyHelper;
                  return (
                    <div key={f.key}>
                      <FieldRow index={i} field={f} value={form[f.key] || ""} onChange={updateField} />
                      {f.quickHelp && (
                        <FieldHelper
                          presets={i === 0 ? kegiatanPresetsFor(role) : null}
                          open={hs.open}
                          onToggle={() => toggleHelper(f.key)}
                          onPickPreset={(p) => { updateField(f.key, p); patchHelper(f.key, { open: false }); }}
                          note={hs.note}
                          onNoteChange={(v) => setHelperNote(f.key, v)}
                          onCompose={() => composeField(f)}
                          composing={hs.loading}
                          error={hs.error}
                        />
                      )}
                    </div>
                  );
                })}

                <div className="rf-ai-trigger">
                  <button className="rf-btn rf-btn-outline-violet" onClick={getAiHelp} disabled={!canAskAi || aiLoading}>
                    {aiLoading ? <Loader2 size={16} className="rf-spin" /> : <Sparkles size={16} />}
                    Dapatkan Bantuan AI
                  </button>
                  {!canAskAi && (
                    <div className="rf-field-hint" style={{ marginTop: "0.5rem" }}>
                      Isi kolom "{fieldsFor(role).find((f) => f.key === gapKey(role)).label}" terlebih dahulu agar AI dapat membantu menganalisis.
                    </div>
                  )}
                </div>

                <div className="rf-form-actions">
                  <button className="rf-btn rf-btn-primary" onClick={saveForm} disabled={saving}>
                    {saving ? <Loader2 size={15} className="rf-spin" /> : null} Simpan Refleksi
                  </button>
                  <button className="rf-btn rf-btn-ghost" onClick={goHome}>Batal</button>
                </div>
              </div>

              <div className="rf-notes-col">
                <AiPanel role={role} loading={aiLoading} error={aiError} result={aiResult} onApply={applySuggestion} />
              </div>
            </div>
          </>
        )}

        {view === "history" && (
          <>
            <div className="rf-form-header">
              <div className="rf-form-header-left">
                <button className="rf-icon-btn" onClick={goHome}><ArrowLeft size={16} /></button>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 600 }}>Riwayat Refleksi Saya</h2>
              </div>
            </div>
            {!profileSet && <div className="rf-empty">Isi identitas Anda di beranda untuk melihat riwayat refleksi pribadi Anda.</div>}
            {profileSet && (
              <>
                <div className="rf-history-filters">
                  <button className={`rf-filter-btn ${historyFilter === "semua" ? "active" : ""}`} onClick={() => setHistoryFilter("semua")}>Semua</button>
                  <button className={`rf-filter-btn ${historyFilter === "guru" ? "active" : ""}`} onClick={() => setHistoryFilter("guru")}>Guru</button>
                  <button className={`rf-filter-btn ${historyFilter === "kepsek" ? "active" : ""}`} onClick={() => setHistoryFilter("kepsek")}>Kepala Sekolah</button>
                </div>
                <div style={{ marginBottom: "1.25rem" }}>
                  <button className="rf-btn rf-btn-outline-brass" onClick={() => handleDownloadWord(filteredHistory)}>
                    <Download size={15} /> Unduh Word ({filteredHistory.length})
                  </button>
                </div>
                {loadingData && <div className="rf-empty">Memuat riwayat refleksi…</div>}
                {!loadingData && filteredHistory.length === 0 && (
                  <div className="rf-empty">Belum ada refleksi pada kategori ini.</div>
                )}
                {!loadingData && filteredHistory.length > 0 && (
                  <div>
                    {filteredHistory.map((r) => (
                      <LedgerRow
                        key={r.id}
                        item={r}
                        onOpen={(it) => openDetail(it, "history")}
                        onDelete={deleteReflection}
                        confirming={confirmDeleteId === r.id}
                        onRequestDelete={requestDelete}
                        onCancelDelete={cancelDelete}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {view === "admin" && (
          <>
            <div className="rf-form-header">
              <div className="rf-form-header-left">
                <button className="rf-icon-btn" onClick={goHome}><ArrowLeft size={16} /></button>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 600 }}>Mode Admin</h2>
              </div>
              {adminUnlocked && (
                <button className="rf-btn rf-btn-ghost" onClick={() => { setAdminUnlocked(false); setAdminPasscodeInput(""); }}>Keluar dari mode admin</button>
              )}
            </div>

            {!adminUnlocked && (
              <div className="rf-admin-gate">
                <p className="rf-section-sub">
                  Mode admin menampilkan seluruh riwayat refleksi dari semua guru dan kepala sekolah yang mengisi
                  aplikasi ini, lengkap dengan opsi unduh. Masukkan kode akses untuk melanjutkan.
                </p>
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <input
                    className="rf-input"
                    style={{ maxWidth: "220px" }}
                    type="password"
                    placeholder="Kode akses admin"
                    value={adminPasscodeInput}
                    onChange={(e) => setAdminPasscodeInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") tryUnlockAdmin(); }}
                  />
                  <button className="rf-btn rf-btn-primary" onClick={tryUnlockAdmin}>Masuk</button>
                </div>
                {adminError && <div className="rf-note-error" style={{ marginTop: "0.6rem" }}>{adminError}</div>}
                <p className="rf-field-hint" style={{ marginTop: "1rem" }}>
                  Catatan: ini gerbang sederhana di dalam aplikasi, bukan sistem keamanan penuh — data refleksi
                  tersimpan bersama agar dapat diakses admin, jadi hindari mengisi informasi yang sangat sensitif.
                </p>
              </div>
            )}

            {adminUnlocked && (
              <>
                <div
                  className="rf-field-hint"
                  style={{
                    marginBottom: "1rem",
                    padding: "0.5rem 0.85rem",
                    borderRadius: "999px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    background: isSupabaseConfigured ? "var(--leaf-soft)" : "var(--brick-soft)",
                    color: isSupabaseConfigured ? "var(--leaf-dark)" : "var(--brick-dark)",
                  }}
                >
                  {isSupabaseConfigured
                    ? "Tersinkron via Supabase — menampilkan data dari semua perangkat."
                    : "Mode lokal (localStorage) — hanya menampilkan data dari perangkat ini. Lihat README untuk mengaktifkan sinkronisasi lintas perangkat."}
                </div>

                <div className="rf-stats-row">
                  <div><div className="rf-stat-value" style={{ color: "var(--violet-dark)" }}>{reflections.length}</div><div className="rf-stat-label">Total Refleksi</div></div>
                  <div><div className="rf-stat-value" style={{ color: "var(--sage-dark)" }}>{globalGuruCount}</div><div className="rf-stat-label">Refleksi Guru</div></div>
                  <div><div className="rf-stat-value" style={{ color: "var(--brass-dark)" }}>{globalKepsekCount}</div><div className="rf-stat-label">Refleksi Kepsek</div></div>
                  <div><div className="rf-stat-value" style={{ color: "var(--leaf-dark)" }}>{uniqueSchools.length}</div><div className="rf-stat-label">Sekolah</div></div>
                </div>

                <div className="rf-history-filters">
                  <button className={`rf-filter-btn ${adminRoleFilter === "semua" ? "active" : ""}`} onClick={() => setAdminRoleFilter("semua")}>Semua Peran</button>
                  <button className={`rf-filter-btn ${adminRoleFilter === "guru" ? "active" : ""}`} onClick={() => setAdminRoleFilter("guru")}>Guru</button>
                  <button className={`rf-filter-btn ${adminRoleFilter === "kepsek" ? "active" : ""}`} onClick={() => setAdminRoleFilter("kepsek")}>Kepala Sekolah</button>
                </div>

                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
                  <input
                    className="rf-input"
                    style={{ maxWidth: "260px" }}
                    placeholder="Cari nama, sekolah, atau kegiatan…"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                  />
                  <select className="rf-input" style={{ maxWidth: "220px" }} value={adminSchoolFilter} onChange={(e) => setAdminSchoolFilter(e.target.value)}>
                    <option value="semua">Semua sekolah</option>
                    {uniqueSchools.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button className="rf-btn rf-btn-outline-brass" onClick={() => handleDownloadPDF(adminFiltered)}>
                    <FileText size={15} /> Unduh PDF ({adminFiltered.length})
                  </button>
                  <button className="rf-btn rf-btn-outline-brass" onClick={() => handleDownloadWord(adminFiltered)}>
                    <Download size={15} /> Unduh Word ({adminFiltered.length})
                  </button>
                </div>

                {adminFiltered.length === 0 && <div className="rf-empty">Tidak ada refleksi yang cocok dengan filter ini.</div>}
                {adminFiltered.length > 0 && (
                  <div>
                    {adminFiltered.map((r) => (
                      <LedgerRow
                        key={r.id}
                        item={r}
                        showIdentity
                        onOpen={(it) => openDetail(it, "admin")}
                        onDelete={deleteReflection}
                        confirming={confirmDeleteId === r.id}
                        onRequestDelete={requestDelete}
                        onCancelDelete={cancelDelete}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {view === "detail" && selected && (
          <>
            <div className="rf-detail-header">
              <div className="rf-form-header-left">
                <button className="rf-icon-btn" onClick={() => setView(detailReturnView)}><ArrowLeft size={16} /></button>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 600 }}>{selected[titleKey(selected.role)] || "(Tanpa judul)"}</h2>
                <span className={`rf-role-pill ${selected.role}`}>{roleLabel(selected.role)}</span>
              </div>
              <div className="rf-detail-actions">
                <button className="rf-btn rf-btn-ghost" onClick={() => editExisting(selected)}>Edit</button>
                <button
                  className="rf-btn"
                  style={{ background: "var(--brick-soft)", color: "var(--brick-dark)" }}
                  onClick={() => requestDelete(selected.id)}
                >
                  <Trash2 size={14} /> Hapus
                </button>
              </div>
            </div>

            {confirmDeleteId === selected.id && (
              <div className="rf-confirm-row">
                <span className="rf-confirm-text">Hapus refleksi ini? Tindakan ini tidak dapat dibatalkan.</span>
                <button className="rf-btn rf-btn-ghost" style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem" }} onClick={cancelDelete}>Batal</button>
                <button
                  className="rf-btn"
                  style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem", background: "#C0392B", color: "#fff" }}
                  onClick={() => deleteReflection(selected.id)}
                >
                  Ya, hapus
                </button>
              </div>
            )}

            <div className="rf-detail-field">
              <div className="rf-detail-label">Tanggal</div>
              <div className="rf-detail-value">{fmtDate(selected.tanggal)}</div>
            </div>
            <div className="rf-detail-field">
              <div className="rf-detail-label">Nama</div>
              <div className={`rf-detail-value ${selected.nama ? "" : "empty"}`}>{selected.nama || "Belum diisi"}</div>
            </div>
            <div className="rf-detail-field">
              <div className="rf-detail-label">Sekolah</div>
              <div className={`rf-detail-value ${selected.sekolah ? "" : "empty"}`}>{selected.sekolah || "Belum diisi"}</div>
            </div>
            {fieldsFor(selected.role).map((f) => (
              <div className="rf-detail-field" key={f.key}>
                <div className="rf-detail-label">{f.label}</div>
                <div className={`rf-detail-value ${selected[f.key] ? "" : "empty"}`}>
                  {selected[f.key] ? selected[f.key] : "Belum diisi"}
                </div>
              </div>
            ))}
            {selected.aiNote && (
              <div style={{ marginTop: "1.5rem" }}>
                <div className="rf-note">
                  <div className="rf-note-title"><PenLine size={13} /> Catatan Pendamping AI</div>
                  <div className="rf-note-text">"{selected.aiNote}"</div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {toast && <div className="rf-toast">{toast}</div>}
      <div className="rf-print-area" dangerouslySetInnerHTML={{ __html: printHtml }} />
    </div>
  );
}
