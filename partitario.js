(function () {
  let allPartite = [];
  let filtroTipo = 'tutti';
  let filtroStato = 'aperte';

  function fmtEuro(n) {
    return (Number(n) || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  }
  function fmtDate(d) {
    if (!d) return '-';
    const p = String(d).slice(0, 10).split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
  }

  function injectNavAndSection() {
    const navItems = Array.from(document.querySelectorAll('button, a')).filter(el =>
      (el.textContent || '').trim().toUpperCase().includes('PARTITA DOPPIA')
    );
    const refNav = navItems[0];
    if (refNav && !document.getElementById('nav-partitario-btn')) {
      const clone = refNav.cloneNode(true);
      clone.id = 'nav-partitario-btn';
      clone.textContent = 'PARTITARIO';
      clone.classList.remove('active');
      clone.onclick = function (e) {
        e.preventDefault();
        openPartitarioSection();
      };
      refNav.parentNode.insertBefore(clone, refNav.nextSibling);
    }

    if (!document.getElementById('sec-partitario')) {
      const mainContainer = document.querySelector('main') || document.body;
      const sec = document.createElement('div');
      sec.id = 'sec-partitario';
      sec.style.display = 'none';
      sec.style.padding = '16px';
      sec.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px">
          <h2 style="margin:0;color:#1e3a8a">PARTITARIO / SCADENZIARIO</h2>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn bp" onclick="window.openPartitaModal(null, 'cliente')">+ DA INCASSARE (CLIENTE)</button>
            <button type="button" class="btn" style="background:#b91c1c;color:#fff" onclick="window.openPartitaModal(null, 'fornitore')">+ DA PAGARE (FORNITORE)</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:14px">
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:12px">
            <div style="font-size:11px;font-weight:700;color:#166534">TOTALE DA INCASSARE</div>
            <div id="part-kpi-inc" style="font-size:20px;font-weight:800;color:#15803d">0,00 €</div>
          </div>
          <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px">
            <div style="font-size:11px;font-weight:700;color:#991b1b">TOTALE DA PAGARE</div>
            <div id="part-kpi-pag" style="font-size:20px;font-weight:800;color:#b91c1c">0,00 €</div>
          </div>
          <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px">
            <div style="font-size:11px;font-weight:700;color:#92400e">DI CUI SCADUTO</div>
            <div id="part-kpi-scad" style="font-size:20px;font-weight:800;color:#d97706">0,00 €</div>
          </div>
        </div>
        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin-bottom:12px">
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
            <button type="button" class="btn bo part-tab-tipo" data-v="tutti" onclick="window.setPartFiltroTipo('tutti')">TUTTI</button>
            <button type="button" class="btn bo part-tab-tipo" data-v="cliente" onclick="window.setPartFiltroTipo('cliente')">CLIENTI (DA INCASSARE)</button>
            <button type="button" class="btn bo part-tab-tipo" data-v="fornitore" onclick="window.setPartFiltroTipo('fornitore')">FORNITORI (DA PAGARE)</button>
            <span style="border-left:1px solid #cbd5e1;margin:0 4px"></span>
            <button type="button" class="btn bo part-tab-stato" data-v="aperte" onclick="window.setPartFiltroStato('aperte')">PARTITE APERTE</button>
            <button type="button" class="btn bo part-tab-stato" data-v="scadute" onclick="window.setPartFiltroStato('scadute')">SCADUTE</button>
            <button type="button" class="btn bo part-tab-stato" data-v="chiuse" onclick="window.setPartFiltroStato('chiuse')">CHIUSE / PAGATE</button>
            <button type="button" class="btn bo part-tab-stato" data-v="tutte" onclick="window.setPartFiltroStato('tutte')">TUTTE</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">
            <input type="text" id="pf-q" placeholder="CLIENTE / FORNITORE..." oninput="window.renderPartitario()">
            <input type="text" id="pf-num" placeholder="NUM. DOCUMENTO..." oninput="window.renderPartitario()">
            <select id="pf-date-type" onchange="window.renderPartitario()">
              <option value="data_scadenza">FILTRA PER SCADENZA</option>
              <option value="data_documento">FILTRA PER DATA DOC.</option>
              <option value="data_pagamento">FILTRA PER DATA PAG.</option>
            </select>
            <input type="date" id="pf-da" onchange="window.renderPartitario()">
            <input type="date" id="pf-a" onchange="window.renderPartitario()">
            <select id="pf-sort" onchange="window.renderPartitario()">
              <option value="scadenza_asc">ORDINA: SCADENZA</option>
              <option value="doc_desc">ORDINA: DATA DOC. RECENTE</option>
              <option value="nome_asc">ORDINA: RAGIONE SOCIALE</option>
              <option value="imp_desc">ORDINA: IMPORTO DECR.</option>
            </select>
          </div>
        </div>
        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
              <tr style="background:#f1f5f9;text-align:left;border-bottom:1px solid #cbd5e1">
                <th style="padding:8px">TIPO</th>
                <th style="padding:8px">CLIENTE / FORNITORE</th>
                <th style="padding:8px">DOCUMENTO</th>
                <th style="padding:8px">DATA DOC.</th>
                <th style="padding:8px">SCADENZA</th>
                <th style="padding:8px">TOTALE</th>
                <th style="padding:8px">RESIDUO</th>
                <th style="padding:8px">PAGAMENTO / NOTE</th>
                <th style="padding:8px;text-align:right">AZIONI</th>
              </tr>
            </thead>
            <tbody id="partitario-tbody"></tbody>
          </table>
        </div>
      `;
      mainContainer.appendChild(sec);
    }
  }
  window.openPartitarioSection = function () {
    document.querySelectorAll('main > section, [id^="sec-"]').forEach(el => {
      el.classList.add('hidden');
      el.style.display = 'none';
    });
    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const navBtn = document.getElementById('nav-partitario-btn');
    if (navBtn) navBtn.classList.add('active');
    const sec = document.getElementById('sec-partitario');
    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }
    loadPartitario();
  };

  setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._partSwitchHooked) {
      window._partSwitchHooked = true;
      const origSwitchTab = window.switchTab;
      window.switchTab = function (tabName) {
        const sec = document.getElementById('sec-partitario');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const navBtn = document.getElementById('nav-partitario-btn');
        if (navBtn) navBtn.classList.remove('active');
        document.querySelectorAll('main > section').forEach(s => { s.style.display = ''; });
        return origSwitchTab.apply(this, arguments);
      };
    }
  }, 300);
  async function loadPartitario() {
    try {
      const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;
      const r = await fetch(`${SUPABASE_URL}/rest/v1/partitario?select=*&order=data_scadenza.asc`, {
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok }
      });
      allPartite = await r.json();
      if (!Array.isArray(allPartite)) allPartite = [];
      window.renderPartitario();
    } catch (e) {
      console.error(e);
    }
  }

  window.setPartFiltroTipo = function (v) { filtroTipo = v; window.renderPartitario(); };
  window.setPartFiltroStato = function (v) { filtroStato = v; window.renderPartitario(); };

  window.renderPartitario = function () {
    document.querySelectorAll('.part-tab-tipo').forEach(b => {
      b.style.background = b.dataset.v === filtroTipo ? '#1e3a8a' : '';
      b.style.color = b.dataset.v === filtroTipo ? '#fff' : '';
    });
    document.querySelectorAll('.part-tab-stato').forEach(b => {
      b.style.background = b.dataset.v === filtroStato ? '#1e3a8a' : '';
      b.style.color = b.dataset.v === filtroStato ? '#fff' : '';
    });

    const today = new Date().toISOString().slice(0, 10);
    let totInc = 0, totPag = 0, totScad = 0;

    allPartite.forEach(p => {
      const res = Math.max(0, (Number(p.importo_totale) || 0) - (Number(p.importo_pagato) || 0));
      if (p.stato !== 'chiusa' && res > 0.009) {
        if (p.tipo_anagrafica === 'fornitore') totPag += res;
        else totInc += res;
        if (p.data_scadenza && p.data_scadenza < today) totScad += res;
      }
    });

    const kInc = document.getElementById('part-kpi-inc');
    const kPag = document.getElementById('part-kpi-pag');
    const kScad = document.getElementById('part-kpi-scad');
    if (kInc) kInc.textContent = fmtEuro(totInc);
    if (kPag) kPag.textContent = fmtEuro(totPag);
    if (kScad) kScad.textContent = fmtEuro(totScad);

    const q = (document.getElementById('pf-q')?.value || '').trim().toUpperCase();
    const numQ = (document.getElementById('pf-num')?.value || '').trim().toUpperCase();
    const dField = document.getElementById('pf-date-type')?.value || 'data_scadenza';
    const da = document.getElementById('pf-da')?.value || '';
    const a = document.getElementById('pf-a')?.value || '';
    const sortBy = document.getElementById('pf-sort')?.value || 'scadenza_asc';

    let list = allPartite.filter(p => {
      const res = Math.max(0, (Number(p.importo_totale) || 0) - (Number(p.importo_pagato) || 0));
      const isClosed = p.stato === 'chiusa' || res <= 0.009;
      const isScad = !isClosed && p.data_scadenza && p.data_scadenza < today;

      if (filtroTipo !== 'tutti' && p.tipo_anagrafica !== filtroTipo) return false;
      if (filtroStato === 'aperte' && isClosed) return false;
      if (filtroStato === 'chiuse' && !isClosed) return false;
      if (filtroStato === 'scadute' && !isScad) return false;

      if (q && !(p.ragione_sociale || '').toUpperCase().includes(q) && !(p.note || '').toUpperCase().includes(q)) return false;
      if (numQ && !(p.numero_documento || '').toUpperCase().includes(numQ)) return false;
      if (da && (!p[dField] || p[dField] < da)) return false;
      if (a && (!p[dField] || p[dField] > a)) return false;
      return true;
    });

    list.sort((x, y) => {
      if (sortBy === 'doc_desc') return String(y.data_documento || '').localeCompare(String(x.data_documento || ''));
      if (sortBy === 'nome_asc') return String(x.ragione_sociale || '').localeCompare(String(y.ragione_sociale || ''));
      if (sortBy === 'imp_desc') return (Number(y.importo_totale) || 0) - (Number(x.importo_totale) || 0);
      return String(x.data_scadenza || '9999').localeCompare(String(y.data_scadenza || '9999'));
    });

    const tb = document.getElementById('partitario-tbody');
    if (!tb) return;
    if (!list.length) {
      tb.innerHTML = '<tr><td colspan="9" style="padding:16px;text-align:center;color:#64748b">Nessuna partita trovata con i filtri selezionati.</td></tr>';
      return;
    }

    tb.innerHTML = list.map(p => {
      const tot = Number(p.importo_totale) || 0;
      const pag = Number(p.importo_pagato) || 0;
      const res = Math.max(0, tot - pag);
      const isClosed = p.stato === 'chiusa' || res <= 0.009;
      const isScad = !isClosed && p.data_scadenza && p.data_scadenza < today;
      const badge = p.tipo_anagrafica === 'fornitore'
        ? '<span style="background:#fee2e2;color:#b91c1c;padding:2px 6px;border-radius:4px;font-weight:700;font-size:10px">FORNITORE</span>'
        : '<span style="background:#dcfce7;color:#15803d;padding:2px 6px;border-radius:4px;font-weight:700;font-size:10px">CLIENTE</span>';

      return `
        <tr style="border-bottom:1px solid #e2e8f0;background:${isScad ? '#fff1f2' : '#fff'}">
          <td style="padding:8px">${badge}</td>
          <td style="padding:8px;font-weight:700">${p.ragione_sociale || '-'}</td>
          <td style="padding:8px">${p.tipo_documento || ''} <b>${p.numero_documento || '-'}</b></td>
          <td style="padding:8px">${fmtDate(p.data_documento)}</td>
          <td style="padding:8px;font-weight:700;color:${isScad ? '#dc2626' : '#0f172a'}">${fmtDate(p.data_scadenza)}</td>
          <td style="padding:8px">${fmtEuro(tot)}</td>
          <td style="padding:8px;font-weight:800;color:${isClosed ? '#16a34a' : '#b91c1c'}">${isClosed ? 'PAGATO' : fmtEuro(res)}</td>
          <td style="padding:8px;font-size:11px;color:#475569">${p.cassa_metodo || ''} ${p.note ? '• ' + p.note : ''}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap">
            ${!isClosed ? `<button type="button" class="btn" style="background:#16a34a;color:#fff;padding:4px 8px;font-size:11px" onclick="window.saldaPartita(${p.id})">SEGNA PAGATO</button>
            <button type="button" class="btn bo" style="padding:4px 8px;font-size:11px" onclick="window.accontoPartita(${p.id})">ACCONTO</button>` : ''}
            <button type="button" class="btn bo" style="padding:4px 8px;font-size:11px" onclick="window.openPartitaModal(${p.id})">MODIFICA</button>
            <button type="button" class="btn bo" style="padding:4px 8px;font-size:11px;color:#dc2626" onclick="window.eliminaPartita(${p.id})">X</button>
          </td>
        </tr>`;
    }).join('');
  };
  window.openPartitaModal = function (id, defaultTipo, prefill) {
    const p = id ? allPartite.find(x => String(x.id) === String(id)) : (prefill || {});
    const tipo = p.tipo_anagrafica || defaultTipo || 'cliente';
    let m = document.getElementById('partita-modal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'partita-modal';
      m.className = 'mbg';
      m.style.zIndex = '99999';
      document.body.appendChild(m);
    }
    const today = new Date().toISOString().slice(0, 10);
    m.innerHTML = `
      <div class="mb" style="max-width:520px">
        <h3 style="margin-bottom:10px">${id ? 'MODIFICA PARTITA' : 'NUOVA PARTITA IN SCADENZIARIO'}</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
          <div>
            <label style="font-size:11px;font-weight:700">TIPO</label>
            <select id="pm-tipo" style="width:100%">
              <option value="cliente" ${tipo === 'cliente' ? 'selected' : ''}>CLIENTE (DA INCASSARE)</option>
              <option value="fornitore" ${tipo === 'fornitore' ? 'selected' : ''}>FORNITORE (DA PAGARE)</option>
            </select>
          </div>
          <div>
            <label style="font-size:11px;font-weight:700">TIPO DOCUMENTO</label>
            <input type="text" id="pm-tdoc" value="${p.tipo_documento || 'FATTURA'}" style="width:100%">
          </div>
        </div>
        <div style="margin-bottom:8px;position:relative">
          <label style="font-size:11px;font-weight:700">CLIENTE / FORNITORE * (CERCA PER NOME, INDIRIZZO, TELEFONO O CODICE)</label>
          <input type="text" id="pm-nome" value="${p.ragione_sociale || ''}" placeholder="INIZIA A SCRIVERE NOME, INDIRIZZO, TEL O CODICE..." autocomplete="off" oninput="window.filterPartAnag(this.value)" onfocus="window.filterPartAnag(this.value)" style="width:100%">
          <div id="pm-anag-drop" class="hidden" style="position:absolute;left:0;right:0;top:100%;z-index:999999;background:#fff;border:1px solid #94a3b8;border-radius:6px;box-shadow:0 8px 20px rgba(0,0,0,0.15);max-height:220px;overflow-y:auto"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
          <div>
            <label style="font-size:11px;font-weight:700">NUM. DOC.</label>
            <input type="text" id="pm-num" value="${p.numero_documento || ''}" style="width:100%">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700">DATA DOC.</label>
            <input type="date" id="pm-ddoc" value="${p.data_documento || today}" style="width:100%">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700">SCADENZA *</label>
            <input type="date" id="pm-dscad" value="${p.data_scadenza || today}" style="width:100%">
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
          <div>
            <label style="font-size:11px;font-weight:700">IMPORTO TOTALE € *</label>
            <input type="number" step="0.01" id="pm-tot" value="${p.importo_totale || ''}" style="width:100%">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700">GIÀ PAGATO €</label>
            <input type="number" step="0.01" id="pm-pag" value="${p.importo_pagato || 0}" style="width:100%">
          </div>
          <div>
            <label style="font-size:11px;font-weight:700">CASSA / METODO</label>
            <select id="pm-cassa" style="width:100%">
              ${['BONIFICO', 'CONTANTI', 'POS / CARTA', 'ASSEGNO', 'RI.BA.', 'RID / SDD', 'BOLLETTINO', 'ALTRO'].map(m => {
                const cur = (p.cassa_metodo || 'BONIFICO').toUpperCase();
                const norm = cur.includes('MP01') ? 'CONTANTI' : cur.includes('MP08') ? 'POS / CARTA' : cur.includes('MP02') ? 'ASSEGNO' : cur.includes('MP12') ? 'RI.BA.' : (cur.includes('MP05') || !cur ? 'BONIFICO' : cur);
                return `<option value="${m}" ${norm === m ? 'selected' : ''}>${m}</option>`;
              }).join('')}
            </select>
          </div>
        </div>
              ${!id ? `
      <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin-bottom:10px">
        <div style="font-size:11px;font-weight:800;color:#1e3a8a;margin-bottom:6px">CALCOLO RATE & SCADENZE RI.BA. (OPZIONALE)</div>
        <div style="display:grid;grid-template-columns:1.4fr 0.7fr 1fr auto;gap:6px;align-items:end">
          <div>
            <label style="font-size:10px;font-weight:700">MODALITÀ / CODICE PAGAMENTO</label>
            <select id="pm-rate-mode" onchange="onPmRateModeChange()" style="width:100%;height:32px;font-size:11px">
              <option value="unica">Rata Unica (scadenza sopra)</option>
              <option value="riba_30">RIBA 30 GG (1 rata)</option>
              <option value="riba_30_60">RIBA 30/60 GG (2 rate)</option>
              <option value="riba_30_60_90">RIBA 30/60/90 GG (3 rate)</option>
              <option value="riba_60_90_120">RIBA 60/90/120 GG (3 rate)</option>
              <option value="riba_30_60_90_120">RIBA 30/60/90/120 GG (4 rate)</option>
              <option value="manuale">Calcolo Rate Manuale</option>
            </select>
          </div>
          <div>
            <label style="font-size:10px;font-weight:700">N. RATE</label>
            <input type="number" id="pm-rate-num" value="3" min="1" max="36" style="width:100%;height:32px;font-size:11px">
          </div>
          <div>
            <label style="font-size:10px;font-weight:700">RICORRENZA</label>
            <select id="pm-rate-ric" style="width:100%;height:32px;font-size:11px">
              <option value="30">Mensile (30 gg)</option>
              <option value="60">Bimestrale (60 gg)</option>
              <option value="90">Trimestrale (90 gg)</option>
              <option value="15">Quindicinale (15 gg)</option>
            </select>
          </div>
          <button type="button" class="btn bp sm" onclick="calcolaRatePartitario()" style="height:32px;white-space:nowrap">Calcola Rate</button>
        </div>
        <div id="pm-rate-preview" style="margin-top:8px"></div>
      </div>` : ''}
        <div style="margin-bottom:12px">
          <label style="font-size:11px;font-weight:700">NOTE PARTITA</label>
          <input type="text" id="pm-note" value="${p.note || ''}" style="width:100%">
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn bo" onclick="document.getElementById('partita-modal').classList.add('hidden')">ANNULLA</button>
          <button type="button" class="btn bp" onclick="window.savePartita(${id || 'null'})">SALVA IN PARTITARIO</button>
        </div>
      </div>`;
    let anagRecords = [];
    (async function () {
      if (typeof allClients !== 'undefined' && Array.isArray(allClients)) {
        anagRecords = [...allClients];
      }
      try {
        const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;
        const [rCli, rForn] = await Promise.all([
          fetch(`${SUPABASE_URL}/rest/v1/clienti?select=*`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok } }),
          fetch(`${SUPABASE_URL}/rest/v1/fornitori?select=*`, { headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok } })
        ]);
        const dCli = await rCli.json();
        const dForn = await rForn.json();
        const merged = [...(Array.isArray(dCli) ? dCli : []), ...(Array.isArray(dForn) ? dForn : [])];
        if (merged.length) anagRecords = merged;
      } catch (e) {}
    })();

    window.filterPartAnag = function (val) {
      const drop = document.getElementById('pm-anag-drop');
      if (!drop) return;
      const q = (val || '').trim().toUpperCase();
      if (!q) { drop.classList.add('hidden'); return; }
      const matches = anagRecords.filter(c => {
        const blob = [c.ragione_sociale, c.nome_cognome, c.indirizzo, c.citta, c.telefono, c.cod_edison, c.cod_amg, c.codice_fiscale, c.partita_iva].filter(Boolean).join(' ').toUpperCase();
        return blob.includes(q);
      }).slice(0, 15);

      if (!matches.length) { drop.classList.add('hidden'); return; }
      drop.innerHTML = matches.map(c => {
        const nome = [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ').trim().toUpperCase();
        const ind = [c.indirizzo, c.cap, c.citta, c.provincia].filter(Boolean).join(' ').toUpperCase();
        const tel = c.telefono || '';
        const cod = [c.cod_edison, c.cod_amg].filter(Boolean).join(' / ');
        const safeNome = nome.replace(/'/g, "\\'").replace(/"/g, '&quot;');
        const safeNote = [ind, tel ? 'TEL: ' + tel : ''].filter(Boolean).join(' • ').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        return `<div onclick="document.getElementById('pm-nome').value='${safeNome}';document.getElementById('pm-anag-drop').classList.add('hidden')" style="padding:8px 10px;border-bottom:1px solid #e2e8f0;cursor:pointer;font-size:11px;line-height:1.35" onmouseover="this.style.background='#eff6ff'" onmouseout="this.style.background='#fff'">
          <div style="font-weight:800;color:#1e3a8a">${nome} ${cod ? '<span style="color:#64748b;font-weight:600">(' + cod + ')</span>' : ''}</div>
          <div style="color:#475569">${ind || '-'} ${tel ? ' • <b>Tel:</b> ' + tel : ''}</div>
        </div>`;
      }).join('');
      drop.classList.remove('hidden');
    };
    m.classList.remove('hidden');
  };

  function addDaysToIso(isoStr, days) {
    const d = new Date((isoStr || new Date().toISOString().slice(0, 10)) + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  window.onPmRateModeChange = function () {
    const mode = document.getElementById('pm-rate-mode')?.value || 'unica';
    const numEl = document.getElementById('pm-rate-num');
    const cassaEl = document.getElementById('pm-cassa');
    if (mode.startsWith('riba_')) {
      if (cassaEl) cassaEl.value = 'RI.BA.';
      const steps = mode.replace('riba_', '').split('_');
      if (numEl) numEl.value = steps.length;
    } else if (mode === 'unica') {
      const prev = document.getElementById('pm-rate-preview');
      if (prev) prev.innerHTML = '';
    }
  };

  window.calcolaRatePartitario = function () {
    const tot = parseFloat(document.getElementById('pm-tot')?.value || '0') || 0;
    if (tot <= 0) return alert('Inserisci prima l\'Importo Totale (€) per calcolare le rate.');
    const baseDate = document.getElementById('pm-ddoc')?.value || document.getElementById('pm-dscad')?.value || new Date().toISOString().slice(0, 10);
    const mode = document.getElementById('pm-rate-mode')?.value || 'unica';
    const prev = document.getElementById('pm-rate-preview');
    if (!prev) return;

    if (mode === 'unica') {
      prev.innerHTML = '';
      return;
    }

    let offsets = [];
    if (mode.startsWith('riba_')) {
      offsets = mode.replace('riba_', '').split('_').map(n => parseInt(n, 10));
    } else {
      const nRate = Math.max(1, parseInt(document.getElementById('pm-rate-num')?.value || '3', 10));
      const stepDays = parseInt(document.getElementById('pm-rate-ric')?.value || '30', 10);
      for (let i = 0; i < nRate; i++) offsets.push(i * stepDays);
    }

    const count = offsets.length;
    const baseRata = Math.floor((tot / count) * 100) / 100;
    let sumPrev = 0;

    const rowsHtml = offsets.map((days, idx) => {
      const scad = addDaysToIso(baseDate, days);
      let imp = baseRata;
      if (idx === count - 1) {
        imp = Math.round((tot - sumPrev) * 100) / 100;
      } else {
        sumPrev = Math.round((sumPrev + baseRata) * 100) / 100;
      }
      return `
        <tr class="pm-rata-row" style="border-bottom:1px solid #e2e8f0">
          <td style="padding:4px 6px;font-weight:700">Rata ${idx + 1}/${count}</td>
          <td style="padding:4px 6px"><input type="date" class="pm-r-scad" value="${scad}" style="height:26px;font-size:11px"></td>
          <td style="padding:4px 6px"><input type="number" step="0.01" class="pm-r-imp" value="${imp.toFixed(2)}" style="height:26px;font-size:11px;width:95px;text-align:right;font-weight:700"></td>
        </tr>
      `;
    }).join('');

    prev.innerHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:11px;background:#fff;border:1px solid #cbd5e1">
        <thead>
          <tr style="background:#e2e8f0;text-align:left">
            <th style="padding:4px 6px">RATA</th>
            <th style="padding:4px 6px">SCADENZA</th>
            <th style="padding:4px 6px;text-align:right">IMPORTO (€)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  };

  window.savePartita = async function (id) {
    const nome = (document.getElementById('pm-nome').value || '').trim().toUpperCase();
    const tot = parseFloat(document.getElementById('pm-tot').value) || 0;
    const pag = parseFloat(document.getElementById('pm-pag').value) || 0;
    if (!nome || tot <= 0) return alert('Inserisci Cliente/Fornitore e Importo valido!');

    const tipoAnag = document.getElementById('pm-tipo').value;
    const tipoDoc = (document.getElementById('pm-tdoc').value || 'FATTURA').trim().toUpperCase();
    const numDoc = (document.getElementById('pm-num').value || '').trim().toUpperCase();
    const dataDoc = document.getElementById('pm-ddoc').value || null;
    const dataScad = document.getElementById('pm-dscad').value || null;
    const cassaMet = (document.getElementById('pm-cassa').value || '').trim().toUpperCase();
    const noteBase = (document.getElementById('pm-note').value || '').trim().toUpperCase();
    const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;

    const rateRows = !id ? Array.from(document.querySelectorAll('#pm-rate-preview .pm-rata-row')) : [];

    if (rateRows.length > 0) {
      const payloads = rateRows.map((tr, idx) => {
        const rScad = tr.querySelector('.pm-r-scad')?.value || dataScad;
        const rImp = parseFloat(tr.querySelector('.pm-r-imp')?.value || '0') || 0;
        const rNote = [`RATA ${idx + 1}/${rateRows.length}`, noteBase].filter(Boolean).join(' - ');
        return {
          tipo_anagrafica: tipoAnag,
          ragione_sociale: nome,
          tipo_documento: tipoDoc,
          numero_documento: numDoc,
          data_documento: dataDoc,
          data_scadenza: rScad,
          importo_totale: rImp,
          importo_pagato: 0,
          cassa_metodo: cassaMet,
          note: rNote,
          stato: 'aperta',
          data_pagamento: null
        };
      });

      await fetch(`${SUPABASE_URL}/rest/v1/partitario`, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify(payloads)
      });
    } else {
      const payload = {
        tipo_anagrafica: tipoAnag,
        ragione_sociale: nome,
        tipo_documento: tipoDoc,
        numero_documento: numDoc,
        data_documento: dataDoc,
        data_scadenza: dataScad,
        importo_totale: tot,
        importo_pagato: pag,
        cassa_metodo: cassaMet,
        note: noteBase,
        stato: (tot - pag) <= 0.009 ? 'chiusa' : 'aperta',
        data_pagamento: (tot - pag) <= 0.009 ? new Date().toISOString().slice(0, 10) : null
      };

      const url = id ? `${SUPABASE_URL}/rest/v1/partitario?id=eq.${id}` : `${SUPABASE_URL}/rest/v1/partitario`;
      await fetch(url, {
        method: id ? 'PATCH' : 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    document.getElementById('partita-modal').classList.add('hidden');
    loadPartitario();
  };

  window.saldaPartita = async function (id) {
    const p = allPartite.find(x => String(x.id) === String(id));
    if (!p || !confirm(`Segnare come PAGATA la partita di ${p.ragione_sociale} (${fmtEuro(p.importo_totale)})?`)) return;
    const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;
    await fetch(`${SUPABASE_URL}/rest/v1/partitario?id=eq.${id}`, {
      method: 'PATCH',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
      body: JSON.stringify({ importo_pagato: p.importo_totale, stato: 'chiusa', data_pagamento: new Date().toISOString().slice(0, 10) })
    });
    loadPartitario();
  };

  window.accontoPartita = async function (id) {
    const p = allPartite.find(x => String(x.id) === String(id));
    if (!p) return;
    const res = Math.max(0, (Number(p.importo_totale) || 0) - (Number(p.importo_pagato) || 0));
    const val = prompt(`Residuo attuale: ${fmtEuro(res)}\nInserisci l'importo dell'acconto incassato/pagato (€):`);
    const imp = parseFloat(String(val || '').replace(',', '.'));
    if (!imp || imp <= 0) return;
    const nuovoPag = Math.min(Number(p.importo_totale) || 0, (Number(p.importo_pagato) || 0) + imp);
    const chiuso = ((Number(p.importo_totale) || 0) - nuovoPag) <= 0.009;
    const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;
    await fetch(`${SUPABASE_URL}/rest/v1/partitario?id=eq.${id}`, {
      method: 'PATCH',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        importo_pagato: nuovoPag,
        stato: chiuso ? 'chiusa' : 'aperta',
        data_pagamento: chiuso ? new Date().toISOString().slice(0, 10) : p.data_pagamento
      })
    });
    loadPartitario();
  };

  window.eliminaPartita = async function (id) {
    if (!confirm('Eliminare definitivamente questa riga dal Partitario?')) return;
    const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;
    await fetch(`${SUPABASE_URL}/rest/v1/partitario?id=eq.${id}`, {
      method: 'DELETE',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok }
    });
    loadPartitario();
  };

  window.addEventListener('DOMContentLoaded', injectNavAndSection);
  setInterval(injectNavAndSection, 600);
})();
