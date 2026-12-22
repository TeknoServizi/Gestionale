var DEF_CONTI = [
  {codice:'0101001',descrizione:'Cassa Contanti',sezione:'P',sottoconto:''},
  {codice:'0102001',descrizione:'Banca Unicredit',sezione:'P',sottoconto:''},
  {codice:'0104001',descrizione:'Clienti',sezione:'P',sottoconto:'C'},
  {codice:'0116002',descrizione:'IVA c/acquisti',sezione:'P',sottoconto:''},
  {codice:'0201001',descrizione:'Fornitori',sezione:'P',sottoconto:'F'},
  {codice:'0207003',descrizione:'IVA c/Erario',sezione:'P',sottoconto:''},
  {codice:'0207004',descrizione:'IVA c/vendite',sezione:'P',sottoconto:''},
  {codice:'0207005',descrizione:'Erario c/IVA',sezione:'P',sottoconto:''},
  {codice:'0301001',descrizione:'Ricambi e Raccorderia',sezione:'E',sottoconto:''},
  {codice:'0301002',descrizione:'Materiali di Consumo',sezione:'E',sottoconto:''},
  {codice:'0302001',descrizione:'Spese Bancarie e Commissioni',sezione:'E',sottoconto:''},
  {codice:'0302002',descrizione:'Carburanti e Lubrificanti',sezione:'E',sottoconto:''},
  {codice:'0302003',descrizione:'Utenze (Luce, Gas, Telefono)',sezione:'E',sottoconto:''},
  {codice:'0302004',descrizione:'Consulenze e Commercialista',sezione:'E',sottoconto:''},
  {codice:'0501001',descrizione:'Ricavi Vendita Merci',sezione:'E',sottoconto:''},
  {codice:'0501002',descrizione:'Manutenzione',sezione:'E',sottoconto:''},
  {codice:'0501003',descrizione:'Installazione Impianti',sezione:'E',sottoconto:''}
];
var DEF_CAUSALI = [
  {codice:10,descrizione:"Fattura d'acquisto",registro:'Acquisti'},
  {codice:11,descrizione:'Nota di credito da fornitore',registro:'Acquisti'},
  {codice:20,descrizione:'Fattura emessa',registro:'Vendite'},
  {codice:21,descrizione:'Nota di credito a cliente',registro:'Vendite'},
  {codice:50,descrizione:'Pagamento a fornitore (Cassa)',registro:''},
  {codice:53,descrizione:'Bonifico a fornitore',registro:''},
  {codice:60,descrizione:'Incasso da cliente (Cassa)',registro:''},
  {codice:63,descrizione:'Bonifico da cliente',registro:''},
  {codice:70,descrizione:'Giroconto / Movimento bancario',registro:''},
  {codice:80,descrizione:'Pagamento F24 / Tributi',registro:''},
  {codice:90,descrizione:'Stipendi e Contributi',registro:''},
  {codice:99,descrizione:'Scrittura generica di Partita Doppia',registro:''}
];
var allConti = DEF_CONTI.slice();
var allCausali = DEF_CAUSALI.slice();
var allPartitaDoppia = new Array();

async function loadContabilita() {
  const cRes = await sbFetch('/rest/v1/piano_conti?select=*&order=codice.asc');
  const caRes = await sbFetch('/rest/v1/causali_contabili?select=*&order=codice.asc');
  const pnRes = await sbFetch('/rest/v1/prima_nota?select=*&order=data_reg.desc,created_at.desc');
  if (Array.isArray(cRes) && cRes.length) allConti = cRes;
  if (Array.isArray(caRes) && caRes.length) allCausali = caRes;
  allPartitaDoppia = Array.isArray(pnRes) ? pnRes : new Array();
  const dl = document.getElementById('pd-conti-list');
  if (dl) dl.innerHTML = allConti.map(c => `<option value="${esc(c.codice + ' - ' + c.descrizione)}">`).join('');
  renderPartitaDoppia();
  renderMastrini();
  renderContiTable();
  renderCausaliTable();
}
function setContabView(v) {
  document.getElementById('contab-movimenti').classList.toggle('hidden', v !== 'movimenti');
  document.getElementById('contab-mastrini').classList.toggle('hidden', v !== 'mastrini');
  document.getElementById('contab-conti').classList.toggle('hidden', v !== 'conti');
  document.getElementById('contab-causali').classList.toggle('hidden', v !== 'causali');
  document.getElementById('cp-movimenti').classList.toggle('active', v === 'movimenti');
  document.getElementById('cp-mastrini').classList.toggle('active', v === 'mastrini');
  document.getElementById('cp-conti').classList.toggle('active', v === 'conti');
  document.getElementById('cp-causali').classList.toggle('active', v === 'causali');
}

function openPdAnagSearch() {
  const raw = document.getElementById('pd-client-search').value.trim();
  const box = document.getElementById('pd-client-results');
  if (!raw) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.innerHTML = renderAnagTable(allClients.filter(c => matchAnag(c, raw)), 'pickPdClient');
}
function pickPdClient(id) {
  const c = allClients.find(x => x.id === id);
  if (!c) return;
  const nom = new Array(c.ragione_sociale, c.nome_cognome).filter(Boolean).join(' - ');
  document.getElementById('pd-client').value = c.id;
  document.getElementById('pd-client-search').value = nom;
  document.getElementById('pd-client-selected').textContent = 'Sottoconto: ' + nom;
  document.getElementById('pd-client-results').classList.add('hidden');
  document.querySelectorAll('#pd-rows .pd-r').forEach(r => {
    const cVal = r.querySelector('.pd-c').value;
    if (cVal.startsWith('0104001') || cVal.startsWith('0201001')) {
      r.querySelector('.pd-n').value = nom;
    }
  });
}
var editPdId = null;
var editPdId = null;

function getSortedCausali() {
  return allCausali.slice().sort((a, b) => String(a.descrizione || '').localeCompare(String(b.descrizione || ''), 'it'));
}
var causaleIdx = -1;

function positionDropFixed(inp, box) {
  const r = inp.getBoundingClientRect();
  box.style.position = 'fixed';
  box.style.top = (r.bottom + 2) + 'px';
  box.style.left = r.left + 'px';
  box.style.width = r.width + 'px';
  box.style.zIndex = '99999';
}

function navDropKeys(e, boxId, itemSel) {
  const box = document.getElementById(boxId);
  if (!box || box.classList.contains('hidden')) return;
  const items = Array.from(box.querySelectorAll(itemSel));
  if (!items.length) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    e.stopPropagation();
    causaleIdx = (causaleIdx + 1) % items.length;
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    e.stopPropagation();
    causaleIdx = (causaleIdx - 1 + items.length) % items.length;
  } else if (e.key === 'Enter' && causaleIdx >= 0 && items[causaleIdx]) {
    e.preventDefault();
    e.stopPropagation();
    items[causaleIdx].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    return;
  } else {
    return;
  }
  items.forEach((el, i) => {
    el.style.outline = i === causaleIdx ? '2px solid var(--p)' : 'none';
    el.style.background = i === causaleIdx ? '#dbeafe' : (el.dataset.bg || '#fff');
    if (i === causaleIdx) el.scrollIntoView({ block: 'nearest' });
  });
}

