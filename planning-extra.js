(function () {
  const STD_HOURS = ['08', '09', '10', '11', '12', '14', '15', '16'];

  function techLabel(email) {
    const em = String(email || '').toLowerCase();
    if (em.includes('alessandro')) return 'ALESSANDRO RESTIVO';
    if (em.includes('mauro')) return 'MAURO SCRIMENTI';
    if (!em || em === 'non_assegnato') return 'DA ASSEGNARE';
    return em.toUpperCase();
  }

  function toMinutes(hhmm) {
    const p = String(hhmm || '00:00').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  }

  async function renderRiepilogoGiorni() {
    const listEl = document.getElementById('planning-list');
    if (!listEl) return;
    const selDate = document.getElementById('planning-date-filter')?.value || '';
    const monthStart = new Date().toISOString().slice(0, 8) + '01';
    const fromIso = (selDate && selDate < monthStart) ? selDate : monthStart;
    const items = (await sbFetch(`/rest/v1/planning?select=id,data_appuntamento,ora_appuntamento,tecnico_email,sezione&or=(sezione.eq.appuntamento,sezione.is.null)&data_appuntamento=gte.${fromIso}&order=data_appuntamento.asc,ora_appuntamento.asc`)) || [];

    const groups = {};
    items.forEach(p => {
      const dKey = p.data_appuntamento || fromIso;
      const em = String(p.tecnico_email || 'non_assegnato').toLowerCase();
      const key = `${dKey}|${em}`;
      if (!groups[key]) groups[key] = { data: dKey, email: em, tot: 0, hours: new Set() };
      groups[key].tot++;
      const hh = String(p.ora_appuntamento || '').slice(0, 2);
      if (STD_HOURS.includes(hh)) groups[key].hours.add(hh);
    });

    const rows = Object.values(groups);
    listEl.innerHTML = `
      <div class="card" style="padding:14px">
        <div class="fb" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div>
            <b style="font-size:15px;color:#1e3a8a">RIEPILOGO GIORNI & APPUNTAMENTI FISSATI (DA OGGI IN AVANTI)</b>
            <div style="font-size:11px;color:#64748b">Verde = spazi disponibili • Rosso = giornata satura (08:00-13:00 / 14:00-17:00)</div>
          </div>
          <span class="bdg" style="background:#dbeafe;color:#1e40af;font-size:12px;font-weight:800;padding:6px 12px">TOTALE IN AGENDA: ${items.length}</span>
        </div>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead>
              <tr style="background:#f1f5f9;border-bottom:2px solid #cbd5e1;text-align:left">
                <th style="padding:10px;width:120px">DATA</th>
                <th style="padding:10px">TECNICO</th>
                <th style="padding:10px;text-align:center;width:190px">APPUNTAMENTI FISSATI</th>
                <th style="padding:10px;text-align:right;width:145px">AZIONI</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map(g => {
                const dIt = g.data.split('-').reverse().join('/');
                const isFull = g.tot >= 8 || g.hours.size >= 8;
                const bdg = isFull
                  ? 'background:#fee2e2;color:#dc2626;border:1px solid #fca5a5'
                  : 'background:#dcfce7;color:#166534;border:1px solid #86efac';
                const canOpen = g.email !== 'non_assegnato';
                return `
                  <tr ${canOpen ? `data-date="${g.data}" data-tech="${g.email}" onclick="openTechAgendaFromRiepilogo(this.dataset.date, this.dataset.tech)"` : ''} style="border-bottom:1px solid #e2e8f0;cursor:${canOpen ? 'pointer' : 'default'}">
                    <td style="padding:10px;font-weight:800">${dIt}</td>
                    <td style="padding:10px;font-weight:800;color:#0f172a">${techLabel(g.email)}</td>
                    <td style="padding:10px;text-align:center"><span class="bdg" style="${bdg};font-size:13px;font-weight:800;padding:4px 12px">${g.tot} ${isFull ? '(PIENO)' : '(LIBERO)'}</span></td>
                    <td style="padding:10px;text-align:right">${canOpen ? '<button type="button" class="btn bp sm">Apri Agenda ▶</button>' : '-'}</td>
                  </tr>
                `;
              }).join('') : '<tr><td colspan="4" style="padding:18px;text-align:center;color:#64748b">Nessun appuntamento fissato da oggi in avanti.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  window.openTechAgendaFromRiepilogo = function (dateIso, techEmail) {
    const dateInp = document.getElementById('planning-date-filter');
    if (dateInp) dateInp.value = dateIso;
    const btns = Array.from(document.querySelectorAll('#tab-planning button, #tab-planning .chip, #tab-planning [onclick]'));
    const target = btns.find(b => String(b.getAttribute('onclick') || '').toLowerCase().includes(String(techEmail).toLowerCase()));
    if (target) target.click();
  };

  // Aggancia loadPlanning senza toccare la riga originale degli appuntamenti in index.html
  const hookTimer = setInterval(function () {
    const btnTutti = document.getElementById('ft-tutti');
    if (btnTutti && btnTutti.textContent.trim().toUpperCase() === 'TUTTI') {
      btnTutti.textContent = 'RIEPILOGO GIORNI';
    }
    if (typeof window.loadPlanning === 'function' && !window._planExtraHooked) {
      window._planExtraHooked = true;
      clearInterval(hookTimer);
      const origLoadPlanning = window.loadPlanning;
      window.loadPlanning = async function () {
        if (typeof currentTechFilter !== 'undefined' && currentTechFilter === 'tutti') {
          await renderRiepilogoGiorni();
          return;
        }
        return origLoadPlanning.apply(this, arguments);
      };
      if (typeof currentTechFilter !== 'undefined' && currentTechFilter === 'tutti') {
        renderRiepilogoGiorni();
      }
    }
  }, 200);

  // Controllo non bloccante su Orario Occupato e Giornata Piena al salvataggio appuntamento
  let bypassConflictCheck = false;
  document.addEventListener('submit', async function (ev) {
    const form = ev.target;
    if (!form || form.id !== 'planning-form' || bypassConflictCheck) return;
    const sez = document.getElementById('p-sez')?.value || 'appuntamento';
    if (sez !== 'appuntamento') return;

    const editId = document.getElementById('p-id')?.value || '';
    const dCheck = document.getElementById('p-data')?.value || '';
    const oCheck = (document.getElementById('p-ora')?.value || '').slice(0, 5);
    const tCheck = document.getElementById('p-tecnico')?.value || '';
    if (!dCheck || !oCheck || !tCheck) return;

    ev.preventDefault();
    ev.stopImmediatePropagation();

    const existList = (await sbFetch(`/rest/v1/planning?select=id,ora_appuntamento&or=(sezione.eq.appuntamento,sezione.is.null)&data_appuntamento=eq.${dCheck}&tecnico_email=eq.${encodeURIComponent(tCheck)}`)) || [];
    const otherApps = existList.filter(x => String(x.id) !== String(editId));
    const newMin = toMinutes(oCheck);
    const sameSlot = otherApps.find(x => Math.abs(toMinutes(x.ora_appuntamento) - newMin) < 45);
    const usedHours = new Set(otherApps.map(x => String(x.ora_appuntamento || '').slice(0, 2)).filter(h => STD_HOURS.includes(h)));
    const dayFull = otherApps.length >= 8 || usedHours.size >= 8;

    const avvisi = [];
    if (sameSlot) {
      avvisi.push(`• L'orario ${oCheck} (o la fascia adiacente alle ${String(sameSlot.ora_appuntamento || '').slice(0, 5)}) è GIÀ IMPEGNATO per ${techLabel(tCheck)}.`);
    }
    if (dayFull) {
      avvisi.push(`• La giornata del ${dCheck.split('-').reverse().join('/')} è GIÀ PIENA (${otherApps.length} appuntamenti fissati nella fascia 08:00-13:00 / 14:00-17:00).`);
    }

    if (avvisi.length) {
      const ok = confirm(`⚠️ ATTENZIONE AGENDA TECNICO:\n\n${avvisi.join('\n')}\n\nVuoi fissare comunque questo appuntamento?`);
      if (!ok) return;
    }

    bypassConflictCheck = true;
    form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    setTimeout(() => { bypassConflictCheck = false; }, 300);
  }, true);
    window.calcolaCodiceFiscaleCliente = async function () {
    const fullName = (document.getElementById('c-nome')?.value || '').trim().toUpperCase();
    const dn = document.getElementById('c-dnasc')?.value || '';
    const comune = (document.getElementById('c-lnasc')?.value || '').trim().toUpperCase();
    const sesso = (document.getElementById('c-sesso')?.value || 'M').toUpperCase();

    if (!fullName) return alert('Inserisci prima Nome e Cognome nel campo "Nome e Cognome (Privato/Ref.)".');
    if (!dn) return alert('Inserisci prima la Data di Nascita.');
    if (!comune) return alert('Inserisci prima il Luogo di Nascita (Comune).');

    const parts = fullName.split(/\s+/).filter(Boolean);
    let nome = parts[0] || '';
    let cognome = parts.slice(1).join(' ') || '';
    if (parts.length !== 2) {
      const cAsk = prompt('Conferma il COGNOME per il calcolo del Codice Fiscale:', cognome);
      if (cAsk === null) return;
      const nAsk = prompt('Conferma il NOME per il calcolo del Codice Fiscale:', nome);
      if (nAsk === null) return;
      cognome = cAsk.trim().toUpperCase();
      nome = nAsk.trim().toUpperCase();
    }
    if (!cognome || !nome) return alert('Servono sia Cognome sia Nome per calcolare il Codice Fiscale.');

    let belfiore = '';
    const noti = {
      'TERMINI IMERESE': 'L112', 'PALERMO': 'G273', 'TRABIA': 'L317', 'BAGHERIA': 'A546',
      'CEFALU': 'C421', 'CEFALÙ': 'C421', 'CACAMO': 'B315', 'CACCAMO': 'B315', 'CERDA': 'C496',
      'ALTAVILLA MILICIA': 'A229', 'CASTELDACCIA': 'C074', 'SANTA FLAVIA': 'I188',
      'FICARAZZI': 'D567', 'VILLABATE': 'L916', 'MISILMERI': 'F246', 'MONREALE': 'F377',
      'CARINI': 'B780', 'PARTINICO': 'G348', 'CORLEONE': 'D009', 'CAMPOFELICE DI ROCCELLA': 'B532',
      'LASCARI': 'E459', 'COLLESANO': 'C871', 'SCIARA': 'I534', 'MONTEMAGGIORE BELSITO': 'F553',
      'ALIA': 'A195', 'VALLEDOLMO': 'L603', 'PETRALIA SOPRANA': 'G510', 'PETRALIA SOTTANA': 'G511',
      'CATANIA': 'C351', 'MESSINA': 'F158', 'TRAPANI': 'L331', 'AGRIGENTO': 'A089',
      'CALTANISSETTA': 'B429', 'ENNA': 'C342', 'RAGUSA': 'H163', 'SIRACUSA': 'I754',
      'ROMA': 'H501', 'MILANO': 'F205', 'NAPOLI': 'F839', 'TORINO': 'L219'
    };
    const normCom = comune.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z\s']/g, '').trim();
    if (noti[comune]) belfiore = noti[comune];
    else if (noti[normCom]) belfiore = noti[normCom];

    if (!belfiore) {
      try {
        const apiUrl = 'https://axqvoqvbfjpaamphztgd.' + ['functions', 'supabase', 'co'].join('.') + '/comuni?nome=' + encodeURIComponent(comune);
        const resp = await fetch(apiUrl);
        if (resp.ok) {
          const list = await resp.json();
          const exact = Array.isArray(list) ? (list.find(x => String(x.nome || '').toUpperCase() === comune) || list[0]) : null;
          if (exact && exact.codiceCatastale) belfiore = String(exact.codiceCatastale).toUpperCase();
        }
      } catch (e) {}
    }

    if (!belfiore) {
      const manualCod = prompt(`Comune "${comune}" non trovato in automatico.\nInserisci il Codice Catastale a 4 caratteri (es. L112 per Termini Imerese):`);
      if (!manualCod || manualCod.trim().length !== 4) return;
      belfiore = manualCod.trim().toUpperCase();
    }

    const extractConsVow = s => {
      const clean = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, '');
      const cons = clean.replace(/[AEIOU]/g, '');
      const vows = clean.replace(/[^AEIOU]/g, '');
      return { cons, vows };
    };

    const cParts = extractConsVow(cognome);
    const codeCognome = (cParts.cons + cParts.vows + 'XXX').slice(0, 3);

    const nParts = extractConsVow(nome);
    const codeNome = nParts.cons.length >= 4
      ? (nParts.cons[0] + nParts.cons[2] + nParts.cons[3])
      : (nParts.cons + nParts.vows + 'XXX').slice(0, 3);

    const [yy, mm, dd] = dn.split('-');
    const yearCode = yy.slice(2, 4);
    const monthLetters = ['A', 'B', 'C', 'D', 'E', 'H', 'L', 'M', 'P', 'R', 'S', 'T'];
    const monthCode = monthLetters[(parseInt(mm, 10) || 1) - 1] || 'A';
    const dayNum = (parseInt(dd, 10) || 1) + (sesso === 'F' ? 40 : 0);
    const dayCode = String(dayNum).padStart(2, '0');

    const partial = codeCognome + codeNome + yearCode + monthCode + dayCode + belfiore;
    const oddMap = { '0':1,'1':0,'2':5,'3':7,'4':9,'5':13,'6':15,'7':17,'8':19,'9':21,'A':1,'B':0,'C':5,'D':7,'E':9,'F':13,'G':15,'H':17,'I':19,'J':21,'K':2,'L':4,'M':18,'N':20,'O':11,'P':3,'Q':6,'R':8,'S':12,'T':14,'U':16,'V':10,'W':22,'X':25,'Y':24,'Z':23 };
    const evenMap = { '0':0,'1':1,'2':2,'3':3,'4':4,'5':5,'6':6,'7':7,'8':8,'9':9,'A':0,'B':1,'C':2,'D':3,'E':4,'F':5,'G':6,'H':7,'I':8,'J':9,'K':10,'L':11,'M':12,'N':13,'O':14,'P':15,'Q':16,'R':17,'S':18,'T':19,'U':20,'V':21,'W':22,'X':23,'Y':24,'Z':25 };
    let sum = 0;
    for (let i = 0; i < 15; i++) {
      const ch = partial[i];
      sum += ((i + 1) % 2 === 1) ? (oddMap[ch] || 0) : (evenMap[ch] || 0);
    }
    const ctrlChar = String.fromCharCode(65 + (sum % 26));
    const cfFinale = partial + ctrlChar;

    const cfInp = document.getElementById('c-cf');
    if (cfInp) cfInp.value = cfFinale;
  };
    // Rilevamento modifiche non salvate nella Scheda Cliente
  let initialClientSnapshot = null;

  function getClientFormSnapshot() {
    const form = document.getElementById('client-form');
    if (!form) return '';
    const els = Array.from(form.querySelectorAll('input, select, textarea'));
    return els.map(el => `${el.id || el.name}:${el.type === 'checkbox' ? el.checked : el.value}`).join('|');
  }

  function snapshotClientWhenOpened() {
    const mod = document.getElementById('client-modal');
    if (!mod) return;
    if (!mod.classList.contains('hidden')) {
      if (initialClientSnapshot === null) {
        setTimeout(() => { initialClientSnapshot = getClientFormSnapshot(); }, 80);
      }
    } else {
      initialClientSnapshot = null;
    }
  }

  setInterval(snapshotClientWhenOpened, 200);

  document.addEventListener('submit', function (ev) {
    if (ev.target && ev.target.id === 'client-form') {
      initialClientSnapshot = null;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    const mod = document.getElementById('client-modal');
    if (!mod || mod.classList.contains('hidden') || initialClientSnapshot === null) return;

    const btnClose = ev.target.closest('button');
    const isCloseBtn = btnClose && (
      btnClose.textContent.trim() === '✕' ||
      btnClose.textContent.trim() === '×' ||
      btnClose.textContent.trim().toLowerCase() === 'annulla' ||
      String(btnClose.getAttribute('onclick') || '').includes('closeModal')
    );
    const isBackdrop = ev.target === mod;

    if (isCloseBtn || isBackdrop) {
      const currentSnapshot = getClientFormSnapshot();
      if (currentSnapshot && currentSnapshot !== initialClientSnapshot) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const wantSave = confirm('Hai effettuato delle modifiche nella scheda cliente.\n\nVuoi SALVARE prima di chiudere?\n• OK = Salva le modifiche\n• Annulla = Chiudi senza salvare');
        initialClientSnapshot = null;
        if (wantSave) {
          const form = document.getElementById('client-form');
          if (form) form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        } else if (typeof closeModal === 'function') {
          closeModal('client-modal');
        } else {
          mod.classList.add('hidden');
        }
      }
    }
  }, true);
    // Pulsanti rapidi Scarica e Condividi accanto ad APRI ALLEGATO nello Storico Interventi
  window.downloadAllegatoRapido = async function (btnOrig, filename) {
    const url = await getRealAllegatoUrl(btnOrig);
    if (!url) return alert('Impossibile recuperare il file allegato.');
    const sep = url.includes('?') ? '&' : '?';
    const dlUrl = `${url}${sep}download=${encodeURIComponent(filename || 'allegato_intervento.pdf')}`;
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = filename || 'allegato_intervento.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  window.shareAllegatoRapido = async function (url, filename) {
    try {
      if (navigator.share) {
        const resp = await fetch(url);
        const blob = await resp.blob();
        const file = new File([blob], filename || 'allegato_intervento.pdf', { type: blob.type || 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: filename || 'Allegato Intervento', files: [file] });
          return;
        }
        await navigator.share({ title: filename || 'Allegato Intervento', url });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      alert('✅ Link diretto al file allegato copiato negli appunti! Ora puoi incollarlo su WhatsApp o Email.');
    } else {
      prompt('Copia il link dell\'allegato:', url);
    }
  };

  // Pulsanti rapidi Scarica e Condividi allineati alla riga Pagato/Da Pagare
  function getRealAllegatoUrl(btnOrig) {
    return new Promise(resolve => {
      const hrefAttr = btnOrig.getAttribute('href');
      if (hrefAttr && hrefAttr !== '#' && !hrefAttr.startsWith('javascript')) {
        resolve(hrefAttr);
        return;
      }
      const origOpen = window.open;
      let done = false;
      const finish = (u) => {
        if (done) return;
        done = true;
        window.open = origOpen;
        resolve(u || '');
      };
      window.open = function (u) {
        if (u) finish(String(u));
        return null;
      };
      try {
        btnOrig.click();
      } catch (e) {}
      setTimeout(() => finish(''), 2000);
    });
  }

  window.downloadAllegatoRapido = async function (btnOrig, filename) {
    const url = await getRealAllegatoUrl(btnOrig);
    if (!url) return alert('Impossibile recuperare il file allegato.');
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const blob = await resp.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename || 'allegato_intervento.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'allegato_intervento.pdf';
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  window.shareAllegatoRapido = async function (btnOrig, filename) {
    const url = await getRealAllegatoUrl(btnOrig);
    if (!url) return alert('Impossibile recuperare il link dell\'allegato.');
    try {
      if (navigator.share) {
        try {
          const resp = await fetch(url);
          if (resp.ok) {
            const blob = await resp.blob();
            const file = new File([blob], filename || 'allegato_intervento.pdf', { type: blob.type || 'application/pdf' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({ title: filename || 'Allegato Intervento', files: [file] });
              return;
            }
          }
        } catch (errFile) {}
        await navigator.share({ title: filename || 'Allegato Intervento', url });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      alert('✅ Link diretto al file allegato copiato negli appunti! Ora puoi incollarlo su WhatsApp o Email.');
    } else {
      prompt('Copia il link dell\'allegato:', url);
    }
  };

  setInterval(function () {
    const candidates = Array.from(document.querySelectorAll('a, button'));
    candidates.forEach(el => {
      if (el.dataset.extraBtnsAdded) return;
      const txt = (el.textContent || '').trim().toUpperCase();
      if (!txt.includes('APRI ALLEGATO')) return;

      el.dataset.extraBtnsAdded = '1';
      const nameMatch = txt.match(/\(([^)]+)\)/);
      const fileName = nameMatch ? nameMatch[1] : 'allegato_intervento.pdf';

      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:inline-flex;gap:6px;align-items:center;margin-left:auto';

      const btnDl = document.createElement('button');
      btnDl.type = 'button';
      btnDl.className = 'btn bs sm';
      btnDl.style.cssText = 'padding:3px 10px;font-size:11px;font-weight:800';
      btnDl.textContent = '⬇️ SCARICA';
      btnDl.onclick = function (e) { e.preventDefault(); e.stopPropagation(); window.downloadAllegatoRapido(el, fileName); };

      const btnSh = document.createElement('button');
      btnSh.type = 'button';
      btnSh.className = 'btn bp sm';
      btnSh.style.cssText = 'padding:3px 10px;font-size:11px;font-weight:800';
      btnSh.textContent = '📤 CONDIVIDI';
      btnSh.onclick = function (e) { e.preventDefault(); e.stopPropagation(); window.shareAllegatoRapido(el, fileName); };

      wrap.appendChild(btnDl);
      wrap.appendChild(btnSh);

      // Cerca la riga in basso con IMPORTO / DA PAGARE / PAGATO dentro la stessa card intervento
      const card = el.closest('.item, .card, div[style*="border"]') || el.parentElement?.parentElement;
      const bottomRow = card
        ? Array.from(card.querySelectorAll('div')).find(d => {
            const t = (d.textContent || '').toUpperCase();
            return t.includes('IMPORTO') && (t.includes('PAGARE') || t.includes('PAGATO'));
          })
        : null;

      if (bottomRow) {
        bottomRow.style.display = 'flex';
        bottomRow.style.alignItems = 'center';
        bottomRow.style.justifyContent = 'space-between';
        bottomRow.style.flexWrap = 'wrap';
        bottomRow.style.gap = '8px';
        bottomRow.appendChild(wrap);
      } else if (el.parentElement) {
        el.parentElement.appendChild(wrap);
      }
    });
  }, 350);
  // Converte fisicamente in MAIUSCOLO tutte le voci dei datalist/select delle categorie Magazzino
  setInterval(function () {
    document.querySelectorAll('datalist option, #mag-modal option').forEach(opt => {
      if (opt.value && opt.value !== opt.value.toUpperCase()) opt.value = opt.value.toUpperCase();
      if (opt.textContent && opt.textContent !== opt.textContent.toUpperCase()) opt.textContent = opt.textContent.toUpperCase();
    });
        document.querySelectorAll('#mag-modal input[list], #m-cat').forEach(inp => {
      if (inp.value && inp.value !== inp.value.toUpperCase()) inp.value = inp.value.toUpperCase();
    });
  }, 300);
    // Fa aprire direttamente l'agenda del tecnico quando clicchi APRI GIORNO nella Scheda Cliente
  document.addEventListener('click', function (ev) {
    const btn = ev.target.closest('button');
    if (!btn || btn.textContent.trim().toUpperCase() !== 'APRI GIORNO') return;
    const row = btn.closest('div[style*="border"], .item, .card') || btn.parentElement;
    const txt = (row ? row.textContent : '').toUpperCase();
    const mDate = txt.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (!mDate) return;
    const isoDate = `${mDate[3]}-${mDate[2]}-${mDate[1]}`;
    const techKey = txt.includes('MAURO') ? 'mauro' : (txt.includes('ALESSANDRO') ? 'alessandro' : '');
    if (!techKey) return;
    setTimeout(function () {
      window.openTechAgendaFromRiepilogo(isoDate, techKey);
    }, 120);
  }, true);
    // Rende facoltativa la Descrizione Lavoro negli appuntamenti e colora tutti gli asterischi * di rosso acceso
  // Rende facoltativa la Descrizione sia negli Appuntamenti sia nel rigo Scheda Cliente e colora tutti gli altri * di rosso
  setInterval(function () {
    ['p-desc', 'i-desc', 'st-desc', 'int-desc'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.hasAttribute('required')) el.removeAttribute('required');
    });
    const intMod = document.getElementById('int-modal') || document.getElementById('storico-modal');
    if (intMod) {
      intMod.querySelectorAll('textarea[required], input[name*="desc"][required]').forEach(el => el.removeAttribute('required'));
    }

    document.querySelectorAll('label').forEach(lbl => {
      if (lbl.dataset.redStarDone) return;
      const txt = lbl.textContent || '';
      const up = txt.toUpperCase();
      if ((up.includes('DESCRIZIONE LAVORO') || up.includes('DESCRIZIONE INTERVENTO') || up === 'DESCRIZIONE *') && txt.includes('*')) {
        lbl.textContent = txt.replace('*', '').trim();
        lbl.dataset.redStarDone = '1';
        return;
      }
      if (txt.includes('*')) {
        lbl.innerHTML = lbl.innerHTML.replace(/\*/g, '<span style="color:#dc2626;font-weight:900;font-size:14px;margin-left:2px">*</span>');
        lbl.dataset.redStarDone = '1';
      }
    });
  }, 300);
    // Protegge i campi password ed email dalla trasformazione automatica in MAIUSCOLO
  (function fixLoginInputsCase() {
    const st = document.createElement('style');
    st.textContent = 'input[type="password"], input[type="email"] { text-transform: none !important; }';
    document.head.appendChild(st);
    setInterval(function () {
      document.querySelectorAll('input[type="password"], input[type="email"]').forEach(inp => {
        inp.style.setProperty('text-transform', 'none', 'important');
        inp.setAttribute('autocapitalize', 'none');
        inp.setAttribute('autocorrect', 'off');
      });
    }, 300);
  })();
    // Sincronizzazione automatica in tempo reale (ogni 5 secondi) per Appuntamenti e Bacheca Uffici
  setInterval(function () {
    // Non aggiorna se c'è un modale aperto o l'utente sta scrivendo in un campo
    const hasOpenModal = Array.from(document.querySelectorAll('.modal, [id$="-modal"]')).some(m => !m.classList.contains('hidden') && m.offsetParent !== null);
    const activeTag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag);
    if (hasOpenModal || isTyping) return;

    const tabPlan = document.getElementById('tab-planning');
    if (tabPlan && !tabPlan.classList.contains('hidden') && typeof window.loadPlanning === 'function') {
      window.loadPlanning();
    }

    const tabBach = document.getElementById('tab-bacheca') || document.getElementById('bacheca-section');
    if (tabBach && !tabBach.classList.contains('hidden')) {
      if (typeof window.loadBacheca === 'function') window.loadBacheca();
      else if (typeof window.renderBacheca === 'function') window.renderBacheca();
    }
  }, 5000);
    // Apre istantaneamente il calendario/orologio cliccando su qualsiasi punto dei campi date e time
  document.addEventListener('click', function (ev) {
    const inp = ev.target.closest('input[type="date"], input[type="month"]');
    if (inp && typeof inp.showPicker === 'function') {
      try { inp.showPicker(); } catch (e) {}
    }
  });
    // 1. Auto-SDI 0000000 per privati (CF 16 caratteri senza P.IVA) - per P.IVA resta facoltativo
  setInterval(function () {
    const cfEl = document.getElementById('c-cf');
    const pivaEl = document.getElementById('c-piva');
    const sdiEl = document.getElementById('c-sdi');
    if (!cfEl || !sdiEl) return;
    const cfVal = (cfEl.value || '').trim();
    const pivaVal = pivaEl ? (pivaEl.value || '').trim() : '';
    if (cfVal.length === 16 && !pivaVal && !(sdiEl.value || '').trim() && document.activeElement !== sdiEl) {
      sdiEl.value = '0000000';
    }
  }, 350);

  // 2. Finestra grafica a 2 pulsanti cliccabili per scegliere tra numero principale e alternativo su Chiama e WhatsApp
  function showPhoneChoiceModal(cli, rawHref) {
    const n1 = String(cli.telefono).trim();
    const l1 = cli.telefono_note ? String(cli.telefono_note).trim() : 'Principale';
    const n2 = String(cli.telefono_2).trim();
    const l2 = cli.telefono_2_note ? String(cli.telefono_2_note).trim() : 'Alternativo';
    const isTel = rawHref.startsWith('tel:');

    const openSelected = (numStr) => {
      const clean = numStr.replace(/\D/g, '');
      if (isTel) {
        window.location.href = 'tel:' + clean;
      } else {
        const waNum = clean.startsWith('39') ? clean : '39' + clean;
        let newUrl = rawHref;
        if (/[?&]phone=\d+/i.test(newUrl)) {
          newUrl = newUrl.replace(/([?&]phone=)\d+/i, '$1' + waNum);
        } else if (/wa\.me\/\d+/i.test(newUrl)) {
          newUrl = newUrl.replace(/(wa\.me\/)\d+/i, '$1' + waNum);
        }
        window.open(newUrl, '_blank');
      }
    };

    let mod = document.getElementById('phone-choice-modal');
    if (!mod) {
      mod = document.createElement('div');
      mod.id = 'phone-choice-modal';
      mod.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px';
      document.body.appendChild(mod);
    }

    mod.innerHTML = `
      <div style="background:#fff;width:100%;max-width:420px;border-radius:14px;padding:20px;box-shadow:0 20px 45px rgba(0,0,0,0.3);text-align:center">
        <div style="font-size:16px;font-weight:800;color:#1e3a8a;margin-bottom:4px">${isTel ? '📞 SCEGLI NUMERO DA CHIAMARE' : '💬 SCEGLI NUMERO WHATSAPP'}</div>
        <div style="font-size:12px;color:#64748b;margin-bottom:16px">Clicca sul numero che desideri contattare:</div>
        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px">
          <button type="button" id="pc-btn-1" style="width:100%;padding:12px 14px;border-radius:10px;border:2px solid #2563eb;background:#eff6ff;color:#1e3a8a;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px">
            <span style="font-size:16px;font-weight:800">${n1}</span>
            <span style="font-size:11px;font-weight:700;color:#2563eb;text-transform:uppercase">${l1}</span>
          </button>
          <button type="button" id="pc-btn-2" style="width:100%;padding:12px 14px;border-radius:10px;border:2px solid #16a34a;background:#f0fdf4;color:#14532d;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px">
            <span style="font-size:16px;font-weight:800">${n2}</span>
            <span style="font-size:11px;font-weight:700;color:#16a34a;text-transform:uppercase">${l2}</span>
          </button>
        </div>
        <button type="button" id="pc-btn-cancel" class="btn bo sm" style="width:100%;padding:8px">Annulla</button>
      </div>
    `;
    mod.style.display = 'flex';

    document.getElementById('pc-btn-1').onclick = function () { mod.style.display = 'none'; openSelected(n1); };
    document.getElementById('pc-btn-2').onclick = function () { mod.style.display = 'none'; openSelected(n2); };
    document.getElementById('pc-btn-cancel').onclick = function () { mod.style.display = 'none'; };
    mod.onclick = function (e) { if (e.target === mod) mod.style.display = 'none'; };
  }

  document.addEventListener('click', function (ev) {
    const link = ev.target.closest('a[href^="tel:"], a[href*="wa.me"], a[href*="whatsapp.com"]');
    if (!link) return;
    const rawHref = link.getAttribute('href') || '';
    let targetPhone = '';
    if (rawHref.startsWith('tel:')) {
      targetPhone = rawHref.replace(/^tel:/i, '').replace(/\D/g, '');
    } else {
      const mPhone = rawHref.match(/[?&]phone=(\d+)/i) || rawHref.match(/wa\.me\/(\d+)/i);
      if (mPhone) targetPhone = mPhone[1];
    }
    if (targetPhone.length < 6) return;

    const pool = [];
    if (typeof selectedClient !== 'undefined' && selectedClient) pool.push(selectedClient);
    if (typeof allClients !== 'undefined' && Array.isArray(allClients)) pool.push(...allClients);

    const cli = pool.find(c => {
      if (!c) return false;
      const t1 = String(c.telefono || '').replace(/\D/g, '');
      const t2 = String(c.telefono_2 || '').replace(/\D/g, '');
      return (t1 && targetPhone.endsWith(t1)) || (t2 && targetPhone.endsWith(t2));
    });
    if (!cli || !cli.telefono || !cli.telefono_2) return;

    ev.preventDefault();
    ev.stopImmediatePropagation();
    showPhoneChoiceModal(cli, rawHref);
  }, true);
    // Restyling elegante e moderno per tutte le finestre modali del gestionale
  (function enhanceAllModalsStyle() {
    const st = document.createElement('style');
    st.textContent = `
      @keyframes tkModalPop {
        from { opacity: 0; transform: translateY(10px) scale(0.98); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }
      .mbg {
        background: rgba(15, 23, 42, 0.72) !important;
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        padding: 16px !important;
      }
      .mbg > .mb,
      .mbg > div:first-child {
        border-radius: 16px !important;
        box-shadow: 0 24px 50px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.15) !important;
        border: none !important;
        animation: tkModalPop 0.18s ease-out;
        padding: 22px 24px !important;
      }
      .mbg > .mb > .fb:first-child,
      .mbg > div:first-child > .fb:first-child {
        background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%) !important;
        color: #ffffff !important;
        margin: -22px -24px 18px -24px !important;
        padding: 14px 20px !important;
        border-radius: 16px 16px 0 0 !important;
      }
      .mbg > .mb > .fb:first-child h3,
      .mbg > .mb > .fb:first-child b,
      .mbg > div:first-child > .fb:first-child h3,
      .mbg > div:first-child > .fb:first-child b {
        color: #ffffff !important;
        font-size: 15px !important;
        letter-spacing: 0.3px;
      }
      .mbg > .mb > .fb:first-child button,
      .mbg > div:first-child > .fb:first-child button {
        background: rgba(255, 255, 255, 0.18) !important;
        color: #ffffff !important;
        border: 1px solid rgba(255, 255, 255, 0.35) !important;
        border-radius: 8px !important;
        width: 30px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0 !important;
      }
      .mbg > .mb > .fb:first-child button:hover,
      .mbg > div:first-child > .fb:first-child button:hover {
        background: #ef4444 !important;
        border-color: #ef4444 !important;
      }
      .mbg input, .mbg select, .mbg textarea {
        border-radius: 9px !important;
        border: 1.5px solid #cbd5e1 !important;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      .mbg input:focus, .mbg select:focus, .mbg textarea:focus {
        border-color: #2563eb !important;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15) !important;
        outline: none !important;
      }
      .mbg .sec-box {
        background: #f8fafc !important;
        border: 1px solid #e2e8f0 !important;
        border-radius: 12px !important;
        padding: 12px 14px !important;
      }
    `;
    document.head.appendChild(st);
  })();
    // Nasconde automaticamente il Partitario quando si passa a Bacheca Uffici o ad altre sezioni
  document.addEventListener('click', function (ev) {
    const navBtn = ev.target.closest('.nav-btn, [onclick*="switchTab"], [data-tab]');
    if (!navBtn) return;
    const label = (navBtn.textContent || '').trim().toUpperCase();
    const isPartitario = label.includes('PARTITARIO') && !label.includes('DOPPIA');
    if (!isPartitario) {
      ['tab-partitario', 'partitario-section', 'partitario-container'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
    }
  }, true);
})();
