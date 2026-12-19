(function () {
  let currentArea = 'edison'; // 'edison' | 'amg'
  let allNodes = [];
  let selectedMacroId = null;
  let folderPath = []; // array di { id, titolo } dentro il macrotitolo
  function getSupaCreds() {
    const url = 'https://' + 'ahkokctgjnljbbelridq' + '.supabase.co';
    const jwtMatch = document.documentElement.innerHTML.match(/eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/);
    const key = (typeof SB_KEY !== 'undefined' && SB_KEY)
      ? SB_KEY
      : (jwtMatch ? jwtMatch[0] : (localStorage.getItem('sb_anon_key') || ''));
    return { url, key };
  }
  function initArchivioUI() {
    if (document.getElementById('sec-archivio')) return;
    const main = document.querySelector('main') || document.body;
    const sec = document.createElement('section');
    sec.id = 'sec-archivio';
    sec.className = 'hidden';

    sec.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="fb" style="flex-wrap:wrap;gap:10px">
          <div>
            <h2 id="arc-main-title" style="margin:0;font-size:18px;color:#1e3a8a">ARCHIVIO DOCUMENTI EDISON</h2>
            <div style="font-size:12px;color:#64748b">Macrotitoli a sinistra, sottotitoli, cartelle nidificate e file aggiornabili a destra</div>
          </div>
          <div class="fg" style="flex-wrap:wrap;gap:8px;align-items:center">
            <input type="text" id="arc-search" placeholder="Cerca file o cartella..." oninput="renderArchivioContent()" style="height:34px;min-width:220px;padding:0 10px">
            <button onclick="arcCreateMacro()" class="btn bp sm">+ Macrotitolo</button>
            <button onclick="arcCreateSubfolder()" class="btn bo sm">+ Sottotitolo / Cartella</button>
            <button onclick="arcTriggerUpload()" class="btn bs sm">📄 Carica File</button>
            <input type="file" id="arc-file-input" multiple style="display:none" onchange="arcHandleFileUpload(this.files)">
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:260px 1fr;gap:14px;align-items:start" id="arc-layout-grid">
        <div class="card" style="margin:0;padding:10px">
          <div class="fb" style="margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #e2e8f0">
            <b style="font-size:12px;color:#1e3a8a;text-transform:uppercase">MACROTITOLI</b>
            <button onclick="arcCreateMacro()" class="btn bo sm" style="padding:2px 8px;font-size:11px">+ Nuovo</button>
          </div>
          <div id="arc-macro-list" style="display:flex;flex-direction:column;gap:4px"></div>
        </div>

        <div class="card" style="margin:0;padding:12px">
          <div class="fb" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #e2e8f0">
            <div id="arc-breadcrumb" style="font-size:13px;font-weight:700;color:#0f172a"></div>
            <div id="arc-upload-status" style="font-size:12px;font-weight:700;color:#0284c7"></div>
          </div>

          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:12px">
              <thead>
                <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                  <th style="padding:8px;width:36px">TIPO</th>
                  <th style="padding:8px">SOTTOTITOLO / DESCRIZIONE</th>
                  <th style="padding:8px">NOME FILE / CONTENUTO</th>
                  <th style="padding:8px;width:110px">DATA</th>
                  <th style="padding:8px;text-align:right;width:210px">AZIONI</th>
                </tr>
              </thead>
              <tbody id="arc-items-body"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    main.appendChild(sec);
  }
  window.openArchivioSection = async function (area) {
    currentArea = (area === 'amg') ? 'amg' : 'edison';
    selectedMacroId = null;
    folderPath = [];
    initArchivioUI();

    document.querySelectorAll('main > section, [id^="sec-"]').forEach(el => {
      el.classList.add('hidden');
      el.style.display = 'none';
    });
    document.querySelectorAll('nav .nb').forEach(b => b.classList.remove('active'));

    const btnId = currentArea === 'amg' ? 'nav-doc-amg-btn' : 'nav-doc-edison-btn';
    const navBtn = document.getElementById(btnId);
    if (navBtn) navBtn.classList.add('active');

    const titleEl = document.getElementById('arc-main-title');
    if (titleEl) {
      titleEl.textContent = currentArea === 'amg'
        ? 'ARCHIVIO DOCUMENTI AMG'
        : 'ARCHIVIO DOCUMENTI EDISON';
      titleEl.style.color = currentArea === 'amg' ? '#92400e' : '#166534';
    }

    const sec = document.getElementById('sec-archivio');
    if (sec) {
      sec.classList.remove('hidden');
      sec.style.display = 'block';
    }

    await loadArchivioNodes();
  };

  setInterval(function () {
    if (typeof window.switchTab === 'function' && !window._arcSwitchHooked) {
      window._arcSwitchHooked = true;
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        const sec = document.getElementById('sec-archivio');
        if (sec) {
          sec.classList.add('hidden');
          sec.style.display = 'none';
        }
        const b1 = document.getElementById('nav-doc-edison-btn');
        const b2 = document.getElementById('nav-doc-amg-btn');
        if (b1) b1.classList.remove('active');
        if (b2) b2.classList.remove('active');
        document.querySelectorAll('main > section').forEach(s => { s.style.display = ''; });
        return origSwitchTab.apply(this, arguments);
      };
    }
  }, 300);

  async function loadArchivioNodes() {
    const bodyEl = document.getElementById('arc-items-body');
    if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="5" style="padding:16px;text-align:center">Caricamento archivio in corso...</td></tr>';
    const res = await sbFetch(`/rest/v1/archivio_nodi?area=eq.${currentArea}&order=tipo.asc,titolo.asc`);
    allNodes = Array.isArray(res) ? res : [];

    const macros = allNodes.filter(n => n.tipo === 'macro' && !n.parent_id);
    if (!selectedMacroId && macros.length) {
      selectedMacroId = macros[0].id;
      folderPath = [];
    } else if (selectedMacroId && !macros.some(m => m.id === selectedMacroId)) {
      selectedMacroId = macros.length ? macros[0].id : null;
      folderPath = [];
    }

    renderArchivioMacros();
    renderArchivioContent();
  }

  window.arcSelectMacro = function (id) {
    selectedMacroId = id;
    folderPath = [];
    document.getElementById('arc-search').value = '';
    renderArchivioMacros();
    renderArchivioContent();
  };

  window.arcEnterFolder = function (id, titolo) {
    folderPath.push({ id, titolo });
    document.getElementById('arc-search').value = '';
    renderArchivioContent();
  };

  window.arcGoToLevel = function (idx) {
    if (idx < 0) folderPath = [];
    else folderPath = folderPath.slice(0, idx + 1);
    renderArchivioContent();
  };
  function renderArchivioMacros() {
    const listEl = document.getElementById('arc-macro-list');
    if (!listEl) return;
    const macros = allNodes.filter(n => n.tipo === 'macro' && !n.parent_id);
    if (!macros.length) {
      listEl.innerHTML = '<div style="font-size:12px;color:#64748b;padding:8px">Nessun macrotitolo. Clicca <b>+ Nuovo</b> per iniziare.</div>';
      return;
    }
    listEl.innerHTML = macros.map(m => {
      const active = m.id === selectedMacroId;
      const bg = active ? (currentArea === 'amg' ? '#fef3c7' : '#dcfce7') : '#f8fafc';
      const col = active ? (currentArea === 'amg' ? '#92400e' : '#166534') : '#1e293b';
      const brd = active ? (currentArea === 'amg' ? '#f59e0b' : '#22c55e') : '#e2e8f0';
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;background:${bg};border:1px solid ${brd};border-radius:7px;padding:6px 8px;gap:4px">
          <button onclick="arcSelectMacro('${m.id}')" style="flex:1;text-align:left;background:none;border:none;font-weight:800;font-size:12px;color:${col};cursor:pointer;padding:2px 0">
            ${m.titolo.toUpperCase()}
          </button>
          <button onclick="arcRenameNode('${m.id}')" title="Rinomina" style="background:none;border:none;cursor:pointer;font-size:12px">✏️</button>
          <button onclick="arcDeleteNode('${m.id}')" title="Elimina" style="background:none;border:none;cursor:pointer;font-size:12px;color:#dc2626">🗑️</button>
        </div>
      `;
    }).join('');
  }

  window.renderArchivioContent = function () {
    const bcEl = document.getElementById('arc-breadcrumb');
    const bodyEl = document.getElementById('arc-items-body');
    const search = (document.getElementById('arc-search')?.value || '').trim().toLowerCase();

    const currentMacro = allNodes.find(n => n.id === selectedMacroId);
    if (!currentMacro && !search) {
      if (bcEl) bcEl.innerHTML = 'Seleziona o crea un Macrotitolo a sinistra';
      if (bodyEl) bodyEl.innerHTML = '<tr><td colspan="5" style="padding:18px;text-align:center;color:#64748b">Crea prima un Macrotitolo nella colonna di sinistra (es. Contratti, Offerte, Mod. Editabili).</td></tr>';
      return;
    }

    if (bcEl) {
      if (search) {
        bcEl.innerHTML = `🔍 Risultati ricerca globale per: "${search}"`;
      } else {
        let html = `<span onclick="arcGoToLevel(-1)" style="cursor:pointer;color:#1e3a8a;text-decoration:underline">${currentMacro.titolo.toUpperCase()}</span>`;
        folderPath.forEach((f, idx) => {
          html += ` &nbsp;›&nbsp; <span onclick="arcGoToLevel(${idx})" style="cursor:pointer;color:#1e3a8a;text-decoration:underline">${f.titolo.toUpperCase()}</span>`;
        });
        bcEl.innerHTML = html;
      }
    }

    const activeParentId = folderPath.length ? folderPath[folderPath.length - 1].id : selectedMacroId;
    let items = [];
    if (search) {
      items = allNodes.filter(n => n.tipo !== 'macro' && (
        n.titolo.toLowerCase().includes(search) ||
        String(n.file_name || '').toLowerCase().includes(search)
      ));
    } else {
      items = allNodes.filter(n => n.parent_id === activeParentId);
    }

    // Ordina prima le cartelle (folder), poi i file
    items.sort((a, b) => {
      if (a.tipo !== b.tipo) return a.tipo === 'folder' ? -1 : 1;
      return a.titolo.localeCompare(b.titolo);
    });

    if (!items.length) {
      bodyEl.innerHTML = `<tr><td colspan="5" style="padding:18px;text-align:center;color:#64748b">Nessun sottotitolo o file presente qui. Usa <b>+ Sottotitolo / Cartella</b> o <b>📄 Carica File</b> in alto.</td></tr>`;
      return;
    }

    bodyEl.innerHTML = items.map(item => {
      const dIt = item.created_at ? item.created_at.slice(0, 10).split('-').reverse().join('/') : '-';
      const isFolder = item.tipo === 'folder';
      const icon = isFolder ? '📁' : '📄';
      const safeTitle = item.titolo.replace(/'/g, "\\'");
      const isOffice = /\.(xlsx|xls|docx|doc|pptx|ppt)$/i.test(String(item.file_name || ''));
      const officeBase = 'https://' + ['view', 'officeapps', 'live', 'com'].join('.') + '/op/embed.aspx?src=';
      const viewUrl = isOffice ? (officeBase + encodeURIComponent(item.file_url)) : item.file_url;
      const openAction = isFolder
        ? `arcEnterFolder('${item.id}', '${safeTitle}')`
        : `window.open('${viewUrl}', '_blank')`;
      return `
        <tr style="border-bottom:1px solid #e2e8f0;background:${isFolder ? '#f8fafc' : '#fff'}">
          <td style="padding:8px;font-size:16px;text-align:center">${icon}</td>
          <td style="padding:8px">
            <a href="javascript:void(0)" onclick="${openAction}" style="font-weight:800;color:${isFolder ? '#1e3a8a' : '#0f172a'};text-decoration:none">
              ${item.titolo.toUpperCase()}
            </a>
          </td>
          <td style="padding:8px;font-size:11px;color:#475569">
            ${isFolder ? '<span class="bdg bg-g">CARTELLA</span>' : (item.file_name || 'Documento')}
          </td>
          <td style="padding:8px;font-size:11px;color:#64748b;white-space:nowrap">${dIt}</td>
          <td style="padding:8px;text-align:right;white-space:nowrap">
            <button onclick="${openAction}" class="btn ${isFolder ? 'bo' : 'bp'} sm">${isFolder ? 'Apri' : 'Visualizza'}</button>
            <button onclick="arcRenameNode('${item.id}')" class="btn bo sm" title="Rinomina">✏️</button>
            <button onclick="arcDeleteNode('${item.id}')" class="btn sm" style="background:#fee2e2;color:#991b1b" title="Elimina">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  };
  window.arcCreateMacro = async function () {
    const tit = prompt(`Inserisci il nome del nuovo MACROTITOLO (${currentArea.toUpperCase()}):`);
    if (!tit || !tit.trim()) return;
    const res = await sbFetch('/rest/v1/archivio_nodi', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify({
        area: currentArea,
        parent_id: null,
        tipo: 'macro',
        titolo: tit.trim()
      })
    });
    if (Array.isArray(res) && res[0]) selectedMacroId = res[0].id;
    folderPath = [];
    await loadArchivioNodes();
  };

  window.arcCreateSubfolder = async function () {
    if (!selectedMacroId) return alert('Crea o seleziona prima un Macrotitolo nella colonna di sinistra.');
    const tit = prompt('Inserisci il nome del nuovo SOTTOTITOLO / CARTELLA:');
    if (!tit || !tit.trim()) return;
    const parentId = folderPath.length ? folderPath[folderPath.length - 1].id : selectedMacroId;
    await sbFetch('/rest/v1/archivio_nodi', {
      method: 'POST',
      body: JSON.stringify({
        area: currentArea,
        parent_id: parentId,
        tipo: 'folder',
        titolo: tit.trim()
      })
    });
    await loadArchivioNodes();
  };

  window.arcTriggerUpload = function () {
    if (!selectedMacroId) return alert('Crea o seleziona prima un Macrotitolo nella colonna di sinistra.');
    const inp = document.getElementById('arc-file-input');
    if (inp) {
      inp.value = '';
      inp.click();
    }
  };

  window.arcHandleFileUpload = async function (fileList) {
    if (!fileList || !fileList.length) return;
    if (!selectedMacroId) return alert('Seleziona prima un Macrotitolo.');
    const statusEl = document.getElementById('arc-upload-status');
    const parentId = folderPath.length ? folderPath[folderPath.length - 1].id : selectedMacroId;
    const { url, key } = getSupaCreds();

    for (let idx = 0; idx < fileList.length; idx++) {
      const file = fileList[idx];
      const defaultDesc = file.name.replace(/\.[^/.]+$/, '');
      const desc = fileList.length === 1
        ? (prompt('Inserisci SOTTOTITOLO / DESCRIZIONE per questo file:', defaultDesc) || defaultDesc)
        : defaultDesc;

      if (statusEl) statusEl.textContent = `Caricamento ${idx + 1}/${fileList.length}: ${file.name}...`;

      const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${currentArea}/${Date.now()}_${cleanName}`;
      const fnCode = typeof sbFetch === 'function' ? sbFetch.toString() : '';
      const supaUrl = (typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL) || (typeof SB_URL !== 'undefined' && SB_URL) || ('https://' + 'ahkokctgjnljbbelridq' + '.supabase.co');
      const supaKey = (typeof SUPABASE_ANON_KEY !== 'undefined' && SUPABASE_ANON_KEY) || (typeof SUPABASE_KEY !== 'undefined' && SUPABASE_KEY) || (typeof SB_KEY !== 'undefined' && SB_KEY) || (fnCode.match(/eyJ[a-zA-Z0-9._-]+/) || [''])[0];
      const tok = (typeof accessToken !== 'undefined' && accessToken) || localStorage.getItem('sb_token') || supaKey;

      const upResp = await fetch(`${supaUrl}/storage/v1/object/archivio_documenti/${storagePath}`, {
        method: 'POST',
        headers: {
          'apikey': supaKey,
          'Authorization': `Bearer ${tok}`,
          'Content-Type': file.type || 'application/octet-stream'
        },
        body: file
      });

      if (!upResp.ok) {
        const errTxt = await upResp.text();
        alert(`Errore upload "${file.name}": ${errTxt}`);
        continue;
      }

      const publicUrl = `${supaUrl}/storage/v1/object/public/archivio_documenti/${storagePath}`;
      await sbFetch('/rest/v1/archivio_nodi', {
        method: 'POST',
        body: JSON.stringify({
          area: currentArea,
          parent_id: parentId,
          tipo: 'file',
          titolo: desc.trim(),
          file_name: file.name,
          file_url: publicUrl
        })
      });
    }
    if (statusEl) statusEl.textContent = '';
    await loadArchivioNodes();
  };
  window.arcRenameNode = async function (id) {
    const node = allNodes.find(n => n.id === id);
    if (!node) return;
    const nuovo = prompt('Rinomina:', node.titolo);
    if (!nuovo || !nuovo.trim() || nuovo.trim() === node.titolo) return;
    await sbFetch(`/rest/v1/archivio_nodi?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ titolo: nuovo.trim() })
    });
    await loadArchivioNodes();
  };

  window.arcDeleteNode = async function (id) {
    const node = allNodes.find(n => n.id === id);
    if (!node) return;
    const msg = node.tipo === 'file'
      ? `Eliminare il file "${node.titolo}"?`
      : `Eliminare "${node.titolo}" e tutto il suo contenuto?`;
    if (!confirm(msg)) return;
    await sbFetch(`/rest/v1/archivio_nodi?id=eq.${id}`, { method: 'DELETE' });
    if (selectedMacroId === id) {
      selectedMacroId = null;
      folderPath = [];
    }
    await loadArchivioNodes();
  };
})();
