(function () {
  const UFFICI_CASSA = ['Termini Imerese', 'Bagheria', 'Capaci', 'Palermo'];
  const OPERATORI_CASSA = [
    'Alessandra Foti',
    'Alessandra Sineri',
    'Alessandro Restivo',
    'Claudio Natale',
    'Daniela Cobisi',
    'Edoardo Calabrese',
    'Mauro Scrimenti',
    'Vincenzo Natale'
  ];

  let allMovimenti = [];
  let filteredMovimenti = [];
  let selectedUfficio = 'tutti';

  function initCassaUI() {
    if (document.getElementById('sec-cassa')) return;
    const main = document.querySelector('main') || document.body;
    const sec = document.createElement('section');
    sec.id = 'sec-cassa';
    sec.className = 'hidden';
    const curYear = new Date().getFullYear();
    const firstDay = `${curYear}-01-01`;
    const today = new Date().toISOString().slice(0, 10);

    sec.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <h2 style="margin:0;font-size:18px;color:#1e3a8a">PRIMA NOTA & CASSA UFFICI</h2>
            <div style="font-size:12px;color:#64748b">Gestione saldi contanti, entrate, uscite e giacenze in tempo reale dei 4 punti vendita</div>
          </div>
          <div class="fg" style="flex-wrap:wrap;gap:6px">
            <button onclick="printCassaReport()" class="btn bp sm">🖨️ STAMPA CASSA</button>
            <button onclick="exportCassaCSV()" class="btn bs sm">📊 ESPORTA CSV</button>
          </div>
        </div>
        <div id="cassa-cards" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px"></div>
      </div>

      <div class="card" style="margin-bottom:14px;border-left:4px solid #16a34a">
        <b style="font-size:13px;color:#0f172a;display:block;margin-bottom:8px">NUOVO MOVIMENTO DI CASSA</b>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:10px">
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">UFFICIO *</label>
            <select id="cas-in-uff" style="width:100%;height:36px;box-sizing:border-box">
              ${UFFICI_CASSA.map(u => `<option value="${u}">${u}</option>`).join('')}
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">DATA *</label>
            <input type="date" id="cas-in-data" value="${today}" style="width:100%;height:36px;box-sizing:border-box">
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">TIPO *</label>
            <select id="cas-in-tipo" style="width:100%;height:36px;box-sizing:border-box;font-weight:700">
              <option value="entrata">+ ENTRATA</option>
              <option value="uscita">- USCITA</option>
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">IMPORTO (€) *</label>
            <input type="number" id="cas-in-imp" step="0.01" min="0.01" placeholder="0.00" style="width:100%;height:36px;box-sizing:border-box;font-weight:700">
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">OPERATORE</label>
            <select id="cas-in-op" style="width:100%;height:36px;box-sizing:border-box">
              <option value="">-- Seleziona --</option>
              ${OPERATORI_CASSA.map(op => `<option value="${op}">${op}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end">
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">CAUSALE / DESCRIZIONE *</label>
            <input type="text" id="cas-in-caus" placeholder="Es. Incasso cliente Rossi Mario, Versamento banca, Spese postali..." style="width:100%;height:38px;box-sizing:border-box;font-size:13px">
          </div>
          <button onclick="addMovimentoCassa()" class="btn bp" style="height:38px;padding:0 18px;white-space:nowrap">+ REGISTRA MOVIMENTO</button>
        </div>
      </div>

      <div class="card">
        <div style="font-weight:800;font-size:14px;color:#0f172a;margin-bottom:10px">
          ESTRATTO CONTO CASSA — <span id="cas-filter-lbl" style="color:#1e3a8a">TUTTI GLI UFFICI</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:12px">
          <select id="cas-flt-uff" onchange="selectedUfficio=this.value;renderCassaUI()" style="width:100%;height:36px;padding:4px 8px;font-size:12px;line-height:1.2;box-sizing:border-box">
            <option value="tutti">Tutti gli Uffici</option>
            ${UFFICI_CASSA.map(u => `<option value="${u}">${u}</option>`).join('')}
          </select>
          <input type="date" id="cas-flt-da" value="${firstDay}" onchange="renderCassaUI()" style="width:100%;height:36px;padding:4px 8px;font-size:12px;line-height:1.2;box-sizing:border-box">
          <input type="date" id="cas-flt-a" value="${today}" onchange="renderCassaUI()" style="width:100%;height:36px;padding:4px 8px;font-size:12px;line-height:1.2;box-sizing:border-box">
          <select id="cas-flt-tipo" onchange="renderCassaUI()" style="width:100%;height:36px;padding:4px 8px;font-size:12px;line-height:1.2;box-sizing:border-box">
            <option value="tutti">Entrate e Uscite</option>
            <option value="entrata">Solo Entrate (+)</option>
            <option value="uscita">Solo Uscite (-)</option>
          </select>
          <input type="text" id="cas-flt-search" placeholder="Cerca causale..." oninput="renderCassaUI()" style="width:100%;height:36px;padding:4px 8px;font-size:12px;line-height:1.2;box-sizing:border-box">
        </div>

        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
              <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                <th style="padding:8px;width:95px">DATA</th>
                <th style="padding:8px;width:145px">UFFICIO</th>
                <th style="padding:8px">CAUSALE / DESCRIZIONE</th>
                <th style="padding:8px;width:140px">OPERATORE</th>
                <th style="padding:8px;text-align:right;width:105px;color:#16a34a">ENTRATA (+)</th>
                <th style="padding:8px;text-align:right;width:105px;color:#dc2626">USCITA (-)</th>
                <th style="padding:8px;text-align:right;width:115px">SALDO PROGR.</th>
                <th style="padding:8px;text-align:right;width:95px">AZIONI</th>
              </tr>
            </thead>
            <tbody id="cas-table-body"></tbody>
          </table>
        </div>
      </div>
    `;
    main.appendChild(sec);
  }
  window.openCassaSection = async function () {
    initCassaUI();
    document.querySelectorAll('main > section, [id^="sec-"]').forEach(el => {
      el.classList.add('hidden');
      el.style.display = 'none';
    });
    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const navBtn = document.getElementById('nav-cassa-btn');
    if (navBtn) navBtn.classList.add('active');

    const sec = document.getElementById('sec-cassa');
    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }
    await loadCassaMovimenti();
  };

  setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._casSwitchHooked) {
      window._casSwitchHooked = true;
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        const sec = document.getElementById('sec-cassa');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const navBtn = document.getElementById('nav-cassa-btn');
        if (navBtn) navBtn.classList.remove('active');
        document.querySelectorAll('main > section').forEach(s => { s.style.display = ''; });
        return origSwitchTab.apply(this, arguments);
      };
    }
  }, 300);

  async function loadCassaMovimenti() {
    const bodyEl = document.getElementById('cas-table-body');
    if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="8" style="padding:16px;text-align:center">Caricamento movimenti cassa...</td></tr>';
    const res = await sbFetch('/rest/v1/cassa_movimenti?select=*&order=data_mov.asc,created_at.asc');
    allMovimenti = Array.isArray(res) ? res : [];
    renderCassaUI();
  }

  window.selectCassaCard = function (uff) {
    selectedUfficio = uff;
    const sel = document.getElementById('cas-flt-uff');
    if (sel) sel.value = uff;
    if (uff !== 'tutti') {
      const inSel = document.getElementById('cas-in-uff');
      if (inSel) inSel.value = uff;
    }
    renderCassaUI();
  };

  function fmtEuro(val) {
    const num = parseFloat(val || 0) || 0;
    return num.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  }
  window.renderCassaUI = function () {
    // 1. Calcola saldo totale storico per singolo ufficio e totale generale
    const saldi = { tutti: 0 };
    UFFICI_CASSA.forEach(u => { saldi[u] = 0; });

    allMovimenti.forEach(m => {
      const imp = parseFloat(m.importo || 0) || 0;
      const delta = m.tipo === 'uscita' ? -imp : imp;
      saldi.tutti += delta;
      if (saldi[m.ufficio] !== undefined) saldi[m.ufficio] += delta;
    });

    const cardsEl = document.getElementById('cassa-cards');
    if (cardsEl) {
      const allList = [{ key: 'tutti', label: 'TOTALE AZIENDA' }, ...UFFICI_CASSA.map(u => ({ key: u, label: u.toUpperCase() }))];
      cardsEl.innerHTML = allList.map(item => {
        const val = saldi[item.key] || 0;
        const active = selectedUfficio === item.key;
        const col = val >= 0 ? '#16a34a' : '#dc2626';
        const brd = active ? '2px solid #1e3a8a' : '1px solid #e2e8f0';
        const bg = active ? '#eff6ff' : '#f8fafc';
        return `
          <div onclick="selectCassaCard('${item.key}')" style="background:${bg};border:${brd};border-radius:10px;padding:10px;cursor:pointer">
            <div style="font-size:10px;font-weight:800;color:#475569">${item.label}</div>
            <div style="font-size:19px;font-weight:800;color:${col};margin-top:4px">${fmtEuro(val)}</div>
            <div style="font-size:10px;color:#64748b;margin-top:2px">${active ? 'Filtro attivo' : 'Clicca per filtrare'}</div>
          </div>
        `;
      }).join('');
    }

    // 2. Calcola saldo progressivo sull'ufficio selezionato (o globale)
    const da = document.getElementById('cas-flt-da')?.value || '';
    const a = document.getElementById('cas-flt-a')?.value || '';
    const tipoFlt = document.getElementById('cas-flt-tipo')?.value || 'tutti';
    const search = (document.getElementById('cas-flt-search')?.value || '').trim().toLowerCase();

    document.getElementById('cas-filter-lbl').textContent = selectedUfficio === 'tutti' ? 'TUTTI GLI UFFICI' : selectedUfficio.toUpperCase();

    let runningSaldo = 0;
    const withSaldo = allMovimenti
      .filter(m => selectedUfficio === 'tutti' || m.ufficio === selectedUfficio)
      .map(m => {
        const imp = parseFloat(m.importo || 0) || 0;
        runningSaldo += (m.tipo === 'uscita' ? -imp : imp);
        return { ...m, _imp: imp, _saldoProgr: runningSaldo };
      });

    filteredMovimenti = withSaldo.filter(m => {
      if (da && m.data_mov < da) return false;
      if (a && m.data_mov > a) return false;
      if (tipoFlt !== 'tutti' && m.tipo !== tipoFlt) return false;
      if (search && !String(m.causale || '').toLowerCase().includes(search) && !String(m.operatore || '').toLowerCase().includes(search)) return false;
      return true;
    }).reverse(); // più recenti in alto

    const tBody = document.getElementById('cas-table-body');
    if (!tBody) return;

    if (!filteredMovimenti.length) {
      tBody.innerHTML = '<tr><td colspan="8" style="padding:16px;text-align:center;color:#64748b">Nessun movimento registrato per i filtri selezionati.</td></tr>';
      return;
    }

    tBody.innerHTML = filteredMovimenti.map(m => {
      const dIt = m.data_mov ? m.data_mov.split('-').reverse().join('/') : '-';
      const isEnt = m.tipo !== 'uscita';
      const saldoCol = m._saldoProgr >= 0 ? '#0f172a' : '#dc2626';
      return `
        <tr style="border-bottom:1px solid #e2e8f0">
          <td style="padding:8px;font-weight:700;white-space:nowrap">${dIt}</td>
          <td style="padding:8px"><span class="bdg bg-g">${m.ufficio.toUpperCase()}</span></td>
          <td style="padding:8px;font-weight:600">${m.causale}</td>
          <td style="padding:8px;font-size:11px;color:#475569">${m.operatore || '-'}</td>
          <td style="padding:8px;text-align:right;font-weight:800;color:#16a34a;white-space:nowrap">${isEnt ? '+ ' + fmtEuro(m._imp) : ''}</td>
          <td style="padding:8px;text-align:right;font-weight:800;color:#dc2626;white-space:nowrap">${!isEnt ? '- ' + fmtEuro(m._imp) : ''}</td>
          <td style="padding:8px;text-align:right;font-weight:800;color:${saldoCol};white-space:nowrap;background:#f8fafc">${fmtEuro(m._saldoProgr)}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap">
            <button onclick="editMovimentoCassa('${m.id}')" class="btn bo sm" title="Modifica">✏️</button>
            <button onclick="deleteMovimentoCassa('${m.id}')" class="btn sm" style="background:#fee2e2;color:#991b1b" title="Elimina">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  };
  window.addMovimentoCassa = async function () {
    const ufficio = document.getElementById('cas-in-uff')?.value || 'Termini Imerese';
    const data_mov = document.getElementById('cas-in-data')?.value || new Date().toISOString().slice(0, 10);
    const tipo = document.getElementById('cas-in-tipo')?.value || 'entrata';
    const importo = parseFloat(document.getElementById('cas-in-imp')?.value || '0');
    const causale = (document.getElementById('cas-in-caus')?.value || '').trim();
    const operatore = document.getElementById('cas-in-op')?.value || '';

    if (!importo || importo <= 0) return alert('Inserisci un importo valido maggiore di 0.');
    if (!causale) return alert('Inserisci la causale / descrizione del movimento.');

    await sbFetch('/rest/v1/cassa_movimenti', {
      method: 'POST',
      body: JSON.stringify({ ufficio, data_mov, tipo, importo, causale, operatore })
    });

    document.getElementById('cas-in-imp').value = '';
    document.getElementById('cas-in-caus').value = '';
    await loadCassaMovimenti();
  };

  window.editMovimentoCassa = async function (id) {
    const m = allMovimenti.find(x => String(x.id) === String(id));
    if (!m) return;
    const nuovaCaus = prompt('Modifica causale:', m.causale);
    if (nuovaCaus === null || !nuovaCaus.trim()) return;
    const nuovoImpStr = prompt('Modifica importo (€):', String(m.importo));
    if (nuovoImpStr === null) return;
    const nuovoImp = parseFloat(nuovoImpStr.replace(',', '.'));
    if (isNaN(nuovoImp) || nuovoImp <= 0) return alert('Importo non valido.');

    await sbFetch(`/rest/v1/cassa_movimenti?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ causale: nuovaCaus.trim(), importo: nuovoImp })
    });
    await loadCassaMovimenti();
  };

  window.deleteMovimentoCassa = async function (id) {
    if (!confirm('Eliminare definitivamente questo movimento di cassa?')) return;
    await sbFetch(`/rest/v1/cassa_movimenti?id=eq.${id}`, { method: 'DELETE' });
    await loadCassaMovimenti();
  };

  window.exportCassaCSV = function () {
    if (!filteredMovimenti.length) return alert('Nessun movimento da esportare.');
    const rows = [['DATA', 'UFFICIO', 'TIPO', 'CAUSALE', 'OPERATORE', 'ENTRATA', 'USCITA', 'SALDO_PROGRESSIVO']];
    filteredMovimenti.slice().reverse().forEach(m => {
      const isEnt = m.tipo !== 'uscita';
      rows.push([
        m.data_mov,
        m.ufficio.toUpperCase(),
        isEnt ? 'ENTRATA' : 'USCITA',
        m.causale,
        m.operatore || '',
        isEnt ? m._imp.toFixed(2) : '0.00',
        !isEnt ? m._imp.toFixed(2) : '0.00',
        m._saldoProgr.toFixed(2)
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Cassa_TeknoServizi_${selectedUfficio}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  window.printCassaReport = function () {
    const w = window.open('', '_blank', 'width=950,height=720');
    if (!w) return alert('Consenti i popup nel browser per stampare la cassa.');
    const trs = filteredMovimenti.slice().reverse().map(m => {
      const dIt = m.data_mov ? m.data_mov.split('-').reverse().join('/') : '-';
      const isEnt = m.tipo !== 'uscita';
      return `<tr>
        <td>${dIt}</td>
        <td>${m.ufficio.toUpperCase()}</td>
        <td>${m.causale}</td>
        <td>${m.operatore || '-'}</td>
        <td style="text-align:right;color:#16a34a">${isEnt ? fmtEuro(m._imp) : ''}</td>
        <td style="text-align:right;color:#dc2626">${!isEnt ? fmtEuro(m._imp) : ''}</td>
        <td style="text-align:right;font-weight:bold">${fmtEuro(m._saldoProgr)}</td>
      </tr>`;
    }).join('');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Stampa Cassa Tekno Servizi</title>
    <style>body{font-family:Arial,sans-serif;padding:16px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #94a3b8;padding:6px}</style>
    </head><body><h2>TEKNO SERVIZI SRL — ESTRATTO CONTO CASSA (${selectedUfficio.toUpperCase()})</h2>
    <table><thead><tr><th>DATA</th><th>UFFICIO</th><th>CAUSALE</th><th>OPERATORE</th><th>ENTRATA</th><th>USCITA</th><th>SALDO PROGR.</th></tr></thead><tbody>${trs}</tbody></table>
    <script>window.onload=function(){window.print();}<\/script></body></html>`);
    w.document.close();
  };
})();