function setupCausaleSearchBox() {
  const sel = document.getElementById('pd-causale');
  if (!sel || sel.tagName !== 'SELECT') return;
  const wrap = document.createElement('div');
  wrap.style.position = 'relative';
  wrap.innerHTML = `<input type="hidden" id="pd-causale" /><input id="pd-causale-inp" placeholder="Clicca o scrivi causale..." autocomplete="off" onfocus="this.select();openCausaleDrop()" oninput="openCausaleDrop()" onkeydown="navDropKeys(event,'pd-causale-drop','.ca-opt')" onblur="setTimeout(()=>{const d=document.getElementById('pd-causale-drop');if(d)d.classList.add('hidden');},180)" required /><div id="pd-causale-drop" class="hidden" style="max-height:210px;overflow-y:auto;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.2)"></div>`;
  sel.replaceWith(wrap);
  document.body.appendChild(document.getElementById('pd-causale-drop'));
}

function openCausaleDrop() {
  const inp = document.getElementById('pd-causale-inp');
  const box = document.getElementById('pd-causale-drop');
  if (!inp || !box) return;
  causaleIdx = -1;
  const q = inp.value.toLowerCase().trim();
  const matches = getSortedCausali().filter(c => !q || (c.codice + ' - ' + c.descrizione).toLowerCase().includes(q));
  if (!matches.length) { box.classList.add('hidden'); return; }
  box.innerHTML = matches.map(c => `<div class="ca-opt" data-bg="#fff" onmousedown="pickCausaleDrop(${c.codice})" style="padding:6px 10px;cursor:pointer;font-size:12px;border-bottom:1px solid #f1f5f9" onmouseover="this.style.background='#eff6ff'" onmouseout="this.style.background='#fff'"><b>${esc(c.descrizione)}</b> <span style="float:right;color:var(--m);font-size:11px">Cod. ${c.codice}</span></div>`).join('');
  positionDropFixed(inp, box);
  box.classList.remove('hidden');
}
function pickCausaleDrop(cod) {
  const ca = allCausali.find(x => x.codice === cod);
  const hid = document.getElementById('pd-causale');
  const inp = document.getElementById('pd-causale-inp');
  const box = document.getElementById('pd-causale-drop');
  if (hid) hid.value = cod || '';
  if (inp) inp.value = ca ? (ca.descrizione + ' (' + ca.codice + ')') : '';
  if (box) box.classList.add('hidden');
  onCausaleChange();
}

