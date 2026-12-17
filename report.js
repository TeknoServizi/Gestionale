(function () {
  const OPERATORI = [
    'Alessandra Foti',
    'Alessandra Sineri',
    'Alessandro Restivo',
    'Claudio Natale',
    'Daniela Cobisi',
    'Edoardo Calabrese',
    'Mauro Scrimenti',
    'Vincenzo Natale'
  ];

  const UFFICI = ['Palermo', 'Capaci', 'Bagheria', 'Termini Imerese'];

  const LISTA_TEC = [
    '1° ACC. RIELLO', 'IMPIANTO', 'INSTALLAZIONE', 'INT. ELETTR. EXTRA',
    'INTERV. A PAGAMENTO', 'INTERV. ASS. CASA', 'INTERV. ASSIST. CASA IMPIANTI',
    'INTERV. TECNICO 24/7', 'INTERV. TI PROTEGGE LUCE', 'INTERV. TI PROTEGGE LUCE LIGHT',
    'INTERV. GAR. RIELLO', 'INTERV. GAR. TEKNO', 'MPO', 'MPC', 'MS', 'MPO TEKNO',
    'PAGAMENTO IN BOLLETTA', 'RITORNO', 'SOPRALLUOGO', 'VARIE'
  ];

  const LISTA_AMG = [
    'AMG LEAD', 'AMG NUOVA ATTIV. GAS', 'AMG NUOVA ATTIV. GAS PMI',
    'AMG SUBENTRO GAS', 'AMG SUBENTRO GAS PMI', 'AMG SUBENTRO LUCE',
    'AMG SUBENTRO LUCE PMI', 'AMG SWITCH GAS', 'AMG SWITCH GAS PMI',
    'AMG SWITCH LUCE', 'AMG SWITCH LUCE PMI', 'AMG VOLTURA RES',
    'RIPENSAMENTO', 'INAMMISSIBILE'
  ];

  const LISTA_EDI = [
    'EDISON ACI', 'EDISON BOLL. ELETTR.', 'EDISON CAMBIO MERCATO',
    'EDISON DATI CATASTALI', 'EDISON ELETTR. EXTRA', 'EDISON EMC BASE',
    'EDISON EMC CLIMA', 'EDISON EMC EXTRA', 'EDISON EMC FACILE BUSINESS',
    'EDISON LEAD', 'EDISON MY COMFORT CALDAIA', 'EDISON MY COMFORT CLIMA',
    'EDISON MY SUN', 'EDISON NUOVA ATTIV. GAS', 'EDISON NUOVA ATTIV. GAS PMI',
    'EDISON NUOVA ATTIV. LUCE', 'EDISON NUOVA ATTIV. LUCE PMI',
    'EDISON PLUG & GO', 'EDISON SEPA', 'EDISON SUBENTRO GAS',
    'EDISON SUBENTRO GAS PMI', 'EDISON SUBENTRO LUCE', 'EDISON SUBENTRO LUCE PMI',
    'EDISON SWITCH GAS', 'EDISON SWITCH GAS PMI', 'EDISON SWITCH LUCE',
    'EDISON SWITCH LUCE PMI', 'EDISON TI PROTEGGE GAS', 'EDISON TI PROTEGGE LUCE',
    'EDISON VAR. POTENZA', 'EDISON VAR. TENSIONE', 'EDISON VAR. USO',
    'EDISON VOLTURA RES', 'EDISON WI-FI', 'RIPENSAMENTO', 'INAMMISSIBILE'
  ];

  const RES_SET = new Set([
    'EDISON CAMBIO MERCATO', 'EDISON NUOVA ATTIV. GAS', 'EDISON NUOVA ATTIV. LUCE',
    'EDISON SUBENTRO GAS', 'EDISON SUBENTRO LUCE', 'EDISON SWITCH GAS',
    'EDISON SWITCH LUCE', 'EDISON VOLTURA RES',
    'AMG NUOVA ATTIV. GAS', 'AMG SUBENTRO GAS', 'AMG SUBENTRO LUCE',
    'AMG SWITCH GAS', 'AMG SWITCH LUCE', 'AMG VOLTURA RES'
  ]);

  const PMI_SET = new Set([
    'EDISON NUOVA ATTIV. GAS PMI', 'EDISON NUOVA ATTIV. LUCE PMI',
    'EDISON SUBENTRO GAS PMI', 'EDISON SUBENTRO LUCE PMI',
    'EDISON SWITCH LUCE PMI', 'EDISON SWITCH GAS PMI',
    'AMG NUOVA ATTIV. GAS PMI', 'AMG SUBENTRO LUCE PMI',
    'AMG SUBENTRO GAS PMI', 'AMG SWITCH LUCE PMI', 'AMG SWITCH GAS PMI'
  ]);

  const VAS_SET = new Set([
    'EDISON ACI', 'EDISON EMC BASE', 'EDISON EMC EXTRA', 'EDISON EMC CLIMA',
    'EDISON EMC FACILE BUSINESS', 'EDISON TI PROTEGGE LUCE',
    'EDISON TI PROTEGGE GAS', 'EDISON MY COMFORT CALDAIA',
    'EDISON MY COMFORT CLIMA', 'EDISON MY SUN', 'EDISON PLUG & GO'
  ]);

  const AMM_SET = new Set([
    'EDISON BOLL. ELETTR.', 'EDISON DATI CATASTALI', 'EDISON ELETTR. EXTRA',
    'EDISON LEAD', 'EDISON SEPA', 'EDISON VAR. POTENZA',
    'EDISON VAR. TENSIONE', 'EDISON VAR. USO',
    'AMG LEAD', 'RIPENSAMENTO', 'INAMMISSIBILE'
  ]);

  function getContractSegment(tipoUpper) {
    const t = String(tipoUpper || '').toUpperCase().trim();
    if (!t) return '';
    if (t === 'EDISON WI-FI' || t.includes('WI-FI') || t.includes('WIFI')) return 'WIFI';
    if (PMI_SET.has(t) || t.includes('PMI')) return 'PMI';
    if (VAS_SET.has(t)) return 'VAS';
    if (RES_SET.has(t)) return 'RES';
    if (AMM_SET.has(t)) return 'AMM';
    return '';
  }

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
            <h2 style="margin:0;font-size:18px;color:#1e3a8a">REPORT COMMERCIALE, OBIETTIVI A SCAGLIONI & INVITI A FATTURARE</h2>
            <div style="font-size:12px;color:#64748b">Analisi interventi tecnici, pratiche Edison/AMG d'ufficio, obiettivi annuali a scaglioni RES / PMI / WI-FI e spunte pagamento</div>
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

        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;align-items:end">
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">DA DATA</label>
            <input type="date" id="rep-da" value="${firstDay}" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">A DATA</label>
            <input type="date" id="rep-a" value="${today}" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">UFFICIO / NEGOZIO</label>
            <select id="rep-uff" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
              <option value="tutti">Tutti gli Uffici</option>
              ${UFFICI.map(u => `<option value="${u.toLowerCase()}">${u}</option>`).join('')}
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">OPERATORE / TECNICO</label>
            <select id="rep-tech" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
              <option value="tutti">Tutti gli Operatori</option>
              ${OPERATORI.map(op => `<option value="${op.toLowerCase()}">${op}</option>`).join('')}
            </select>
          </div>

          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">CANALE / PARTNER</label>
            <select id="rep-canale" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
              <option value="tutti">Tutti (Tecnici, Edison, AMG)</option>
              <option value="edison">Solo EDISON (Ufficio)</option>
              <option value="amg">Solo AMG (Ufficio)</option>
              <option value="tecnico">Solo Interventi Tecnici</option>
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">SEGMENTO CONTRATTI</label>
            <select id="rep-seg" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
              <option value="tutti">Tutti (RES, PMI, VAS, WI-FI, AMM)</option>
              <option value="RES">Solo RES (Residenziali)</option>
              <option value="PMI">Solo PMI (Partita IVA)</option>
              <option value="VAS">Solo VAS (Servizi / ACI / Comfort)</option>
              <option value="WIFI">Solo WI-FI (Edison Wi-Fi)</option>
              <option value="AMM">Solo AMMINISTRATIVE / ALTRO</option>
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">TIPOLOGIA INTERVENTO / CONTRATTO</label>
            <select id="rep-tipo" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
              <option value="tutte">Tutte le Tipologie</option>
              <optgroup label="EDISON (UFFICIO)">
                ${LISTA_EDI.map(t => `<option value="${t.toLowerCase()}">${t}</option>`).join('')}
              </optgroup>
              <optgroup label="AMG (UFFICIO)">
                ${LISTA_AMG.map(t => `<option value="${t.toLowerCase()}">${t}</option>`).join('')}
              </optgroup>
              <optgroup label="INTERVENTI TECNICI">
                ${LISTA_TEC.map(t => `<option value="${t.toLowerCase()}">${t}</option>`).join('')}
              </optgroup>
            </select>
          </div>
          <div class="fld" style="margin:0">
            <label style="display:block;margin-bottom:4px">STATO PAGAMENTO</label>
            <select id="rep-pag" onchange="renderCommercialReport()" style="width:100%;height:36px;box-sizing:border-box">
              <option value="tutti">Tutti (Pagati e Non)</option>
              <option value="non_pagati">Da Pagare / Non Pagati</option>
              <option value="pagati">Solo Pagati</option>
            </select>
          </div>
        </div>
      </div>
      <div class="card" style="margin-bottom:14px;border-left:4px solid #0284c7">
        <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:10px">
          <div>
            <b style="font-size:14px;color:#0f172a">OBIETTIVI CONTRATTI A SCAGLIONI — ANNO <span id="rep-obj-year-lbl">${curYear}</span></b>
            <div style="font-size:11px;color:#64748b">Scrivi gli scaglioni separati da virgola (es. <b>750, 1000, 1500</b>): al superamento passa automaticamente allo scaglione successivo e si resetta ogni anno</div>
          </div>
          <div class="fg" style="gap:8px;align-items:center">
            <label style="font-size:11px;font-weight:700;color:#475569">ANNO TARGET:</label>
            <select id="rep-obj-year" onchange="syncYearTargetsInputs();renderCommercialReport()" style="height:32px;padding:0 8px">
              ${[curYear - 1, curYear, curYear + 1, curYear + 2].map(y => `<option value="${y}" ${y === curYear ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px">
            <div class="fb" style="margin-bottom:6px;gap:6px">
              <span style="font-weight:800;font-size:12px;color:#166534">RES — RESIDENZIALI</span>
              <div style="display:flex;align-items:center;gap:4px">
                <span style="font-size:11px;color:#166534">Scaglioni:</span>
                <input type="text" id="rep-tgt-res" placeholder="750, 1000, 1500" onchange="saveYearTargets();renderCommercialReport()" style="width:130px;height:26px;font-weight:700;font-size:11px">
              </div>
            </div>
            <div id="rep-bar-res"></div>
          </div>

          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px">
            <div class="fb" style="margin-bottom:6px;gap:6px">
              <span style="font-weight:800;font-size:12px;color:#1e40af">PMI — PARTITA IVA</span>
              <div style="display:flex;align-items:center;gap:4px">
                <span style="font-size:11px;color:#1e40af">Scaglioni:</span>
                <input type="text" id="rep-tgt-pmi" placeholder="100, 200, 300" onchange="saveYearTargets();renderCommercialReport()" style="width:130px;height:26px;font-weight:700;font-size:11px">
              </div>
            </div>
            <div id="rep-bar-pmi"></div>
          </div>

          <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:8px;padding:10px">
            <div class="fb" style="margin-bottom:6px;gap:6px">
              <span style="font-weight:800;font-size:12px;color:#5b21b6">WI-FI — INTERNET</span>
              <div style="display:flex;align-items:center;gap:4px">
                <span style="font-size:11px;color:#5b21b6">Scaglioni:</span>
                <input type="text" id="rep-tgt-wifi" placeholder="50, 100, 150" onchange="saveYearTargets();renderCommercialReport()" style="width:130px;height:26px;font-weight:700;font-size:11px">
              </div>
            </div>
            <div id="rep-bar-wifi"></div>
          </div>
        </div>
      </div>

      <div id="rep-kpis" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px"></div>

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
            ELENCO PRATICHE & INTERVENTI FILTRATI (<span id="rep-count-lbl">0</span>)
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
                <th style="padding:8px">UFFICIO</th>
                <th style="padding:8px">OPERATORE / TECNICO</th>
                <th style="padding:8px">CLIENTE</th>
                <th style="padding:8px">CANALE / SEGMENTO / TIPOLOGIA</th>
                <th style="padding:8px;text-align:right">IMPORTO</th>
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
    syncYearTargetsInputs();
  }
  window.getYearTargets = function (yr) {
    try {
      const all = JSON.parse(localStorage.getItem('tekno_obj_scaglioni') || '{}');
      return all[String(yr)] || { res: '750, 1000, 1500', pmi: '100, 200, 300', wifi: '50, 100, 150' };
    } catch (e) {
      return { res: '750, 1000, 1500', pmi: '100, 200, 300', wifi: '50, 100, 150' };
    }
  };

  window.syncYearTargetsInputs = function () {
    const yr = document.getElementById('rep-obj-year')?.value || String(new Date().getFullYear());
    const lbl = document.getElementById('rep-obj-year-lbl');
    if (lbl) lbl.textContent = yr;
    const t = getYearTargets(yr);
    if (document.getElementById('rep-tgt-res')) document.getElementById('rep-tgt-res').value = t.res || '750, 1000, 1500';
    if (document.getElementById('rep-tgt-pmi')) document.getElementById('rep-tgt-pmi').value = t.pmi || '100, 200, 300';
    if (document.getElementById('rep-tgt-wifi')) document.getElementById('rep-tgt-wifi').value = t.wifi || '50, 100, 150';
  };

  window.saveYearTargets = function () {
    const yr = document.getElementById('rep-obj-year')?.value || String(new Date().getFullYear());
    let all = {};
    try { all = JSON.parse(localStorage.getItem('tekno_obj_scaglioni') || '{}'); } catch (e) {}
    all[String(yr)] = {
      res: (document.getElementById('rep-tgt-res')?.value || '').trim(),
      pmi: (document.getElementById('rep-tgt-pmi')?.value || '').trim(),
      wifi: (document.getElementById('rep-tgt-wifi')?.value || '').trim()
    };
    localStorage.setItem('tekno_obj_scaglioni', JSON.stringify(all));
  };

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

  function detectCanale(tipoStr, srcTable) {
    const t = String(tipoStr || '').toUpperCase().trim();
    if (t.startsWith('EDISON')) return 'edison';
    if (t.startsWith('AMG')) return 'amg';
    if (LISTA_TEC.includes(t)) return 'tecnico';
    return srcTable === 'interventi' ? 'edison' : 'tecnico';
  }

  async function loadReportData() {
    const bodyEl = document.getElementById('rep-table-body');
    if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="9" style="padding:16px;text-align:center">Caricamento pratiche Edison, AMG e interventi tecnici...</td></tr>';

    const [resInt, resPlan] = await Promise.all([
      sbFetch('/rest/v1/interventi?select=*,clienti(*)&order=data_intervento.desc,created_at.desc'),
      sbFetch('/rest/v1/planning?select=*,clienti(*)&order=data_appuntamento.desc,ora_appuntamento.desc')
    ]);

    const unified = [];
    const extraTipi = new Set();

    if (Array.isArray(resInt)) {
      resInt.forEach(r => {
        const c = r.clienti || {};
        const tipo = String(r.tipologia || r.tipo || 'Altro').trim();
        const tipoUp = tipo.toUpperCase();
        if (tipo && !LISTA_EDI.includes(tipoUp) && !LISTA_AMG.includes(tipoUp) && !LISTA_TEC.includes(tipoUp)) {
          extraTipi.add(tipoUp);
        }
        const dVal = String(r.data_intervento || r.data || '').slice(0, 10);
        unified.push({
          uid: `int_${r.id}`,
          rawId: r.id,
          source: 'interventi',
          data: dVal,
          operatore: String(r.tecnico || r.operatore || '').trim(),
          ufficio: String(r.negozio || c.negozio || c.citta || '').trim(),
          cliente: [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ') || 'Cliente',
          indirizzo: [c.indirizzo, c.citta].filter(Boolean).join(' '),
          tipo: tipo,
          canale: detectCanale(tipo, 'interventi'),
          segmento: getContractSegment(tipo),
          numInt: r.numero_intervento || r.num_intervento || '',
          importo: parseFloat(r.importo || 0) || 0,
          note: String(r.note || r.descrizione || '').trim(),
          pagato: r.pagato === true || String(r.note || '').includes('[[PAGATO]]')
        });
      });
    }

    if (Array.isArray(resPlan)) {
      resPlan.filter(p => !p.sezione || p.sezione === 'appuntamento' || p.sezione === 'da_fare_box').forEach(p => {
        const c = p.clienti || {};
        const tipo = String(p.tipologia || 'Intervento Tecnico').trim();
        const tipoUp = tipo.toUpperCase();
        if (tipo && !LISTA_EDI.includes(tipoUp) && !LISTA_AMG.includes(tipoUp) && !LISTA_TEC.includes(tipoUp)) {
          extraTipi.add(tipoUp);
        }
        const opName = String(p.tecnico_email || '').includes('alessandro') ? 'Alessandro Restivo' : (String(p.tecnico_email || '').includes('mauro') ? 'Mauro Scrimenti' : String(p.tecnico_email || ''));
        unified.push({
          uid: `plan_${p.id}`,
          rawId: p.id,
          source: 'planning',
          data: String(p.data_appuntamento || '').slice(0, 10),
          operatore: opName,
          ufficio: String(c.negozio || c.citta || '').trim(),
          cliente: [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ') || 'Cliente',
          indirizzo: [c.indirizzo, c.citta].filter(Boolean).join(' '),
          tipo: tipo,
          canale: detectCanale(tipo, 'planning'),
          segmento: getContractSegment(tipo),
          numInt: p.numero_intervento || p.num_intervento || '',
          importo: parseFloat(p.importo || 0) || 0,
          note: String(p.descrizione_lavoro || '').trim(),
          pagato: String(p.descrizione_lavoro || '').includes('[[PAGATO]]') || p.pagato === true
        });
      });
    }

    allReportItems = unified.sort((a, b) => (b.data || '').localeCompare(a.data || ''));

    if (extraTipi.size) {
      const tipoSel = document.getElementById('rep-tipo');
      if (tipoSel && !document.getElementById('rep-opt-extra')) {
        const og = document.createElement('optgroup');
        og.id = 'rep-opt-extra';
        og.label = 'ALTRE VOCI';
        og.innerHTML = Array.from(extraTipi).sort().map(t => `<option value="${t.toLowerCase()}">${t}</option>`).join('');
        tipoSel.appendChild(og);
      }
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
    if (da) {
      const yrSel = document.getElementById('rep-obj-year');
      if (yrSel && Array.from(yrSel.options).some(o => o.value === da.slice(0, 4))) {
        yrSel.value = da.slice(0, 4);
        syncYearTargetsInputs();
      }
    }
    renderCommercialReport();
  };

  function cleanNote(desc) {
    return String(desc || '').replace(/\[\[(CONFERMATO|DA_CONFERMARE|PAGATO)\]\]/g, '').trim();
  }

  function renderSegmentBar(elId, count, tiersStr, barColor) {
    const el = document.getElementById(elId);
    if (!el) return;
    const tiers = String(tiersStr || '')
      .split(/[,;\/\-\s]+/)
      .map(n => parseInt(n, 10))
      .filter(n => !isNaN(n) && n > 0)
      .sort((a, b) => a - b);

    if (!tiers.length) {
      el.innerHTML = `<div style="font-size:13px;font-weight:800">${count} contratti</div>`;
      return;
    }

    const passedTiers = tiers.filter(t => count >= t);
    const activeTier = tiers.find(t => count < t) || tiers[tiers.length - 1];
    const stepNum = Math.min(tiers.length, passedTiers.length + 1);
    const perc = Math.min(100, Math.round((count / activeTier) * 100));
    const allCompleted = count >= tiers[tiers.length - 1];
    const badgeScaglione = passedTiers.length
      ? `<div style="font-size:10px;font-weight:800;color:#15803d;margin-bottom:3px">🏆 Scaglione ${passedTiers.length} (${passedTiers[passedTiers.length - 1]}) SUPERATO!</div>`
      : `<div style="font-size:10px;font-weight:700;color:#64748b;margin-bottom:3px">Obiettivo Scaglione 1 di ${tiers.length}</div>`;
    const statusTxt = allCompleted
      ? `+${count - activeTier} oltre max`
      : `${activeTier - count} mancanti (Scagl. ${stepNum})`;

    el.innerHTML = `
      ${badgeScaglione}
      <div class="fb" style="font-size:13px;font-weight:800;margin-bottom:4px">
        <span>${count} / ${activeTier} (${perc}%)</span>
        <span style="font-size:11px;font-weight:700;color:${allCompleted ? '#16a34a' : '#475569'}">${statusTxt}</span>
      </div>
      <div style="width:100%;height:8px;background:rgba(0,0,0,0.08);border-radius:4px;overflow:hidden">
        <div style="width:${perc}%;height:100%;background:${barColor}"></div>
      </div>
    `;
  }
  window.renderCommercialReport = function () {
    const da = document.getElementById('rep-da')?.value || '';
    const a = document.getElementById('rep-a')?.value || '';
    const uff = (document.getElementById('rep-uff')?.value || 'tutti').toLowerCase();
    const tech = (document.getElementById('rep-tech')?.value || 'tutti').toLowerCase();
    const canale = (document.getElementById('rep-canale')?.value || 'tutti').toLowerCase();
    const seg = document.getElementById('rep-seg')?.value || 'tutti';
    const tipo = (document.getElementById('rep-tipo')?.value || 'tutte').toLowerCase();
    const pagFilter = document.getElementById('rep-pag')?.value || 'tutti';

    filteredReportItems = allReportItems.filter(p => {
      if (da && p.data && p.data < da) return false;
      if (a && p.data && p.data > a) return false;
      if (uff !== 'tutti' && !p.ufficio.toLowerCase().includes(uff)) return false;
      if (tech !== 'tutti' && !p.operatore.toLowerCase().includes(tech)) return false;
      if (canale !== 'tutti' && p.canale !== canale) return false;
      if (seg !== 'tutti' && p.segmento !== seg) return false;
      if (tipo !== 'tutte' && p.tipo.toLowerCase() !== tipo) return false;
      if (pagFilter === 'pagati' && !p.pagato) return false;
      if (pagFilter === 'non_pagati' && p.pagato) return false;
      return true;
    });

    const objYear = document.getElementById('rep-obj-year')?.value || String(new Date().getFullYear());
    const tgts = getYearTargets(objYear);
    const itemsObjYear = allReportItems.filter(p => {
      if (!p.data.startsWith(String(objYear))) return false;
      if (uff !== 'tutti' && !p.ufficio.toLowerCase().includes(uff)) return false;
      if (tech !== 'tutti' && !p.operatore.toLowerCase().includes(tech)) return false;
      if (canale !== 'tutti' && p.canale !== canale) return false;
      return true;
    });
    renderSegmentBar('rep-bar-res', itemsObjYear.filter(x => x.segmento === 'RES').length, tgts.res, '#16a34a');
    renderSegmentBar('rep-bar-pmi', itemsObjYear.filter(x => x.segmento === 'PMI').length, tgts.pmi, '#1e40af');
    renderSegmentBar('rep-bar-wifi', itemsObjYear.filter(x => x.segmento === 'WIFI').length, tgts.wifi, '#7c3aed');

    const totPeriod = filteredReportItems.length;
    const totPagati = filteredReportItems.filter(x => x.pagato).length;
    const totNonPagati = totPeriod - totPagati;
    const totEuroNonPag = filteredReportItems.filter(x => !x.pagato).reduce((s, x) => s + x.importo, 0);

    const selYear = da ? parseInt(da.slice(0, 4), 10) : new Date().getFullYear();
    const prevYear = selYear - 1;
    const daPrev = da ? `${prevYear}${da.slice(4)}` : '';
    const aPrev = a ? `${prevYear}${a.slice(4)}` : '';

    const prevCount = allReportItems.filter(p => {
      if (daPrev && p.data < daPrev) return false;
      if (aPrev && p.data > aPrev) return false;
      if (uff !== 'tutti' && !p.ufficio.toLowerCase().includes(uff)) return false;
      if (tech !== 'tutti' && !p.operatore.toLowerCase().includes(tech)) return false;
      if (canale !== 'tutti' && p.canale !== canale) return false;
      if (seg !== 'tutti' && p.segmento !== seg) return false;
      if (tipo !== 'tutte' && p.tipo.toLowerCase() !== tipo) return false;
      return true;
    }).length;

    const diffPerc = prevCount > 0 ? Math.round(((totPeriod - prevCount) / prevCount) * 100) : (totPeriod > 0 ? 100 : 0);
    const diffColor = diffPerc >= 0 ? '#16a34a' : '#dc2626';
    const diffSign = diffPerc >= 0 ? '+' : '';

    const kpiEl = document.getElementById('rep-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="card" style="margin:0;border-left:4px solid #1e3a8a">
          <div style="font-size:11px;font-weight:700;color:#64748b">PRATICHE / INTERVENTI PERIODO</div>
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
          <div style="font-size:11px;color:#475569">Importo: <b>${totEuroNonPag.toFixed(2)} €</b></div>
        </div>
      `;
    }

    document.getElementById('rep-chart-title').textContent = `CONFRONTO MENSILE ${selYear} VS ${prevYear}`;
    const mesi = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
    const curMonths = new Array(12).fill(0);
    const prevMonths = new Array(12).fill(0);

    allReportItems.forEach(p => {
      if (uff !== 'tutti' && !p.ufficio.toLowerCase().includes(uff)) return;
      if (tech !== 'tutti' && !p.operatore.toLowerCase().includes(tech)) return;
      if (canale !== 'tutti' && p.canale !== canale) return;
      if (seg !== 'tutti' && p.segmento !== seg) return;
      if (tipo !== 'tutte' && p.tipo.toLowerCase() !== tipo) return;
      const mIdx = parseInt(p.data.slice(5, 7), 10) - 1;
      if (mIdx < 0 || mIdx > 11) return;
      if (p.data.startsWith(String(selYear))) curMonths[mIdx]++;
      else if (p.data.startsWith(String(prevYear))) prevMonths[mIdx]++;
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
      const k = (p.tipo || 'ALTRO').toUpperCase();
      if (!mapTipi[k]) mapTipi[k] = { tot: 0, pag: 0, nonPag: 0 };
      mapTipi[k].tot++;
      if (p.pagato) mapTipi[k].pag++;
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
            const dIt = p.data ? p.data.split('-').reverse().join('/') : '-';
            const btnStyle = p.pagato
              ? 'background:#dcfce7;color:#166534;border:1px solid #86efac'
              : 'background:#ffedd5;color:#9a3412;border:1px solid #fdba74';
            const canBadge = p.canale === 'edison'
              ? '<span class="bdg" style="background:#dcfce7;color:#166534">EDISON</span>'
              : (p.canale === 'amg'
                ? '<span class="bdg" style="background:#fef3c7;color:#92400e">AMG</span>'
                : '<span class="bdg bg-g">TECNICO</span>');
            const segLabel = p.segmento === 'WIFI' ? 'WI-FI' : (p.segmento === 'AMM' ? 'AMM / ALTRO' : p.segmento);
            const segBadge = segLabel
              ? `<span class="bdg" style="background:#e0f2fe;color:#0369a1">${segLabel}</span>`
              : '';
            return `
              <tr style="border-bottom:1px solid #e2e8f0">
                <td style="padding:8px"><input type="checkbox" class="rep-row-chk" value="${p.uid}"></td>
                <td style="padding:8px;white-space:nowrap;font-weight:700">${dIt}</td>
                <td style="padding:8px;font-size:11px;font-weight:700;color:#475569">${(p.ufficio || '-').toUpperCase()}</td>
                <td style="padding:8px;font-weight:600">${p.operatore || '-'}</td>
                <td style="padding:8px">
                  <b>${p.cliente.toUpperCase()}</b>
                  <div style="font-size:11px;color:#64748b">${p.indirizzo}</div>
                </td>
                <td style="padding:8px">
                  ${canBadge} ${segBadge} <span class="bdg bg-td">${p.tipo.toUpperCase()}</span>
                  ${p.numInt ? `<div style="font-size:11px;font-weight:700;margin-top:2px">N. ${p.numInt}</div>` : ''}
                </td>
                <td style="padding:8px;text-align:right;font-weight:700;white-space:nowrap">${p.importo ? p.importo.toFixed(2) + ' €' : '-'}</td>
                <td style="padding:8px;font-size:11px">${cleanNote(p.note) || '-'}</td>
                <td style="padding:8px;text-align:center">
                  <button onclick="toggleSingleReportPagato('${p.uid}')" style="${btnStyle};padding:5px 10px;border-radius:6px;font-weight:800;font-size:11px;cursor:pointer">
                    ${p.pagato ? '✅ PAGATO' : '⏳ DA PAGARE'}
                  </button>
                </td>
              </tr>`;
          }).join('')
        : '<tr><td colspan="9" style="padding:14px;text-align:center;color:#94a3b8">Nessuna pratica o intervento trovato con i filtri selezionati.</td></tr>';
    }
  };
  window.toggleSelectAllReport = function (checked) {
    document.querySelectorAll('.rep-row-chk').forEach(cb => { cb.checked = checked; });
    const topChk = document.getElementById('rep-chk-all');
    if (topChk) topChk.checked = checked;
  };

  window.toggleSingleReportPagato = async function (uid) {
    const item = allReportItems.find(x => x.uid === uid);
    if (!item) return;
    await updatePagatoItems([item], !item.pagato);
  };

  window.bulkSetPagato = async function (setPaid) {
    const uids = Array.from(document.querySelectorAll('.rep-row-chk:checked')).map(cb => cb.value);
    if (!uids.length) return alert('Seleziona almeno una riga tramite la casella a sinistra.');
    const targets = allReportItems.filter(x => uids.includes(x.uid));
    await updatePagatoItems(targets, setPaid);
  };

  async function updatePagatoItems(items, setPaid) {
    for (const p of items) {
      if (p.source === 'interventi') {
        await sbFetch(`/rest/v1/interventi?id=eq.${p.rawId}`, {
          method: 'PATCH',
          body: JSON.stringify({ pagato: setPaid })
        });
      } else {
        let desc = String(p.note || '').replace(/\s*\[\[PAGATO\]\]/g, '').trim();
        if (setPaid) desc = (desc + ' [[PAGATO]]').trim();
        await sbFetch(`/rest/v1/planning?id=eq.${p.rawId}`, {
          method: 'PATCH',
          body: JSON.stringify({ descrizione_lavoro: desc })
        });
        p.note = desc;
      }
      p.pagato = setPaid;
    }
    renderCommercialReport();
    if (typeof loadPlanning === 'function') loadPlanning();
  }

  window.exportReportCSV = function () {
    if (!filteredReportItems.length) return alert('Nessun dato da esportare.');
    const rows = [['DATA', 'UFFICIO', 'OPERATORE', 'CLIENTE', 'CANALE', 'SEGMENTO', 'TIPOLOGIA', 'N_INTERVENTO', 'IMPORTO', 'STATO_PAGAMENTO', 'NOTE']];
    filteredReportItems.forEach(p => {
      rows.push([
        p.data,
        p.ufficio.toUpperCase(),
        p.operatore,
        p.cliente.toUpperCase(),
        p.canale.toUpperCase(),
        p.segmento || '-',
        p.tipo.toUpperCase(),
        p.numInt,
        p.importo.toFixed(2),
        p.pagato ? 'PAGATO' : 'DA PAGARE',
        cleanNote(p.note).replace(/\n/g, ' ')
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
    const w = window.open('', '_blank', 'width=980,height=720');
    if (!w) return alert('Consenti i popup nel browser per stampare il report.');
    const trs = filteredReportItems.map((p, idx) => {
      const dIt = p.data ? p.data.split('-').reverse().join('/') : '-';
      const pag = p.pagato ? 'PAGATO' : 'DA PAGARE';
      return `<tr><td>${idx + 1}</td><td>${dIt}</td><td>${p.ufficio.toUpperCase()}</td><td>${p.operatore}</td><td><b>${p.cliente.toUpperCase()}</b></td><td>${p.segmento || '-'}</td><td>${p.tipo.toUpperCase()}</td><td style="text-align:right">${p.importo ? p.importo.toFixed(2) + ' €' : '-'}</td><td>${pag}</td></tr>`;
    }).join('');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Report Tekno Servizi</title>
    <style>body{font-family:Arial,sans-serif;padding:16px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #94a3b8;padding:6px}</style>
    </head><body><h2>TEKNO SERVIZI SRL — REPORT COMMERCIALE (${da} / ${a})</h2>
    <p><b>Totale pratiche/interventi:</b> ${filteredReportItems.length} | <b>Pagati:</b> ${filteredReportItems.filter(x => x.pagato).length} | <b>Da Pagare:</b> ${filteredReportItems.filter(x => !x.pagato).length}</p>
    <table><thead><tr><th>#</th><th>DATA</th><th>UFFICIO</th><th>OPERATORE</th><th>CLIENTE</th><th>SEG.</th><th>TIPOLOGIA</th><th>IMPORTO</th><th>STATO</th></tr></thead><tbody>${trs}</tbody></table>
    <script>window.onload=function(){window.print();}<\/script></body></html>`);
    w.document.close();
  };
})();
