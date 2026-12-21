(function () {
  const UFFICI_BAC = ['Termini Imerese', 'Bagheria', 'Capaci', 'Palermo'];
  const OPERATORI_BAC = [
    'Alessandra Foti',
    'Alessandra Sineri',
    'Alessandro Restivo',
    'Claudio Natale',
    'Daniela Cobisi',
    'Edoardo Calabrese',
    'Mauro Scrimenti',
    'Vincenzo Natale'
  ];

  const CAT_STYLES = {
    promemoria: { label: 'Promemoria Ufficio', bg: '#eff6ff', brd: '#3b82f6', txt: '#1e3a8a' },
    ferie: { label: 'Ferie / Permessi', bg: '#f5f3ff', brd: '#8b5cf6', txt: '#5b21b6' },
    urgente: { label: 'Urgente', bg: '#fef2f2', brd: '#ef4444', txt: '#991b1b' },
    scadenza: { label: 'Scadenza / Ammin.', bg: '#fff7ed', brd: '#f97316', txt: '#9a3412' }
  };

  let allAppunti = [];
  let anchorDate = new Date().toISOString().slice(0, 10);
  let filterUff = 'tutti';

  function initBachecaUI() {
    if (document.getElementById('sec-bacheca')) return;
    const planRef = document.getElementById('sec-planning') || document.querySelector('[id^="sec-"]');
    const main = (planRef && planRef.parentElement) || document.querySelector('main') || document.body;
    const sec = document.createElement('section');
    sec.id = 'sec-bacheca';
    sec.className = 'hidden';

    sec.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="fb" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <h2 style="margin:0;font-size:18px;color:#1e3a8a">BACHECA & CALENDARIO APPUNTI UFFICI</h2>
            <div style="font-size:12px;color:#64748b">Promemoria condivisi, ferie, permessi e scadenze tra Termini Imerese, Bagheria, Capaci e Palermo</div>
          </div>
          <div class="fg" style="flex-wrap:wrap;gap:6px;align-items:center">
            <button onclick="bacShiftWeek(-7)" class="btn bo sm">◀ Sett. Prec.</button>
            <button onclick="bacGoToday()" class="btn bp sm">Oggi</button>
            <button onclick="bacShiftWeek(7)" class="btn bo sm">Sett. Succ. ▶</button>
            <input type="date" id="bac-jump-date" value="${anchorDate}" onchange="anchorDate=this.value;renderBachecaGrid()" style="height:32px;padding:0 8px">
            <select id="bac-flt-uff" onchange="filterUff=this.value;renderBachecaGrid()" style="height:32px;padding:0 8px">
              <option value="tutti">Tutti gli Uffici</option>
              ${UFFICI_BAC.map(u => `<option value="${u}">${u}</option>`).join('')}
            </select>
            <button onclick="openBachecaModal()" class="btn bs sm" style="font-weight:800">+ NUOVO APPUNTO</button>
          </div>
        </div>

        <div id="bac-week-title" style="font-size:13px;font-weight:800;color:#1e3a8a;margin-bottom:10px"></div>
        <div id="bac-week-grid" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:stretch"></div>
      </div>

      <div id="bac-modal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.55);z-index:9999;align-items:center;justify-content:center;padding:16px">
        <div style="background:#fff;border-radius:12px;width:100%;max-width:480px;padding:18px;box-shadow:0 20px 35px rgba(0,0,0,0.25)">
          <div class="fb" style="margin-bottom:12px">
            <b id="bac-mod-title" style="font-size:16px;color:#1e3a8a">NUOVO APPUNTO IN BACHECA</b>
            <button onclick="closeBachecaModal()" class="btn bo sm">✕</button>
          </div>
          <input type="hidden" id="bac-edit-id">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
            <div class="fld" style="margin:0">
              <label>DATA *</label>
              <input type="date" id="bac-in-data" style="width:100%;height:36px;box-sizing:border-box">
            </div>
            <div class="fld" style="margin:0">
              <label>ORARIO (OPZIONALE)</label>
              <input type="time" id="bac-in-ora" style="width:100%;height:36px;box-sizing:border-box">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
            <div class="fld" style="margin:0">
              <label>UFFICIO *</label>
              <select id="bac-in-uff" style="width:100%;height:36px;box-sizing:border-box">
                ${UFFICI_BAC.map(u => `<option value="${u}">${u}</option>`).join('')}
              </select>
            </div>
            <div class="fld" style="margin:0">
              <label>OPERATORE</label>
              <select id="bac-in-op" style="width:100%;height:36px;box-sizing:border-box">
                <option value="">-- Seleziona --</option>
                ${OPERATORI_BAC.map(op => `<option value="${op}">${op}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="fld" style="margin-bottom:10px">
            <label>CATEGORIA / COLORE</label>
            <select id="bac-in-cat" style="width:100%;height:36px;box-sizing:border-box">
              <option value="promemoria">Promemoria Ufficio (Azzurro)</option>
              <option value="ferie">Ferie / Permessi (Viola)</option>
              <option value="urgente">Urgente (Rosso)</option>
              <option value="scadenza">Scadenza / Amministrazione (Arancio)</option>
            </select>
          </div>
          <div class="fld" style="margin-bottom:14px">
            <label>TESTO APPUNTO *</label>
            <textarea id="bac-in-testo" rows="3" placeholder="Es. SINERI FERIE, Chiamare cliente, Chiusura cassa..." style="width:100%;box-sizing:border-box;padding:8px;font-size:13px"></textarea>
          </div>
          <div class="fg" style="justify-content:flex-end;gap:8px">
            <button onclick="closeBachecaModal()" class="btn bo">Annulla</button>
            <button onclick="saveBachecaAppunto()" class="btn bp">Salva Appunto</button>
          </div>
        </div>
      </div>
    `;
    main.appendChild(sec);
  }
  window.openBachecaSection = async function () {
    initBachecaUI();
    const sec = document.getElementById('sec-bacheca');
    if (sec && sec.parentElement) {
      Array.from(sec.parentElement.children).forEach(el => {
        if (el.id !== 'sec-bacheca' && (el.tagName === 'SECTION' || String(el.id || '').startsWith('sec-') || String(el.id || '').startsWith('tab-'))) {
          el.classList.add('hidden');
          el.style.display = 'none';
        }
      });
    }
    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const navBtn = document.getElementById('nav-bacheca-btn');
    if (navBtn) navBtn.classList.add('active');

    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }
    await loadBachecaAppunti();
  };

  let initialRedirectDone = false;
  const autoStartBacheca = setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._bacBootHooked) {
      window._bacBootHooked = true;
      const prevSwitch = window.switchTab;
      window.switchTab = function (tabName) {
        if (!initialRedirectDone && (tabName === 'planning' || tabName === 'appuntamenti')) {
          initialRedirectDone = true;
          window.openBachecaSection();
          return;
        }
        initialRedirectDone = true;
        const sec = document.getElementById('sec-bacheca');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const navBtn = document.getElementById('nav-bacheca-btn');
        if (navBtn) navBtn.classList.remove('active');
        if (sec && sec.parentElement) {
          Array.from(sec.parentElement.children).forEach(s => {
            if (s.id !== 'sec-bacheca') s.style.display = '';
          });
        }
        return prevSwitch.apply(this, arguments);
      };
    }
    const navEl = document.querySelector('nav');
    if (!initialRedirectDone && navEl && navEl.offsetParent !== null) {
      initialRedirectDone = true;
      clearInterval(autoStartBacheca);
      window.openBachecaSection();
    }
  }, 200);

  async function loadBachecaAppunti() {
    const res = await sbFetch('/rest/v1/bacheca_appunti?select=*&order=data_nota.asc,ora_nota.asc,created_at.asc');
    allAppunti = Array.isArray(res) ? res : [];
    renderBachecaGrid();
  }

  window.bacShiftWeek = function (days) {
    const d = new Date(anchorDate + 'T12:00:00');
    d.setDate(d.getDate() + days);
    anchorDate = d.toISOString().slice(0, 10);
    const inp = document.getElementById('bac-jump-date');
    if (inp) inp.value = anchorDate;
    renderBachecaGrid();
  };

  window.bacGoToday = function () {
    anchorDate = new Date().toISOString().slice(0, 10);
    const inp = document.getElementById('bac-jump-date');
    if (inp) inp.value = anchorDate;
    renderBachecaGrid();
  };
  function getWeekDays(isoDate) {
    const base = new Date(isoDate + 'T12:00:00');
    const day = base.getDay(); // 0=Dom, 1=Lun...
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon);

    const nomi = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
    const days = [];
    for (let i = 0; i < 6; i++) { // Lunedì -> Sabato
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      const iso = cur.toISOString().slice(0, 10);
      days.push({
        iso,
        nome: nomi[cur.getDay()],
        labelIt: iso.split('-').reverse().join('/')
      });
    }
    return days;
  }

  window.renderBachecaGrid = function () {
    const gridEl = document.getElementById('bac-week-grid');
    const titleEl = document.getElementById('bac-week-title');
    if (!gridEl) return;

    const days = getWeekDays(anchorDate);
    const todayIso = new Date().toISOString().slice(0, 10);
    if (titleEl && days.length) {
      titleEl.textContent = `SETTIMANA DAL ${days[0].labelIt} AL ${days[days.length - 1].labelIt}`;
    }

    gridEl.innerHTML = days.map(d => {
      const isToday = d.iso === todayIso;
      const notes = allAppunti.filter(n => n.data_nota === d.iso && (filterUff === 'tutti' || n.ufficio === filterUff));

      const notesHtml = notes.length
        ? notes.map(n => {
            const st = CAT_STYLES[n.categoria] || CAT_STYLES.promemoria;
            return `
              <div style="background:${st.bg};border-left:4px solid ${st.brd};border-radius:7px;padding:7px 8px;margin-bottom:7px;box-shadow:0 1px 2px rgba(0,0,0,0.05)">
                <div class="fb" style="margin-bottom:3px;gap:4px">
                  <span style="font-size:10px;font-weight:800;color:${st.txt};text-transform:uppercase">
                    ${n.ora_nota ? n.ora_nota.slice(0, 5) + ' • ' : ''}${n.ufficio}
                  </span>
                  <div style="white-space:nowrap">
                    <button onclick="openBachecaModal('${n.id}')" title="Modifica" style="background:none;border:none;cursor:pointer;font-size:11px;padding:0 2px">✏️</button>
                    <button onclick="deleteBachecaAppunto('${n.id}')" title="Elimina" style="background:none;border:none;cursor:pointer;font-size:11px;color:#dc2626;padding:0 2px">✕</button>
                  </div>
                </div>
                <div style="font-size:12px;font-weight:700;color:#0f172a;line-height:1.3;word-break:break-word">${n.testo}</div>
                ${n.operatore ? `<div style="font-size:10px;color:#475569;margin-top:3px">Operatore: <b>${n.operatore}</b></div>` : ''}
              </div>
            `;
          }).join('')
        : '<div style="font-size:11px;color:#94a3b8;text-align:center;padding:18px 4px">Nessun appunto</div>';

      return `
        <div style="background:${isToday ? '#f0f9ff' : '#f8fafc'};border:${isToday ? '2px solid #0284c7' : '1px solid #cbd5e1'};border-radius:10px;display:flex;flex-direction:column;min-height:360px;overflow:hidden">
          <div class="fb" style="padding:8px 10px;background:${isToday ? '#0284c7' : '#e2e8f0'};color:${isToday ? '#fff' : '#0f172a'}">
            <div>
              <div style="font-size:12px;font-weight:800;text-transform:uppercase">${d.nome}</div>
              <div style="font-size:11px;opacity:0.9">${d.labelIt}</div>
            </div>
            <button onclick="openBachecaModal(null, '${d.iso}')" title="Aggiungi appunto in questo giorno" style="background:${isToday ? '#fff' : '#1e3a8a'};color:${isToday ? '#0284c7' : '#fff'};border:none;border-radius:6px;padding:3px 8px;font-weight:800;font-size:12px;cursor:pointer">+</button>
          </div>
          <div style="padding:8px;flex:1">${notesHtml}</div>
        </div>
      `;
    }).join('');
  };
  window.openBachecaModal = function (id, presetDate) {
    const mod = document.getElementById('bac-modal');
    if (!mod) return;
    const item = id ? allAppunti.find(x => String(x.id) === String(id)) : null;

    document.getElementById('bac-mod-title').textContent = item ? 'MODIFICA APPUNTO' : 'NUOVO APPUNTO IN BACHECA';
    document.getElementById('bac-edit-id').value = item ? item.id : '';
    document.getElementById('bac-in-data').value = item ? item.data_nota : (presetDate || anchorDate);
    document.getElementById('bac-in-ora').value = item && item.ora_nota ? item.ora_nota : '';
    document.getElementById('bac-in-uff').value = item ? item.ufficio : (filterUff !== 'tutti' ? filterUff : 'Termini Imerese');
    document.getElementById('bac-in-op').value = item && item.operatore ? item.operatore : '';
    document.getElementById('bac-in-cat').value = item && item.categoria ? item.categoria : 'promemoria';
    document.getElementById('bac-in-testo').value = item ? item.testo : '';

    mod.style.display = 'flex';
  };

  window.closeBachecaModal = function () {
    const mod = document.getElementById('bac-modal');
    if (mod) mod.style.display = 'none';
  };

  window.saveBachecaAppunto = async function () {
    const id = document.getElementById('bac-edit-id').value;
    const data_nota = document.getElementById('bac-in-data').value;
    const ora_nota = document.getElementById('bac-in-ora').value || null;
    const ufficio = document.getElementById('bac-in-uff').value;
    const operatore = document.getElementById('bac-in-op').value || null;
    const categoria = document.getElementById('bac-in-cat').value || 'promemoria';
    const testo = (document.getElementById('bac-in-testo').value || '').trim();

    if (!data_nota) return alert('Seleziona la data.');
    if (!testo) return alert('Scrivi il testo dell\'appunto.');

    const payload = { data_nota, ora_nota, ufficio, operatore, categoria, testo };

    if (id) {
      await sbFetch(`/rest/v1/bacheca_appunti?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
    } else {
      await sbFetch('/rest/v1/bacheca_appunti', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }

    closeBachecaModal();
    anchorDate = data_nota;
    const jumpInp = document.getElementById('bac-jump-date');
    if (jumpInp) jumpInp.value = anchorDate;
    await loadBachecaAppunti();
  };

  window.deleteBachecaAppunto = async function (id) {
    if (!confirm('Eliminare questo appunto dalla bacheca?')) return;
    await sbFetch(`/rest/v1/bacheca_appunti?id=eq.${id}`, { method: 'DELETE' });
    await loadBachecaAppunti();
  };
})();

