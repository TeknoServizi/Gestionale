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
      const fnLower = String(item.file_name || '').toLowerCase();
      const isExcel = /\.(xlsx|xls)$/.test(fnLower);
      const isWord = /\.(docx|doc)$/.test(fnLower);
      const isPpt = /\.(pptx|ppt)$/.test(fnLower);
      const openAction = isFolder
        ? `arcEnterFolder('${item.id}', '${safeTitle}')`
        : isExcel
          ? `arcOpenExcelModal('${item.file_url}', '${safeTitle}')`
          : isWord
            ? `arcOpenWordModal('${item.id}', '${item.file_url}', '${safeTitle}')`
            : isPpt
              ? `arcOpenPptModal('${item.file_url}', '${safeTitle}')`
              : `window.open('${item.file_url}', '_blank')`;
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
                      <button onclick="${openAction}" class="btn ${isFolder ? 'bo' : 'bp'} sm">${isFolder ? 'Apri' : ((isExcel || isWord) ? 'Apri / Modifica' : 'Visualizza')}</button>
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
    function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  window.arcOpenExcelModal = async function (fileUrl, title) {
    try {
      const cdnBase = 'https://' + ['cdn', 'jsdelivr', 'net'].join('.');
      await loadScriptOnce(cdnBase + '/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
      await loadScriptOnce(cdnBase + '/npm/hyperformula@2.7.0/dist/hyperformula.full.min.js');

      const resp = await fetch(fileUrl);
      if (!resp.ok) throw new Error('Impossibile leggere il file Excel');
      const buf = await resp.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellStyles: true, cellNF: true });

      const sheetsData = {};
      wb.SheetNames.forEach(name => {
        const ws = wb.Sheets[name];
        const ref = ws['!ref'] || 'A1:H25';
        const range = XLSX.utils.decode_range(ref);
        const maxR = Math.min(range.e.r, 60);
        const maxC = Math.min(range.e.c, 20);
        const grid = [];
        for (let r = 0; r <= maxR; r++) {
          const row = [];
          for (let c = 0; c <= maxC; c++) {
            const addr = XLSX.utils.encode_cell({ r, c });
            const cell = ws[addr];
            if (!cell) row.push(null);
            else if (cell.f) row.push('=' + cell.f);
            else row.push(cell.v !== undefined ? cell.v : null);
          }
          grid.push(row);
        }
        sheetsData[name] = grid;
      });

      const hf = HyperFormula.buildFromSheets(sheetsData, { licenseKey: 'gpl-v3' });
      let activeSheet = wb.SheetNames[0];

      let modal = document.getElementById('arc-excel-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'arc-excel-modal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.65);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
        document.body.appendChild(modal);
      }

      function renderSheet(sheetName) {
        activeSheet = sheetName;
        const sheetId = hf.getSheetId(sheetName);
        const ws = wb.Sheets[sheetName];
        const grid = sheetsData[sheetName];
        const merges = ws['!merges'] || [];
        const skipMap = new Set();
        const spanMap = {};

        merges.forEach(m => {
          spanMap[`${m.s.r},${m.s.c}`] = { rs: m.e.r - m.s.r + 1, cs: m.e.c - m.s.c + 1 };
          for (let r = m.s.r; r <= m.e.r; r++) {
            for (let c = m.s.c; c <= m.e.c; c++) {
              if (r !== m.s.r || c !== m.s.c) skipMap.add(`${r},${c}`);
            }
          }
        });

        const tabsHtml = wb.SheetNames.map(n => `
          <button data-sh="${n}" class="arc-sh-tab btn ${n === sheetName ? 'bp' : 'bo'} sm">${n}</button>
        `).join('');

              let tableHtml = `<table style="border-collapse:collapse;font-size:12px;width:max-content;min-width:100%;background:#fff">`;
        for (let r = 0; r < grid.length; r++) {
          tableHtml += '<tr>';
          for (let c = 0; c < grid[r].length; c++) {
            if (skipMap.has(`${r},${c}`)) continue;
            const sp = spanMap[`${r},${c}`];
            const attrs = sp ? ` rowspan="${sp.rs}" colspan="${sp.cs}"` : '';
            const addr = XLSX.utils.encode_cell({ r, c });
            const origCell = ws[addr];
            const raw = grid[r][c];
            const isFormula = typeof raw === 'string' && raw.startsWith('=');
            const val = hf.getCellValue({ sheet: sheetId, row: r, col: c });
            const numFmt = origCell && origCell.z ? String(origCell.z) : '';
            const isEuro = numFmt.includes('€') || numFmt.includes('0.00') || numFmt.includes('#,##0');

            let disp = '';
            if (val !== null && val !== undefined && typeof val !== 'object') {
              if (typeof val === 'number' && isEuro) {
                disp = val.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (numFmt.includes('€') ? ' €' : '');
              } else {
                disp = String(val);
              }
            }

            const bgRgb = origCell && origCell.s && origCell.s.fgColor && origCell.s.fgColor.rgb ? '#' + origCell.s.fgColor.rgb.slice(-6) : '';
            const isHighlight = bgRgb && bgRgb.toLowerCase() !== '#ffffff' && bgRgb.toLowerCase() !== '#000000';
            const cellBg = isHighlight ? bgRgb : (isFormula ? '#f8fafc' : '#ffffff');
            const isEditable = !isFormula && (isHighlight || raw === null || typeof raw === 'number' || (typeof raw === 'string' && r >= 1 && c >= 1));

            if (isEditable && !sp) {
              const inpVal = (val !== null && val !== undefined && typeof val !== 'object') ? val : '';
              tableHtml += `<td${attrs} style="border:1px solid #cbd5e1;padding:2px;background:${cellBg}">
                <input data-r="${r}" data-c="${c}" value="${String(inpVal).replace(/"/g, '&quot;')}" style="width:100%;min-width:75px;border:none;background:transparent;font-weight:700;font-size:12px;padding:4px 6px;box-sizing:border-box;text-align:${typeof inpVal === 'number' ? 'right' : 'left'}">
              </td>`;
            } else {
                        const isLongTxt = String(disp || '').length > 35;
          tableHtml += `<td${attrs} style="border:1px solid #cbd5e1;padding:6px 10px;background:${cellBg};font-weight:${isFormula || sp ? '700' : '500'};text-align:${typeof val === 'number' ? 'right' : 'left'};${isLongTxt ? 'min-width:180px;white-space:normal;' : 'white-space:nowrap;'}">${disp}</td>`;
            }
          }
          tableHtml += '</tr>';
        }
        tableHtml += '</table>';

        modal.innerHTML = `
          <div style="background:#fff;border-radius:12px;width:96%;max-width:1180px;max-height:92vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 40px rgba(0,0,0,0.3)">
            <div class="fb" style="padding:12px 16px;background:#1e3a8a;color:#fff;gap:10px">
              <div>
                <b style="font-size:15px">${title}</b>
                <div style="font-size:11px;opacity:0.85">Digita nei campi modificabili (es. celle gialle): i totali si ricalcolano al volo e non viene salvato nulla alla chiusura</div>
              </div>
              <div class="fg" style="gap:8px">
                <button id="arc-xl-reset" class="btn bo sm" style="background:#fff;color:#1e3a8a">↺ Azzera</button>
                <button id="arc-xl-close" class="btn sm" style="background:#ef4444;color:#fff;font-weight:800">✕ Chiudi</button>
              </div>
            </div>
            <div style="padding:8px 16px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;display:flex;gap:8px;flex-wrap:wrap">${tabsHtml}</div>
            <div style="padding:14px;overflow:auto;flex:1">${tableHtml}</div>
          </div>
        `;

        modal.querySelector('#arc-xl-close').onclick = () => modal.remove();
        modal.querySelector('#arc-xl-reset').onclick = () => arcOpenExcelModal(fileUrl, title);
        modal.querySelectorAll('.arc-sh-tab').forEach(btn => {
          btn.onclick = () => renderSheet(btn.getAttribute('data-sh'));
        });
        modal.querySelectorAll('input[data-r]').forEach(inp => {
          inp.onchange = () => {
            const rr = parseInt(inp.getAttribute('data-r'), 10);
            const cc = parseInt(inp.getAttribute('data-c'), 10);
            const rawStr = inp.value.trim().replace(',', '.');
            const parsed = rawStr === '' ? null : (!isNaN(Number(rawStr)) ? Number(rawStr) : inp.value);
            grid[rr][cc] = parsed;
            hf.setCellContents({ sheet: sheetId, row: rr, col: cc }, [[parsed]]);
            renderSheet(activeSheet);
          };
        });
      }

      renderSheet(activeSheet);
    } catch (e) {
      alert('Errore apertura calcolatore Excel: ' + (e.message || e));
    }
  };
    // Visualizzatore PowerPoint (.ppt / .pptx) senza download
  window.arcOpenPptModal = function (fileUrl, title) {
    const viewerUrl = 'https://view.officeapps.' + ['live', 'com'].join('.') + '/op/embed.aspx?src=' + encodeURIComponent(fileUrl);
    let mod = document.getElementById('arc-ppt-modal');
    if (!mod) {
      mod = document.createElement('div');
      mod.id = 'arc-ppt-modal';
      mod.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.78);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
      mod.innerHTML = `
        <div style="background:#fff;width:100%;max-width:1150px;height:90vh;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 45px rgba(0,0,0,0.35)">
          <div class="fb" style="padding:10px 16px;background:#1e3a8a;color:#fff">
            <b id="arc-ppt-title" style="font-size:14px">PRESENTAZIONE POWERPOINT</b>
            <div style="display:flex;gap:8px">
              <a id="arc-ppt-dl" href="#" download class="btn bs sm" style="background:#fff;color:#1e3a8a;font-weight:800">⬇️ Scarica</a>
              <button type="button" onclick="document.getElementById('arc-ppt-modal').style.display='none'" class="btn sm" style="background:#ef4444;color:#fff;font-weight:800">✕ Chiudi</button>
            </div>
          </div>
          <iframe id="arc-ppt-frame" style="flex:1;width:100%;border:none"></iframe>
        </div>`;
      document.body.appendChild(mod);
    }
    document.getElementById('arc-ppt-title').textContent = (title || 'PRESENTAZIONE').toUpperCase();
    document.getElementById('arc-ppt-dl').href = fileUrl;
    document.getElementById('arc-ppt-frame').src = viewerUrl;
    mod.style.display = 'flex';
  };

  // Editor Visuale Word (.docx / .doc) con salvataggio diretto su Supabase Storage
  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  window.arcOpenWordModal = async function (nodeId, fileUrl, title) {
    let mod = document.getElementById('arc-word-modal');
    if (!mod) {
      mod = document.createElement('div');
      mod.id = 'arc-word-modal';
      mod.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.78);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
      mod.innerHTML = `
        <div style="background:#fff;width:100%;max-width:980px;height:90vh;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 45px rgba(0,0,0,0.35)">
          <div class="fb" style="padding:10px 16px;background:#1e3a8a;color:#fff;flex-wrap:wrap;gap:8px">
            <b id="arc-word-title" style="font-size:14px">MODIFICA DOCUMENTO WORD</b>
            <div style="display:flex;gap:8px">
              <a id="arc-word-dl" href="#" download class="btn bo sm" style="background:#fff;color:#1e3a8a;font-weight:800">⬇️ Scarica Originale</a>
              <button type="button" id="arc-word-save" class="btn bs sm" style="font-weight:800">💾 Salva Aggiornamenti</button>
              <button type="button" onclick="document.getElementById('arc-word-modal').style.display='none'" class="btn sm" style="background:#ef4444;color:#fff;font-weight:800">✕ Chiudi</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 14px;background:#f1f5f9;border-bottom:1px solid #cbd5e1">
            <button type="button" class="btn bo sm" onclick="document.execCommand('bold')"><b>G</b></button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('italic')"><i>C</i></button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('underline')"><u>S</u></button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('formatBlock',false,'H2')">Titolo</button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('formatBlock',false,'P')">Testo</button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('insertUnorderedList')">• Elenco</button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('insertOrderedList')">1. Elenco</button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('justifyLeft')">Sinistra</button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('justifyCenter')">Centro</button>
            <button type="button" class="btn bo sm" onclick="document.execCommand('justifyRight')">Destra</button>
          </div>
          <div style="flex:1;overflow:auto;background:#e2e8f0;padding:20px">
            <div id="arc-word-editor" contenteditable="true" style="background:#fff;max-width:794px;min-height:1050px;margin:0 auto;padding:48px 54px;box-shadow:0 4px 16px rgba(0,0,0,0.12);outline:none;font-family:Calibri,Arial,sans-serif;font-size:14px;line-height:1.5;text-transform:none">Caricamento documento...</div>
          </div>
        </div>`;
      document.body.appendChild(mod);
    }

    const ed = document.getElementById('arc-word-editor');
    document.getElementById('arc-word-title').textContent = 'MODIFICA WORD: ' + (title || '').toUpperCase();
    document.getElementById('arc-word-dl').href = fileUrl;
    ed.innerHTML = 'Caricamento documento in corso...';
    mod.style.display = 'flex';

    try {
      await loadScriptOnce('https://cdn.jsdelivr.' + ['net', 'npm', 'mammoth@1.8.0', 'mammoth.browser.min.js'].join('/'));
      const resp = await fetch(fileUrl);
      const ab = await resp.arrayBuffer();
      const res = await window.mammoth.convertToHtml({ arrayBuffer: ab });
      ed.innerHTML = res.value || '<p></p>';
    } catch (e) {
      ed.innerHTML = '<p style="color:#dc2626">Impossibile convertire automaticamente questo file (.doc vecchio formato o protetto). Puoi scaricarlo dal tasto in alto.</p>';
    }

    document.getElementById('arc-word-save').onclick = async function () {
      const btn = this;
      btn.disabled = true;
      btn.textContent = 'Salvataggio...';
      try {
        await loadScriptOnce('https://cdn.jsdelivr.' + ['net', 'npm', 'html-docx-js@0.3.1', 'dist', 'html-docx.js'].join('/'));
        const htmlContent = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.45}</style></head><body>${ed.innerHTML}</body></html>`;
        const docxBlob = window.htmlDocx.asBlob(htmlContent);

        // Ricava il percorso esatto nel bucket Supabase Storage dall'URL pubblico
        const mStorage = String(fileUrl).match(/\/storage\/v1\/object\/public\/([^?]+)/);
        if (!mStorage) throw new Error('Percorso Storage non riconosciuto');
        const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${mStorage[1]}`;
        const upResp = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': 'Bearer ' + (accessToken || SUPABASE_KEY),
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'x-upsert': 'true'
          },
          body: docxBlob
        });
        if (!upResp.ok) throw new Error('Errore upload Storage (' + upResp.status + ')');

        // Aggiorna timestamp e cache-buster sull'URL nel database
        const cleanBase = String(fileUrl).split('?')[0];
        const newUrl = `${cleanBase}?v=${Date.now()}`;
        await sbFetch(`/rest/v1/archivio_nodi?id=eq.${nodeId}`, {
          method: 'PATCH',
          body: JSON.stringify({ file_url: newUrl })
        });
        if (typeof loadArchivioNodes === 'function') await loadArchivioNodes();
        alert('✅ Documento Word aggiornato e salvato con successo!');
        mod.style.display = 'none';
      } catch (err) {
        alert('Errore durante il salvataggio del documento Word: ' + (err.message || err));
      } finally {
        btn.disabled = false;
        btn.textContent = '💾 Salva Aggiornamenti';
      }
    };
  };
})();
