(function () {
  let allPasswords = [];
  let selectedCat = 'edison'; // 'edison' | 'amg' | 'amministrazione'
  let revealedIds = new Set();

  function isCurrentUserAdmin() {
    const roleStr = String(
      (typeof currentUserRole !== 'undefined' && currentUserRole) ||
      (window.currentUser && (window.currentUser.ruolo || window.currentUser.role)) ||
      localStorage.getItem('user_role') ||
      localStorage.getItem('ruolo') ||
      ''
    ).toLowerCase().trim();
    const userBadge = (document.querySelector('header, .topbar, #user-info, #current-user')?.innerText || '').toLowerCase();
    return roleStr === 'admin' || roleStr === 'amministratore' || roleStr === 'amministrazione' || userBadge.includes('• amministrazione') || userBadge.includes('• amministratore');
  }

  function initPasswordUI() {
    if (document.getElementById('sec-password')) return;
    const planRef = document.getElementById('tab-planning') || document.querySelector('[id^="tab-"]');
    const main = (planRef && planRef.parentElement) || document.querySelector('main') || document.body;
    const sec = document.createElement('section');
    sec.id = 'sec-password';
    sec.className = 'hidden';

    sec.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="fb" style="flex-wrap:wrap;gap:12px;margin-bottom:12px">
          <div>
            <h2 style="margin:0;font-size:18px;color:#1e3a8a">ARCHIVIO PASSWORD & ACCESSI PORTALI</h2>
            <div style="font-size:12px;color:#64748b">Credenziali condivise Edison, AMG e Amministrazione con aggiornamento rapido</div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;background:#eff6ff;border:1px solid #bfdbfe;padding:8px 12px;border-radius:10px">
            <span style="font-size:11px;font-weight:800;color:#1e3a8a;white-space:nowrap">CODICE INSTALLATORE:</span>
            <input type="text" id="pwd-cod-inst" value="1053590154" readonly style="width:112px;font-weight:800;font-size:14px;color:#0f172a;background:#fff;border:1px solid #93c5fd;border-radius:6px;padding:4px 8px;text-align:center;cursor:default">
            <button onclick="copyPwdText('1053590154', this)" class="btn bp sm">📋 Copia</button>
          </div>
        </div>

        <div class="fb" style="flex-wrap:wrap;gap:8px">
          <div class="fg" id="pwd-cat-tabs" style="flex-wrap:wrap;gap:6px"></div>
          <div class="fg" style="flex-wrap:wrap;gap:8px">
            <input type="text" id="pwd-search" placeholder="Cerca portale, utente o note..." oninput="renderPasswordTable()" style="height:34px;padding:0 10px;min-width:220px">
            <button onclick="openPasswordModal()" class="btn bs sm" style="background:#16a34a;color:#fff;font-weight:800">+ NUOVA CREDENZIALE</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:12px">
            <thead>
              <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                <th style="padding:8px;width:190px">TITOLO / PORTALE</th>
                <th style="padding:8px;width:210px">NOME UTENTE</th>
                <th style="padding:8px;width:230px">PASSWORD</th>
                <th style="padding:8px;width:190px">LINK SITO</th>
                <th style="padding:8px">NOTE</th>
                <th style="padding:8px;text-align:right;width:145px">AZIONI</th>
              </tr>
            </thead>
            <tbody id="pwd-table-body"></tbody>
          </table>
        </div>
      </div>

      <div id="pwd-modal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.55);z-index:9999;align-items:center;justify-content:center;padding:16px">
        <div style="background:#fff;border-radius:12px;width:100%;max-width:480px;padding:18px;box-shadow:0 20px 35px rgba(0,0,0,0.25)">
          <div class="fb" style="margin-bottom:12px">
            <b id="pwd-mod-title" style="font-size:16px;color:#1e3a8a">NUOVA CREDENZIALE</b>
            <button onclick="closePasswordModal()" class="btn bo sm">✕</button>
          </div>
          <input type="hidden" id="pwd-edit-id">
          <div class="fld" style="margin-bottom:10px">
            <label>TIPOLOGIA *</label>
            <select id="pwd-in-cat" style="width:100%;height:36px;box-sizing:border-box"></select>
          </div>
          <div class="fld" style="margin-bottom:10px">
            <label>TITOLO / PORTALE *</label>
            <input type="text" id="pwd-in-tit" placeholder="Es. SAP CRM CLAUDIO" style="width:100%;height:36px;box-sizing:border-box">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
            <div class="fld" style="margin:0">
              <label>NOME UTENTE</label>
<input type="text" id="pwd-in-usr" placeholder="Username / Email" style="width:100%;height:36px;box-sizing:border-box;text-transform:none !important">
            </div>
            <div class="fld" style="margin:0">
              <label>PASSWORD</label>
<input type="text" id="pwd-in-val" placeholder="Password attuale" style="width:100%;height:36px;box-sizing:border-box;text-transform:none !important">
            </div>
          </div>
          <div class="fld" style="margin-bottom:10px">
            <label>LINK SITO (URL)</label>
<input type="text" id="pwd-in-link" placeholder="https://..." style="width:100%;height:36px;box-sizing:border-box;text-transform:none !important">
          </div>
          <div class="fld" style="margin-bottom:14px">
            <label>NOTE</label>
            <input type="text" id="pwd-in-note" placeholder="Es. Scade ogni 90 giorni, Codice PIN..." style="width:100%;height:36px;box-sizing:border-box">
          </div>
          <div class="fg" style="justify-content:flex-end;gap:8px">
            <button onclick="closePasswordModal()" class="btn bo">Annulla</button>
            <button onclick="savePasswordEntry()" class="btn bp">Salva Credenziale</button>
          </div>
        </div>
      </div>
    `;
    main.appendChild(sec);
  }
  window.openPasswordSection = async function () {
    initPasswordUI();
    new Array('planning', 'clienti', 'client-detail', 'magazzino', 'documenti', 'contab').forEach(x => {
      const el = document.getElementById('tab-' + x);
      if (el) {
        el.classList.add('hidden');
        el.style.display = 'none';
      }
    });
    ['sec-bacheca', 'sec-report', 'sec-archivio', 'sec-cassa', 'sec-bollini'].forEach(id => {
      const s = document.getElementById(id);
      if (s) {
        s.classList.add('hidden');
        s.style.display = 'none';
      }
    });

    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));
    const navBtn = document.getElementById('nav-password-btn');
    if (navBtn) navBtn.classList.add('active');

    const sec = document.getElementById('sec-password');
    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }

    const admin = isCurrentUserAdmin();
    if (!admin && selectedCat === 'amministrazione') {
      selectedCat = 'edison';
    }
    renderPasswordTabs();
    await loadPasswordData();
  };

  setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._pwdSwitchHooked) {
      window._pwdSwitchHooked = true;
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        const sec = document.getElementById('sec-password');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const navBtn = document.getElementById('nav-password-btn');
        if (navBtn) navBtn.classList.remove('active');
        return origSwitchTab.apply(this, arguments);
      };
    }
  }, 300);

  function renderPasswordTabs() {
    const tabsEl = document.getElementById('pwd-cat-tabs');
    if (!tabsEl) return;
    const admin = isCurrentUserAdmin();
    const cats = [
      { key: 'edison', label: 'Password Edison' },
      { key: 'amg', label: 'Password AMG' }
    ];
    if (admin) {
      cats.push({ key: 'amministrazione', label: '🔒 Password Amministrazione' });
    }
    tabsEl.innerHTML = cats.map(c => `
      <button onclick="selectPasswordCat('${c.key}')" class="btn ${selectedCat === c.key ? 'bp' : 'bo'} sm" style="font-weight:800">
        ${c.label}
      </button>
    `).join('');
  }

  window.selectPasswordCat = function (cat) {
    if (cat === 'amministrazione' && !isCurrentUserAdmin()) return;
    selectedCat = cat;
    renderPasswordTabs();
    renderPasswordTable();
  };

  async function loadPasswordData() {
    const bodyEl = document.getElementById('pwd-table-body');
    if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="6" style="padding:16px;text-align:center">Caricamento credenziali...</td></tr>';
    const res = await sbFetch('/rest/v1/archivio_password?select=*&order=titolo.asc');
    allPasswords = Array.isArray(res) ? res : [];
    renderPasswordTable();
  }
  window.copyPwdText = function (txt, btn) {
    if (!txt) return;
    navigator.clipboard.writeText(txt).then(() => {
      if (btn) {
        const old = btn.innerHTML;
        btn.innerHTML = '✅ Copiato';
        setTimeout(() => { btn.innerHTML = old; }, 1200);
      }
    });
  };

  window.toggleRevealPwd = function (id) {
    if (revealedIds.has(id)) revealedIds.delete(id);
    else revealedIds.add(id);
    renderPasswordTable();
  };

  window.renderPasswordTable = function () {
    const bodyEl = document.getElementById('pwd-table-body');
    if (!bodyEl) return;

    const admin = isCurrentUserAdmin();
    const activeCat = (!admin && selectedCat === 'amministrazione') ? 'edison' : selectedCat;
    const search = (document.getElementById('pwd-search')?.value || '').trim().toLowerCase();

    const rows = allPasswords.filter(r => {
      const cat = String(r.categoria || 'edison').toLowerCase();
      if (!admin && cat === 'amministrazione') return false;
      if (cat !== activeCat) return false;
      if (search) {
        const hay = `${r.titolo || ''} ${r.username || ''} ${r.link_sito || ''} ${r.note || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (!rows.length) {
      bodyEl.innerHTML = '<tr><td colspan="6" style="padding:18px;text-align:center;color:#64748b">Nessuna credenziale trovata in questa categoria. Clicca su <b>+ NUOVA CREDENZIALE</b> per aggiungerla.</td></tr>';
      return;
    }

    bodyEl.innerHTML = rows.map(r => {
      const isShown = revealedIds.has(r.id);
      const usrVal = r.username || '';
      const pwdVal = r.password_val || '';
      const linkRaw = (r.link_sito || '').trim();
      const linkHref = linkRaw ? (linkRaw.startsWith('http') ? linkRaw : 'https://' + linkRaw) : '';
      const safeUsr = usrVal.replace(/'/g, "\\'");
      const safePwd = pwdVal.replace(/'/g, "\\'");

      return `
        <tr style="border-bottom:1px solid #e2e8f0">
          <td style="padding:8px;font-weight:800;color:#0f172a">${(r.titolo || '').toUpperCase()}</td>
          <td style="padding:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span style="font-family:monospace;font-size:12px;font-weight:700">${usrVal || '-'}</span>
              ${usrVal ? `<button onclick="copyPwdText('${safeUsr}', this)" class="btn bo sm" style="padding:2px 6px;font-size:10px">📋 Copia</button>` : ''}
            </div>
          </td>
          <td style="padding:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
              <span style="font-family:monospace;font-size:12px;font-weight:800;color:#1e3a8a">${pwdVal ? (isShown ? pwdVal : '••••••••') : '-'}</span>
              <div style="display:flex;gap:3px">
                ${pwdVal ? `<button onclick="toggleRevealPwd('${r.id}')" class="btn bo sm" style="padding:2px 6px;font-size:10px" title="Mostra/Nascondi">${isShown ? '🙈' : '👁️'}</button>` : ''}
                ${pwdVal ? `<button onclick="copyPwdText('${safePwd}', this)" class="btn bo sm" style="padding:2px 6px;font-size:10px">📋</button>` : ''}
                <button onclick="quickUpdatePassword('${r.id}')" class="btn sm" style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:2px 6px;font-size:10px;font-weight:800" title="Aggiorna solo password">🔄</button>
              </div>
            </div>
          </td>
          <td style="padding:8px;font-size:11px;white-space:nowrap">
            ${linkHref ? `<div style="display:flex;align-items:center;gap:4px">
              <a href="${linkHref}" target="_blank" class="btn bp sm" style="padding:2px 8px;font-size:10px;text-decoration:none">🌐 Apri</a>
              <button onclick="alert('${linkRaw.replace(/'/g, "\\'")}')" class="btn bo sm" style="padding:2px 6px;font-size:10px" title="Mostra Link">👁️ Link</button>
            </div>` : '-'}
          </td>
          <td style="padding:8px;font-size:11px;color:#475569">${r.note || '-'}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap">
            <button onclick="openPasswordModal('${r.id}')" class="btn bo sm" title="Modifica tutto">✏️</button>
            <button onclick="deletePasswordEntry('${r.id}')" class="btn sm" style="background:#fee2e2;color:#991b1b" title="Elimina">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  };
  window.openPasswordModal = function (id) {
    const mod = document.getElementById('pwd-modal');
    if (!mod) return;
    const item = id ? allPasswords.find(x => String(x.id) === String(id)) : null;
    const admin = isCurrentUserAdmin();

    const catSel = document.getElementById('pwd-in-cat');
    catSel.innerHTML = `
      <option value="edison">Password Edison</option>
      <option value="amg">Password AMG</option>
      ${admin ? '<option value="amministrazione">Password Amministrazione (Solo Admin)</option>' : ''}
    `;

    document.getElementById('pwd-mod-title').textContent = item ? 'MODIFICA CREDENZIALE' : 'NUOVA CREDENZIALE';
    document.getElementById('pwd-edit-id').value = item ? item.id : '';
    catSel.value = item ? (item.categoria || 'edison') : selectedCat;
    document.getElementById('pwd-in-tit').value = item ? (item.titolo || '') : '';
    document.getElementById('pwd-in-usr').value = item ? (item.username || '') : '';
    document.getElementById('pwd-in-val').value = item ? (item.password_val || '') : '';
    document.getElementById('pwd-in-link').value = item ? (item.link_sito || '') : '';
    document.getElementById('pwd-in-note').value = item ? (item.note || '') : '';

    mod.style.display = 'flex';
  };

  window.closePasswordModal = function () {
    const mod = document.getElementById('pwd-modal');
    if (mod) mod.style.display = 'none';
  };

  window.savePasswordEntry = async function () {
    const id = document.getElementById('pwd-edit-id').value;
    const categoria = document.getElementById('pwd-in-cat').value || 'edison';
    const titolo = (document.getElementById('pwd-in-tit').value || '').trim();
    const username = (document.getElementById('pwd-in-usr').value || '').trim() || null;
    const password_val = (document.getElementById('pwd-in-val').value || '').trim() || null;
    const link_sito = (document.getElementById('pwd-in-link').value || '').trim() || null;
    const note = (document.getElementById('pwd-in-note').value || '').trim() || null;

    if (!titolo) return alert('Inserisci il Titolo / Nome Portale.');

    const payload = { categoria, titolo, username, password_val, link_sito, note, updated_at: new Date().toISOString() };

    if (id) {
      await sbFetch(`/rest/v1/archivio_password?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
    } else {
      await sbFetch('/rest/v1/archivio_password', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }

    closePasswordModal();
    selectedCat = categoria;
    renderPasswordTabs();
    await loadPasswordData();
  };

  window.quickUpdatePassword = async function (id) {
    const item = allPasswords.find(x => String(x.id) === String(id));
    if (!item) return;
    const nuovaPwd = prompt(`Aggiorna la PASSWORD per "${item.titolo}" (Utente: ${item.username || '-'}):`, item.password_val || '');
    if (nuovaPwd === null || !nuovaPwd.trim()) return;
    await sbFetch(`/rest/v1/archivio_password?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ password_val: nuovaPwd.trim(), updated_at: new Date().toISOString() })
    });
    await loadPasswordData();
  };
  window.deletePasswordEntry = async function (id) {
    const item = allPasswords.find(x => String(x.id) === String(id));
    if (!item) return;
    if (!confirm(`Eliminare la credenziale "${item.titolo}"?`)) return;
    await sbFetch(`/rest/v1/archivio_password?id=eq.${id}`, { method: 'DELETE' });
    await loadPasswordData();
  };
    document.addEventListener('input', function (e) {
    const t = e.target;
    if (t && ['pwd-in-usr', 'pwd-in-val', 'pwd-in-link', 'pwd-in-note', 'pwd-search'].includes(t.id)) {
      e.stopImmediatePropagation();
    }
  }, true);
})();

