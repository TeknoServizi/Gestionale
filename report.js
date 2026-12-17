(function () {
  const TIPOLOGIE = [
    '1° acc. riello', 'impianto', 'installazione', 'interv. a pagamento',
    'interv. assist. casa impianti', 'interv. elettr. extra', 'interv. garanzia riello',
    'interv. tecnico 24/7', 'interv. ti proteggo luce', 'interv. ti proteggo luce light',
    'mpc', 'mpo', 'ms', 'pagamento in bolletta', 'ritorno', 'sopralluogo', 'varie'
  ];

  let allReportItems = [];
  let filteredReportItems = [];

  function initReportUI() {
    if (document.getElementById('sec-report')) return;
    const main = document.querySelector('main') || document.body;
    const sec = document.createElement('section');
    sec.id = 'sec-report';
    sec.className = 'hidden';
    const curYear = new Date().getFullYear();
    const firstDay = `${curYear}-01-01`;
    const today = new Date().toISOString().slice(0, 10);

    sec.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <h2 style="margin:0;font-size:18px;color:#1e3a8a">REPORT COMMERCIALE, OBIETTIVI & INVITI A FATTURARE</h2>
            <div style="font-size:12px;color:#64748b">Analisi interventi anno su anno, conteggi per tipologia/tecnico e gestione rapida pagamenti</div>
          </div>
          <div class="fg" style="flex-wrap:wrap;gap:6px">
            <button onclick="setReportPreset('mese_corrente')" class="btn bo sm">Mese Corrente</button>
            <button onclick="setReportPreset('mese_scorso')" class="btn bo sm">Mese Scorso</button>
            <button onclick="setReportPreset('anno_corrente')" class="btn bo sm">Anno ${curYear}</button>
            <button onclick="setReportPreset('anno_scorso')" class="btn bo sm">Anno ${curYear - 1}</button>
            <button onclick="printCommercialReport()" class="btn bp sm">🖨️ STAMPA REPORT</button>
            <button onclick="exportReportCSV()" class="btn bs sm">📊 ESPORTA CSV</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0">
          <div class="fld" style="margin:0">
            <label>DA DATA</label>
            <input type="date" id="rep-da" value="${firstDay}" onchange="renderCommercialReport()">
          </div>
          <div class="fld" style="margin:0">
            <label>A DATA</label>
            <input type="date" id="rep-a" value="${today}" onchange="renderCommercialReport()">
          </div>
          <div class="fld" style="margin:0">
            <label>TECNICO</label>
            <select id="rep-tech" onchange="renderCommercialReport()">
              <option value="tutti">Tutti i Tecnici</option>
              <option value="alessandro">Alessandro Restivo</option>
              <option value="mauro">Mauro Scrimenti</option>
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label>TIPOLOGIA INTERVENTO</label>
            <select id="rep-tipo" onchange="renderCommercialReport()">
              <option value="tutte">Tutte le Tipologie</option>
              ${TIPOLOGIE.map(t => `<option value="${t}">${t.toUpperCase()}</option>`).join('')}
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label>STATO PAGAMENTO</label>
            <select id="rep-pag" onchange="renderCommercialReport()">
              <option value="tutti">Tutti (Pagati e Non)</option>
              <option value="non_pagati">Da Pagare / Non Pagati</option>
              <option value="pagati">Solo Pagati</option>
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label>OBIETTIVO ANNUALE (N.)</label>
            <input type="number" id="rep-target" min="1" value="${localStorage.getItem('tekno_rep_target') || 1500}" onchange="localStorage.setItem('tekno_rep_target',this.value);renderCommercialReport()">
          </div>
        </div>
      </div>

      <div id="rep-kpis" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px"></div>

      <div style="display:grid;grid-template-columns:2fr 1fr;gap:14px;margin-bottom:14px" id="rep-charts-grid">
        <div class="card" style="margin:0">
          <div class="fb" style="margin-bottom:8px">
            <b style="font-size:13px;color:#1e3a8a" id="rep-chart-title">CONFRONTO MENSILE ANNO SU ANNO</b>
            <div style="font-size:11px;display:flex;gap:12px">
              <span><span style="display:inline-block;width:10px;height:10px;background:#1e3a8a;border-radius:2px"></span> Anno Selezionato</span>
              <span><span style="display:inline-block;width:10px;height:10px;background:#94a3b8;border-radius:2px"></span> Anno Precedente</span>
            </div>
          </div>
          <div id="rep-bar-chart" style="height:210px;display:flex;align-items:flex-end;gap:6px;padding:18px 6px 6px 6px;border-bottom:1px solid #cbd5e1"></div>
        </div>

        <div class="card" style="margin:0;max-height:275px;overflow-y:auto">
          <b style="font-size:13px;color:#1e3a8a;display:block;margin-bottom:8px">RIEPILOGO PER TIPOLOGIA</b>
          <table style="width:100%;border-collapse:collapse;font-size:11px">
            <thead>
              <tr style="background:#f1f5f9;text-align:left">
                <th style="padding:5px">TIPOLOGIA</th>
                <th style="padding:5px;text-align:right">N.</th>
                <th style="padding:5px;text-align:right">PAG.</th>
                <th style="padding:5px;text-align:right">DA PAG.</th>
              </tr>
            </thead>
            <tbody id="rep-summary-body"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="fb" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <div style="font-weight:800;font-size:14px;color:#0f172a">
            ELENCO INTERVENTI FILTRATI (<span id="rep-count-lbl">0</span>)
          </div>
          <div class="fg" style="gap:8px">
            <button onclick="toggleSelectAllReport(true)" class="btn bo sm">Seleziona Tutti</button>
            <button onclick="bulkSetPagato(true)" class="btn bs sm" style="background:#16a34a;color:#fff">✅ SEGNA SELEZIONATI COME PAGATI</button>
            <button onclick="bulkSetPagato(false)" class="btn bo sm" style="color:#b91c1c;border-color:#fca5a5">↩️ SEGNA NON PAGATI</button>
          </div>
        </div>

        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
              <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                <th style="padding:8px;width:30px"><input type="checkbox" id="rep-chk-all" onchange="toggleSelectAllReport(this.checked)"></th>
                <th style="padding:8px">DATA</th>
                <th style="padding:8px">TECNICO</th>
                <th style="padding:8px">CLIENTE</th>
                <th style="padding:8px">TIPOLOGIA / N.</th>
                <th style="padding:8px">NOTE</th>
                <th style="padding:8px;text-align:center">STATO PAGAMENTO</th>
              </tr>
            </thead>
            <tbody id="rep-table-body"></tbody>
          </table>
        </div>
      </div>
    `;
    main.appendChild(sec);
  }
  window.openReportSection = async function () {
    initReportUI();
    document.querySelectorAll('main > section, [id^="sec-"]').forEach(el => {
      el.classList.add('hidden');
      el.style.display = 'none';
    });
    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const navBtn = document.getElementById('nav-report-btn');
    if (navBtn) navBtn.classList.add('active');
    const sec = document.getElementById('sec-report');
    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }
    await loadReportData();
  };

  setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._repSwitchHooked) {
      window._repSwitchHooked = true;
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        const sec = document.getElementById('sec-report');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const navBtn = document.getElementById('nav-report-btn');
        if (navBtn) navBtn.classList.remove('active');
        document.querySelectorAll('main > section').forEach(s => { s.style.display = ''; });
        return origSwitchTab.apply(this, arguments);
      };
    }
  }, 300);

  async function loadReportData() {
    const bodyEl = document.getElementById('rep-table-body');
    if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="7" style="padding:16px;text-align:center">Caricamento dati report in corso...</td></tr>';
    const res = await sbFetch('/rest/v1/planning?select=*,clienti(*)&order=data_appuntamento.desc,ora_appuntamento.desc');
    if (Array.isArray(res)) {
      allReportItems = res.filter(p => !p.sezione || p.sezione === 'appuntamento' || p.sezione === 'da_fare_box');
    } else {
      allReportItems = [];
    }
    renderCommercialReport();
  }

  window.setReportPreset = function (preset) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    let da = '', a = '';
    if (preset === 'mese_corrente') {
      da = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      a = new Date(y, m + 1, 0).toISOString().slice(0, 10);
    } else if (preset === 'mese_scorso') {
      const prevM = m === 0 ? 11 : m - 1;
      const prevY = m === 0 ? y - 1 : y;
      da = `${prevY}-${String(prevM + 1).padStart(2, '0')}-01`;
      a = new Date(prevY, prevM + 1, 0).toISOString().slice(0, 10);
    } else if (preset === 'anno_corrente') {
      da = `${y}-01-01`;
      a = `${y}-12-31`;
    } else if (preset === 'anno_scorso') {
      da = `${y - 1}-01-01`;
      a = `${y - 1}-12-31`;
    }
    document.getElementById('rep-da').value = da;
    document.getElementById('rep-a').value = a;
    renderCommercialReport();
  };

  function isItemPagato(p) {
    return String(p.descrizione_lavoro || '').includes('[[PAGATO]]') || p.pagato === true;
  }

  function cleanNote(desc) {
    return String(desc || '').replace(/\[\[(CONFERMATO|DA_CONFERMARE|PAGATO)\]\]/g, '').trim();
  }

  window.renderCommercialReport = function () {
    const da = document.getElementById('rep-da')?.value || '';
    const a = document.getElementById('rep-a')?.value || '';
    const tech = document.getElementById('rep-tech')?.value || 'tutti';
    const tipo = (document.getElementById('rep-tipo')?.value || 'tutte').toLowerCase();
    const pagFilter = document.getElementById('rep-pag')?.value || 'tutti';
    const target = parseInt(document.getElementById('rep-target')?.value || '1500', 10) || 1500;

    filteredReportItems = allReportItems.filter(p => {
      const d = String(p.data_appuntamento || '').slice(0, 10);
      if (da && d && d < da) return false;
      if (a && d && d > a) return false;
      const tEmail = String(p.tecnico_email || '').toLowerCase();
      if (tech !== 'tutti' && !tEmail.includes(tech)) return false;
      const pTipo = String(p.tipologia || '').toLowerCase().trim();
      if (tipo !== 'tutte' && pTipo !== tipo) return false;
      const pag = isItemPagato(p);
      if (pagFilter === 'pagati' && !pag) return false;
      if (pagFilter === 'non_pagati' && pag) return false;
      return true;
    });

    const totPeriod = filteredReportItems.length;
    const totPagati = filteredReportItems.filter(isItemPagato).length;
    const totNonPagati = totPeriod - totPagati;

    const selYear = da ? parseInt(da.slice(0, 4), 10) : new Date().getFullYear();
    const prevYear = selYear - 1;
    const daPrev = da ? `${prevYear}${da.slice(4)}` : '';
    const aPrev = a ? `${prevYear}${a.slice(4)}` : '';

    const prevPeriodItems = allReportItems.filter(p => {
      const d = String(p.data_appuntamento || '').slice(0, 10);
      if (daPrev && d < daPrev) return false;
      if (aPrev && d > aPrev) return false;
      const tEmail = String(p.tecnico_email || '').toLowerCase();
      if (tech !== 'tutti' && !tEmail.includes(tech)) return false;
      const pTipo = String(p.tipologia || '').toLowerCase().trim();
      if (tipo !== 'tutte' && pTipo !== tipo) return false;
      return true;
    });

    const prevCount = prevPeriodItems.length;
    const diffPerc = prevCount > 0 ? Math.round(((totPeriod - prevCount) / prevCount) * 100) : (totPeriod > 0 ? 100 : 0);
    const diffColor = diffPerc >= 0 ? '#16a34a' : '#dc2626';
    const diffSign = diffPerc >= 0 ? '+' : '';

    const totAnnoCorrente = allReportItems.filter(p => String(p.data_appuntamento || '').startsWith(String(selYear))).length;
    const percTarget = Math.min(100, Math.round((totAnnoCorrente / target) * 100));

    const kpiEl = document.getElementById('rep-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="card" style="margin:0;border-left:4px solid #1e3a8a">
          <div style="font-size:11px;font-weight:700;color:#64748b">INTERVENTI / CONTRATTI PERIODO</div>
          <div style="font-size:26px;font-weight:800;color:#1e3a8a;margin:4px 0">${totPeriod}</div>
          <div style="font-size:11px;font-weight:700;color:${diffColor}">${diffSign}${diffPerc}% rispetto a stesso periodo ${prevYear} (${prevCount})</div>
        </div>
        <div class="card" style="margin:0;border-left:4px solid #16a34a">
          <div style="font-size:11px;font-weight:700;color:#64748b">PAGATI / LIQUIDATI</div>
          <div style="font-size:26px;font-weight:800;color:#16a34a;margin:4px 0">${totPagati}</div>
          <div style="font-size:11px;color:#475569">${totPeriod ? Math.round((totPagati / totPeriod) * 100) : 0}% del periodo selezionato</div>
        </div>
        <div class="card" style="margin:0;border-left:4px solid #ea580c">
          <div style="font-size:11px;font-weight:700;color:#64748b">DA PAGARE (INVITI A FATTURARE)</div>
          <div style="font-size:26px;font-weight:800;color:#ea580c;margin:4px 0">${totNonPagati}</div>
          <div style="font-size:11px;color:#475569">In attesa di spunta pagamento</div>
        </div>
        <div class="card" style="margin:0;border-left:4px solid #0284c7">
          <div style="font-size:11px;font-weight:700;color:#64748b">OBIETTIVO ANNUALE ${selYear} (${totAnnoCorrente}/${target})</div>
          <div style="font-size:26px;font-weight:800;color:#0284c7;margin:4px 0">${percTarget}%</div>
          <div style="width:100%;height:7px;background:#e2e8f0;border-radius:4px;overflow:hidden">
            <div style="width:${percTarget}%;height:100%;background:#0284c7"></div>
          </div>
        </div>
      `;
    }

    document.getElementById('rep-chart-title').textContent = `CONFRONTO MENSILE ${selYear} VS ${prevYear}`;
    const mesi = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
    const curMonths = new Array(12).fill(0);
    const prevMonths = new Array(12).fill(0);

    allReportItems.forEach(p => {
      const d = String(p.data_appuntamento || '');
      const tEmail = String(p.tecnico_email || '').toLowerCase();
      if (tech !== 'tutti' && !tEmail.includes(tech)) return;
      const pTipo = String(p.tipologia || '').toLowerCase().trim();
      if (tipo !== 'tutte' && pTipo !== tipo) return;
      const mIdx = parseInt(d.slice(5, 7), 10) - 1;
      if (mIdx < 0 || mIdx > 11) return;
      if (d.startsWith(String(selYear))) curMonths[mIdx]++;
      else if (d.startsWith(String(prevYear))) prevMonths[mIdx]++;
    });

    const maxBar = Math.max(1, ...curMonths, ...prevMonths);
    const chartEl = document.getElementById('rep-bar-chart');
    if (chartEl) {
      chartEl.innerHTML = mesi.map((mName, idx) => {
        const hCur = Math.round((curMonths[idx] / maxBar) * 155);
        const hPrev = Math.round((prevMonths[idx] / maxBar) * 155);
        return `
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">
            <div style="font-size:10px;font-weight:700;color:#1e3a8a;margin-bottom:2px">${curMonths[idx] || ''}</div>
            <div style="display:flex;align-items:flex-end;gap:2px;width:100%;justify-content:center">
              <div title="${mName} ${prevYear}: ${prevMonths[idx]}" style="width:42%;height:${Math.max(2, hPrev)}px;background:#cbd5e1;border-radius:3px 3px 0 0"></div>
              <div title="${mName} ${selYear}: ${curMonths[idx]}" style="width:42%;height:${Math.max(2, hCur)}px;background:#1e3a8a;border-radius:3px 3px 0 0"></div>
            </div>
            <div style="font-size:10px;color:#475569;margin-top:4px;font-weight:600">${mName}</div>
          </div>
        `;
      }).join('');
    }
    const mapTipi = {};
    filteredReportItems.forEach(p => {
      const k = (p.tipologia || 'ALTRO').toUpperCase();
      if (!mapTipi[k]) mapTipi[k] = { tot: 0, pag: 0, nonPag: 0 };
      mapTipi[k].tot++;
      if (isItemPagato(p)) mapTipi[k].pag++;
      else mapTipi[k].nonPag++;
    });

    const sumBody = document.getElementById('rep-summary-body');
    if (sumBody) {
      const entries = Object.entries(mapTipi).sort((a, b) => b[1].tot - a[1].tot);
      sumBody.innerHTML = entries.length
        ? entries.map(([k, v]) => `
            <tr style="border-bottom:1px solid #e2e8f0">
              <td style="padding:5px;font-weight:700">${k}</td>
              <td style="padding:5px;text-align:right;font-weight:800">${v.tot}</td>
              <td style="padding:5px;text-align:right;color:#16a34a;font-weight:700">${v.pag}</td>
              <td style="padding:5px;text-align:right;color:#ea580c;font-weight:700">${v.nonPag}</td>
            </tr>`).join('')
        : '<tr><td colspan="4" style="padding:8px;text-align:center;color:#94a3b8">Nessun dato</td></tr>';
    }

    document.getElementById('rep-count-lbl').textContent = filteredReportItems.length;
    const tBody = document.getElementById('rep-table-body');
    if (tBody) {
      tBody.innerHTML = filteredReportItems.length
        ? filteredReportItems.map(p => {
            const c = p.clienti || {};
            const cliName = [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ') || 'Cliente';
            const dIt = p.data_appuntamento ? p.data_appuntamento.split('-').reverse().join('/') : '-';
            const techName = String(p.tecnico_email || '').includes('alessandro') ? 'Alessandro' : 'Mauro';
            const pag = isItemPagato(p);
            const nInt = p.numero_intervento || p.num_intervento || '';
            const btnStyle = pag
              ? 'background:#dcfce7;color:#166534;border:1px solid #86efac'
              : 'background:#ffedd5;color:#9a3412;border:1px solid #fdba74';
            return `
              <tr style="border-bottom:1px solid #e2e8f0">
                <td style="padding:8px"><input type="checkbox" class="rep-row-chk" value="${p.id}"></td>
                <td style="padding:8px;white-space:nowrap;font-weight:700">${dIt}</td>
                <td style="padding:8px">${techName}</td>
                <td style="padding:8px">
                  <b>${cliName.toUpperCase()}</b>
                  <div style="font-size:11px;color:#64748b">${c.indirizzo || ''} ${c.citta || ''}</div>
                </td>
                <td style="padding:8px">
                  <span class="bdg bg-td">${(p.tipologia || '-').toUpperCase()}</span>
                  ${nInt ? `<div style="font-size:11px;font-weight:700;margin-top:2px">N. ${nInt}</div>` : ''}
                </td>
                <td style="padding:8px;font-size:11px">${cleanNote(p.descrizione_lavoro) || '-'}</td>
                <td style="padding:8px;text-align:center">
                  <button onclick="toggleSingleReportPagato('${p.id}')" style="${btnStyle};padding:5px 10px;border-radius:6px;font-weight:800;font-size:11px;cursor:pointer">
                    ${pag ? '✅ PAGATO' : '⏳ DA PAGARE'}
                  </button>
                </td>
              </tr>`;
          }).join('')
        : '<tr><td colspan="7" style="padding:14px;text-align:center;color:#94a3b8">Nessun intervento trovato con i filtri selezionati.</td></tr>';
    }
  };

  window.toggleSelectAllReport = function (checked) {
    document.querySelectorAll('.rep-row-chk').forEach(cb => { cb.checked = checked; });
    const topChk = document.getElementById('rep-chk-all');
    if (topChk) topChk.checked = checked;
  };

  window.toggleSingleReportPagato = async function (id) {
    const item = allReportItems.find(x => String(x.id) === String(id));
    if (!item) return;
    await updatePagatoItems([item], !isItemPagato(item));
  };

  window.bulkSetPagato = async function (setPaid) {
    const ids = Array.from(document.querySelectorAll('.rep-row-chk:checked')).map(cb => cb.value);
    if (!ids.length) return alert('Seleziona almeno un intervento tramite la casella a sinistra.');
    const targets = allReportItems.filter(x => ids.includes(String(x.id)));
    await updatePagatoItems(targets, setPaid);
  };

  async function updatePagatoItems(items, setPaid) {
    for (const p of items) {
      let desc = String(p.descrizione_lavoro || '').replace(/\s*\[\[PAGATO\]\]/g, '').trim();
      if (setPaid) desc = (desc + ' [[PAGATO]]').trim();
      await sbFetch(`/rest/v1/planning?id=eq.${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ descrizione_lavoro: desc })
      });
      p.descrizione_lavoro = desc;
    }
    renderCommercialReport();
    if (typeof loadPlanning === 'function') loadPlanning();
  }

  window.exportReportCSV = function () {
    if (!filteredReportItems.length) return alert('Nessun dato da esportare.');
    const rows = [['DATA', 'TECNICO', 'CLIENTE', 'INDIRIZZO', 'CITTA', 'TIPOLOGIA', 'N_INTERVENTO', 'STATO_PAGAMENTO', 'NOTE']];
    filteredReportItems.forEach(p => {
      const c = p.clienti || {};
      const cli = [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ').toUpperCase();
      rows.push([
        p.data_appuntamento || '',
        String(p.tecnico_email || '').includes('alessandro') ? 'ALESSANDRO' : 'MAURO',
        cli,
        (c.indirizzo || '').toUpperCase(),
        (c.citta || '').toUpperCase(),
        (p.tipologia || '').toUpperCase(),
        p.numero_intervento || p.num_intervento || '',
        isItemPagato(p) ? 'PAGATO' : 'DA PAGARE',
        cleanNote(p.descrizione_lavoro).replace(/\n/g, ' ')
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Report_TeknoServizi_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  window.printCommercialReport = function () {
    const da = document.getElementById('rep-da')?.value || '';
    const a = document.getElementById('rep-a')?.value || '';
    const w = window.open('', '_blank', 'width=950,height=720');
    if (!w) return alert('Consenti i popup nel browser per stampare il report.');
    const trs = filteredReportItems.map((p, idx) => {
      const c = p.clienti || {};
      const cli = [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ').toUpperCase();
      const dIt = p.data_appuntamento ? p.data_appuntamento.split('-').reverse().join('/') : '-';
      const tech = String(p.tecnico_email || '').includes('alessandro') ? 'Alessandro' : 'Mauro';
      const pag = isItemPagato(p) ? 'PAGATO' : 'DA PAGARE';
      return `<tr><td>${idx + 1}</td><td>${dIt}</td><td>${tech}</td><td><b>${cli}</b></td><td>${(p.tipologia || '-').toUpperCase()}</td><td>${pag}</td></tr>`;
    }).join('');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Report Tekno Servizi</title>
    <style>body{font-family:Arial,sans-serif;padding:16px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #94a3b8;padding:6px}</style>
    </head><body><h2>TEKNO SERVIZI SRL — REPORT COMMERCIALE (${da} / ${a})</h2>
    <p><b>Totale interventi:</b> ${filteredReportItems.length} | <b>Pagati:</b> ${filteredReportItems.filter(isItemPagato).length} | <b>Da Pagare:</b> ${filteredReportItems.filter(x => !isItemPagato(x)).length}</p>
    <table><thead><tr><th>#</th><th>DATA</th><th>TECNICO</th><th>CLIENTE</th><th>TIPOLOGIA</th><th>STATO</th></tr></thead><tbody>${trs}</tbody></table>
    <script>window.onload=function(){window.print();}<\/script></body></html>`);
    w.document.close();
  };
})();
