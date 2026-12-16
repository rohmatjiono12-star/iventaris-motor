/* Fitur pengelolaan data tambahan: ekspor CSV, cadangan JSON, dan pemulihan data. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const toolbar = document.createElement("section");
  toolbar.className = "panel";
  toolbar.id = "dataTools";
  toolbar.innerHTML = `
    <div class="heading"><h2>Pengelolaan Data</h2><span id="dataCount" aria-live="polite"></span></div>
    <p class="hint">Simpan salinan data pemeriksaan atau unduh rekap untuk Excel.</p>
    <div class="buttons" style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" id="exportCsv">Ekspor CSV</button>
      <button type="button" class="light" id="backupJson">Cadangkan Data</button>
      <button type="button" class="light" id="restoreJson">Pulihkan Cadangan</button>
      <input type="file" id="backupFile" accept=".json,application/json" hidden>
    </div>
    <p id="dataToolsMessage" class="hint" role="status"></p>`;
  const main = $("main");
  if (!main || $("#dataTools")) return;
  const history = $(".panel");
  if (history) history.insertAdjacentElement("afterend", toolbar);
  const message = (s) => { $("#dataToolsMessage").textContent = s; };
  const currentRows = () => (typeof rows !== "undefined" && Array.isArray(rows)) ? rows : [];
  const download = (name, contents, type) => {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const csvCell = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const refresh = () => { $("#dataCount").textContent = currentRows().length + " data tersimpan"; };
  $("#exportCsv").addEventListener("click", () => {
    const data = currentRows();
    if (!data.length) return message("Belum ada data untuk diekspor.");
    const cols = ["nopol","motor","tahun","pengguna","pemeriksa","tanggal","lokasi","odometer","jenisPemeriksaan","servisTerakhir","odometerServis","tanggalGantiOli","odometerGantiOli","pajakSampai","status","kesimpulan","temuan","rekomendasi","catatan"];
    const csv = "\uFEFF" + [cols, ...data.map(r => cols.map(k => r[k] ?? ""))].map(row => row.map(csvCell).join(";")).join("\r\n");
    download("Rekap_Inventaris_Motor.csv", csv, "text/csv;charset=utf-8");
    message("Rekap CSV berhasil disiapkan. File dapat dibuka menggunakan Excel.");
  });
  $("#backupJson").addEventListener("click", () => {
    const data = currentRows();
    if (!data.length) return message("Belum ada data untuk dicadangkan.");
    download("Cadangan_Inventaris_Motor_" + new Date().toISOString().slice(0,10) + ".json",
      JSON.stringify({ app: "Inventaris Motor", version: 1, exportedAt: new Date().toISOString(), records: data }, null, 2),
      "application/json");
    message("Cadangan JSON berhasil dibuat. Simpan file ini di tempat yang aman.");
  });
  $("#restoreJson").addEventListener("click", () => $("#backupFile").click());
  $("#backupFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : parsed.records;
      if (!Array.isArray(incoming) || incoming.some(r => !r || typeof r !== "object" || !r.nopol || !r.motor || !r.id)) {
        throw new Error("Format cadangan tidak dikenali atau datanya tidak lengkap.");
      }
      if (!confirm("Pulihkan " + incoming.length + " data? Data dengan ID sama akan diperbarui, data lain tetap dipertahankan.")) return;
      const merged = new Map(currentRows().map(r => [String(r.id), r]));
      incoming.forEach(r => merged.set(String(r.id), r));
      rows = Array.from(merged.values());
      if (typeof store === "function") store();
      refresh();
      message(incoming.length + " data berhasil dipulihkan.");
    } catch (err) {
      message("Gagal memulihkan cadangan: " + (err.message || err));
    } finally {
      e.target.value = "";
    }
  });
  refresh();
  const records = $("#records");
  if (records && window.MutationObserver) new MutationObserver(refresh).observe(records, { childList: true, subtree: true });
})();