async function openPdModal() {
  editPdId = null;
  const m = document.getElementById('pd-modal');
  if (m) { document.body.appendChild(m); m.classList.remove('hidden'); }
  if (!allCausali.length || !allConti.length) await loadContabilita();
  setupCausaleSearchBox();
  document.getElementById('pd-form').reset();
  document.getElementById('pd-data').value = todayStr;
  document.getElementById('pd-causale').value = '';
  if (document.getElementById('pd-causale-inp')) document.getElementById('pd-causale-inp').value = '';
  document.getElementById('pd-client').value = '';
  document.getElementById('pd-client-selected').textContent = '';
  document.getElementById('pd-client-results').classList.add('hidden');
  document.getElementById('pd-desc').removeAttribute('required');
  document.getElementById('pd-rows').innerHTML = '';
  const gBox = document.getElementById('pd-guida-box');
  if (gBox) gBox.classList.add('hidden');
  addPdRow();
  addPdRow();
  calcPdTot();
}
async function editPartitaDoppia(id) {
  const p = allPartitaDoppia.find(x => x.id === id);
  if (!p) return;
  await openPdModal();
  editPdId = id;
  document.getElementById('pd-data').value = p.data_reg || todayStr;
  const ca = allCausali.find(x => x.codice === p.causale_codice);
  document.getElementById('pd-causale').value = p.causale_codice || '';
  if (document.getElementById('pd-causale-inp')) {
    document.getElementById('pd-causale-inp').value = ca ? (ca.descrizione + ' (' + ca.codice + ')') : (p.causale_codice || '');
  }
  document.getElementById('pd-num').value = p.numero_doc || '';
  document.getElementById('pd-desc').value = p.descrizione || '';
  if (p.cliente_id) pickPdClient(p.cliente_id);
  const rows = document.getElementById('pd-rows');
  rows.innerHTML = '';
  const rList = Array.isArray(p.righe) ? p.righe : new Array();
  rList.forEach(r => {
    addPdRow(r.codice + ' - ' + r.descrizione, '', r.note || '');
    const last = rows.lastElementChild;
    if (r.dare) last.querySelector('.pd-d').value = r.dare;
    if (r.avere) last.querySelector('.pd-a').value = r.avere;
  });
  calcPdTot();
}
function onCausaleChange() {
  const cod = parseInt(document.getElementById('pd-causale').value, 10);
  const ca = allCausali.find(x => x.codice === cod);
  const descEl = document.getElementById('pd-desc');
  const prevAuto = descEl.dataset.autoDesc || '';
  if (ca && (!descEl.value || descEl.value === prevAuto)) {
    descEl.value = ca.descrizione;
    descEl.dataset.autoDesc = ca.descrizione;
  }
  const clId = document.getElementById('pd-client').value;
  const clObj = clId ? allClients.find(x => x.id === clId) : null;
  const clNom = clObj ? new Array(clObj.ragione_sociale, clObj.nome_cognome).filter(Boolean).join(' - ') : '';
  const rows = document.getElementById('pd-rows');
  let guida = '';
  if (cod === 10) {
    rows.innerHTML = '';
    addPdRow('0201001 - Fornitori', 'A', clNom || 'Seleziona fornitore sopra');
    addPdRow('0301001 - Ricambi e Raccorderia', 'D', 'Imponibile acquisto');
    addPdRow('0207003 - IVA c/Erario', 'D', 'Importo IVA');
    guida = '<b>Guida Fattura d\'Acquisto:</b> inserisci il Totale fattura in <b>AVERE</b> sul Fornitore (' + esc(clNom || '0201001') + '), e Imponibile + IVA (0207003) in <b>DARE</b>.';
  } else if (cod === 11) {
    rows.innerHTML = '';
    addPdRow('0201001 - Fornitori', 'D', clNom || 'Seleziona fornitore sopra');
    addPdRow('0301001 - Ricambi e Raccorderia', 'A', 'Imponibile stornato');
    addPdRow('0207003 - IVA c/Erario', 'A', 'IVA stornata');
    guida = '<b>Guida Nota Credito da Fornitore:</b> inserisci il Totale in <b>DARE</b> sul Fornitore, e Imponibile + IVA in <b>AVERE</b>.';
  } else if (cod === 20) {
    rows.innerHTML = '';
    addPdRow('0104001 - Clienti', 'D', clNom || 'Seleziona cliente sopra');
    addPdRow('0501002 - Manutenzione', 'A', 'Imponibile ricavo');
    addPdRow('0207003 - IVA c/Erario', 'A', 'Importo IVA');
    guida = '<b>Guida Fattura Emessa:</b> inserisci il Totale fattura in <b>DARE</b> sul Cliente (' + esc(clNom || '0104001') + '), e Imponibile + IVA (0207003) in <b>AVERE</b>.';
  } else if (cod === 21) {
    rows.innerHTML = '';
    addPdRow('0104001 - Clienti', 'A', clNom || 'Seleziona cliente sopra');
    addPdRow('0501002 - Manutenzione', 'D', 'Imponibile stornato');
    addPdRow('0207003 - IVA c/Erario', 'D', 'IVA stornata');
    guida = '<b>Guida Nota Credito a Cliente:</b> inserisci il Totale in <b>AVERE</b> sul Cliente, e Imponibile + IVA in <b>DARE</b>.';
  } else if (cod === 63 || cod === 60) {
    const cFin = cod === 60 ? '0101001 - Cassa Contanti' : '0102001 - Banca Unicredit';
    rows.innerHTML = '';
    addPdRow(cFin, 'D', 'Importo incassato');
    addPdRow('0104001 - Clienti', 'A', clNom || 'Chiusura credito cliente');
    guida = '<b>Guida Incasso da Cliente:</b> entra denaro in <b>DARE</b> (Banca/Cassa) e si chiude il Cliente in <b>AVERE</b>.';
  } else if (cod === 53 || cod === 50) {
    const cFin = cod === 50 ? '0101001 - Cassa Contanti' : '0102001 - Banca Unicredit';
    rows.innerHTML = '';
    addPdRow('0201001 - Fornitori', 'D', clNom || 'Chiusura debito fornitore');
    addPdRow(cFin, 'A', 'Importo pagato');
    guida = '<b>Guida Pagamento a Fornitore:</b> si chiude il Fornitore in <b>DARE</b> ed esce denaro in <b>AVERE</b> (Banca/Cassa).';
  } else if (cod === 80) {
    rows.innerHTML = '';
    addPdRow('0207003 - IVA c/Erario', 'D', 'Importo tributo / F24');
    addPdRow('0102001 - Banca Unicredit', 'A', 'Addebito banca F24');
    guida = '<b>Guida Pagamento F24:</b> inserisci il tributo in <b>DARE</b> e l\'uscita Banca in <b>AVERE</b>.';
  }
  let gBox = document.getElementById('pd-guida-box');
  if (!gBox) {
    gBox = document.createElement('div');
    gBox.id = 'pd-guida-box';
    gBox.style.cssText = 'background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;padding:8px 10px;border-radius:8px;font-size:12px;margin-bottom:8px';
    document.getElementById('pd-rows').parentElement.insertBefore(gBox, document.getElementById('pd-rows'));
  }
  gBox.innerHTML = guida;
  gBox.classList.toggle('hidden', !guida);
  calcPdTot();
}
const CONTO_BG = { verde: '#86efac', giallo: '#fef08a', rosa: '#f9a8d4', azzurro: '#7dd3fc' };
const CONTO_VERDI_DEF = new Set(['0101001','0101004','0101008','0101009','0101016','0102001','0104001','0111005','0111007','0111008','0116002','0116099','0201001','0207003','0207004','0207006','0207008','0207009','0208014','0301001','0301002','0301003','0301004','0301101','0301102','0303002','0303005','0303008','0303012','0303030','0303031','0304004','0304013','0304014','0304015','0304016','0304030','0304031','0304032','0304033','0305002','0305004','0305008','0305009','0305032','0305100','0305101','0306001','0306002','0306004','0306006','0306008','0306009','0306099','0307002','0307003','0308001','0308004','0308006','0309001','0309002','0309012','0309013','0309014','0501001','0501002','0501003','0501004','0501007']);
function getContoCol(c) {
  if (c.colore === 'bianco') return '';
  if (c.colore) return c.colore;
  if (CONTO_VERDI_DEF.has(c.codice)) return 'verde';
  if (c.codice === '0100000') return 'azzurro';
  if (['0200000','0300000','0500000','0600000','0700000'].includes(c.codice)) return 'rosa';
  if (c.codice.endsWith('000')) return 'giallo';
  return '';
}
var contoIdx = -1;
function navContoKeys(e, inp) {
  const box = inp.nextElementSibling;
  if (!box || box.classList.contains('hidden')) return;
  const items = Array.from(box.querySelectorAll('.co-opt'));
  if (!items.length) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    e.stopPropagation();
    contoIdx = (contoIdx + 1) % items.length;
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    e.stopPropagation();
    contoIdx = (contoIdx - 1 + items.length) % items.length;
  } else if (e.key === 'Enter' && contoIdx >= 0 && items[contoIdx]) {
    e.preventDefault();
    e.stopPropagation();
    items[contoIdx].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    return;
  } else {
    return;
  }
  items.forEach((el, i) => {
    el.style.outline = i === contoIdx ? '2px solid var(--p)' : 'none';
    if (i === contoIdx) el.scrollIntoView({ block: 'nearest' });
  });
}
function openContoDrop(inp) {
  document.querySelectorAll('.pd-drop').forEach(el => { if (el !== inp.nextElementSibling) el.classList.add('hidden'); });
  const box = inp.nextElementSibling;
  contoIdx = -1;
  const q = inp.value.toLowerCase().trim();
  const matches = allConti.filter(c => !q || (c.codice + ' - ' + c.descrizione).toLowerCase().includes(q));
  if (!matches.length) { box.classList.add('hidden'); return; }
  box.innerHTML = matches.map(c => {
    const bg = CONTO_BG[getContoCol(c)] || '#fff';
    return `<div class="co-opt" onmousedown="pickContoDrop(this,'${esc(c.codice + ' - ' + c.descrizione)}')" style="padding:6px 10px;cursor:pointer;font-size:12px;border-bottom:1px solid #e2e8f0;background:${bg}"><b>${esc(c.codice)}</b> - ${esc(c.descrizione)} <span style="float:right;color:#334155;font-size:10px">${esc(c.sezione)}</span></div>`;
  }).join('');
  positionDropFixed(inp, box);
  box.classList.remove('hidden');
}
function pickContoDrop(el, val) {
  const drop = el.parentElement;
  const inp = drop.previousElementSibling;
  if (inp) inp.value = val;
  drop.classList.add('hidden');
}
function addPdRow(defConto = '', lockSide = '', defNote = '') {
  const d = document.createElement('div');
  d.className = 'pd-r';
  d.style.cssText = 'display:grid;grid-template-columns:2.4fr 1fr 1fr 1.6fr 32px;gap:6px;margin-bottom:6px;align-items:center';
  const dDis = lockSide === 'A' ? 'disabled style="background:#f1f5f9;color:#94a3b8;cursor:not-allowed"' : (lockSide === 'D' ? 'style="border:2px solid #16a34a;background:#f0fdf4;font-weight:700"' : '');
  const aDis = lockSide === 'D' ? 'disabled style="background:#f1f5f9;color:#94a3b8;cursor:not-allowed"' : (lockSide === 'A' ? 'style="border:2px solid #16a34a;background:#f0fdf4;font-weight:700"' : '');
  d.innerHTML = `<div style="position:relative"><input class="pd-c" value="${esc(defConto)}" placeholder="Clicca o scrivi codice/conto..." onfocus="this.select();openContoDrop(this)" oninput="openContoDrop(this)" onkeydown="navContoKeys(event,this)" onblur="setTimeout(()=>this.nextElementSibling.classList.add('hidden'),180)" required /><div class="pd-drop hidden" style="max-height:190px;overflow-y:auto;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.2)"></div></div><input type="number" step="0.01" min="0" class="pd-d" placeholder="${lockSide==='A'?'---':'0.00'}" ${dDis} oninput="calcPdTot()" /><input type="number" step="0.01" min="0" class="pd-a" placeholder="${lockSide==='D'?'---':'0.00'}" ${aDis} oninput="calcPdTot()" /><input class="pd-n" value="${esc(defNote)}" placeholder="Dettaglio..." /><button type="button" onclick="this.parentElement.remove();calcPdTot()" class="btn sm" style="background:#fee2e2;color:#991b1b;padding:4px">&times;</button>`;
  document.getElementById('pd-rows').appendChild(d);
}
function calcPdTot() {
  let td = 0, ta = 0;
  document.querySelectorAll('#pd-rows .pd-r').forEach(r => {
    td += parseFloat(r.querySelector('.pd-d').value) || 0;
    ta += parseFloat(r.querySelector('.pd-a').value) || 0;
  });
  const sb = Math.abs(td - ta);
  document.getElementById('pd-tot-d').textContent = td.toFixed(2);
  document.getElementById('pd-tot-a').textContent = ta.toFixed(2);
  const el = document.getElementById('pd-sbil');
  el.textContent = sb.toFixed(2);
  el.style.color = sb < 0.005 && td > 0 ? '#166534' : '#dc2626';
}
document.getElementById('pd-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const righe = new Array();
  let td = 0, ta = 0;
  document.querySelectorAll('#pd-rows .pd-r').forEach(r => {
    const rawC = r.querySelector('.pd-c').value.trim();
    const cod = rawC.split(' - ')[0].trim();
    const cObj = allConti.find(x => x.codice === cod) || allConti.find(x => (x.codice + ' - ' + x.descrizione).toLowerCase() === rawC.toLowerCase());
    const d = parseFloat(r.querySelector('.pd-d').value) || 0;
    const a = parseFloat(r.querySelector('.pd-a').value) || 0;
    if (d > 0 || a > 0) righe.push({ codice: cObj ? cObj.codice : cod, descrizione: cObj ? cObj.descrizione : rawC, dare: d, avere: a, note: r.querySelector('.pd-n').value.trim() });
    td += d;
    ta += a;
  });
  if (righe.length < 2) return alert('Inserisci almeno 2 righe movimentate (Dare e Avere)!');
  if (Math.abs(td - ta) >= 0.005) return alert('La scrittura non quadra! Totale Dare e Totale Avere devono essere uguali.');
  const cod = parseInt(document.getElementById('pd-causale').value, 10);
  const ca = allCausali.find(x => x.codice === cod);
  const desc = document.getElementById('pd-desc').value.trim() || (ca ? ca.descrizione : 'Movimento contabile');
  const btn = document.getElementById('btn-spd');
  btn.disabled = true;
  btn.textContent = 'Salvataggio...';
  const body = { data_reg: document.getElementById('pd-data').value, causale_codice: cod, numero_doc: document.getElementById('pd-num').value.trim(), cliente_id: document.getElementById('pd-client').value || null, descrizione: desc, righe: righe, totale: Number(td.toFixed(2)), creato_da: currentUser.email };
  const url = editPdId ? '/rest/v1/prima_nota?id=eq.' + editPdId : '/rest/v1/prima_nota';
  const res = await sbFetch(url, { method: editPdId ? 'PATCH' : 'POST', body: JSON.stringify(body) });
  btn.disabled = false;
  btn.textContent = 'Salva Registrazione';
  if (res && (res.message || res.error || res.code)) return alert('Errore salvataggio: ' + (res.message || res.error || res.details));
  editPdId = null;
  closeModal('pd-modal');
  await loadContabilita();
});
async function deletePartitaDoppia(id) {
  if (!confirm('Eliminare questa registrazione?')) return;
  await sbFetch('/rest/v1/prima_nota?id=eq.' + id, { method: 'DELETE' });
  await loadContabilita();
}
function renderPartitaDoppia() {
  const selC = document.getElementById('pd-flt-causale');
  if (selC && selC.options.length <= 1) {
    selC.innerHTML = '<option value="">Tutte le causali</option>' + getSortedCausali().map(c => `<option value="${c.codice}">${c.codice} - ${esc(c.descrizione)}</option>`).join('');
  }
  const dal = document.getElementById('pd-dal').value;
  const al = document.getElementById('pd-al').value;
  const fCaus = selC ? selC.value : '';
  const q = (document.getElementById('pd-search').value || '').toLowerCase().trim();
  const list = allPartitaDoppia.filter(p => {
    if (dal && p.data_reg < dal) return false;
    if (al && p.data_reg > al) return false;
    if (fCaus && String(p.causale_codice) !== fCaus) return false;
    if (!q) return true;
    const cl = allClients.find(x => x.id === p.cliente_id);
    const clN = cl ? new Array(cl.ragione_sociale, cl.nome_cognome).filter(Boolean).join(' ') : '';
    return new Array(p.descrizione, p.numero_doc, clN, String(p.causale_codice || ''), JSON.stringify(p.righe || new Array())).some(v => String(v).toLowerCase().includes(q));
  });
  let ivaCred = 0, ivaDeb = 0;
  list.forEach(p => {
    const rList = Array.isArray(p.righe) ? p.righe : new Array();
    rList.forEach(r => {
      if (r.codice === '0207003' || r.codice === '0116002' || r.codice === '0207004') {
        ivaCred += Number(r.dare) || 0;
        ivaDeb += Number(r.avere) || 0;
      }
    });
  });
  const saldoIva = ivaDeb - ivaCred;
  const ivaBox = document.getElementById('pd-iva-summary');
  if (ivaBox) {
    const lbl = saldoIva > 0 ? `<span class="bdg bg-no">IVA da Versare: ${saldoIva.toFixed(2)} €</span>` : `<span class="bdg bg-ok">IVA a Credito: ${Math.abs(saldoIva).toFixed(2)} €</span>`;
    ivaBox.innerHTML = `<div class="fb" style="font-size:12px"><div><b>Riepilogo IVA (Movimenti filtrati: ${list.length})</b> — IVA Vendite (Avere): <b>${ivaDeb.toFixed(2)} €</b> | IVA Acquisti (Dare): <b>${ivaCred.toFixed(2)} €</b></div><div>${lbl}</div></div>`;
  }
  document.getElementById('pd-list').innerHTML = list.length === 0 ? '<div class="card" style="text-align:center;color:var(--m);font-size:13px">Nessuna registrazione trovata.</div>' : list.map(p => {
    const ca = allCausali.find(x => x.codice === p.causale_codice);
    const cl = allClients.find(x => x.id === p.cliente_id);
    const clN = cl ? new Array(cl.ragione_sociale, cl.nome_cognome).filter(Boolean).join(' - ') : '';
    const rList = Array.isArray(p.righe) ? p.righe : new Array();
    const rHtml = rList.map(r => `<tr style="border-top:1px solid #f1f5f9"><td><b>${esc(r.codice)}</b> - ${esc(r.descrizione)} ${r.note ? '<span style="color:var(--m)">(' + esc(r.note) + ')</span>' : ''}</td><td style="text-align:right;font-weight:600">${r.dare ? Number(r.dare).toFixed(2) + ' €' : ''}</td><td style="text-align:right;font-weight:600">${r.avere ? Number(r.avere).toFixed(2) + ' €' : ''}</td></tr>`).join('');
    return `<div class="card"><div class="fb" style="margin-bottom:6px"><div class="fg"><b style="color:var(--p)">${fmtD(p.data_reg)}</b><span class="bdg">${p.causale_codice || ''} ${esc(ca ? ca.descrizione : '')}</span>${p.numero_doc ? `<span class="bdg bg-td">Doc: ${esc(p.numero_doc)}</span>` : ''}${clN ? `<span class="bdg bg-ok">${esc(clN)}</span>` : ''}</div><div class="fg"><b>Totale: ${Number(p.totale || 0).toFixed(2)} €</b><button onclick="editPartitaDoppia('${p.id}')" class="btn bo sm" style="padding:3px 8px">Modifica</button><button onclick="deletePartitaDoppia('${p.id}')" class="btn sm" style="background:#fee2e2;color:#991b1b;padding:3px 8px">Elimina</button></div></div><div style="font-size:13px;font-weight:600;margin-bottom:6px">${esc(p.descrizione)}</div><table style="width:100%;font-size:12px;border-collapse:collapse"><thead><tr style="color:var(--m);text-align:left"><th>Conto</th><th style="text-align:right">Dare</th><th style="text-align:right">Avere</th></tr></thead><tbody>${rHtml}</tbody></table></div>`;
  }).join('');
}
function renderMastrini() {
  const dal = document.getElementById('mast-dal') ? document.getElementById('mast-dal').value : '';
  const al = document.getElementById('mast-al') ? document.getElementById('mast-al').value : '';
  const fc = (document.getElementById('mast-conto').value || '').toLowerCase().trim();
  const fa = (document.getElementById('mast-anag').value || '').toLowerCase().trim();
  const map = {};
  allPartitaDoppia.forEach(p => {
    if (dal && p.data_reg < dal) return;
    if (al && p.data_reg > al) return;
    const cl = allClients.find(x => x.id === p.cliente_id);
    const clN = cl ? new Array(cl.ragione_sociale, cl.nome_cognome).filter(Boolean).join(' - ') : '';
    if (fa && !clN.toLowerCase().includes(fa)) return;
    const rList = Array.isArray(p.righe) ? p.righe : new Array();
    rList.forEach(r => {
      const key = r.codice + ' - ' + r.descrizione;
      if (fc && !key.toLowerCase().includes(fc)) return;
      if (!map[key]) map[key] = { dare: 0, avere: 0, mov: new Array() };
      map[key].dare += Number(r.dare) || 0;
      map[key].avere += Number(r.avere) || 0;
      map[key].mov.push({ data: p.data_reg, doc: p.numero_doc, desc: p.descrizione, cl: clN, dare: Number(r.dare) || 0, avere: Number(r.avere) || 0 });
    });
  });
  const keys = Object.keys(map).sort();
  document.getElementById('mast-list').innerHTML = keys.length === 0 ? '<div class="card" style="text-align:center;color:var(--m);font-size:13px">Nessun movimento per i filtri selezionati.</div>' : keys.map(k => {
    const m = map[k], saldo = m.dare - m.avere, sLbl = saldo >= 0 ? `Dare ${saldo.toFixed(2)} €` : `Avere ${Math.abs(saldo).toFixed(2)} €`;
    return `<div class="card"><div class="fb" style="margin-bottom:8px"><b style="color:var(--p)">${esc(k)}</b><div class="fg" style="font-size:12px"><span>Dare: <b>${m.dare.toFixed(2)} €</b></span><span>Avere: <b>${m.avere.toFixed(2)} €</b></span><span class="bdg ${saldo >= 0 ? 'bg-ok' : 'bg-no'}">Saldo: ${sLbl}</span></div></div><table style="width:100%;font-size:12px;border-collapse:collapse"><thead><tr style="color:var(--m);text-align:left"><th>Data</th><th>Doc</th><th>Descrizione / Anagrafica</th><th style="text-align:right">Dare</th><th style="text-align:right">Avere</th></tr></thead><tbody>` + m.mov.map(x => `<tr style="border-top:1px solid #f1f5f9"><td>${fmtD(x.data)}</td><td>${esc(x.doc || '-')}</td><td>${esc(x.desc)} ${x.cl ? '<b>(' + esc(x.cl) + ')</b>' : ''}</td><td style="text-align:right">${x.dare ? x.dare.toFixed(2) + ' €' : ''}</td><td style="text-align:right">${x.avere ? x.avere.toFixed(2) + ' €' : ''}</td></tr>`).join('') + '</tbody></table></div>';
  }).join('');
}
var editContoOrig = null;
function editConto(codice) {
  const c = allConti.find(x => x.codice === codice);
  if (!c) return;
  editContoOrig = codice;
  document.getElementById('c-cod').value = c.codice;
  document.getElementById('c-desc').value = c.descrizione;
  document.getElementById('c-sez').value = c.sezione || 'P';
  document.getElementById('c-sotto').value = c.sottoconto || '';
  if (document.getElementById('c-colore')) {
    document.getElementById('c-colore').value = getContoCol(c) || 'bianco';
  }
  const btn = document.querySelector('#conto-form button[type="submit"]');
  if (btn) btn.textContent = 'Salva Modifica';
  document.getElementById('conto-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
async function deleteConto(codice) {
  if (!confirm('Eliminare il conto ' + codice + '?')) return;
  await sbFetch('/rest/v1/piano_conti?codice=eq.' + encodeURIComponent(codice), { method: 'DELETE' });
  await loadContabilita();
}
function renderContiTable() {
  document.getElementById('conti-table').innerHTML = '<div class="card" style="padding:0;overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:var(--p);color:#fff;text-align:left"><th style="padding:8px">Codice</th><th style="padding:8px">Descrizione</th><th style="padding:8px">Sezione</th><th style="padding:8px">Sottoconto</th><th style="padding:8px;text-align:right">Azioni</th></tr></thead><tbody>' + allConti.map(c => {
    const col = getContoCol(c);
    const bg = CONTO_BG[col] || '#fff';
    return `<tr style="border-bottom:1px solid #cbd5e1;background:${bg}"><td style="padding:6px 8px;font-weight:700">${esc(c.codice)}</td><td style="padding:6px 8px">${esc(c.descrizione)}</td><td style="padding:6px 8px">${esc(c.sezione)}</td><td style="padding:6px 8px">${esc(c.sottoconto || '-')}</td><td style="padding:4px 8px;text-align:right"><button type="button" onclick="editConto('${esc(c.codice)}')" class="btn bo sm" style="padding:2px 8px;background:#fff">Modifica</button> <button type="button" onclick="deleteConto('${esc(c.codice)}')" class="btn sm" style="padding:2px 8px;background:#fee2e2;color:#991b1b">Elimina</button></td></tr>`;
  }).join('') + '</tbody></table></div>';
}
function renderCausaliTable() {
  document.getElementById('causali-table').innerHTML = '<div class="card" style="padding:0;overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:var(--p);color:#fff;text-align:left"><th style="padding:8px">Codice</th><th style="padding:8px">Descrizione Causale</th><th style="padding:8px">Registro IVA</th></tr></thead><tbody>' + getSortedCausali().map(c => `<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:6px 8px;font-weight:700">${c.codice}</td><td style="padding:6px 8px">${esc(c.descrizione)}</td><td style="padding:6px 8px">${esc(c.registro || '-')}</td></tr>`).join('') + '</tbody></table></div>';
}
document.getElementById('conto-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    codice: document.getElementById('c-cod').value.trim(),
    descrizione: document.getElementById('c-desc').value.trim(),
    sezione: document.getElementById('c-sez').value,
    sottoconto: document.getElementById('c-sotto').value,
    colore: document.getElementById('c-colore') ? (document.getElementById('c-colore').value || 'bianco') : ''
  };
  if (editContoOrig) {
    await sbFetch('/rest/v1/piano_conti?codice=eq.' + encodeURIComponent(editContoOrig), {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    editContoOrig = null;
    const btn = document.querySelector('#conto-form button[type="submit"]');
    if (btn) btn.textContent = '+ Aggiungi';
  } else {
    await sbFetch('/rest/v1/piano_conti', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
  document.getElementById('conto-form').reset();
  await loadContabilita();
});
function exportPartitaDoppiaCSV() {
  const rows = new Array(new Array('Data', 'Causale', 'Documento', 'Cliente/Fornitore', 'Descrizione', 'Codice Conto', 'Conto', 'Dare', 'Avere'));
  allPartitaDoppia.forEach(p => {
    const cl = allClients.find(x => x.id === p.cliente_id);
    const clN = cl ? new Array(cl.ragione_sociale, cl.nome_cognome).filter(Boolean).join(' - ') : '';
    const rList = Array.isArray(p.righe) ? p.righe : new Array();
    rList.forEach(r => {
      rows.push(new Array(p.data_reg, p.causale_codice || '', p.numero_doc || '', clN, p.descrizione, r.codice, r.descrizione, Number(r.dare || 0).toFixed(2), Number(r.avere || 0).toFixed(2)));
    });
  });
  const csv = rows.map(r => r.map(v => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(new Array('\uFEFF' + csv), { type: 'text/csv;charset=utf-8;' }));
  a.download = `PartitaDoppia_TeknoServizi_${todayStr}.csv`;
  a.click();
}
async function registraFatturaInPartitaDoppia(doc) {
  if (!doc || (doc.tipo !== 'fattura' && doc.tipo !== 'nota_credito')) return;
  const isNc = doc.tipo === 'nota_credito';
  const tot = Number(doc.totale) || 0;
  const imp = Number(doc.imponibile) || 0;
  const iva = Number(doc.iva) || 0;
  if (tot <= 0) return;
  const righe = new Array();
  if (!isNc) {
    righe.push({ codice: '0104001', descrizione: 'Clienti', dare: tot, avere: 0, note: 'Fatt. ' + doc.numero });
    if (imp > 0) righe.push({ codice: '0501002', descrizione: 'Manutenzione', dare: 0, avere: imp, note: '' });
    if (iva > 0) righe.push({ codice: '0207003', descrizione: 'IVA c/Erario', dare: 0, avere: iva, note: '' });
  } else {
    if (imp > 0) righe.push({ codice: '0501002', descrizione: 'Manutenzione', dare: imp, avere: 0, note: '' });
    if (iva > 0) righe.push({ codice: '0207003', descrizione: 'IVA c/Erario', dare: iva, avere: 0, note: '' });
    righe.push({ codice: '0104001', descrizione: 'Clienti', dare: 0, avere: tot, note: 'Nota Credito ' + doc.numero });
  }
  const body = { data_reg: doc.data_documento || todayStr, causale_codice: isNc ? 21 : 20, numero_doc: doc.numero || '', cliente_id: doc.cliente_id || null, descrizione: (isNc ? 'Nota di credito n. ' : 'Fattura emessa n. ') + (doc.numero || ''), righe: righe, totale: Number(tot.toFixed(2)), creato_da: currentUser ? currentUser.email : 'auto' };
  await sbFetch('/rest/v1/prima_nota', { method: 'POST', body: JSON.stringify(body) });
  await loadContabilita();
}
setTimeout(() => { if (typeof loadContabilita === 'function') loadContabilita(); }, 1200);
window.startPartitaDoppiaFromDoc = async function (docObj) {
  if (!docObj) return;
  switchTab('contab');
  if (typeof setContabView === 'function') setContabView('movimenti');
  await openPdModal();

  const isNc = docObj.tipo === 'TD04';
  const caMatch = allCausali.find(x => {
    const d = String(x.descrizione || '').toLowerCase();
    return isNc ? (d.includes('nota') && d.includes('client')) : (d.includes('fattura') && d.includes('emess'));
  });
  const codCausale = caMatch ? caMatch.codice : (isNc ? 21 : 20);
  if (typeof selectCausale === 'function') selectCausale(codCausale);

  if (docObj.cliente_id && typeof pickPdClient === 'function') pickPdClient(docObj.cliente_id);
  document.getElementById('pd-data').value = docObj.data_documento || todayStr;
  document.getElementById('pd-num').value = docObj.numero || '';

  const clObj = allClients.find(x => String(x.id) === String(docObj.cliente_id));
  const clNom = clObj ? new Array(clObj.ragione_sociale, clObj.nome_cognome).filter(Boolean).join(' ') : '';
  const tipoLbl = isNc ? 'Nota di credito' : (docObj.tipo === 'DDT' ? 'DDT' : 'Fattura emessa');
  document.getElementById('pd-desc').value = `${tipoLbl} n. ${docObj.numero || ''} - ${clNom}`.trim();

  // Assicura che ci siano sempre le 3 righe (Cliente, Ricavo, IVA) e compila gli importi
  const rowsBox = document.getElementById('pd-rows');
  if (rowsBox.querySelectorAll('.pd-r').length < 3) {
    rowsBox.innerHTML = '';
    if (!isNc) {
      addPdRow('0104001', 'D', clNom || 'Cliente');
      addPdRow('0501002', 'A', 'Scegli Manutenzione / Installazione / Ricavi');
      addPdRow('0207004', 'A', 'IVA a debito');
    } else {
      addPdRow('0104001', 'A', clNom || 'Cliente');
      addPdRow('0501002', 'D', 'Scegli Manutenzione / Installazione / Ricavi');
      addPdRow('0207004', 'D', 'IVA a debito');
    }
  }

  const rows = rowsBox.querySelectorAll('.pd-r');
  if (rows.length >= 3) {
    const tot = Number(docObj.totale || 0).toFixed(2);
    const imp = Number(docObj.imponibile || 0).toFixed(2);
    const iva = Number(docObj.iva || 0).toFixed(2);
    if (!isNc) {
      rows[0].querySelector('.pd-d').value = tot;
      rows[1].querySelector('.pd-a').value = imp;
      rows[2].querySelector('.pd-a').value = iva;
    } else {
      rows[0].querySelector('.pd-a').value = tot;
      rows[1].querySelector('.pd-d').value = imp;
      rows[2].querySelector('.pd-d').value = iva;
    }
    calcPdTot();
  }
};

// Dopo ogni salvataggio in Partita Doppia (sia da documento fiscale sia diretto), apre il Partitario precompilato
document.addEventListener('click', function (ev) {
  if (ev.target && ev.target.id === 'btn-spd') {
    const cliId = document.getElementById('pd-client')?.value || '';
    const cliObj = allClients.find(x => String(x.id) === String(cliId));
    const ragSoc = cliObj ? new Array(cliObj.ragione_sociale, cliObj.nome_cognome).filter(Boolean).join(' ') : '';
    const isForn = Boolean(cliObj && cliObj.is_fornitore);
    const cod = parseInt(document.getElementById('pd-causale')?.value || '0', 10);
    const numDoc = (document.getElementById('pd-num')?.value || '').trim();
    const dataDoc = document.getElementById('pd-data')?.value || todayStr;
    const totTxt = document.getElementById('pd-tot-d')?.textContent || '0';
    const totVal = parseFloat(totTxt.replace(',', '.')) || 0;

    if (totVal > 0 && [10, 11, 20, 21].includes(cod)) {
      setTimeout(function () {
        const modClosed = document.getElementById('pd-modal')?.classList.contains('hidden');
        if (modClosed && typeof window.openPartitaModal === 'function') {
          const tipoAnag = (isForn || cod === 10 || cod === 11) ? 'fornitore' : 'cliente';
          const tipoDoc = (cod === 11 || cod === 21) ? 'NOTA DI CREDITO' : 'FATTURA';
          window.openPartitaModal(null, tipoAnag, {
            tipo_anagrafica: tipoAnag,
            ragione_sociale: ragSoc.toUpperCase(),
            tipo_documento: tipoDoc,
            numero_documento: numDoc,
            data_documento: dataDoc,
            data_scadenza: dataDoc,
            importo_totale: totVal
          });
        }
      }, 900);
    }
  }
}, true);

/* === NAVIGAZIONE TASTIERA GLOBALE PER TUTTO IL GESTIONALE === */
(function initGlobalKeyboard() {
  let activeResIdx = -1;

  function getVisibleResultsBox() {
    const ids = ['pd-client-results', 'd-client-results', 'p-client-results'];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) return el;
    }
    return null;
  }

  document.addEventListener('keydown', function (e) {
    // 1. Navigazione con Frecce e Invio nelle tabelle di ricerca Anagrafica (Fatture, Planning, Partita Doppia)
    const resBox = getVisibleResultsBox();
    if (resBox) {
      const rows = Array.from(resBox.querySelectorAll('tbody tr'));
      if (rows.length) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeResIdx = (activeResIdx + 1) % rows.length;
          rows.forEach((r, i) => {
            r.style.background = i === activeResIdx ? '#dbeafe' : '';
            if (i === activeResIdx) r.scrollIntoView({ block: 'nearest' });
          });
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeResIdx = (activeResIdx - 1 + rows.length) % rows.length;
          rows.forEach((r, i) => {
            r.style.background = i === activeResIdx ? '#dbeafe' : '';
            if (i === activeResIdx) r.scrollIntoView({ block: 'nearest' });
          });
          return;
        }
        if (e.key === 'Enter' && activeResIdx >= 0 && rows[activeResIdx]) {
          e.preventDefault();
          const btn = rows[activeResIdx].querySelector('button');
          if (btn) btn.click();
          else rows[activeResIdx].click();
          activeResIdx = -1;
          return;
        }
      }
    } else {
      activeResIdx = -1;
    }

    // 2. Tasto ESC: chiude tendine o l'ultima finestra modale aperta
    if (e.key === 'Escape') {
      const openDrops = Array.from(document.querySelectorAll('.pd-drop:not(.hidden), #pd-causale-drop:not(.hidden)'));
      if (openDrops.length) {
        openDrops.forEach(d => d.classList.add('hidden'));
        return;
      }
      const modals = Array.from(document.querySelectorAll('.mbg:not(.hidden)'));
      if (modals.length) {
        modals[modals.length - 1].classList.add('hidden');
        return;
      }
    }

    // 3. Tasto F9: salva la finestra modale attualmente aperta (come nel vecchio gestionale)
    if (e.key === 'F9') {
      const openModal = Array.from(document.querySelectorAll('.mbg:not(.hidden)')).pop();
      if (openModal) {
        e.preventDefault();
        const subBtn = openModal.querySelector('button[type="submit"]');
        if (subBtn && !subBtn.disabled) subBtn.click();
        return;
      }
    }

    // 4. Tasto F2: apre "Nuovo" nella sezione attiva quando non si sta scrivendo
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === 'F2' && !isTyping) {
      e.preventDefault();
      const activeSec = document.querySelector('section:not(.hidden)');
      if (activeSec) {
        const newBtn = Array.from(activeSec.querySelectorAll('button')).find(b => b.textContent.trim().startsWith('+'));
        if (newBtn) newBtn.click();
      }
      return;
    }

    // 5. Invio nei campi Input passa al campo successivo (stile gestionale desktop)
    if (e.key === 'Enter' && (tag === 'INPUT' || tag === 'SELECT')) {
      const inp = document.activeElement;
      if (inp.type === 'submit' || inp.type === 'button') return;
      if (inp.id === 'pd-client-search' || inp.id === 'd-client-search' || inp.id === 'p-client-search') return;
      if (inp.id === 'pd-causale-inp' || inp.classList.contains('pd-c')) return;
      const form = inp.closest('form');
      if (form) {
        e.preventDefault();
        const fields = Array.from(form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')).filter(el => el.offsetParent !== null);
        const idx = fields.indexOf(inp);
        if (idx >= 0 && idx + 1 < fields.length) {
          fields[idx + 1].focus();
          if (fields[idx + 1].select) fields[idx + 1].select();
        }
      }
    }
  });
})();
/* === MENU SANDWICH PER VERSIONE MOBILE === */
(function initMobileSandwichMenu() {
  const style = document.createElement('style');
   style.textContent = `
    @media (max-width: 1024px) {
      #mob-menu-btn { display: inline-flex !important; align-items: center; justify-content: center; gap: 6px; background: rgba(255,255,255,0.2); color: #fff; border: 1px solid rgba(255,255,255,0.45); border-radius: 8px; padding: 8px 11px; font-size: 16px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
      #mob-drawer-bg { position: fixed; inset: 0; background: rgba(15,23,42,0.55); z-index: 99990; }
      #mob-drawer { position: fixed; top: 0; left: 0; bottom: 0; width: 265px; max-width: 82vw; background: #fff; z-index: 99991; padding: 18px 14px; box-shadow: 6px 0 24px rgba(0,0,0,0.25); display: flex; flex-direction: column; gap: 8px; }
      #mob-drawer button.mob-nav-it { text-align: left; padding: 12px 14px; border-radius: 10px; border: 1px solid #e2e8f0; background: #f8fafc; color: #0f172a; font-size: 15px; font-weight: 600; cursor: pointer; }
      #mob-drawer button.mob-nav-it.active { background: var(--p); color: #fff; border-color: var(--p); }
            body::before, body::after, .wm, .watermark { background-position: center center !important; }
    }
    @media (min-width: 1025px) {
      #mob-menu-btn, #mob-drawer-bg, #mob-drawer { display: none !important; }
            body::before, body::after, .wm, .watermark { background-position: calc(50% + 105px) center !important; }
    }
  `;
  document.head.appendChild(style);

  function buildMobileMenu() {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const esciBtn = allBtns.find(b => b.textContent.trim() === 'Esci');
    const appBtn = allBtns.find(b => b.textContent.trim() === 'Appuntamenti');
    if (!esciBtn || !appBtn || document.getElementById('mob-menu-btn')) return;

    const topbar = esciBtn.parentElement;
    topbar.style.display = 'flex';
    topbar.style.alignItems = 'center';
    topbar.style.justifyContent = 'space-between';
    topbar.style.gap = '8px';

    const navBar = appBtn.parentElement;

    function applyMobileLayout() {
      if (window.innerWidth <= 1024) {
        navBar.style.setProperty('display', 'none', 'important');
      } else {
        navBar.style.removeProperty('display');
      }
    }
    applyMobileLayout();
    window.addEventListener('resize', applyMobileLayout);

    const btn = document.createElement('button');
    btn.id = 'mob-menu-btn';
    btn.type = 'button';
    btn.innerHTML = '&#9776;';
    topbar.insertBefore(btn, topbar.firstChild);

    const midBox = btn.nextElementSibling;
    if (midBox && midBox !== esciBtn) {
      midBox.style.flex = '1';
      midBox.style.display = 'flex';
      midBox.style.flexDirection = 'column';
      midBox.style.alignItems = 'center';
      midBox.style.textAlign = 'center';
    }

    const bg = document.createElement('div');
    bg.id = 'mob-drawer-bg';
    bg.className = 'hidden';

    const drawer = document.createElement('div');
    drawer.id = 'mob-drawer';
    drawer.className = 'hidden';

    function closeDrawer() {
      bg.classList.add('hidden');
      drawer.classList.add('hidden');
    }

    function openDrawer() {
      drawer.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid #e2e8f0;margin-bottom:4px"><b style="color:var(--p);font-size:16px">Menu Gestionale</b><button type="button" id="mob-close-x" style="background:none;border:none;font-size:22px;cursor:pointer;color:#64748b">&times;</button></div>';
      drawer.querySelector('#mob-close-x').onclick = closeDrawer;

      const origBtns = Array.from(navBar.querySelectorAll('button')).filter(b => !b.classList.contains('hidden'));
      origBtns.forEach(ob => {
        const clone = document.createElement('button');
        clone.type = 'button';
        clone.className = 'mob-nav-it' + (ob.classList.contains('active') ? ' active' : '');
        clone.textContent = ob.textContent.trim();
        clone.onclick = function () {
          ob.click();
          closeDrawer();
        };
        drawer.appendChild(clone);
      });
      bg.classList.remove('hidden');
      drawer.classList.remove('hidden');
    }

    btn.onclick = openDrawer;
    bg.onclick = closeDrawer;
    document.body.appendChild(bg);
    document.body.appendChild(drawer);
  }

  setInterval(buildMobileMenu, 600);
})();
/* === FIX FINESTRE MODALI === */
setTimeout(() => {
  new Array('planning-modal', 'client-modal', 'mag-modal', 'doc-modal', 'intervento-modal').forEach(id => {
    const m = document.getElementById(id);
    if (m) document.body.appendChild(m);
  });
}, 800);
/* === TENDINE INTERATTIVE MAGAZZINO E FORNITORI (AUTOSUFFICIENTI) === */
(function initMagAndFornDrops() {
  var cacheMag = new Array();
  var cacheCli = new Array();

  async function syncMagAndCli() {
    if (typeof allMag !== 'undefined' && Array.isArray(allMag) && allMag.length) cacheMag = allMag;
    else if (typeof sbFetch === 'function') {
      const m = await sbFetch('/rest/v1/magazzino?select=*&order=codice_interno.asc');
      if (Array.isArray(m)) cacheMag = m;
    }
    if (typeof allClients !== 'undefined' && Array.isArray(allClients) && allClients.length) cacheCli = allClients;
    else if (typeof sbFetch === 'function') {
      const c = await sbFetch('/rest/v1/clienti?select=*&order=ragione_sociale.asc');
      if (Array.isArray(c)) cacheCli = c;
    }
  }
  setTimeout(syncMagAndCli, 1500);

  function attachSmartDrop(inpId, getItemsFn) {
    const inp = document.getElementById(inpId);
    if (!inp || inp.dataset.smartDrop) return;
    inp.dataset.smartDrop = '1';
    inp.removeAttribute('list');
    inp.setAttribute('autocomplete', 'off');

    const box = document.createElement('div');
    box.className = 'smart-drop hidden';
    box.style.cssText = 'max-height:200px;overflow-y:auto;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.22)';
    document.body.appendChild(box);

    let idx = -1;

    async function renderDrop() {
      if (!cacheMag.length || !cacheCli.length) await syncMagAndCli();
      idx = -1;
      const q = inp.value.toLowerCase().trim();
      const items = getItemsFn(q);
      if (!items.length) { box.classList.add('hidden'); return; }
      box.innerHTML = items.map(it => `<div class="sd-opt" data-val="${esc(it.val)}" style="padding:7px 10px;cursor:pointer;font-size:12px;border-bottom:1px solid #f1f5f9" onmouseover="this.style.background='#eff6ff'" onmouseout="this.style.background='#fff'">${it.html}</div>`).join('');
      const r = inp.getBoundingClientRect();
      box.style.position = 'fixed';
      box.style.top = (r.bottom + 2) + 'px';
      box.style.left = r.left + 'px';
      box.style.width = r.width + 'px';
      box.style.zIndex = '99999';
      box.classList.remove('hidden');
      box.querySelectorAll('.sd-opt').forEach(opt => {
        opt.addEventListener('mousedown', e => {
          e.preventDefault();
          inp.value = opt.dataset.val;
          box.classList.add('hidden');
        });
      });
    }

    inp.addEventListener('focus', () => { inp.select(); renderDrop(); });
    inp.addEventListener('input', renderDrop);
    inp.addEventListener('blur', () => setTimeout(() => box.classList.add('hidden'), 180));
    inp.addEventListener('keydown', e => {
      if (box.classList.contains('hidden')) return;
      const opts = Array.from(box.querySelectorAll('.sd-opt'));
      if (!opts.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault(); e.stopPropagation();
        idx = (idx + 1) % opts.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation();
        idx = (idx - 1 + opts.length) % opts.length;
      } else if (e.key === 'Enter' && idx >= 0 && opts[idx]) {
        e.preventDefault(); e.stopPropagation();
        opts[idx].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        return;
      } else {
        return;
      }
      opts.forEach((el, i) => {
        el.style.outline = i === idx ? '2px solid var(--p)' : 'none';
        el.style.background = i === idx ? '#dbeafe' : '#fff';
        if (i === idx) el.scrollIntoView({ block: 'nearest' });
      });
    });
  }

  setInterval(() => {
    attachSmartDrop('p-mag', q => {
      return cacheMag.filter(m => {
        const txt = `${m.codice_interno || ''} ${m.codice_fornitore || ''} ${m.nome || ''} ${m.fornitore_nome || ''}`.toLowerCase();
        return !q || txt.includes(q);
      }).map(m => {
        const lbl = `${m.codice_fornitore ? '[' + m.codice_fornitore + '] ' : ''}${m.nome} (${m.codice_interno})`;
        return {
          val: lbl,
          html: `<b>${esc(lbl)}</b> <span style="float:right;color:var(--m);font-size:11px">Giac: ${Number(m.giacenza || 0)} pz</span>`
        };
      });
    });

    attachSmartDrop('m-forn', q => {
      const forns = cacheCli.filter(c => c.is_fornitore);
      return forns.filter(f => {
        const nom = new Array(f.ragione_sociale, f.nome_cognome, f.partita_iva).filter(Boolean).join(' ').toLowerCase();
        return !q || nom.includes(q);
      }).map(f => {
        const nom = new Array(f.ragione_sociale, f.nome_cognome).filter(Boolean).join(' - ');
        return {
          val: nom,
          html: `<b>${esc(nom)}</b>${f.citta ? ` <span style="float:right;color:var(--m);font-size:11px">${esc(f.citta)}</span>` : ''}`
        };
      });
    });
  }, 700);
})();
/* === CARICAMENTO AUTOMATICO MAGAZZINO E SALVATAGGIO RICAMBIO === */
setTimeout(() => { if (typeof loadMag === 'function') loadMag(); }, 1000);
document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest('button');
  if (!btn) return;
  if (btn.textContent.trim() === 'Magazzino' && typeof loadMag === 'function') loadMag();
  if (btn.type === 'submit' && btn.closest('#planning-modal') && typeof loadMag === 'function' && (!typeof allMag === 'undefined' || !allMag.length)) {
    loadMag();
  }
});
