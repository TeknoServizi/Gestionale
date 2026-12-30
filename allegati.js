/* === MODULO ALLEGATI PDF EDITABILI E DOPPIA FIRMA === */
(function initAllegatiModule() {
    const upStyle = document.createElement('style');
  upStyle.textContent = 'body, input:not([list]):not([type="email"]), select, textarea, button, table, td, th, span, div, p, h1, h2, h3, label { text-transform: uppercase !important; } input[type="email"] { text-transform: lowercase !important; }';
  document.head.appendChild(upStyle);
      const vpMeta = document.querySelector('meta[name="viewport"]');
  if (vpMeta) vpMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes');
  const zoomStyle = document.createElement('style');
  zoomStyle.textContent = '#all-pdf-box, #all-pdf-box * { touch-action: pan-x pan-y pinch-zoom !important; }';
  document.head.appendChild(zoomStyle);
  const TEC_MAP = {
    'alessandrorestivo@teknoservizisrl.com': 'Alessandro Restivo',
    'mauroscrimenti@teknoservizisrl.com': 'Mauro Scrimenti'
  };

  let currentPdfBytes = null;
  let currentFields = new Array();
  let currentPlanObj = null;
  let currentClientObj = null;

  const MODULI_PDF = new Array(
    'MPO.pdf',
    'MPO TEKNO.pdf',
    'MS.pdf',
    'PAG BOLLETTA.pdf',
    'IMPIANTO.pdf',
    'INSTALLAZIONE.pdf',
    'INT. A PAGAMENTO.pdf',
    'INT. IN GAR. TEKNO.pdf',
    'RITORNO.pdf',
    'SOPRALLUOGO.pdf',
    'INTERV. TIPROTEGGE LUCE LIGHT.pdf',
    'INTERV. TIPROTEGGE LUCE.pdf',
    'INT. ASSIS. CASA IMPIANTI.pdf',
    'INT. TECNICO 24.7.pdf',
    'INT. ELETTR. EXTRA.pdf',
    'MODULO 1 ACC RIELLO.pdf',
    'MODULO VERBALE INTERVENTO RIELLO.pdf'
  );

  async function loadModuliFromGitHub() {
    return MODULI_PDF.map(name => ({
      name: name,
      download_url: 'moduli/' + encodeURIComponent(name)
    }));
  }
    function buildAllegatoModal() {
    if (document.getElementById('allegato-modal')) return;
    const m = document.createElement('div');
    m.id = 'allegato-modal';
    m.className = 'mbg hidden';
    m.innerHTML = `<div class="mb" style="max-width:960px;width:98%"><div class="fb" style="margin-bottom:8px"><h3 style="font-size:16px">Compila e Firma Allegato PDF</h3><button type="button" onclick="document.getElementById('allegato-modal').classList.add('hidden')" class="btn bo sm">&times;</button></div><div class="fld" style="margin-bottom:8px"><label>Seleziona Modulo Allegato *</label><select id="all-mod-sel" onchange="onSelectModuloPdf()"><option value="">-- Caricamento moduli PDF... --</option></select></div><div id="all-fields-box" style="max-height:54vh;overflow:auto;border:1px solid #cbd5e1;border-radius:8px;padding:8px;background:#e2e8f0;margin-bottom:10px;text-align:center"><p style="font-size:12px;color:var(--m);padding:20px">Seleziona un modulo PDF sopra per visualizzare e compilare il documento.</p></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px"><div><div class="fb" style="margin-bottom:4px"><label style="font-size:12px;font-weight:700">Firma Cliente *</label><button type="button" onclick="clearSigPad('sig-cli')" class="btn bo sm" style="padding:2px 6px;font-size:11px">Pulisci</button></div><canvas id="sig-cli" width="340" height="110" style="width:100%;height:95px;border:1px dashed #64748b;border-radius:8px;background:#fff;touch-action:none"></canvas></div><div><div class="fb" style="margin-bottom:4px"><label style="font-size:12px;font-weight:700">Firma Tecnico *</label><button type="button" onclick="clearSigPad('sig-tec')" class="btn bo sm" style="padding:2px 6px;font-size:11px">Pulisci</button></div><canvas id="sig-tec" width="340" height="110" style="width:100%;height:95px;border:1px dashed #64748b;border-radius:8px;background:#fff;touch-action:none"></canvas></div></div><div class="fg" style="justify-content:flex-end"><button type="button" onclick="document.getElementById('allegato-modal').classList.add('hidden')" class="btn bo">Annulla</button><button type="button" id="btn-save-allegato" onclick="salvaAllegatoFirmato()" class="btn bp">Salva PDF Firmato e Concludi</button></div></div>`;
    document.body.appendChild(m);
    setupSigPad('sig-cli');
    setupSigPad('sig-tec');
  }
  function buildFullscreenSigModal() {
    if (document.getElementById('fs-sig-modal')) return;
    const fm = document.createElement('div');
    fm.id = 'fs-sig-modal';
    fm.className = 'mbg hidden';
    fm.style.zIndex = '99999';
    fm.innerHTML = `<div class="mb" style="max-width:98vw;width:98vw;padding:12px;background:#fff"><div class="fb" style="margin-bottom:8px"><h3 id="fs-sig-title" style="font-size:16px">Firma</h3><button type="button" onclick="document.getElementById('fs-sig-modal').classList.add('hidden')" class="btn bo sm">&times;</button></div><p style="font-size:12px;color:var(--m);margin-bottom:8px">Ruota lo smartphone in orizzontale (o firma comodamente nello spazio qui sotto con il dito):</p><canvas id="fs-sig-canvas" width="760" height="280" style="width:100%;height:48vh;border:2px dashed #2563eb;border-radius:10px;background:#f8fafc;touch-action:none;display:block;margin-bottom:10px"></canvas><div class="fg" style="justify-content:space-between"><button type="button" onclick="clearSigPad('fs-sig-canvas')" class="btn bo">Pulisci</button><div class="fg"><button type="button" onclick="document.getElementById('fs-sig-modal').classList.add('hidden')" class="btn bo">Annulla</button><button type="button" onclick="confirmFullscreenSig()" class="btn bp">Conferma Firma</button></div></div></div>`;
    document.body.appendChild(fm);
    bindCanvasDraw('fs-sig-canvas');
  }
  function bindCanvasDraw(id) {
    const cv = document.getElementById(id);
    if (!cv || cv.dataset.bound) return;
    cv.dataset.bound = '1';
    const ctx = cv.getContext('2d');
    ctx.lineWidth = id === 'fs-sig-canvas' ? 3.2 : 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    let drawing = false;
    cv.dataset.signed = '';
    function getPos(e) {
      const r = cv.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return { x: (t.clientX - r.left) * (cv.width / r.width), y: (t.clientY - r.top) * (cv.height / r.height) };
    }
    function start(e) { e.preventDefault(); drawing = true; cv.dataset.signed = '1'; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
    function move(e) { if (!drawing) return; e.preventDefault(); const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    function end() { drawing = false; }
    cv.addEventListener('mousedown', start); cv.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
    cv.addEventListener('touchstart', start, { passive: false }); cv.addEventListener('touchmove', move, { passive: false }); cv.addEventListener('touchend', end);
  }
  window.openFullscreenSig = function (targetId, label) {
    buildFullscreenSigModal();
    window._fsTargetSigId = targetId;
    document.getElementById('fs-sig-title').textContent = label || 'Inserisci Firma';
    clearSigPad('fs-sig-canvas');
    const fm = document.getElementById('fs-sig-modal');
    document.body.appendChild(fm);
    fm.classList.remove('hidden');
  };
  window.confirmFullscreenSig = function () {
    const src = document.getElementById('fs-sig-canvas');
    const dst = document.getElementById(window._fsTargetSigId);
    if (!src || !dst || !src.dataset.signed) return alert('Disegna prima la firma nello spazio bianco!');
    const ctx = dst.getContext('2d');
    ctx.clearRect(0, 0, dst.width, dst.height);
    ctx.drawImage(src, 0, 0, dst.width, dst.height);
    dst.dataset.signed = '1';
    document.getElementById('fs-sig-modal').classList.add('hidden');
  };
    function setupSigPad(id) {
    const cv = document.getElementById(id);
    if (!cv) return;
    cv.style.cursor = 'pointer';
    const openFn = function (e) {
      e.preventDefault();
      const label = id === 'sig-cli' ? 'Firma del Cliente' : 'Firma del Tecnico';
      openFullscreenSig(id, label);
    };
    cv.addEventListener('touchstart', openFn, { passive: false });
    cv.addEventListener('click', openFn);
  }
  window.clearSigPad = function (id) {
    const cv = document.getElementById(id);
    if (!cv) return;
    cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    cv.dataset.signed = '';
  };
  function autoValueForField(fieldName, c, p, zone = '', rectWidth = 999) {
    const n = fieldName.toLowerCase().replace(/[^a-z0-9àèéìòù.]/g, '');
    const fullName = new Array(c.ragione_sociale, c.nome_cognome).filter(Boolean).join(' ');
    const tecName = p && p.tecnico_email ? (TEC_MAP[p.tecnico_email] || p.tecnico_email) : (currentUser ? (TEC_MAP[currentUser.email] || currentUser.email) : '');
    const rawDate = (p && p.data_appuntamento) ? p.data_appuntamento : todayStr;
    const dParts = rawDate.split('-');
    const gg = dParts[2] || '', mm = dParts[1] || '', aa = dParts[0] ? dParts[0].slice(-2) : '';
    const dataShort = dParts.length === 3 ? `${gg}/${mm}/${aa}` : rawDate;
    const partsNome = (c.nome_cognome || '').trim().split(/\s+/);
    const cognome = c.ragione_sociale ? '' : (partsNome.slice(1).join(' ') || partsNome[0] || '');
    const nome = c.ragione_sociale ? '' : (partsNome.length > 1 ? partsNome[0] : '');
    const upField = fieldName.toUpperCase().trim();
    if (upField === 'DATA MANUTENZIONE') return '';
    if (upField === 'SQUADRA.NOMECOMPLETO') return tecName;
    if (upField === 'APPUNTAMENTO.NUMEROINTERVENTO' || upField === 'N.INTERVENTO' || upField === 'N_INTERVENTO') {
   const mInt = ((currentPlanObj && currentPlanObj.descrizione_lavoro) || '').match(/^\[N\.INT:\s*([^\]]+)\]/i);
   return mInt ? mInt[1].trim() : '';
 }
    if (upField === 'CLIENTE.CODICECATASTALEIMPIANTOTERMICO' || n.includes('codicecatastaleimpiantotermico') || n.includes('codicecatastale')) {
    const mCat = ((c && c.note) || '').match(/^\[COD\.CAT:\s*([^\]]+)\]/i);
    return mCat ? mCat[1].trim() : '';
    }
    if (zone === 'orario' || zone === 'durezza' || zone === 'data_inst' || zone === 'raccomanda' || n.includes('palazzo') || n.includes('scala') || n.includes('interno') || n.includes('potenza') || n.includes('orainiz') || n.includes('orafin') || n.includes('arrivo') || n.includes('partenza') || n === 'ora' || n.includes('durezza') || n.includes('install') || n.includes('raccomand') || n.includes('entro') || n.includes('prossim') || n.includes('scad')) return '';
    if (zone === 'gt' || n === 'gt' || n.includes('gruppotermico')) return '1';
    if (zone === 'data_gg') return gg;
    if (zone === 'data_mm') return mm;
    if (zone === 'data_aa') return aa;

        if (zone === 'impresa' || n.includes('manutent') || n.includes('installat') || n.includes('impresa')) {
      if (n.includes('piva') || n.includes('iva')) return '07317610827';
      if (n.includes('indiriz') || n.includes('via')) return "Piazza San Francesco d'Assisi, 2";
      if (n.includes('comun') || n.includes('citt') || n.includes('localit')) return 'Termini Imerese';
      if (n.includes('prov')) return 'PA';
      if (n.includes('cap')) return '90018';
      if (rectWidth < 65 || n === 'n' || n.endsWith('.n') || n.endsWith('_n') || n.includes('civico') || n.length <= 2) return '';
      return 'TEKNO SERVIZI SRL';
    }
    if (zone === 'foglio' || n.includes('foglio')) return c.catasto_foglio || c.foglio || '';
    if (zone === 'particella' || n.includes('particella') || n.includes('mappale') || n === 'part') return c.catasto_particella || c.particella || '';
    if (zone === 'subalterno' || n.includes('subalterno') || n.includes('subcat') || n === 'sub') return c.catasto_subalterno || c.subalterno || '';
    if (n.includes('catast') && !n.includes('dati')) return c.codice_catasto || '';
    if (n === 'pod' || n.includes('codicepod')) return c.pod || '';
    if (n === 'pdr' || n.includes('codicepdr')) return c.pdr || '';
    if (n.includes('edison')) return c.codice_edison || '';
    if (n.includes('amg')) return c.codice_amg || '';
    if (n.includes('bollino')) return c.bollino_numero || '';
    if (zone === 'tecnico' || n.includes('tecnic') || n.includes('operatore')) return tecName;
    if (n.includes('controllo') || (n.includes('data') && !n.includes('nascita') && !n.includes('install') && !n.includes('scad'))) return dataShort;

        if (zone === 'fabbricante' || n.includes('fabbricante') || n.includes('marca')) return c.marca_caldaia || c.marca || c.fabbricante || c.caldaia_marca || c.marca_generatore || c.generatore_marca || c.brand || '';
    if (zone === 'modello' || n.includes('modello')) return c.modello_caldaia || c.modello || c.caldaia_modello || '';
    if (zone === 'matricola' || n.includes('matricola')) return c.matricola_caldaia || c.matricola || c.caldaia_matricola || '';

    if (n.includes('ragione')) return c.ragione_sociale || '';
    if (n.includes('cognome')) return cognome;
    if (n.includes('nome')) return nome;
    if (n.includes('cf') || n.includes('fiscale')) return c.codice_fiscale || c.partita_iva || '';
    if (n.includes('piva') || n.includes('partitaiva')) return c.partita_iva || '';
    if (n.includes('sdi') || n.includes('univoco')) return c.codice_sdi || '';
    if (n.includes('mail') || n.includes('pec')) return c.email || c.pec || '';
    if (n === 'n' || n.endsWith('.n') || n.endsWith('_n') || n.includes('civico')) return '';
    if (n.includes('indiriz') || n.includes('via')) return c.indirizzo || '';
    if (n.includes('cap')) return c.cap || '';
    if (n.includes('comun') || n.includes('citt') || n.includes('localit')) return c.citta || '';
    if (n.includes('prov') && !n.includes('prova')) return (c.provincia || '').toUpperCase();
    if (n.includes('tel') || n.includes('cell') || n.includes('mobile')) return c.telefono || '';
    if (n.includes('utente') || n.includes('responsabil') || n.includes('sottoscritt') || n === 'cliente') return fullName;
    return '';
  }
  window.openAllegatoModal = async function (planId = null, clientId = null) {
    buildAllegatoModal();
    clearSigPad('sig-cli');
    clearSigPad('sig-tec');
    currentPlanObj = null;
    currentClientObj = {};

    const m = document.getElementById('allegato-modal');
    document.body.appendChild(m);
    m.classList.remove('hidden');

    if (planId && typeof sbFetch === 'function') {
      const pRows = await sbFetch('/rest/v1/planning?id=eq.' + encodeURIComponent(planId) + '&limit=1');
      if (Array.isArray(pRows) && pRows[0]) currentPlanObj = pRows[0];
    }
    const cid = clientId || (currentPlanObj ? currentPlanObj.cliente_id : (typeof selectedClientId !== 'undefined' ? selectedClientId : null));
    if (cid && typeof sbFetch === 'function') {
      const cRows = await sbFetch('/rest/v1/clienti?id=eq.' + encodeURIComponent(cid) + '&limit=1');
      if (Array.isArray(cRows) && cRows[0]) currentClientObj = cRows[0];
    }

    const sel = document.getElementById('all-mod-sel');
    const list = await loadModuliFromGitHub();
    sel.innerHTML = '<option value="">-- Seleziona Allegato PDF (' + list.length + ' disponibili) --</option>' +
      list.map(f => `<option value="${esc(f.download_url)}">${esc(f.name.replace(/\.pdf$/i, ''))}</option>`).join('');
  };
  window.onSelectModuloPdf = async function () {
    const url = document.getElementById('all-mod-sel').value;
    const box = document.getElementById('all-fields-box');
    if (!url) { box.innerHTML = ''; return; }
    box.innerHTML = '<p style="font-size:12px;color:var(--m);padding:20px">Caricamento foglio PDF in corso...</p>';
    try {
      if (!window.PDFLib) {
        await new Promise((ok, ko) => {
          const s = document.createElement('script');
          s.src = ['https:/', 'cdnjs' + '.cloudflare.com', 'ajax', 'libs', 'pdf-lib', '1.17.1', 'pdf-lib.min.js'].join('/');
          s.onload = ok; s.onerror = ko;
          document.head.appendChild(s);
        });
      }
      if (!window.pdfjsLib) {
        await new Promise((ok, ko) => {
          const s = document.createElement('script');
          s.src = ['https:/', 'cdnjs' + '.cloudflare.com', 'ajax', 'libs', 'pdf.js', '3.11.174', 'pdf.min.js'].join('/');
          s.onload = ok; s.onerror = ko;
          document.head.appendChild(s);
        });
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = ['https:/', 'cdnjs' + '.cloudflare.com', 'ajax', 'libs', 'pdf.js', '3.11.174', 'pdf.worker.min.js'].join('/');
      }
      const resp = await fetch(url);
      currentPdfBytes = await resp.arrayBuffer();
      const pdfDoc = await PDFLib.PDFDocument.load(currentPdfBytes);
      const form = pdfDoc.getForm();
      const fields = form.getFields();
      const pages = pdfDoc.getPages();
      currentFields = new Array();
      const widgetMap = new Array();
      fields.forEach((f, idx) => {
        const name = f.getName();
        const type = f.constructor.name;
        let isFixedLabel = false;
        try { if (f.isReadOnly && f.isReadOnly()) isFixedLabel = true; } catch (e) {}
        if (type === 'PDFTextField') {
          try {
            const existing = (f.getText() || '').trim();
            const rawV = f.acroField.dict.get(PDFLib.PDFName.of('V'));
            const rawDV = f.acroField.dict.get(PDFLib.PDFName.of('DV'));
            if (existing.length > 0 || rawV || rawDV) isFixedLabel = true;
          } catch (e) {}
        }
        const upName = name.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (upName.startsWith('LBL') || upName === 'NINTERVENTO' || upName === 'EMAIL' || upName === 'FOGLIO' || upName === 'PART' || upName === 'SUB') {
          isFixedLabel = true;
        }
        currentFields.push({ name, type, isFixedLabel });
        if (isFixedLabel) return;
        const widgets = f.acroField.getWidgets();
        widgets.forEach(w => {
          const rect = w.getRectangle();
          const pRef = w.P();
          let pIdx = 0;
          if (pRef) {
            const found = pages.findIndex(pg => pg.ref === pRef);
            if (found >= 0) pIdx = found;
          }
          widgetMap.push({ idx, name, type, pIdx, rect });
        });
      });
      const pdfJsDoc = await window.pdfjsLib.getDocument({ data: currentPdfBytes.slice(0) }).promise;
      box.innerHTML = '';
      for (let p = 1; p <= pdfJsDoc.numPages; p++) {
        const page = await pdfJsDoc.getPage(p);
        const baseVp = page.getViewport({ scale: 1 });
                const targetW = window.innerWidth < 768 ? 780 : Math.min(860, Math.max(620, box.clientWidth - 20));
        const scale = targetW / baseVp.width;
        const dpr = Math.max(window.devicePixelRatio || 1, 2.5);
        const vp = page.getViewport({ scale: scale * dpr });
        const pageWrap = document.createElement('div');
        pageWrap.style.cssText = `position:relative;width:${targetW}px;height:${baseVp.height * scale}px;margin:0 auto 14px auto;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.18)`;
        const cv = document.createElement('canvas');
        cv.width = vp.width;
        cv.height = vp.height;
        cv.style.cssText = 'display:block;width:100%;height:100%';
        pageWrap.appendChild(cv);
        box.appendChild(pageWrap);
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        const textContent = await page.getTextContent();
        const labels = textContent.items.map(it => ({
          str: (it.str || '').trim(),
          x: it.transform[4],
          y: it.transform[5]
        })).filter(it => it.str.length > 0);

        const impresaLbl = labels.find(l => l.str.toLowerCase().includes('impresa manutentrice'));
        const docTecLbl = labels.find(l => l.str.toLowerCase().includes('documentazione tecnica'));
        const tecLbl = labels.find(l => l.y < 280 && l.str.toLowerCase().includes('tecnico'));
        const dataCtrlLbl = labels.find(l => l.str.toLowerCase().includes('presente controllo') || l.str.toLowerCase().includes('data del presente'));
        const raccLbl = labels.find(l => l.y < 320 && (l.str.toLowerCase().includes('entro') || l.str.toLowerCase().includes('raccomanda')));
        const oraLbl = labels.find(l => l.str.toLowerCase().includes('orario') || l.str.toLowerCase().includes('arrivo/partenza'));
        const gtLbl = labels.find(l => l.str.toLowerCase().includes('gruppo termico gt'));
        const dataInstLbl = labels.find(l => l.str.toLowerCase().includes('data installazione'));
        const fabLbl = labels.find(l => l.str.toLowerCase() === 'fabbricante');
        const modLbl = labels.find(l => l.str.toLowerCase() === 'modello');
        const matLbl = labels.find(l => l.str.toLowerCase() === 'matricola');
        const foglioLbl = labels.find(l => l.str.toUpperCase() === 'FOGLIO');
        const partLbl = labels.find(l => l.str.toUpperCase().startsWith('PART'));
        const subLbl = labels.find(l => l.str.toUpperCase() === 'SUB');

     const dateBoxes = dataCtrlLbl ? widgetMap.filter(w => w.pIdx === p - 1 && Math.abs((w.rect.y + w.rect.height / 2) - dataCtrlLbl.y) < 18 && w.rect.x > dataCtrlLbl.x && w.rect.x < dataCtrlLbl.x + 210).sort((a, b) => a.rect.x - b.rect.x) : new Array();
     const hourBoxes = oraLbl ? widgetMap.filter(w => w.pIdx === p - 1 && Math.abs((w.rect.y + w.rect.height / 2) - oraLbl.y) < 18 && w.rect.x >= oraLbl.x - 10).sort((a, b) => a.rect.x - b.rect.x) : new Array();
        function detectZone(w) {
          const rect = w.rect;
          const cy = rect.y + rect.height / 2;
          const dIdx = dateBoxes.indexOf(w);
          if (dIdx === 0) return 'data_gg';
          if (dIdx === 1) return 'data_mm';
          if (dIdx === 2) return 'data_aa';
          if (hourBoxes.includes(w)) return 'orario';
          if (dataInstLbl && Math.abs(cy - dataInstLbl.y) < 9 && rect.x > dataInstLbl.x) return 'data_inst';
          if (fabLbl && Math.abs(cy - fabLbl.y) < 12 && rect.x > fabLbl.x && rect.width > 50) return 'fabbricante';
          if (modLbl && Math.abs(cy - modLbl.y) < 12 && rect.x > modLbl.x && rect.width > 50) return 'modello';
          if (matLbl && Math.abs(cy - matLbl.y) < 12 && rect.x > matLbl.x && rect.width > 50) return 'matricola';
          if (gtLbl && Math.abs(cy - gtLbl.y) < 8 && rect.x > gtLbl.x && rect.width < 32) return 'gt';
          if (foglioLbl && Math.abs(cy - foglioLbl.y) < 9 && rect.x > foglioLbl.x + 25) return 'foglio';
          if (partLbl && Math.abs(cy - partLbl.y) < 9 && rect.x > partLbl.x + 25) return 'particella';
          if (partLbl && (partLbl.y - cy) > 6 && (partLbl.y - cy) < 55 && rect.x > partLbl.x + 10 && rect.x < partLbl.x + 160) return 'subalterno';
          if (impresaLbl && cy <= impresaLbl.y + 12 && (!docTecLbl || cy >= docTecLbl.y + 8)) return 'impresa';
          if (raccLbl && Math.abs(cy - raccLbl.y) < 22 && rect.x > raccLbl.x) return 'raccomanda';
          if (tecLbl && Math.abs(cy - tecLbl.y) < 40 && rect.width > 120) return 'tecnico';
          return '';
        }
        function detectLabelNearRect(rect) {
          const cx = rect.x;
          const cy = rect.y + rect.height / 2;
          const nearLeft = labels
            .filter(l => Math.abs(l.y - cy) < 10 && l.x <= cx + 4 && cx - l.x < 170)
            .sort((a, b) => (cx - a.x) - (cx - b.x));
          return nearLeft.slice(0, 2).map(l => l.str).reverse().join(' ');
        }

        const pageWidgets = widgetMap.filter(w => w.pIdx === p - 1);
        pageWidgets.forEach(w => {
          const left = w.rect.x * scale;
          const top = (baseVp.height - w.rect.y - w.rect.height) * scale;
          const width = Math.max(13, w.rect.width * scale);
          const height = Math.max(13, w.rect.height * scale);
          const zone = detectZone(w);
          const nearTxt = detectLabelNearRect(w.rect);
          // Esclude le 5 caselle-etichetta con testo grigio interno (FOGLIO, PART, SUB, N.INTERVENTO, EMAIL)
          const upN = (w.name || '').toUpperCase();
          if (upN === 'TEXTBOX1' || upN === 'TEXTBOX2' || upN === 'TEXTBOX146' || upN === 'TEXTBOX147' || upN === 'TEXTBOX148' || upN === 'TEXTBOX149' || upN === 'TEXTBOX151' || upN === 'TEXTBOX152' || upN === 'TEXTBOX153' || upN === 'APPUNTAMENTO.ID' || upN === 'IDINTERVENTO' || upN === 'PAG' || upN === 'PAG_2') return;
          const nearLow = nearTxt.toLowerCase();
                    const hasKwRight = labels.some(l => l.str.toLowerCase().includes('kw') && Math.abs(l.y - (w.rect.y + w.rect.height / 2)) < 12 && l.x >= w.rect.x + w.rect.width - 2 && l.x - (w.rect.x + w.rect.width) < 35);
          const isDurezzaBox = hasKwRight || nearLow.includes('durezza') || nearLow.includes('pot.') || nearLow.includes('focolare') || nearLow.includes('utile') || nearLow.includes('kw') || upN.includes('DUREZZA') || upN.includes('POT');
          const isTextSmall = isDurezzaBox || zone.startsWith('data_') || zone === 'orario' || zone === 'gt' || zone === 'durezza';
          const isSmallBox = !isTextSmall && (w.type === 'PDFCheckBox' || (w.rect.width <= 19 && w.rect.height <= 19));
          if (isSmallBox) {
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'all-f-inp';
            cb.dataset.idx = w.idx;
            cb.dataset.isBox = '1';
            cb.title = nearTxt || w.name;
            cb.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${height}px;margin:0;cursor:pointer;accent-color:#0f172a;z-index:12`;
            pageWrap.appendChild(cb);
          } else {
           let pre = zone ? autoValueForField(w.name, currentClientObj, currentPlanObj, zone, w.rect.width) : autoValueForField(w.name, currentClientObj, currentPlanObj, '', w.rect.width);
if (!zone && !pre && nearTxt) pre = autoValueForField(nearTxt, currentClientObj, currentPlanObj, '', w.rect.width);
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'all-f-inp';
            inp.dataset.idx = w.idx;
            inp.dataset.fname = w.name;
            inp.value = pre;
            inp.title = w.name;
            inp.dataset.near = nearTxt || '';
                        inp.style.textTransform = 'uppercase';
            inp.oninput = function () {
              inp.value = inp.value.toUpperCase();
              document.querySelectorAll(`.all-f-inp[data-idx="${w.idx}"]`).forEach(el => { if (el !== inp) el.value = inp.value; });
            };
            const fSize = Math.max(9, Math.min(12.5, height * 0.72));
            inp.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${height}px;padding:0 2px;margin:0;border:1px solid rgba(37,99,235,0.45);background:rgba(239,246,255,0.75);color:#0f172a;font-size:${fSize}px;font-weight:600;border-radius:2px;box-sizing:border-box;text-align:${isTextSmall ? 'center' : 'left'};z-index:10`;
            pageWrap.appendChild(inp);
          }
        });
      }
    } catch (err) {
      box.innerHTML = '<p style="font-size:12px;color:#dc2626;padding:12px">Errore caricamento PDF: ' + esc(err.message) + '</p>';
    }
  };
  window.salvaAllegatoFirmato = async function () {
    if (!currentPdfBytes) return alert('Seleziona prima un modulo allegato!');
    const cvCli = document.getElementById('sig-cli');
    const cvTec = document.getElementById('sig-tec');
    if (!cvCli.dataset.signed || !cvTec.dataset.signed) {
      return alert('Inserisci sia la Firma del Cliente sia la Firma del Tecnico prima di salvare!');
    }
    const btn = document.getElementById('btn-save-allegato');
    btn.disabled = true;
    btn.textContent = 'Generazione PDF firmato...';

    try {
      const pdfDoc = await PDFLib.PDFDocument.load(currentPdfBytes);
      const form = pdfDoc.getForm();
      document.querySelectorAll('.all-f-inp').forEach(inp => {
        const meta = currentFields[parseInt(inp.dataset.idx, 10)];
        if (!meta) return;
        try {
                  if (meta.type === 'PDFCheckBox') {
            const cb = form.getCheckBox(meta.name);
            if (inp.checked) cb.check(); else cb.uncheck();
          } else {
            const tf = form.getTextField(meta.name);
            tf.setText(inp.dataset.isBox === '1' ? (inp.checked ? 'X' : '') : (inp.value || ''));
          }
        } catch (e) {}
      });

      const cliPng = await pdfDoc.embedPng(cvCli.toDataURL('image/png'));
      const tecPng = await pdfDoc.embedPng(cvTec.toDataURL('image/png'));
      const pages = pdfDoc.getPages();
      const lastPage = pages[pages.length - 1];
      const { width } = lastPage.getSize();
      lastPage.drawImage(cliPng, { x: width * 0.14, y: 38, width: 135, height: 42 });
      lastPage.drawImage(tecPng, { x: width * 0.62, y: 38, width: 135, height: 42 });
      try { form.flatten(); } catch (e) {}

      const finalBytes = await pdfDoc.save();
      const blob = new Blob([finalBytes], { type: 'application/pdf' });
      const selEl = document.getElementById('all-mod-sel');
      const modTitle = selEl.options[selEl.selectedIndex].text.replace(/[^a-zA-Z0-9_-]/g, '_');
      const cid = currentClientObj.id || 'generico';
      const cleanPart = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
      const numInp = Array.from(document.querySelectorAll('.all-f-inp')).find(el => {
        const meta = (typeof currentFields !== 'undefined' && currentFields[parseInt(el.dataset.idx, 10)]) || {};
        const k = String(meta.name || '').trim().toLowerCase();
        return k === 'appuntamento.numerointervento' || k.includes('numerointervento');
      });
      const rawNum = (numInp && numInp.value) || (currentPlanObj && (currentPlanObj.numero_intervento || currentPlanObj.num_intervento)) || '';
      const nIntPart = cleanPart(rawNum);
      const tipoPart = cleanPart((currentPlanObj && currentPlanObj.tipologia) || modTitle);
      const cliObj = currentClientObj || (currentPlanObj && currentPlanObj.clienti) || {};
      const cliPart = cleanPart([cliObj.ragione_sociale, cliObj.nome_cognome].filter(Boolean).join('_'));
      const baseParts = [nIntPart, tipoPart, cliPart].filter(Boolean);
      const fileName = `${baseParts.length ? baseParts.join('_') : modTitle + '_' + Date.now()}.pdf`;
      const storagePath = `${cid}/${fileName}`;

      const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/allegati-interventi/${storagePath}`, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + accessToken, 'Content-Type': 'application/pdf', 'x-upsert': 'true' },
        body: blob
      });
      if (!upRes.ok) throw new Error('Errore upload PDF su Storage');

      document.getElementById('allegato-modal').classList.add('hidden');

            if (cid && cid !== 'generico') {
        window.selectedClientId = cid;
        const mInt = document.getElementById('intervento-modal');
        if (mInt) {
          document.body.appendChild(mInt);
          const fInt = document.getElementById('intervento-form');
          fInt.reset();
          document.getElementById('i-id').value = '';
          document.getElementById('i-data').value = (currentPlanObj && currentPlanObj.data_appuntamento) || todayStr;
          const tecMail = (currentPlanObj && currentPlanObj.tecnico_email) || (currentUser ? currentUser.email : '');
          if (document.getElementById('i-tecnico')) document.getElementById('i-tecnico').value = TEC_MAP[tecMail] || tecMail;

          // Raccoglie solo le note scritte dal tecnico sull'allegato (Osservazioni, Raccomandazioni, Prescrizioni)
          const noteParts = [];
          document.querySelectorAll('.all-f-inp').forEach(el => {
            if (el.type === 'checkbox') return;
            const val = (el.value || '').trim();
            if (!val) return;
            const lbl = ((el.dataset.near || '') + ' ' + (el.dataset.fname || '')).toLowerCase();
            if (lbl.includes('osservazion') || lbl.includes('raccomandazion') || lbl.includes('prescrizion') || lbl.includes('note') || lbl.includes('descrizion')) {
              const prefix = lbl.includes('osservazion') ? 'Osservazioni: ' : (lbl.includes('raccomandazion') ? 'Raccomandazioni: ' : (lbl.includes('prescrizion') ? 'Prescrizioni: ' : ''));
              if (!noteParts.includes(prefix + val)) noteParts.push(prefix + val);
            }
          });
       const modSel = document.getElementById('all-mod-sel');
       const modLabel = (modSel && modSel.selectedIndex > 0 ? modSel.options[modSel.selectedIndex].text.trim() : 'MPO').toUpperCase();
       const inpDesc = document.getElementById('i-desc');
       if (inpDesc) {
         inpDesc.value = noteParts.length ? noteParts.join(' - ').toUpperCase() : '';
         inpDesc.readOnly = true;
         inpDesc.style.backgroundColor = '#f1f5f9';
       }
       const inpData = document.getElementById('i-data');
       const inpTec = document.getElementById('i-tecnico');
       const inpFile = document.getElementById('i-file');
       if (inpData) { inpData.readOnly = true; inpData.disabled = true; }
       if (inpTec) { inpTec.readOnly = true; inpTec.disabled = true; }
       if (inpFile) { inpFile.disabled = true; }

       const selTec = document.getElementById('i-tipo-tec');
       const selEdi = document.getElementById('i-tipo-edi');
       const selAmg = document.getElementById('i-tipo-amg');
       const inpImp = document.getElementById('i-imp');
       const chkPag = document.getElementById('i-pag');

       if (selTec) {
         let opt = Array.from(selTec.options).find(o => o.value.toUpperCase() === modLabel || o.text.trim().toUpperCase() === modLabel);
         if (!opt) {
           opt = new Option(modLabel, modLabel, true, true);
           selTec.add(opt);
         }
         selTec.value = opt.value;
         selTec.disabled = true;
       }
       if (selEdi) { selEdi.value = ''; selEdi.disabled = true; }
       if (selAmg) { selAmg.value = ''; selAmg.disabled = true; }
       if (inpImp) { inpImp.value = ''; inpImp.disabled = true; }
       if (chkPag) { chkPag.checked = false; chkPag.disabled = true; }
          window.pendingSignedAllegato = { url: storagePath, nome: fileName, clienteId: cid, modLabel, planId: currentPlanObj ? currentPlanObj.id : null };
          mInt.classList.remove('hidden');
        }
      }
    } catch (err) {
      alert('Errore: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Salva PDF Firmato e Concludi';
    }
  };

  document.addEventListener('submit', async function (e) {
    if (e.target && e.target.id === 'intervento-form' && window.pendingSignedAllegato) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const att = window.pendingSignedAllegato;
      window.pendingSignedAllegato = null;
      const selTec = document.getElementById('i-tipo-tec');
      const selEdi = document.getElementById('i-tipo-edi');
      const selAmg = document.getElementById('i-tipo-amg');
      const inpImp = document.getElementById('i-imp');
      const chkPag = document.getElementById('i-pag');
      if (selTec) selTec.disabled = false;
      if (selEdi) selEdi.disabled = false;
      if (selAmg) selAmg.disabled = false;
      if (inpImp) inpImp.disabled = false;
      if (chkPag) chkPag.disabled = false;
      const inpData = document.getElementById('i-data');
      const inpTec = document.getElementById('i-tecnico');
      const inpFile = document.getElementById('i-file');
      if (inpData) inpData.disabled = false;
      if (inpTec) inpTec.disabled = false;
      if (inpFile) inpFile.disabled = false;
      const subBtn = document.getElementById('btn-si') || e.target.querySelector('button[type="submit"]');
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = 'Salvataggio...'; }
      try {
        const tipologia = (selTec && selTec.value) ? selTec.value : att.modLabel;
        const descVal = (document.getElementById('i-desc') ? document.getElementById('i-desc').value : '').trim();
        const dataVal = document.getElementById('i-data') ? document.getElementById('i-data').value : todayStr;
        const tecVal = document.getElementById('i-tecnico') ? document.getElementById('i-tecnico').value.trim() : '';

        await sbFetch('/rest/v1/interventi', {
          method: 'POST',
          body: JSON.stringify({
            cliente_id: att.clienteId,
            data_intervento: dataVal,
            tecnico_email: tecVal,
            tipologia: tipologia,
            importo: null,
            pagato: false,
            descrizione: descVal,
            allegato_url: att.url,
            allegato_nome: att.nome
          })
        });

        // Scarico automatico ricambi dal magazzino se menzionati nella descrizione del tecnico
        if (descVal && typeof sbFetch === 'function') {
          const mag = await sbFetch('/rest/v1/magazzino?select=id,codice_interno,codice_fornitore,nome,giacenza');
          if (Array.isArray(mag)) {
            const lowDesc = descVal.toLowerCase();
            for (const art of mag) {
              const nomeArt = (art.nome || '').trim().toLowerCase();
              const codInt = (art.codice_interno || '').trim().toLowerCase();
              const codFor = (art.codice_fornitore || '').trim().toLowerCase();
              if ((nomeArt.length >= 3 && lowDesc.includes(nomeArt)) || (codInt.length >= 3 && lowDesc.includes(codInt)) || (codFor.length >= 3 && lowDesc.includes(codFor))) {
                const newGiac = Math.max(0, (Number(art.giacenza) || 0) - 1);
                await sbFetch('/rest/v1/magazzino?id=eq.' + art.id, {
                  method: 'PATCH',
                  body: JSON.stringify({ giacenza: newGiac })
                });
              }
            }
          }
        }
        if (att.planId && typeof togglePlan === 'function') {
          await togglePlan(att.planId, 'completato');
        }
        document.getElementById('intervento-modal').classList.add('hidden');
        if (typeof loadInterventi === 'function') await loadInterventi(att.clienteId);
             showSendAllegatoModal(att);
      } catch (err) {
        alert('Errore durante il salvataggio: ' + err.message);
      } finally {
        if (subBtn) { subBtn.disabled = false; subBtn.textContent = 'Salva'; }
      }
    }
  }, true);
    // Sblocca i campi quando l'ufficio modifica un rigo dallo storico e mantiene selezionato MPO
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const onc = btn.getAttribute('onclick') || '';
    if (onc.includes('openInterventoModal')) {
      setTimeout(() => {
        if (window.pendingSignedAllegato) return;
        ['i-data', 'i-tecnico', 'i-tipo-tec', 'i-tipo-edi', 'i-tipo-amg', 'i-imp', 'i-pag', 'i-file', 'i-desc'].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          el.disabled = false;
          el.readOnly = false;
          if (id === 'i-desc') el.style.backgroundColor = '';
        });
        const card = btn.closest('.card, .item, div');
        const badge = card ? card.querySelector('.badge, span') : null;
        const selTec = document.getElementById('i-tipo-tec');
        if (selTec && !selTec.value && badge) {
          const tip = badge.textContent.trim().toUpperCase();
          if (tip && !tip.includes('202')) {
            let opt = Array.from(selTec.options).find(o => o.value.toUpperCase() === tip || o.text.trim().toUpperCase() === tip);
            if (!opt) { opt = new Option(tip, tip, true, true); selTec.add(opt); }
            selTec.value = opt.value;
          }
        }
      }, 120);
    }
  }, true);
  function injectAllegatiBtns() {
    document.querySelectorAll('#planning-list .card, #planning-list .item').forEach(card => {
      if (card.dataset.hasAllBtn) return;
      const editBtn = Array.from(card.querySelectorAll('button')).find(b => (b.getAttribute('onclick') || '').includes('openPlanningModal'));
      if (!editBtn) return;
      const onc = editBtn.getAttribute('onclick') || '';
      const uuidMatch = onc.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      card.dataset.hasAllBtn = '1';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn bp sm';
      btn.style.marginLeft = '4px';
      btn.textContent = 'Compila e Firma Allegato';
      btn.onclick = async () => {
        const pid = uuidMatch ? uuidMatch[0] : null;
        await openAllegatoModal(pid, null);
        if (!currentClientObj || !currentClientObj.id) {
          const txt = card.innerText.toLowerCase();
          const cList = await sbFetch('/rest/v1/clienti?select=*');
          if (Array.isArray(cList)) {
            const found = cList.find(c => (c.ragione_sociale && txt.includes(c.ragione_sociale.toLowerCase())) || (c.nome_cognome && txt.includes(c.nome_cognome.toLowerCase())));
            if (found) currentClientObj = found;
          }
        }
      };
      editBtn.parentElement.appendChild(btn);
    });
  }
setInterval(injectAllegatiBtns, 900);
const pListObs = document.getElementById('planning-list');
if (pListObs) new MutationObserver(injectAllegatiBtns).observe(pListObs, { childList: true, subtree: true });
      setInterval(() => {
    document.querySelectorAll('#planning-list .item.plan').forEach(card => {
      const leftBox = card.firstElementChild;
      if (!leftBox || !leftBox.textContent.includes(':')) return;
      const badge = Array.from(card.querySelectorAll('.bdg')).find(b => /^N\.\s*\S+/i.test(b.textContent.trim()));
      if (badge) {
        const sub = document.createElement('div');
        sub.style.cssText = 'font-size:10px;font-weight:700;color:#0f172a;opacity:0.8;margin-top:2px';
        sub.textContent = badge.textContent.trim();
        leftBox.appendChild(sub);
        badge.remove();
      }
    });
  }, 500);
      // Campo N. INTERVENTO tra Tecnico e Tipologia Intervento nella finestra Presa Appuntamento
  function ensurePlanNInterventoField() {
    const pTipo = document.getElementById('p-tipo');
    if (!pTipo || document.getElementById('p-n-intervento-wrap')) return;
    const tipoWrap = pTipo.closest('.fg') || pTipo.parentElement;
    if (!tipoWrap || !tipoWrap.parentElement) return;
    const wrap = document.createElement('div');
    wrap.id = 'p-n-intervento-wrap';
    wrap.className = tipoWrap.className;
    wrap.style.marginBottom = '10px';
    wrap.innerHTML = `<label style="display:block;font-size:11px;font-weight:700;margin-bottom:4px">N. INTERVENTO</label><input type="text" id="p-n-intervento" placeholder="ES. 12345" style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;text-transform:uppercase">`;
    tipoWrap.parentElement.insertBefore(wrap, tipoWrap);
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const onc = btn.getAttribute('onclick') || '';
    if (onc.includes('openPlanningModal')) {
      setTimeout(() => {
        ensurePlanNInterventoField();
        const inpNum = document.getElementById('p-n-intervento');
        const inpDesc = document.getElementById('p-desc');
        if (!inpNum || !inpDesc) return;
        const raw = inpDesc.value || '';
        const m = raw.match(/^\[N\.INT:\s*([^\]]+)\]\s*(.*)$/i);
        if (m) {
          inpNum.value = m[1].trim();
          inpDesc.value = m[2].trim();
        } else {
          inpNum.value = '';
        }
      }, 60);
    }
  }, true);

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'planning-form') {
      const inpNum = document.getElementById('p-n-intervento');
      const inpDesc = document.getElementById('p-desc');
      if (inpNum && inpDesc) {
        const cleanDesc = (inpDesc.value || '').replace(/^\[N\.INT:\s*[^\]]+\]\s*/i, '').trim();
        const numVal = (inpNum.value || '').trim().toUpperCase();
        inpDesc.value = numVal ? (`[N.INT: ${numVal}] ${cleanDesc}`).trim() : cleanDesc;
      }
    }
  }, true);
      // Trasforma [N.INT: ...] in un badge colorato accanto a MS e ripulisce il testo della descrizione nella card
  setInterval(() => {
    document.querySelectorAll('.item, .card, [class*="plan"]').forEach(card => {
      if (card.dataset.nintBadged) return;
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const m = node.nodeValue && node.nodeValue.match(/^\s*\[N\.INT:\s*([^\]]+)\]\s*(.*)$/i);
        if (m) {
          const num = m[1].trim();
          node.nodeValue = m[2].trim();
                    const leftGroup = card.querySelector('.fb > div:first-child, .fg');
          if (leftGroup && !card.querySelector('.badge-nint')) {
            const b = document.createElement('span');
            b.className = 'bdg badge-nint';
            b.style.cssText = 'background:#dbeafe;color:#1e40af;border:1px solid #93c5fd;font-weight:700;padding:2px 8px;border-radius:6px;font-size:11px';
            b.textContent = 'N. ' + num;
            leftGroup.appendChild(b);
          }
          card.dataset.nintBadged = '1';
          break;
        }
      }
    });
  }, 400);
      // Compatta lo Storico Interventi & Allegati nella scheda cliente e ripulisce il nome del pulsante allegato
  const compactStyle = document.createElement('style');
    compactStyle.textContent = `
    #interventi-list > div, #c-interventi > div, [id*="intervent"] .item, [id*="intervent"] .card {
      padding: 8px 12px !important;
      margin-bottom: 6px !important;
      display: grid !important;
      grid-template-columns: 1fr auto !important;
      align-items: center !important;
      gap: 4px 12px !important;
    }
    #interventi-list > div > div:first-child, #c-interventi > div > div:first-child {
      display: contents !important;
    }
    #interventi-list > div > div:first-child > div:first-child, #c-interventi > div > div:first-child > div:first-child {
      grid-column: 1 !important;
      grid-row: 1 !important;
      display: inline-flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 6px !important;
    }
    #interventi-list > div > div:first-child > div:last-child, #c-interventi > div > div:first-child > div:last-child {
      grid-column: 2 !important;
      grid-row: 1 !important;
      justify-self: end !important;
    }
    #interventi-list > div > div:not(:first-child), #c-interventi > div > div:not(:first-child) {
      grid-column: 1 / -1 !important;
      margin: 0 !important;
      padding: 0 !important;
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 8px 14px !important;
    }
  `;
      document.head.appendChild(compactStyle);
   setInterval(() => {
    document.querySelectorAll('a, button').forEach(el => {
      if (el.dataset.attCleaned) return;
      const t = (el.textContent || '').trim();
      if (t.toUpperCase().includes('APRI ALLEGATO') && (t.includes('--') || t.includes('SELEZIONA'))) {
              const clean = t.replace(/\(.*SELEZIONA[^)]*_(\d+\.pdf)\)/i, '($1)');
        el.textContent = clean;
        el.style.padding = '3px 8px';
        el.style.fontSize = '11px';
        el.dataset.attCleaned = '1';
      }
    });
    // Blocca la spunta PAGATO / DA PAGARE nella lista storico (modificabile solo dentro MODIFICA)
    document.querySelectorAll('#interventi-list input[type="checkbox"], #c-interventi input[type="checkbox"], [id*="intervent"] input[type="checkbox"]').forEach(chk => {
      if (chk.id === 'i-pag') return;
      chk.disabled = true;
      chk.style.pointerEvents = 'none';
      if (chk.parentElement) chk.parentElement.style.pointerEvents = 'none';
    });
  }, 500);
      // Fix Navigatore su Mobile: apre direttamente il percorso Google Maps verso l'indirizzo del cliente
  document.addEventListener('click', function (e) {
    const el = e.target.closest('a, button');
    if (!el) return;
    const href = el.getAttribute('href') || '';
    const onc = el.getAttribute('onclick') || '';
    const txt = (el.textContent || '').toUpperCase();
           if (href.includes('google.com') || href.includes('maps') || onc.includes('maps') || txt.includes('NAVIGAT')) {
      let dest = '';
      const rawUrl = href.startsWith('http') ? href : ((onc.match(/https?:\/\/[^'"]+/) || [''])[0]);
      if (rawUrl) {
        try {
          const u = new URL(rawUrl);
          dest = u.searchParams.get('destination') || u.searchParams.get('query') || u.searchParams.get('q') || '';
        } catch (err) {}
      }
      if (!dest) {
        const card = el.closest('.item, .card, div');
        const mapLink = card ? card.querySelector('a[href*="maps"], a[href*="google.com"]') : null;
        if (mapLink) {
          try {
            const u2 = new URL(mapLink.href);
            dest = u2.searchParams.get('destination') || u2.searchParams.get('query') || u2.searchParams.get('q') || '';
          } catch (err) {}
        }
        if (!dest && card) {
          const addrMatch = (card.innerText || '').match(/(VIA|VIALE|PIAZZA|CORSO|CONTRADA|C\.DA|LARGO|VICOLO|STRADA)\s+[^\n•]+/i);
          if (addrMatch) dest = addrMatch[0].trim();
        }
      }
      if (dest) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const host = ['www', 'google', 'com'].join('.');
        const path = ['', 'maps', 'dir', ''].join('/');
        window.location.href = 'https://' + host + path + '?api=1&destination=' + encodeURIComponent(dest.trim()) + '&travelmode=driving';
      }
    }
  }, true);
      // Campo COD. CATASTO sotto MARCA nella Scheda Cliente + collegamento a cliente.codicecatastaleimpiantotermico
  function ensureClientCodCatastoField() {
    const cMarca = document.getElementById('c-cmarca');
    if (!cMarca || document.getElementById('c-cod-catasto-wrap')) return;
    const rowGrid = cMarca.closest('.dg') || cMarca.parentElement.parentElement;
    if (!rowGrid || !rowGrid.parentElement) return;
    const wrap = document.createElement('div');
    wrap.id = 'c-cod-catasto-wrap';
    wrap.style.cssText = 'margin:8px 0 10px 0';
    wrap.innerHTML = '<label style="display:block;font-size:11px;font-weight:700;margin-bottom:4px;color:var(--m)">COD. CATASTO (IMPIANTO TERMICO)</label><input type="text" id="c-cod-catasto" placeholder="ES. PA001234" style="width:100%;text-transform:uppercase">';
    rowGrid.parentElement.insertBefore(wrap, rowGrid.nextSibling);
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const onc = btn.getAttribute('onclick') || '';
    if (onc.includes('openClientModal')) {
      setTimeout(() => {
        ensureClientCodCatastoField();
        const inpCat = document.getElementById('c-cod-catasto');
        const inpNote = document.getElementById('c-note');
        if (!inpCat || !inpNote) return;
        const raw = inpNote.value || '';
        const m = raw.match(/^\[COD\.CAT:\s*([^\]]+)\]\s*(.*)$/i);
        if (m) {
          inpCat.value = m[1].trim();
          inpNote.value = m[2].trim();
        } else {
          inpCat.value = '';
        }
      }, 60);
    }
  }, true);

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'client-form') {
      const inpCat = document.getElementById('c-cod-catasto');
      const inpNote = document.getElementById('c-note');
      if (inpCat && inpNote) {
        const cleanNote = (inpNote.value || '').replace(/^\[COD\.CAT:\s*[^\]]+\]\s*/i, '').trim();
        const catVal = (inpCat.value || '').trim().toUpperCase();
        inpNote.value = catVal ? (`[COD.CAT: ${catVal}] ${cleanNote}`).trim() : cleanNote;
      }
    }
  }, true);
      // Mostra COD. CATASTO nel riepilogo della Scheda Cliente (sotto CALDAIA e sopra BOLLINO VERDE)
  setInterval(() => {
    const card = document.getElementById('client-detail-card');
    if (!card || typeof selectedClient === 'undefined' || !selectedClient) return;
    const mCat = ((selectedClient.note) || '').match(/^\[COD\.CAT:\s*([^\]]+)\]/i);
    const val = mCat ? mCat[1].trim() : '-';
    let el = document.getElementById('detail-cod-catasto');
    if (!el) {
      const divs = Array.from(card.querySelectorAll('.dg > div'));
      const caldDiv = divs.find(d => (d.textContent || '').toUpperCase().includes('CALDAIA:'));
      if (caldDiv) {
        el = document.createElement('div');
        el.id = 'detail-cod-catasto';
        caldDiv.parentElement.insertBefore(el, caldDiv.nextSibling);
      }
    }
    if (el) el.innerHTML = 'COD. CATASTO: <b>' + val + '</b>';
  }, 400);
      // Semaforo Bollino Verde (durata 4 anni ad anno solare) accanto a CONTRATTO MANUTENZIONE nella Scheda Cliente
  setInterval(() => {
    const card = document.getElementById('client-detail-card');
    if (!card || typeof selectedClient === 'undefined' || !selectedClient) return;
    const statoBadge = card.querySelector('.bdg');
    if (!statoBadge || !statoBadge.parentElement) return;
    let bdg = document.getElementById('bollino-semaforo-badge');
    if (!bdg) {
      bdg = document.createElement('span');
      bdg.id = 'bollino-semaforo-badge';
      bdg.className = 'bdg';
      bdg.style.marginLeft = '8px';
      statoBadge.parentElement.appendChild(bdg);
    }
    const rawData = selectedClient.bollino_data || '';
    if (!rawData) {
      bdg.style.cssText = 'margin-left:8px;background:#e2e8f0;color:#475569;font-weight:700;padding:3px 10px;border-radius:999px;font-size:11px';
      bdg.textContent = '⚪ BOLLINO VERDE: NON INSERITO';
      return;
    }
    const annoBollino = parseInt(String(rawData).slice(0, 4), 10);
    if (!annoBollino || isNaN(annoBollino)) return;
    const annoScad = annoBollino + 4;
    const annoOggi = new Date().getFullYear();

    if (annoOggi >= annoScad) {
      bdg.style.cssText = 'margin-left:8px;background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;font-weight:700;padding:3px 10px;border-radius:999px;font-size:11px';
      bdg.textContent = '🔴 BOLLINO VERDE: SCADUTO (' + annoScad + ')';
    } else if (annoOggi === annoScad - 1) {
      bdg.style.cssText = 'margin-left:8px;background:#fef3c7;color:#b45309;border:1px solid #fcd34d;font-weight:700;padding:3px 10px;border-radius:999px;font-size:11px';
      bdg.textContent = '🟡 BOLLINO VERDE: IN SCADENZA (' + annoScad + ')';
    } else {
      bdg.style.cssText = 'margin-left:8px;background:#dcfce7;color:#15803d;border:1px solid #86efac;font-weight:700;padding:3px 10px;border-radius:999px;font-size:11px';
      bdg.textContent = '🟢 BOLLINO VERDE: VALIDO (SCAD. ' + annoScad + ')';
    }
  }, 400);
      // Semaforo Bollino Verde (4 anni ad anno solare) anche nella card dell'appuntamento accanto a N. INTERVENTO
  setInterval(() => {
    if (typeof allClients === 'undefined' || !Array.isArray(allClients)) return;
    document.querySelectorAll('.item, .card, [class*="plan"]').forEach(card => {
      if (card.id === 'client-detail-card' || card.closest('#client-detail-card')) return;
      if (card.dataset.bollinoPlanBadged) return;
      const leftGroup = card.querySelector('.fb > div:first-child');
      if (!leftGroup) return;
      const titleEl = card.querySelector('h3, h4, b, strong, div[style*="font-weight:700"], div[style*="font-size:17px"]');
      const cliName = titleEl ? (titleEl.textContent || '').trim().toUpperCase() : '';
      if (!cliName) return;
      const cli = allClients.find(c => [c.ragione_sociale, c.nome_cognome].filter(Boolean).join(' ').trim().toUpperCase() === cliName);
      if (!cli) return;

      const bdg = document.createElement('span');
      bdg.className = 'bdg badge-bollino-plan';
      const rawData = cli.bollino_data || '';
      if (!rawData) {
        bdg.style.cssText = 'background:#e2e8f0;color:#475569;font-weight:700;padding:2px 8px;border-radius:6px;font-size:11px';
        bdg.textContent = '⚪ BOLLINO: N/D';
      } else {
        const annoBollino = parseInt(String(rawData).slice(0, 4), 10);
        const annoScad = annoBollino + 4;
        const annoOggi = new Date().getFullYear();
        if (annoOggi >= annoScad) {
          bdg.style.cssText = 'background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;font-weight:700;padding:2px 8px;border-radius:6px;font-size:11px';
          bdg.textContent = '🔴 BOLLINO SCADUTO (' + annoScad + ')';
        } else if (annoOggi === annoScad - 1) {
          bdg.style.cssText = 'background:#fef3c7;color:#b45309;border:1px solid #fcd34d;font-weight:700;padding:2px 8px;border-radius:6px;font-size:11px';
          bdg.textContent = '🟡 BOLLINO IN SCAD. (' + annoScad + ')';
        } else {
          bdg.style.cssText = 'background:#dcfce7;color:#15803d;border:1px solid #86efac;font-weight:700;padding:2px 8px;border-radius:6px;font-size:11px';
          bdg.textContent = '🟢 BOLLINO (' + annoScad + ')';
        }
      }
      leftGroup.appendChild(bdg);
      card.dataset.bollinoPlanBadged = '1';
    });
  }, 500);
  // Invio automatico Email o WhatsApp dall'ufficio con scelta automatica del negozio più vicino per recensione Google
  window.showSendAllegatoModal = async function (att) {
    const MAKE_WEBHOOK_URL = 'https://' + ['hook', 'eu1', 'make', 'com'].join('.') + '/gp1bay97dtmspnuz2kjlmgroy85qyg63';
    const OFFICE_WA_NUM = '390918191851';
    const waHost = ['wa', 'me'].join('.');
    const qrTarget = 'https://' + waHost + '/' + OFFICE_WA_NUM + '?text=' + encodeURIComponent('Richiedo copia rapporto intervento');
    const qrHost = ['api', 'qrserver', 'com'].join('.');
    const qrImgUrl = 'https://' + qrHost + '/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(qrTarget);

    const gHost = ['g', 'page'].join('.');
    const NEGOZI = [
      { nome: 'Termini Imerese', lat: 37.9838, lon: 13.6956, url: 'https://' + gHost + '/r/Cc1298MmAgvYEBM/review' },
      { nome: 'Bagheria', lat: 38.0789, lon: 13.5094, url: 'https://' + gHost + '/r/CWHkvBOMaoC9EBM/review' },
      { nome: 'Capaci', lat: 38.1708, lon: 13.2392, url: 'https://' + gHost + '/r/CYxOK8zLk1H0EBM/review' },
      { nome: 'Palermo', lat: 38.1157, lon: 13.3615, url: 'https://' + gHost + '/r/CSLNU2dwYdDxEBM/review' }
    ];

    function distKm(lat1, lon1, lat2, lon2) {
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    async function trovaNegozioPiuVicino(comuneRaw) {
      const c = (comuneRaw || '').trim().toUpperCase();
      if (!c) return NEGOZI[0];
      const exact = NEGOZI.find(n => c.includes(n.nome.toUpperCase()));
      if (exact) return exact;
      try {
        const cacheKey = 'geo_comune_' + c;
        let coords = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (!coords) {
          const nomHost = ['nominatim', 'openstreetmap', 'org'].join('.');
          const r = await fetch('https://' + nomHost + '/search?format=json&limit=1&countrycodes=it&q=' + encodeURIComponent(c + ', Sicilia, Italia'));
          const data = await r.json();
          if (data && data[0]) {
            coords = { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
            localStorage.setItem(cacheKey, JSON.stringify(coords));
          }
        }
        if (coords && !isNaN(coords.lat)) {
          let best = NEGOZI[0];
          let minD = Infinity;
          NEGOZI.forEach(n => {
            const d = distKm(coords.lat, coords.lon, n.lat, n.lon);
            if (d < minD) { minD = d; best = n; }
          });
          return best;
        }
      } catch (e) {}
      return NEGOZI[0];
    }

    let cli = null;
    if (typeof allClients !== 'undefined' && Array.isArray(allClients)) {
      cli = allClients.find(c => String(c.id) === String(att.clienteId));
    }
    const cliNome = cli ? ([cli.ragione_sociale, cli.nome_cognome].filter(Boolean).join(' ').trim()) : 'CLIENTE';
    const cliMail = cli && cli.email ? String(cli.email).trim() : '';
    const cliTel = cli && cli.telefono ? String(cli.telefono).replace(/\D+/g, '') : '';
    const cliCitta = cli && cli.citta ? String(cli.citta).trim() : '';
    const negozioScelto = await trovaNegozioPiuVicino(cliCitta);

    let pdfLink = '';
    try {
      const tok = (typeof accessToken !== 'undefined' && accessToken) ? accessToken : SUPABASE_KEY;
      const res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/allegati-interventi/${att.url}`, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresIn: 60 * 60 * 24 * 30 })
      });
      const j = await res.json();
      if (j && j.signedURL) {
        pdfLink = `${SUPABASE_URL}/storage/v1${j.signedURL}`;
      }
        if (pdfLink) {
          const slRes = await fetch(`${SUPABASE_URL}/rest/v1/short_links`, {
            method: 'POST',
            headers: {
              'apikey': SUPABASE_KEY,
              'Authorization': 'Bearer ' + SUPABASE_KEY,
              'Content-Type': 'application/json',
              'Prefer': 'return=representation'
            },
            body: JSON.stringify({ url: pdfLink })
          });
          const slData = await slRes.json();
          if (slData && slData[0] && slData[0].id) {
            const basePath = location.origin + location.pathname.replace(/[^/]*$/, '');
            pdfLink = basePath + 'pdf.html?id=' + slData[0].id;
          }
        }
    } catch (e) {}

    let m = document.getElementById('send-all-modal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'send-all-modal';
      m.className = 'mbg';
      m.style.zIndex = '99999';
      document.body.appendChild(m);
    }
    m.innerHTML = `
      <div class="mb" style="max-width:480px;text-align:center;max-height:92vh;overflow-y:auto">
        <h3 style="margin-bottom:4px;color:#15803d">INTERVENTO CONCLUSO E ARCHIVIATO</h3>
        <p style="font-size:12px;color:var(--m);margin-bottom:4px">Invia dall'ufficio il PDF firmato a <b>${cliNome}</b></p>
        <p style="font-size:11px;color:#0369a1;margin-bottom:10px">Recensione Google abbinata: <b>Sede ${negozioScelto.nome}</b> ${cliCitta ? '(' + cliCitta + ')' : ''}</p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin-bottom:10px;text-align:left">
          <label style="display:block;font-size:11px;font-weight:700;margin-bottom:4px;color:#334155">1. INVIO TRAMITE EMAIL UFFICIO (GRATUITO)</label>
          <input type="email" id="send-all-email-inp" value="${cliMail}" placeholder="INSERISCI EMAIL CLIENTE" style="width:100%;margin-bottom:8px;text-transform:lowercase">
          <button type="button" id="btn-send-office-mail" class="btn bp" style="font-weight:700;padding:10px;width:100%">INVIA EMAIL DALL'UFFICIO</button>
        </div>

        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px;margin-bottom:12px;text-align:left">
          <label style="display:block;font-size:11px;font-weight:700;margin-bottom:6px;color:#166534">2. INVIO TRAMITE WHATSAPP UFFICIO (091 8191851)</label>
          <div style="display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #dcfce7;border-radius:6px;padding:8px;margin-bottom:8px">
            <img src="${qrImgUrl}" alt="QR WhatsApp Ufficio" style="width:88px;height:88px;flex-shrink:0;border-radius:4px">
            <div style="font-size:11px;line-height:1.35;color:#14532d">
              <b>PRIMA DI INVIARE:</b><br>
              Fai inquadrare questo QR Code al cliente e fagli inviare il messaggio precompilato all'ufficio, poi premi il tasto verde qui sotto.
            </div>
          </div>
          <input type="tel" id="send-all-tel-inp" value="${cliTel}" placeholder="INSERISCI CELLULARE CLIENTE (ES. 3331234567)" style="width:100%;margin-bottom:8px">
          <button type="button" id="btn-send-office-wa" class="btn" style="background:#16a34a;color:#fff;font-weight:700;padding:10px;width:100%">INVIA WHATSAPP DALL'UFFICIO</button>
        </div>

        <button type="button" onclick="document.getElementById('send-all-modal').classList.add('hidden')" class="btn bo" style="width:100%">CHIUDI SENZA INVIARE</button>
      </div>`;
    m.classList.remove('hidden');

    async function inviaMake(canale, btn, labelOrig) {
      const destMail = (document.getElementById('send-all-email-inp').value || '').trim();
      const rawTel = (document.getElementById('send-all-tel-inp').value || '').replace(/\D+/g, '');
      const destTel = rawTel ? (rawTel.startsWith('39') ? rawTel : '39' + rawTel) : '';

      if (canale === 'email' && (!destMail || !destMail.includes('@'))) {
        return alert('Inserisci un indirizzo email valido del cliente!');
      }
      if (canale === 'whatsapp' && destTel.length < 10) {
        return alert('Inserisci un numero di cellulare valido del cliente!');
      }

      btn.disabled = true;
      btn.textContent = 'INVIO IN CORSO DALL\'UFFICIO...';
      try {
        await fetch(MAKE_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            canale: canale,
            email: destMail,
            telefono: destTel,
            cliente: cliNome,
            modulo: (att.modLabel || 'ALLEGATO').toUpperCase(),
            pdf_url: pdfLink,
            file_nome: att.nome || 'ALLEGATO.PDF',
            review_url: negozioScelto.url,
            negozio_vicino: negozioScelto.nome
          })
        });
        alert((canale === 'whatsapp' ? 'MESSAGGIO WHATSAPP' : 'EMAIL') + ' INVIATO CON SUCCESSO DALL\'UFFICIO!');
        m.classList.add('hidden');
      } catch (err) {
        alert('Errore durante l\'invio: ' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = labelOrig;
      }
    }

    document.getElementById('btn-send-office-mail').onclick = function () {
      inviaMake('email', this, 'INVIA EMAIL DALL\'UFFICIO');
    };
    document.getElementById('btn-send-office-wa').onclick = function () {
      inviaMake('whatsapp', this, 'INVIA WHATSAPP DALL\'UFFICIO');
    };
  };
})();
