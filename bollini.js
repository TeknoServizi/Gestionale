(function () {
  let allBollini = [];
  let selectedTaglio = 15; // 15 | 8

  function initBolliniUI() {
    if (document.getElementById('sec-bollini')) return;
    const planRef = document.getElementById('tab-planning') || document.querySelector('[id^="tab-"]');
    const main = (planRef && planRef.parentElement) || document.querySelector('main') || document.body;
    const sec = document.createElement('section');
    sec.id = 'sec-bollini';
    sec.className = 'hidden';
    const today = new Date().toISOString().slice(0, 10);

    sec.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <h2 style="margin:0;font-size:18px;color:#15803d">CASSA BOLLINI VERDI & BORSELLINI VIRTUALI</h2>
            <div style="font-size:12px;color:#64748b">Gestione separata Bollini 15 € e 8 €: il borsellino viene scalato automaticamente quando inserisci il N. Bollino</div>
          </div>
          <div class="fg" style="flex-wrap:wrap;gap:6px">
            <button onclick="printBolliniReport()" class="btn bp sm">🖨️ STAMPA BOLLINI</button>
            <button onclick="exportBolliniCSV()" class="btn bs sm">📊 ESPORTA CSV</button>
          </div>
        </div>

        <div id="bol-cards" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px"></div>
      </div>

      <div style="display:grid;grid-template-columns:2fr 1fr;gap:14px;margin-bottom:14px" id="bol-forms-grid">
        <div class="card" style="margin:0;border-left:4px solid #16a34a">
          <b style="font-size:13px;color:#0f172a;display:block;margin-bottom:8px">+ NUOVO INCASSO BOLLINO (CLIENTE) — CASSA <span id="bol-lbl-taglio1">15 €</span></b>
          <div style="display:grid;grid-template-columns:135px 1fr 130px;gap:8px;margin-bottom:8px">
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">DATA *</label>
              <input type="date" id="bol-in-data" value="${today}" style="width:100%;height:36px;box-sizing:border-box">
            </div>
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">CLIENTE *</label>
              <input type="text" id="bol-in-cli" placeholder="Cognome e Nome Cliente" style="width:100%;height:36px;box-sizing:border-box;text-transform:uppercase">
            </div>
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">INCASSO (€)</label>
              <input type="number" id="bol-in-imp" step="0.01" value="15.00" style="width:100%;height:36px;box-sizing:border-box;font-weight:700">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:150px 1fr auto;gap:8px;align-items:end">
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">N. BOLLINO (se già fatto)</label>
              <input type="text" id="bol-in-num" placeholder="Vuoto = Da Emettere" style="width:100%;height:36px;box-sizing:border-box;font-weight:700">
            </div>
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">NOTE</label>
              <input type="text" id="bol-in-note" placeholder="Es. Dati a Vincenzo, Emesso nel 2024..." style="width:100%;height:36px;box-sizing:border-box">
            </div>
            <button onclick="addBollinoCliente()" class="btn bs" style="height:36px;background:#16a34a;color:#fff;white-space:nowrap">+ REGISTRA</button>
          </div>
        </div>

        <div class="card" style="margin:0;border-left:4px solid #0284c7;background:#f8fafc">
          <b style="font-size:13px;color:#0f172a;display:block;margin-bottom:8px">💳 RICARICA BORSELLINO (<span id="bol-lbl-taglio2">15 €</span>)</b>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">DATA BONIFICO</label>
              <input type="date" id="bol-ric-data" value="${today}" style="width:100%;height:36px;box-sizing:border-box">
            </div>
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">IMPORTO (€) *</label>
              <input type="number" id="bol-ric-imp" step="0.01" placeholder="Es. 435.00" style="width:100%;height:36px;box-sizing:border-box;font-weight:700">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end">
            <div class="fld" style="margin:0">
              <label style="display:block;margin-bottom:4px">NOTE RICARICA</label>
              <input type="text" id="bol-ric-note" placeholder="Es. Ricarica borsellino" style="width:100%;height:36px;box-sizing:border-box">
            </div>
            <button onclick="addRicaricaBorsellino()" class="btn bp" style="height:36px;white-space:nowrap">+ RICARICA</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:10px">
          <div style="font-weight:800;font-size:14px;color:#0f172a">
            REGISTRO CASSA BOLLINI DA <span id="bol-table-taglio" style="color:#15803d">15 €</span>
          </div>
          <div class="fg" style="flex-wrap:wrap;gap:8px;align-items:center">
            <select id="bol-flt-stato" onchange="renderBolliniUI()" style="height:34px;padding:4px 8px;font-size:12px">
              <option value="tutti">Tutti i movimenti</option>
              <option value="da_emettere">⏳ Solo Da Emettere (senza N.)</option>
              <option value="emessi">✅ Solo Emessi (con N. Bollino)</option>
              <option value="ricariche">💳 Solo Ricariche Borsellino</option>
            </select>
            <input type="text" id="bol-flt-search" placeholder="Cerca cliente, N. bollino o note..." oninput="renderBolliniUI()" style="height:34px;padding:4px 8px;font-size:12px;min-width:210px">
          </div>
        </div>

        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
              <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                <th style="padding:8px;width:90px">DATA</th>
                <th style="padding:8px;width:120px">N. BOLLINO</th>
                <th style="padding:8px">CLIENTE</th>
                <th style="padding:8px">NOTE</th>
                <th style="padding:8px;text-align:right;width:95px">INCASSO</th>
                <th style="padding:8px;text-align:right;width:100px;color:#0284c7">RICARICA</th>
                <th style="padding:8px;text-align:right;width:105px">SALDO (€)</th>
                <th style="padding:8px;text-align:center;width:85px">RESIDUI</th>
                <th style="padding:8px;text-align:right;width:130px">AZIONI</th>
              </tr>
            </thead>
            <tbody id="bol-table-body"></tbody>
          </table>
        </div>
      </div>
    `;
    main.appendChild(sec);
  }
  window.openBolliniSection = async function () {
    initBolliniUI();
    new Array('planning', 'clienti', 'client-detail', 'magazzino', 'documenti', 'contab').forEach(x => {
      const el = document.getElementById('tab-' + x);
      if (el) {
        el.classList.add('hidden');
        el.style.display = 'none';
      }
    });
    ['sec-bacheca', 'sec-report', 'sec-archivio', 'sec-cassa', 'sec-password'].forEach(id => {
      const s = document.getElementById(id);
      if (s) {
        s.classList.add('hidden');
        s.style.display = 'none';
      }
    });

    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const navBtn = document.getElementById('nav-bollini-btn');
    if (navBtn) navBtn.classList.add('active');

    const sec = document.getElementById('sec-bollini');
    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }
    await loadBolliniData();
  };

  setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._bolSwitchHooked) {
      window._bolSwitchHooked = true;
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        const sec = document.getElementById('sec-bollini');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const navBtn = document.getElementById('nav-bollini-btn');
        if (navBtn) navBtn.classList.remove('active');
        return origSwitchTab.apply(this, arguments);
      };
    }
  }, 300);

  async function loadBolliniData() {
    const bodyEl = document.getElementById('bol-table-body');
    if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="9" style="padding:16px;text-align:center">Caricamento cassa bollini...</td></tr>';
    const res = await sbFetch('/rest/v1/cassa_bollini?select=*&order=data_mov.asc,created_at.asc');
    allBollini = Array.isArray(res) ? res : [];
    renderBolliniUI();
  }

  window.selectBolliniTaglio = function (taglio) {
    selectedTaglio = taglio === 8 ? 8 : 15;
    const impInp = document.getElementById('bol-in-imp');
    if (impInp) impInp.value = selectedTaglio.toFixed(2);
    const l1 = document.getElementById('bol-lbl-taglio1');
    const l2 = document.getElementById('bol-lbl-taglio2');
    const lt = document.getElementById('bol-table-taglio');
    if (l1) l1.textContent = selectedTaglio + ' €';
    if (l2) l2.textContent = selectedTaglio + ' €';
    if (lt) lt.textContent = selectedTaglio + ' €';
    renderBolliniUI();
  };

  function fmtEur(v) {
    const n = parseFloat(v || 0) || 0;
    return n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  }
  function calcTaglioStats(taglio) {
    const rows = allBollini.filter(r => parseInt(r.taglio, 10) === taglio);
    let saldo = 0;
    let daEmettereCount = 0;
    let incassiClientiTot = 0;

    const enriched = rows.map(r => {
      const imp = parseFloat(r.importo || 0) || 0;
      const isRic = r.tipo === 'ricarica';
      const hasNum = Boolean(String(r.num_bollino || '').trim());

      if (isRic) {
        saldo += imp;
      } else {
        incassiClientiTot += imp;
        if (hasNum) {
          // Quando popoli il N. Bollino scala il taglio (15€ o 8€) dal borsellino
          saldo -= taglio;
        } else {
          daEmettereCount++;
        }
      }

      const residui = Math.floor(saldo / taglio);
      return { ...r, _imp: imp, _isRic: isRic, _hasNum: hasNum, _saldo: saldo, _residui: residui };
    });

    return {
      saldo,
      residui: Math.floor(saldo / taglio),
      daEmettereCount,
      incassiClientiTot,
      enriched
    };
  }

  window.renderBolliniUI = function () {
    const st15 = calcTaglioStats(15);
    const st8 = calcTaglioStats(8);

    const cardsEl = document.getElementById('bol-cards');
    if (cardsEl) {
      cardsEl.innerHTML = [
        { t: 15, st: st15, label: 'CASSA BOLLINI DA 15 €' },
        { t: 8, st: st8, label: 'CASSA BOLLINI DA 8 €' }
      ].map(({ t, st, label }) => {
        const active = selectedTaglio === t;
        const brd = active ? '2px solid #15803d' : '1px solid #cbd5e1';
        const bg = active ? '#f0fdf4' : '#f8fafc';
        return `
          <div onclick="selectBolliniTaglio(${t})" style="background:${bg};border:${brd};border-radius:10px;padding:12px;cursor:pointer">
            <div class="fb" style="margin-bottom:6px">
              <span style="font-weight:800;font-size:13px;color:#166534">${label}</span>
              <span class="bdg" style="background:${active ? '#16a34a' : '#e2e8f0'};color:${active ? '#fff' : '#475569'}">${active ? 'ATTIVA' : 'Clicca per aprire'}</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px">
              <div>
                <div style="font-size:10px;color:#64748b;font-weight:700">SALDO BORSELLINO</div>
                <div style="font-size:18px;font-weight:800;color:${st.saldo >= 0 ? '#0f172a' : '#dc2626'}">${fmtEur(st.saldo)}</div>
              </div>
              <div>
                <div style="font-size:10px;color:#64748b;font-weight:700">BOLLINI RESIDUI</div>
                <div style="font-size:18px;font-weight:800;color:#0284c7">${st.residui}</div>
              </div>
              <div>
                <div style="font-size:10px;color:#64748b;font-weight:700">DA EMETTERE</div>
                <div style="font-size:18px;font-weight:800;color:${st.daEmettereCount > 0 ? '#ea580c' : '#16a34a'}">${st.daEmettereCount}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    const activeStats = selectedTaglio === 15 ? st15 : st8;
    const statoFlt = document.getElementById('bol-flt-stato')?.value || 'tutti';
    const search = (document.getElementById('bol-flt-search')?.value || '').trim().toLowerCase();

    const rowsFiltered = activeStats.enriched.filter(r => {
      if (statoFlt === 'da_emettere' && (r._isRic || r._hasNum)) return false;
      if (statoFlt === 'emessi' && (r._isRic || !r._hasNum)) return false;
      if (statoFlt === 'ricariche' && !r._isRic) return false;
      if (search) {
        const hay = `${r.cliente || ''} ${r.num_bollino || ''} ${r.note || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    }).reverse(); // più recenti in alto

    const tBody = document.getElementById('bol-table-body');
    if (!tBody) return;

    if (!rowsFiltered.length) {
      tBody.innerHTML = '<tr><td colspan="9" style="padding:16px;text-align:center;color:#64748b">Nessun movimento trovato per questa cassa bollini.</td></tr>';
      return;
    }

    tBody.innerHTML = rowsFiltered.map(r => {
      const dIt = r.data_mov ? r.data_mov.split('-').reverse().join('/') : '-';
      const rowBg = r._isRic ? '#eff6ff' : (!r._hasNum ? '#fefce8' : '#ffffff');
      const bollBadge = r._isRic
        ? '<span class="bdg" style="background:#dbeafe;color:#1e40af">RICARICA</span>'
        : (r._hasNum
          ? `<span class="bdg" style="background:#dcfce7;color:#166534;font-weight:800">${r.num_bollino}</span>`
          : `<button onclick="setNumBollinoQuick('${r.id}')" class="btn sm" style="background:#fef08a;color:#854d0e;border:1px solid #facc15;font-weight:800;font-size:10px">+ Inserisci N.</button>`);

      return `
        <tr style="border-bottom:1px solid #e2e8f0;background:${rowBg}">
          <td style="padding:8px;font-weight:700;white-space:nowrap">${dIt}</td>
          <td style="padding:8px">${bollBadge}</td>
          <td style="padding:8px;font-weight:800">${r._isRic ? 'RICARICA BORSELLINO' : (r.cliente || '-').toUpperCase()}</td>
          <td style="padding:8px;font-size:11px;color:#475569">${r.note || '-'}</td>
          <td style="padding:8px;text-align:right;font-weight:700">${!r._isRic ? fmtEur(r._imp) : ''}</td>
          <td style="padding:8px;text-align:right;font-weight:800;color:#0284c7">${r._isRic ? '+ ' + fmtEur(r._imp) : ''}</td>
          <td style="padding:8px;text-align:right;font-weight:800;color:${r._saldo >= 0 ? '#0f172a' : '#dc2626'}">${fmtEur(r._saldo)}</td>
          <td style="padding:8px;text-align:center;font-weight:800;color:#0284c7">${r._residui}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap">
            ${!r._isRic ? `<button onclick="setNumBollinoQuick('${r.id}')" class="btn bo sm" title="Inserisci/Modifica N. Bollino">🏷️</button>` : ''}
            <button onclick="editBollinoRow('${r.id}')" class="btn bo sm" title="Modifica">✏️</button>
            <button onclick="deleteBollinoRow('${r.id}')" class="btn sm" style="background:#fee2e2;color:#991b1b" title="Elimina">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  };
  window.addBollinoCliente = async function () {
    const data_mov = document.getElementById('bol-in-data')?.value || new Date().toISOString().slice(0, 10);
    const cliente = (document.getElementById('bol-in-cli')?.value || '').trim().toUpperCase();
    const importo = parseFloat(document.getElementById('bol-in-imp')?.value || String(selectedTaglio));
    const num_bollino = (document.getElementById('bol-in-num')?.value || '').trim().toUpperCase() || null;
    const note = (document.getElementById('bol-in-note')?.value || '').trim() || null;

    if (!cliente) return alert('Inserisci il cognome e nome del cliente.');

    await sbFetch('/rest/v1/cassa_bollini', {
      method: 'POST',
      body: JSON.stringify({
        taglio: selectedTaglio,
        tipo: 'bollino',
        data_mov,
        num_bollino,
        cliente,
        note,
        importo: isNaN(importo) ? selectedTaglio : importo
      })
    });

    document.getElementById('bol-in-cli').value = '';
    document.getElementById('bol-in-num').value = '';
    document.getElementById('bol-in-note').value = '';
    await loadBolliniData();
  };

  window.addRicaricaBorsellino = async function () {
    const data_mov = document.getElementById('bol-ric-data')?.value || new Date().toISOString().slice(0, 10);
    const importo = parseFloat(document.getElementById('bol-ric-imp')?.value || '0');
    const note = (document.getElementById('bol-ric-note')?.value || '').trim() || 'Ricarica borsellino';

    if (!importo || importo <= 0) return alert('Inserisci l\'importo del bonifico di ricarica.');

    await sbFetch('/rest/v1/cassa_bollini', {
      method: 'POST',
      body: JSON.stringify({
        taglio: selectedTaglio,
        tipo: 'ricarica',
        data_mov,
        num_bollino: null,
        cliente: null,
        note,
        importo
      })
    });

    document.getElementById('bol-ric-imp').value = '';
    document.getElementById('bol-ric-note').value = '';
    await loadBolliniData();
  };

  window.setNumBollinoQuick = async function (id) {
    const r = allBollini.find(x => String(x.id) === String(id));
    if (!r) return;
    const num = prompt(`Inserisci N. BOLLINO per ${r.cliente || 'Cliente'} (oppure "NON DA CAT"):`, r.num_bollino || '');
    if (num === null) return;
    await sbFetch(`/rest/v1/cassa_bollini?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ num_bollino: num.trim().toUpperCase() || null })
    });
    await loadBolliniData();
  };

  window.editBollinoRow = async function (id) {
    const r = allBollini.find(x => String(x.id) === String(id));
    if (!r) return;
    if (r.tipo !== 'ricarica') {
      const cli = prompt('Cliente:', r.cliente || '');
      if (cli === null) return;
      const note = prompt('Note:', r.note || '');
      if (note === null) return;
      await sbFetch(`/rest/v1/cassa_bollini?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ cliente: cli.trim().toUpperCase(), note: note.trim() || null })
      });
    } else {
      const imp = parseFloat((prompt('Importo Ricarica (€):', String(r.importo)) || '').replace(',', '.'));
      if (isNaN(imp) || imp <= 0) return;
      const note = prompt('Note Ricarica:', r.note || '') || r.note;
      await sbFetch(`/rest/v1/cassa_bollini?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ importo: imp, note })
      });
    }
    await loadBolliniData();
  };

  window.deleteBollinoRow = async function (id) {
    if (!confirm('Eliminare questa riga dalla Cassa Bollini?')) return;
    await sbFetch(`/rest/v1/cassa_bollini?id=eq.${id}`, { method: 'DELETE' });
    await loadBolliniData();
  };

  window.exportBolliniCSV = function () {
    const st = calcTaglioStats(selectedTaglio);
    if (!st.enriched.length) return alert('Nessun dato da esportare.');
    const rows = [['DATA', 'N_BOLLINO', 'CLIENTE', 'NOTE', 'INCASSO_CLIENTE', 'RICARICA_BORSELLINO', 'SALDO_EUR', 'BOLLINI_RESIDUI']];
    st.enriched.forEach(r => {
      rows.push([
        r.data_mov,
        r._isRic ? 'RICARICA' : (r.num_bollino || 'DA EMETTERE'),
        r._isRic ? 'RICARICA BORSELLINO' : (r.cliente || ''),
        r.note || '',
        !r._isRic ? r._imp.toFixed(2) : '',
        r._isRic ? r._imp.toFixed(2) : '',
        r._saldo.toFixed(2),
        r._residui
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Cassa_Bollini_${selectedTaglio}EUR_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  window.printBolliniReport = function () {
    const st = calcTaglioStats(selectedTaglio);
    const w = window.open('', '_blank', 'width=960,height=720');
    if (!w) return alert('Consenti i popup nel browser per stampare.');
    const trs = st.enriched.map(r => {
      const dIt = r.data_mov ? r.data_mov.split('-').reverse().join('/') : '-';
      return `<tr>
        <td>${dIt}</td>
        <td><b>${r._isRic ? 'RICARICA' : (r.num_bollino || 'DA EMETTERE')}</b></td>
        <td>${r._isRic ? 'RICARICA BORSELLINO' : (r.cliente || '')}</td>
        <td>${r.note || ''}</td>
        <td style="text-align:right">${!r._isRic ? fmtEur(r._imp) : ''}</td>
        <td style="text-align:right;color:#0284c7">${r._isRic ? fmtEur(r._imp) : ''}</td>
        <td style="text-align:right;font-weight:bold">${fmtEur(r._saldo)}</td>
        <td style="text-align:center;font-weight:bold">${r._residui}</td>
      </tr>`;
    }).join('');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cassa Bollini ${selectedTaglio}€</title>
    <style>body{font-family:Arial,sans-serif;padding:16px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #94a3b8;padding:6px}</style>
    </head><body><h2>TEKNO SERVIZI SRL — CASSA BOLLINI DA ${selectedTaglio} € (Saldo: ${fmtEur(st.saldo)} | Residui: ${st.residui})</h2>
    <table><thead><tr><th>DATA</th><th>N. BOLLINO</th><th>CLIENTE</th><th>NOTE</th><th>INCASSO</th><th>RICARICA</th><th>SALDO</th><th>RESIDUI</th></tr></thead><tbody>${trs}</tbody></table>
    <script>window.onload=function(){window.print();}<\/script></body></html>`);
    w.document.close();
  };
})();

