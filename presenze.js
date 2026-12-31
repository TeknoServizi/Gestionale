(function () {
  const AZIENDE_PRES = {
    'tekno_servizi': { key: 'tekno_servizi', label: 'TEKNO SERVIZI SRL', ragione: 'Tekno Servizi S.R.L.', indirizzo: "Piazza San Francesco d'Assisi, 2", capCitta: '90018 Termini Imerese (PA)' },
    'tekno_impianti': { key: 'tekno_impianti', label: 'TEKNO IMPIANTI DI NATALE VINCENZO', ragione: 'Tekno Impianti di Natale Vincenzo', indirizzo: "Piazza San Francesco d'Assisi, 2", capCitta: '90018 Termini Imerese (PA)' }
  };
  const MESI_IT = ['GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO', 'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE'];
  const GIORNI_SETT = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
  const CAUSALI_LUL = [
    ['AN', 'Assenza non retribuita'], ['AL', 'Allattamento'], ['CG', 'Cig Ordinaria'], ['CL', 'Congedo lutto'],
    ['CM', 'Congedo matrimoniale'], ['CO', 'Corsi formazione'], ['CP', 'Congedo Parentale'], ['CS', 'Congedi straordinari'],
    ['DS', 'Donatori sangue'], ['FE', 'Ferie godute'], ['H1', 'Perm. 2 h. gg. fig. handicap < 3 anni'], ['H2', 'Perm. 3 gg. mese handicap'],
    ['IN', 'Infortunio'], ['LN', 'Lavoro notturno'], ['ME', 'Maternità facoltativa'], ['ML', 'Malattia'],
    ['MT', 'Maternità obbligatoria'], ['PE', 'Permessi retribuiti'], ['PS', 'Permessi sindacali elettivi'], ['RO', 'Riduz. Orario lav. Goduta'],
    ['SC', 'Sciopero'], ['SN', 'Straord. Notturno in turni'], ['SO', 'Sospensione non retribuita'], ['SR', 'Sospens. retribuita cautelare'],
    ['T1', 'Turno 1'], ['T2', 'Turno 2'], ['T3', 'Turno notturno'], ['VI', 'Viaggio'],
    ['CW', 'Chiusura settimanale'], ['FT', 'Festività'], ['PN', 'Permesso non retribuito']
  ];
  let curAzienda = 'tekno_servizi', curAnno = new Date().getFullYear(), curMese = new Date().getMonth() + 1;
  let dipList = [], foglioRec = null, gridData = {}, saveTimer = null;

  function isAdminUser() {
    const r = String(window.currentRole || window.userRole || (typeof currentRole !== 'undefined' ? currentRole : '') || (typeof userRole !== 'undefined' ? userRole : '')).toLowerCase();
    if (r) return r.includes('amm') || r.includes('admin');
    const sideTxt = (document.querySelector('.sidebar, #sidebar, nav')?.textContent || '').toUpperCase();
    if (sideTxt.includes('AMMINISTRAZIONE') || sideTxt.includes('PRIMA NOTA') || sideTxt.includes('PARTITARIO')) return true;
    return false;
  }
  function injectPresenzeNavAndTab() {
    const admin = isAdminUser();
    let navBtn = document.getElementById('nav-presenze');
    if (!admin) {
      if (navBtn) navBtn.style.display = 'none';
      return;
    }

    const navEl = document.querySelector('nav');
    if (!navBtn && navEl) {
      navBtn = document.createElement('button');
      navBtn.type = 'button';
      navBtn.id = 'nav-presenze';
      navBtn.className = 'nb';
      navBtn.textContent = 'Presenze';
      navBtn.onclick = function () { window.openPresenzeTab(); };
      navEl.appendChild(navBtn);
    } else if (navBtn && navEl) {
      navBtn.style.display = '';
      if (navEl.lastElementChild !== navBtn) navEl.appendChild(navBtn);
    }
    if (!document.getElementById('tab-presenze')) {
      const mainContainer = document.querySelector('main.cnt') || document.getElementById('tab-planning')?.parentElement;
      if (mainContainer) {
        const sec = document.createElement('section');
        sec.id = 'tab-presenze';
        sec.className = 'hidden';
        sec.innerHTML = `
          <div class="card" style="padding:14px;margin-bottom:12px">
            <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
              <div>
                <h2 style="margin:0;font-size:18px;color:#1e3a8a">📋 REGISTRO PRESENZE DIPENDENTI (LUL)</h2>
                <div style="font-size:11px;color:#64748b">Art. 39 L.133/2008 • Compilazione manuale O (Ordinarie), S (Straordinarie), A (Altro / Giustificativo)</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" onclick="presOpenDipModal()" class="btn bp sm">+ Gestisci Dipendenti</button>
                <button type="button" onclick="presOpenPrintPrompt()" class="btn bs sm">🖨️ Genera PDF / Stampa Mese</button>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:#f8fafc;padding:10px 12px;border-radius:10px;border:1px solid #e2e8f0">
              <div style="display:flex;gap:6px">
                <button type="button" id="pres-az-ts" onclick="presSelectAzienda('tekno_servizi')" class="btn bp sm">TEKNO SERVIZI SRL</button>
                <button type="button" id="pres-az-ti" onclick="presSelectAzienda('tekno_impianti')" class="btn bo sm">TEKNO IMPIANTI</button>
              </div>
              <div style="display:flex;gap:6px;align-items:center;margin-left:auto;flex-wrap:wrap">
                <label style="font-size:11px;font-weight:800;color:#475569">MESE:</label>
                <select id="pres-mese-sel" onchange="presChangePeriod()" style="height:32px;padding:0 8px;font-weight:700">
                  ${MESI_IT.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}
                </select>
                <label style="font-size:11px;font-weight:800;color:#475569">ANNO:</label>
                <input type="number" id="pres-anno-inp" value="${curAnno}" min="2020" max="2050" onchange="presChangePeriod()" style="width:78px;height:32px;padding:0 8px;font-weight:700">
                <label style="font-size:11px;font-weight:800;color:#475569">FOGLIO N.:</label>
                <input type="number" id="pres-foglio-num" value="1" min="1" onchange="presScheduleSave()" style="width:62px;height:32px;padding:0 8px;font-weight:700">
                <span id="pres-save-status" style="font-size:11px;font-weight:800;color:#16a34a;margin-left:6px">✓ Salvato</span>
              </div>
            </div>
          </div>
          <div class="card" style="padding:12px;overflow-x:auto">
            <div id="pres-grid-wrap"></div>
            <div style="margin-top:12px">
              <label style="font-size:11px;font-weight:800;color:#475569;display:block;margin-bottom:4px">ANNOTAZIONI FOGLIO PRESENZE:</label>
              <input type="text" id="pres-annotazioni" oninput="presScheduleSave()" placeholder="Inserisci eventuali annotazioni per il consulente del lavoro..." style="width:100%;padding:8px 10px">
            </div>
          </div>
          <div class="card" style="padding:12px;margin-top:12px">
            <b style="font-size:12px;color:#1e3a8a;display:block;margin-bottom:8px">LEGENDA CODICI GIUSTIFICATIVO (RIGA A)</b>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:4px 12px;font-size:11px">
              ${CAUSALI_LUL.map(([c, d]) => `<div><b style="color:#1e3a8a">${c}</b> = ${d}</div>`).join('')}
            </div>
          </div>
          <datalist id="pres-causali-list">
            ${CAUSALI_LUL.map(([c, d]) => `<option value="${c}">${c} - ${d}</option>`).join('')}
          </datalist>
        `;
        mainContainer.appendChild(sec);
      }
    }
  }
  document.addEventListener('click', function (ev) {
    const btn = ev.target.closest('.nb, [onclick*="switchTab"]');
    if (!btn || btn.id === 'nav-presenze') return;
    const tp = document.getElementById('tab-presenze');
    if (tp) tp.classList.add('hidden');
    const np = document.getElementById('nav-presenze');
    if (np) np.classList.remove('active');
  }, true);

  window.openPresenzeTab = async function () {
    if (!isAdminUser()) return alert('Accesso consentito solo ad Amministrazione.');
    injectPresenzeNavAndTab();
    document.querySelectorAll('main.cnt > section, main.cnt > div[id^="tab-"]').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const np = document.getElementById('nav-presenze');
    if (np) np.classList.add('active');
    const tp = document.getElementById('tab-presenze');
    if (tp) tp.classList.remove('hidden');
    const mSel = document.getElementById('pres-mese-sel');
    const aInp = document.getElementById('pres-anno-inp');
    if (mSel) mSel.value = String(curMese);
    if (aInp) aInp.value = String(curAnno);
    await loadPresenzeData();
  };

  window.presSelectAzienda = async function (azKey) {
    curAzienda = azKey;
    const b1 = document.getElementById('pres-az-ts');
    const b2 = document.getElementById('pres-az-ti');
    if (b1) b1.className = azKey === 'tekno_servizi' ? 'btn bp sm' : 'btn bo sm';
    if (b2) b2.className = azKey === 'tekno_impianti' ? 'btn bp sm' : 'btn bo sm';
    await loadPresenzeData();
  };

  window.presChangePeriod = async function () {
    curMese = parseInt(document.getElementById('pres-mese-sel')?.value || curMese, 10);
    curAnno = parseInt(document.getElementById('pres-anno-inp')?.value || curAnno, 10);
    await loadPresenzeData();
  };
  async function loadPresenzeData() {
    const wrap = document.getElementById('pres-grid-wrap');
    if (wrap) wrap.innerHTML = '<div style="padding:20px;text-align:center;color:#64748b">Caricamento presenze...</div>';

    dipList = (await sbFetch(`/rest/v1/presenze_dipendenti?azienda=eq.${curAzienda}&attivo=eq.true&order=ordine.asc,cognome_nome.asc`)) || [];
    const fogli = (await sbFetch(`/rest/v1/presenze_fogli?azienda=eq.${curAzienda}&anno=eq.${curAnno}&mese=eq.${curMese}`)) || [];
    foglioRec = fogli[0] || null;
    gridData = (foglioRec && foglioRec.dati && typeof foglioRec.dati === 'object') ? foglioRec.dati : {};

    const fnInp = document.getElementById('pres-foglio-num');
    const anInp = document.getElementById('pres-annotazioni');
    if (fnInp) fnInp.value = foglioRec ? (foglioRec.numero_foglio || 1) : 1;
    if (anInp) anInp.value = foglioRec ? (foglioRec.annotazioni || '') : '';

    renderPresenzeTable();
  }

  function parseHoursVal(v) {
    if (!v) return 0;
    const clean = String(v).replace(',', '.').trim();
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
  }

  function calcDipTotals(dipId) {
    const dObj = gridData[dipId] || {};
    let sumO = 0, sumS = 0, countA = 0;
    for (let g = 1; g <= 31; g++) {
      const cell = dObj[g] || {};
      sumO += parseHoursVal(cell.o);
      sumS += parseHoursVal(cell.s);
      if (String(cell.a || '').trim()) countA++;
    }
    return {
      o: sumO > 0 ? sumO.toFixed(2).replace('.', ',') : '',
      s: sumS > 0 ? sumS.toFixed(2).replace('.', ',') : '',
      a: ''
    };
  }
  function renderPresenzeTable() {
    const wrap = document.getElementById('pres-grid-wrap');
    if (!wrap) return;
    const daysInMonth = new Date(curAnno, curMese, 0).getDate();

    if (!dipList.length) {
      wrap.innerHTML = `
        <div style="padding:28px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px">
          <div style="font-size:14px;font-weight:800;color:#334155;margin-bottom:6px">Nessun dipendente inserito per ${AZIENDE_PRES[curAzienda].label}</div>
          <div style="font-size:12px;color:#64748b;margin-bottom:12px">Clicca sul pulsante qui sotto per inserire i dipendenti di questa azienda.</div>
          <button type="button" onclick="presOpenDipModal()" class="btn bp sm">+ Aggiungi Primo Dipendente</button>
        </div>`;
      return;
    }

    let headDays = '', headDow = '';
    for (let g = 1; g <= 31; g++) {
      const valid = g <= daysInMonth;
      const dowIdx = valid ? new Date(curAnno, curMese - 1, g).getDay() : -1;
      const isDom = dowIdx === 0, isSab = dowIdx === 6;
      const bg = !valid ? '#e2e8f0' : (isDom ? '#fee2e2' : (isSab ? '#f1f5f9' : '#ffffff'));
      const col = isDom ? '#dc2626' : '#0f172a';
      headDow += `<th style="border:1px solid #94a3b8;font-size:10px;padding:2px;background:${bg};color:${col};min-width:36px">${valid ? GIORNI_SETT[dowIdx] : ''}</th>`;
      headDays += `<th style="border:1px solid #94a3b8;font-size:11px;padding:3px 2px;background:${bg};color:${col}">${String(g).padStart(2, '0')}</th>`;
    }
    let bodyRows = '';
    dipList.forEach((dip, idx) => {
      const dObj = gridData[dip.id] || {};
      const tots = calcDipTotals(dip.id);

      ['o', 's', 'a'].forEach((rigaTipo, rIdx) => {
        const labelRiga = rigaTipo.toUpperCase();
        const isFirst = rIdx === 0, isLast = rIdx === 2;
        const borderBot = isLast ? '2px solid #334155' : '1px solid #cbd5e1';

        let cellsHtml = '';
        for (let g = 1; g <= 31; g++) {
          const valid = g <= daysInMonth;
          const dowIdx = valid ? new Date(curAnno, curMese - 1, g).getDay() : -1;
          const isDom = dowIdx === 0;
          const bg = !valid ? '#e2e8f0' : (isDom ? '#fff1f2' : '#ffffff');
          const val = (dObj[g] && dObj[g][rigaTipo]) ? dObj[g][rigaTipo] : '';

          if (!valid) {
            cellsHtml += `<td style="border:1px solid #cbd5e1;border-bottom:${borderBot};background:#e2e8f0"></td>`;
          } else {
            const listAttr = rigaTipo === 'a' ? 'list="pres-causali-list"' : '';
            cellsHtml += `
              <td style="border:1px solid #cbd5e1;border-bottom:${borderBot};padding:0;background:${bg}">
                <input type="text" ${listAttr} value="${String(val).replace(/"/g, '&quot;')}"
                  data-dip="${dip.id}" data-day="${g}" data-row="${rigaTipo}"
                  oninput="presCellInput(this)"
                  style="width:36px;height:24px;border:none;background:transparent;text-align:center;font-size:11px;font-weight:700;padding:0;outline:none;text-transform:uppercase">
              </td>`;
          }
        }
        const totVal = tots[rigaTipo];
        bodyRows += `
          <tr>
            ${isFirst ? `<td rowspan="3" style="border:1px solid #64748b;border-bottom:2px solid #334155;text-align:center;font-weight:800;width:34px;background:#f8fafc">${idx + 1}</td>` : ''}
            ${isFirst ? `<td rowspan="3" style="border:1px solid #64748b;border-bottom:2px solid #334155;padding:6px 8px;min-width:175px;background:#f8fafc"><div style="font-weight:800;font-size:12px;color:#0f172a">${dip.cognome_nome}</div><div style="font-size:10px;color:#64748b">${dip.qualifica || ''}</div></td>` : ''}
            <td style="border:1px solid #64748b;border-bottom:${borderBot};text-align:center;font-weight:900;font-size:11px;width:24px;background:#f1f5f9">${labelRiga}</td>
            ${cellsHtml}
            <td id="pres-tot-${dip.id}-${rigaTipo}" style="border:1px solid #64748b;border-bottom:${borderBot};text-align:center;font-weight:900;font-size:11px;min-width:52px;background:#eff6ff;color:#1e3a8a">${totVal}</td>
          </tr>`;
      });
    });

    wrap.innerHTML = `
      <table style="border-collapse:collapse;width:max-content;min-width:100%;background:#fff">
        <thead>
          <tr style="background:#1e3a8a;color:#fff">
            <th rowspan="2" style="border:1px solid #64748b;padding:4px;font-size:10px">N.</th>
            <th rowspan="2" style="border:1px solid #64748b;padding:4px 8px;font-size:11px;text-align:left">COGNOME E NOME / QUALIFICA</th>
            <th rowspan="2" style="border:1px solid #64748b;padding:4px;font-size:10px">RIGA</th>
            ${headDow}
            <th rowspan="2" style="border:1px solid #64748b;padding:4px 6px;font-size:11px">TOT.</th>
          </tr>
          <tr>${headDays}</tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>`;
  }
  window.presCellInput = function (inp) {
    const dipId = inp.dataset.dip, day = inp.dataset.day, row = inp.dataset.row;
    const val = inp.value.trim().toUpperCase();
    if (!gridData[dipId]) gridData[dipId] = {};
    if (!gridData[dipId][day]) gridData[dipId][day] = {};
    gridData[dipId][day][row] = val;

    const tots = calcDipTotals(dipId);
    ['o', 's', 'a'].forEach(k => {
      const td = document.getElementById(`pres-tot-${dipId}-${k}`);
      if (td) td.textContent = tots[k];
    });
    presScheduleSave();
  };

  window.presScheduleSave = function () {
    const st = document.getElementById('pres-save-status');
    if (st) { st.textContent = '⏳ Salvataggio...'; st.style.color = '#d97706'; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePresenzeNow, 700);
  };

  async function savePresenzeNow() {
    const numFoglio = parseInt(document.getElementById('pres-foglio-num')?.value || '1', 10) || 1;
    const annot = document.getElementById('pres-annotazioni')?.value || '';
    const payload = { azienda: curAzienda, anno: curAnno, mese: curMese, numero_foglio: numFoglio, dati: gridData, annotazioni: annot, updated_at: new Date().toISOString() };

    if (foglioRec && foglioRec.id) {
      await sbFetch(`/rest/v1/presenze_fogli?id=eq.${foglioRec.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } else {
      const res = await sbFetch('/rest/v1/presenze_fogli', { method: 'POST', headers: { 'Prefer': 'return=representation' }, body: JSON.stringify(payload) });
      if (Array.isArray(res) && res[0]) foglioRec = res[0];
    }
    const st = document.getElementById('pres-save-status');
    if (st) { st.textContent = '✓ Salvato'; st.style.color = '#16a34a'; }
  }
  window.presOpenDipModal = async function () {
    let mod = document.getElementById('pres-dip-modal');
    if (!mod) {
      mod = document.createElement('div');
      mod.id = 'pres-dip-modal';
      mod.className = 'mbg hidden';
      document.body.appendChild(mod);
    }

    const allDipAz = (await sbFetch(`/rest/v1/presenze_dipendenti?azienda=eq.${curAzienda}&attivo=eq.true&order=ordine.asc,cognome_nome.asc`)) || [];
    mod.innerHTML = `
      <div class="mb" style="max-width:600px;width:100%">
        <div class="fb">
          <h3>GESTIONE DIPENDENTI — ${AZIENDE_PRES[curAzienda].label}</h3>
          <button type="button" onclick="document.getElementById('pres-dip-modal').classList.add('hidden')">✕</button>
        </div>
        <div style="background:#f8fafc;padding:12px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:14px">
          <b id="pres-dip-form-title" style="font-size:12px;color:#1e3a8a;display:block;margin-bottom:8px">NUOVO DIPENDENTE</b>
          <input type="hidden" id="pres-dip-edit-id">
          <div style="display:grid;grid-template-columns:65px 1fr 1fr;gap:8px;margin-bottom:8px">
            <div class="fld"><label>N. Ord</label><input type="number" id="pres-dip-ord" value="${allDipAz.length + 1}" min="1"></div>
            <div class="fld"><label>Cognome e Nome *</label><input type="text" id="pres-dip-nome" placeholder="Es. CALABRESE EDOARDO"></div>
            <div class="fld"><label>Qualifica</label><input type="text" id="pres-dip-qual" placeholder="Es. Tecnico / Impiegata"></div>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" onclick="presResetDipForm(${allDipAz.length + 1})" class="btn bo sm">Annulla</button>
            <button type="button" onclick="presSaveDipendente()" class="btn bs sm">💾 Salva Dipendente</button>
          </div>
        </div>
        <div style="max-height:280px;overflow-y:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
              <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                <th style="padding:7px;width:50px">N.</th>
                <th style="padding:7px">COGNOME E NOME</th>
                <th style="padding:7px">QUALIFICA</th>
                <th style="padding:7px;text-align:right;width:135px">AZIONI</th>
              </tr>
            </thead>
            <tbody>
              ${allDipAz.length ? allDipAz.map(d => `
                <tr style="border-bottom:1px solid #e2e8f0">
                  <td style="padding:7px;font-weight:800">${d.ordine || '-'}</td>
                  <td style="padding:7px;font-weight:800">${d.cognome_nome}</td>
                  <td style="padding:7px;color:#475569">${d.qualifica || '-'}</td>
                  <td style="padding:7px;text-align:right">
                    <button type="button" onclick="presEditDip('${d.id}','${String(d.cognome_nome).replace(/'/g, "\\'")}','${String(d.qualifica || '').replace(/'/g, "\\'")}',${d.ordine || 1})" class="btn bp sm" style="padding:3px 7px">Modifica</button>
                    <button type="button" onclick="presDeleteDip('${d.id}')" class="btn sm" style="background:#ef4444;color:#fff;padding:3px 7px">Togli</button>
                  </td>
                </tr>`).join('') : '<tr><td colspan="4" style="padding:14px;text-align:center;color:#64748b">Nessun dipendente registrato per questa azienda.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;
    mod.classList.remove('hidden');
  };
  window.presResetDipForm = function (nextOrd) {
    document.getElementById('pres-dip-form-title').textContent = 'NUOVO DIPENDENTE';
    document.getElementById('pres-dip-edit-id').value = '';
    document.getElementById('pres-dip-ord').value = nextOrd || 1;
    document.getElementById('pres-dip-nome').value = '';
    document.getElementById('pres-dip-qual').value = '';
  };

  window.presEditDip = function (id, nome, qual, ord) {
    document.getElementById('pres-dip-form-title').textContent = 'MODIFICA DIPENDENTE';
    document.getElementById('pres-dip-edit-id').value = id;
    document.getElementById('pres-dip-ord').value = ord;
    document.getElementById('pres-dip-nome').value = nome;
    document.getElementById('pres-dip-qual').value = qual;
  };

  window.presSaveDipendente = async function () {
    const editId = document.getElementById('pres-dip-edit-id').value;
    const nome = document.getElementById('pres-dip-nome').value.trim().toUpperCase();
    const qual = document.getElementById('pres-dip-qual').value.trim().toUpperCase();
    const ord = parseInt(document.getElementById('pres-dip-ord').value || '1', 10) || 1;
    if (!nome) return alert('Inserisci Cognome e Nome del dipendente.');

    const payload = { azienda: curAzienda, cognome_nome: nome, qualifica: qual || null, ordine: ord, attivo: true };
    const res = editId
      ? await sbFetch(`/rest/v1/presenze_dipendenti?id=eq.${editId}`, { method: 'PATCH', headers: { 'Prefer': 'return=representation' }, body: JSON.stringify(payload) })
      : await sbFetch('/rest/v1/presenze_dipendenti', { method: 'POST', headers: { 'Prefer': 'return=representation' }, body: JSON.stringify(payload) });

    if (!res || res.message || res.code || !Array.isArray(res)) {
      return alert('Errore Supabase: ' + JSON.stringify(res || 'nessuna risposta'));
    }
    await loadPresenzeData();
    await presOpenDipModal();
  };
  window.presDeleteDip = async function (id) {
    if (!confirm('Vuoi togliere questo dipendente dall\'elenco presenze?')) return;
    await sbFetch(`/rest/v1/presenze_dipendenti?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ attivo: false }) });
    await loadPresenzeData();
    await presOpenDipModal();
  };
  window.presOpenPrintPrompt = function () {
    let mod = document.getElementById('pres-print-modal');
    if (!mod) {
      mod = document.createElement('div');
      mod.id = 'pres-print-modal';
      mod.className = 'mbg hidden';
      document.body.appendChild(mod);
    }
    mod.innerHTML = `
      <div class="mb" style="max-width:420px;width:100%">
        <div class="fb">
          <h3>🖨️ GENERA PDF REGISTRO PRESENZE</h3>
          <button type="button" onclick="document.getElementById('pres-print-modal').classList.add('hidden')">✕</button>
        </div>
        <div style="font-size:12px;color:#475569;margin-bottom:12px">Seleziona l'azienda, il mese e l'anno del foglio presenze da generare in PDF:</div>
        <div class="fld">
          <label>Azienda</label>
          <select id="pr-print-az">
            <option value="tekno_servizi" ${curAzienda === 'tekno_servizi' ? 'selected' : ''}>TEKNO SERVIZI SRL</option>
            <option value="tekno_impianti" ${curAzienda === 'tekno_impianti' ? 'selected' : ''}>TEKNO IMPIANTI DI NATALE VINCENZO</option>
          </select>
        </div>
        <div class="g2">
          <div class="fld">
            <label>Mese da stampare</label>
            <select id="pr-print-mese">
              ${MESI_IT.map((m, i) => `<option value="${i + 1}" ${(i + 1) === curMese ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="fld">
            <label>Anno</label>
            <input type="number" id="pr-print-anno" value="${curAnno}" min="2020" max="2050">
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
          <button type="button" onclick="document.getElementById('pres-print-modal').classList.add('hidden')" class="btn bo sm">Annulla</button>
          <button type="button" onclick="presGeneratePdfLUL()" class="btn bs sm">📄 Genera PDF / Stampa</button>
        </div>
      </div>`;
    mod.classList.remove('hidden');
  };
  window.presGeneratePdfLUL = async function () {
    const azKey = document.getElementById('pr-print-az').value;
    const pMese = parseInt(document.getElementById('pr-print-mese').value, 10);
    const pAnno = parseInt(document.getElementById('pr-print-anno').value, 10);
    document.getElementById('pres-print-modal').classList.add('hidden');

    const azInfo = AZIENDE_PRES[azKey];
    const dips = (await sbFetch(`/rest/v1/presenze_dipendenti?azienda=eq.${azKey}&attivo=eq.true&order=ordine.asc,cognome_nome.asc`)) || [];
    const fogli = (await sbFetch(`/rest/v1/presenze_fogli?azienda=eq.${azKey}&anno=eq.${pAnno}&mese=eq.${pMese}`)) || [];
    const fRec = fogli[0] || {};
    const dMap = fRec.dati || {};
    const daysInMonth = new Date(pAnno, pMese, 0).getDate();

    let thDow = '', thDay = '';
    for (let g = 1; g <= 31; g++) {
      const valid = g <= daysInMonth;
      const dow = valid ? new Date(pAnno, pMese - 1, g).getDay() : -1;
      const isDom = dow === 0;
      thDow += `<th style="color:${isDom ? '#dc2626' : '#000'}">${valid ? GIORNI_SETT[dow] : ''}</th>`;
      thDay += `<th style="color:${isDom ? '#dc2626' : '#000'}">${String(g).padStart(2, '0')}</th>`;
    }
    const minRows = Math.max(dips.length, 5);
    let trHtml = '';
    for (let i = 0; i < minRows; i++) {
      const dip = dips[i] || null;
      const dObj = dip ? (dMap[dip.id] || {}) : {};
      let sumO = 0, sumS = 0, cntA = 0;
      if (dip) {
        for (let g = 1; g <= 31; g++) {
          const c = dObj[g] || {};
          sumO += parseHoursVal(c.o);
          sumS += parseHoursVal(c.s);
          if (String(c.a || '').trim()) cntA++;
        }
      }
      const totMap = {
        o: sumO > 0 ? sumO.toFixed(2).replace('.', ',') : '',
        s: sumS > 0 ? sumS.toFixed(2).replace('.', ',') : '',
        a: ''
      };

      ['o', 's', 'a'].forEach((rk, rIdx) => {
        let tds = '';
        for (let g = 1; g <= 31; g++) {
          const valid = g <= daysInMonth;
          const v = (dip && valid && dObj[g] && dObj[g][rk]) ? dObj[g][rk] : '';
          tds += `<td style="background:${!valid ? '#f1f5f9' : '#fff'}">${v}</td>`;
        }
        trHtml += `
          <tr class="${rIdx === 2 ? 'emp-end' : ''}">
            ${rIdx === 0 ? `<td rowspan="3" class="num-col">${i + 1}</td>` : ''}
            ${rIdx === 0 ? `<td rowspan="3" class="name-col"><b>${dip ? dip.cognome_nome : ''}</b><br><span>${dip && dip.qualifica ? dip.qualifica : ''}</span></td>` : ''}
            <td class="osa-col">${rk.toUpperCase()}</td>
            ${tds}
            <td class="tot-col">${totMap[rk]}</td>
          </tr>`;
      });
    }
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Registro Presenze ${MESI_IT[pMese - 1]} ${pAnno}</title>
    <style>
      @page { size: A4 landscape; margin: 8mm; }
      body { font-family: Arial, Helvetica, sans-serif; font-size: 9px; color: #000; margin: 0; }
      .hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
      .az-box { border: 1.5px solid #166534; background: #dcfce7; padding: 6px 14px; text-align: center; width: 320px; font-weight: bold; font-size: 10px; line-height: 1.35; }
      .foglio-box { text-align: right; }
      .foglio-num { display: inline-block; border: 1.5px solid #166534; background: #dcfce7; padding: 3px 18px; font-weight: bold; font-size: 11px; margin-left: 8px; }
      .periodo-box { border-bottom: 1.5px solid #166534; background: #dcfce7; padding: 3px 20px; font-weight: bold; font-size: 12px; margin-top: 6px; text-align: center; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; }
      th, td { border: 1px solid #475569; text-align: center; height: 15px; padding: 1px; font-size: 8.5px; }
      .banner { background: #1e3a8a; color: #fff; font-weight: bold; font-size: 10px; padding: 4px; letter-spacing: 0.3px; }
      .num-col { width: 22px; font-weight: bold; }
      .name-col { width: 185px; text-align: left; padding: 2px 6px; font-size: 8.5px; line-height: 1.2; vertical-align: middle; overflow: hidden; }
      .name-col span { display: block; font-size: 7px; color: #475569; margin-top: 1px; }
      .osa-col { width: 16px; font-weight: bold; background: #f8fafc; }
      .tot-col { width: 38px; font-weight: bold; background: #f8fafc; }
      tr.emp-end td { border-bottom: 1.8px solid #000; }
      .annot { margin-top: 6px; border-bottom: 1px solid #000; padding: 3px 0; font-size: 9px; }
      .leg-title { text-align: center; font-weight: bold; font-size: 9.5px; margin: 7px 0 4px; text-decoration: underline; }
      .leg-wrap { display: flex; gap: 14px; font-size: 7.5px; }
      .leg-left { width: 190px; }
      .leg-grid { flex: 1; display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px 8px; }
      @media print { .no-print { display: none; } }
    </style></head><body>
    <div class="no-print" style="background:#1e3a8a;color:#fff;padding:8px 14px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
      <b>ANTEPRIMA REGISTRO PRESENZE — ${azInfo.ragione.toUpperCase()} (${MESI_IT[pMese - 1]} ${pAnno})</b>
      <button onclick="window.print()" style="background:#16a34a;color:#fff;border:none;padding:6px 14px;border-radius:6px;font-weight:bold;cursor:pointer">🖨️ STAMPA / SALVA COME PDF</button>
    </div>
    <div class="hdr">
      <div class="az-box">${azInfo.ragione}<br>${azInfo.indirizzo}<br>${azInfo.capCitta}</div>
      <div class="foglio-box">
        <div><b style="font-size:12px">FOGLIO PRESENZE n.</b> <span class="foglio-num">${fRec.numero_foglio || 1}</span></div>
        <div class="periodo-box"><span style="font-size:9px;font-weight:normal;margin-right:10px">Periodo</span> ${MESI_IT[pMese - 1].toLowerCase()} ${pAnno}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th colspan="34" class="banner">REGISTRO PRESENZE PER FORNITURA DATI AL CONSULENTE DEL LAVORO - PER LIBRO UNICO DEL LAVORO - Art. 39 L.133/2008</th>
          <th class="banner">TOT.</th>
        </tr>
        <tr>
          <th rowspan="2" class="num-col">N. ord</th>
          <th rowspan="2" class="name-col" style="text-align:center">Cognome e nome<br>Qualifica</th>
          <th rowspan="2" class="osa-col"></th>
          ${thDow}
          <th rowspan="2" class="tot-col">O / S / A</th>
        </tr>
        <tr>${thDay}</tr>
      </thead>
      <tbody>${trHtml}</tbody>
    </table>
    <div class="annot"><b>Annotazioni:</b> ${fRec.annotazioni || ''}</div>
    <div class="leg-title">LEGENDA CODICI DA INDICARE SULLE CASELLE DELLE PRESENZE</div>
    <div class="leg-wrap">
      <div class="leg-left">
        <b><u>LEGENDA RIGHE</u></b><br>
        <b>O</b> = Ore Ordinarie (indicare n° ore)<br>
        <b>S</b> = Ore Straordinarie (indicare n° ore)<br>
        <b>A</b> = Altro (indicare giustificativo)
      </div>
      <div class="leg-grid">
        ${CAUSALI_LUL.map(([c, d]) => `<div><b>${c}</b> &nbsp; ${d}</div>`).join('')}
      </div>
    </div>
    </body></html>`);
    w.document.close();
  };
  // Adatta automaticamente la larghezza di Presenze a tutto lo schermo per vedere tutti i 31 giorni senza scroll orizzontale
  (function widenPresenzeLayout() {
    const st = document.createElement('style');
    st.textContent = `
      main.cnt:has(#tab-presenze:not(.hidden)) { max-width: 100% !important; width: 100% !important; padding-left: 10px !important; padding-right: 10px !important; }
      #tab-presenze table { width: 100% !important; min-width: 0 !important; table-layout: fixed !important; }
      #tab-presenze table th:nth-child(1), #tab-presenze table td:first-child { width: 24px !important; }
      #tab-presenze table th:nth-child(2) { width: 138px !important; }
      #tab-presenze table th:nth-child(3) { width: 22px !important; }
      #tab-presenze table th:last-child { width: 42px !important; }
      #tab-presenze input[data-dip] { width: 100% !important; min-width: 0 !important; font-size: 10.5px !important; height: 22px !important; padding: 0 !important; }
    `;
    document.head.appendChild(st);
  })();
  setInterval(injectPresenzeNavAndTab, 600);
})();


