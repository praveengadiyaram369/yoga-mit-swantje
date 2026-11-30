/* YoMaNa – Bearbeitungsmodus für Swantje.
   Aktiv nur mit ?bearbeiten in der Adresse (main.js lädt diese Datei dann nach).
   Änderungen bleiben NUR im Browser von Swantje (localStorage) und werden als Text verschickt.
   Die echte Website ändert sich erst, wenn die Änderungen eingearbeitet und hochgeladen werden. */
(function () {
  'use strict';

  var KEY = 'yomana-aenderungen';
  var page = location.pathname.split('/').pop() || 'index.html';
  var SELECT = [
    'main h1', 'main h2', 'main h3', 'main p', 'main li', 'main dt', 'main dd', 'main summary',
    'main figcaption', 'main .eyebrow', 'main .btn', 'main .link-arrow', 'main .tag',
    'main address', 'main blockquote', '.footer p'
  ].join(', ');
  var MULTILINE = /^(P|LI|DD|BLOCKQUOTE|ADDRESS)$/;

  /* ---------- Speicher ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} updateCount(); }
  function norm(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function textOf(el) {
    return norm((el.innerText || el.textContent || '').replace(/\n+/g, ' ¶ ')).replace(/^¶\s*|\s*¶$/g, '');
  }
  function pathOf(el) {
    var parts = [];
    while (el && el !== document.body) {
      var i = 1, s = el;
      while ((s = s.previousElementSibling)) if (s.tagName === el.tagName) i++;
      parts.unshift(el.tagName.toLowerCase() + ':' + i);
      el = el.parentElement;
    }
    return parts.join('>');
  }

  /* ---------- Texte bearbeitbar machen ---------- */
  document.documentElement.classList.add('edit-mode');
  document.querySelectorAll('.reveal, .reveal-stagger').forEach(function (e) { e.classList.add('in'); });

  var stored = load();
  var els = [];
  document.querySelectorAll(SELECT).forEach(function (el) {
    if (el.closest('[data-edit]') || el.closest('.edit-bar') || !norm(el.textContent)) return;
    if (el.closest('[aria-hidden="true"]') || el.classList.contains('mail-big')) return;
    el.setAttribute('data-edit', '');
    el.dataset.orig = textOf(el);
    el.dataset.path = pathOf(el);
    el.contentEditable = 'true';
    el.spellcheck = true;
    var hit = stored.filter(function (e) { return e.type === 'text' && e.page === page && e.path === el.dataset.path; })[0];
    if (hit && hit.old === el.dataset.orig) {
      el.innerText = hit.neu.replace(/ ¶ /g, '\n');
      el.classList.add('edit-changed');
    }
    els.push(el);
  });

  function record(el) {
    var now = textOf(el), list = load(), path = el.dataset.path;
    list = list.filter(function (e) { return !(e.type === 'text' && e.page === page && e.path === path); });
    if (now !== el.dataset.orig) {
      list.push({ type: 'text', page: page, path: path, old: el.dataset.orig, neu: now });
      el.classList.add('edit-changed');
    } else {
      el.classList.remove('edit-changed');
    }
    save(list);
  }

  document.addEventListener('input', function (e) {
    var el = e.target.closest && e.target.closest('[data-edit]');
    if (el) record(el);
  });
  // Nur reinen Text einfügen (keine Formatierung aus Word/WhatsApp)
  document.addEventListener('paste', function (e) {
    if (!e.target.closest || !e.target.closest('[data-edit]')) return;
    e.preventDefault();
    var t = (e.clipboardData || window.clipboardData).getData('text');
    document.execCommand('insertText', false, t);
  });
  document.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('[data-edit]');
    if (!el) return;
    if (e.key === 'Enter' && !MULTILINE.test(el.tagName)) e.preventDefault();      // Überschriften/Buttons einzeilig
    if (e.key === ' ' && el.tagName === 'SUMMARY') {                                  // Leertaste klappt sonst die Frage auf/zu
      e.preventDefault(); document.execCommand('insertText', false, ' ');
    }
  });

  /* ---------- Links: in Texten nicht folgen, Seitenwechsel im Bearbeitungsmodus halten ---------- */
  document.querySelectorAll('a[href]').forEach(function (a) {
    if (a.closest('[data-edit]')) return;
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
    if (u.origin === location.origin && /\.html$|\/$/.test(u.pathname)) {
      u.searchParams.set('bearbeiten', '');
      a.href = u.toString();
    }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (a && a.closest('[data-edit]')) { e.preventDefault(); return; }
    var img = e.target.closest && e.target.closest('main img');
    if (img && !e.target.closest('.edit-bar')) {
      e.preventDefault();
      var src = (img.currentSrc || img.src || '').split('/').pop();
      addNote('Foto: ' + src + (img.alt ? ' („' + img.alt.slice(0, 80) + '“)' : ''),
        'Was soll mit diesem Foto passieren? (z. B. austauschen, weglassen, anderes Foto aus meinem Ordner …)');
    }
  }, true);

  /* ---------- Notizen ---------- */
  function addNote(ref, question) {
    var t = window.prompt(question || 'Deine Notiz (z. B. neuer Absatz, neues Foto, etwas weglassen):', '');
    if (!t || !norm(t)) return;
    var list = load();
    list.push({ type: 'note', page: page, ref: ref || '', text: norm(t) });
    save(list);
    toast('Notiz gespeichert');
  }

  /* ---------- Werkzeugleiste ---------- */
  var bar = document.createElement('div');
  bar.className = 'edit-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Bearbeitungsmodus');
  bar.innerHTML =
    '<div class="edit-bar-info"><b>Bearbeitungsmodus</b><span>Tippe auf einen Text und ändere ihn direkt. Foto antippen = Foto-Wunsch.</span></div>' +
    '<div class="edit-bar-actions">' +
    '<button type="button" data-act="note">+ Notiz</button>' +
    '<button type="button" data-act="review" class="edit-primary">Ansehen &amp; senden (<span class="edit-count">0</span>)</button>' +
    '<button type="button" data-act="exit">Beenden</button>' +
    '</div>';
  document.body.appendChild(bar);

  var dlg = document.createElement('dialog');
  dlg.className = 'edit-dialog';
  dlg.innerHTML =
    '<h2>Deine Änderungen</h2>' +
    '<p class="edit-hint">Prüfe kurz die Liste und schick sie dann per E-Mail oder WhatsApp an Praveen.</p>' +
    '<ol class="edit-list"></ol>' +
    '<div class="edit-dialog-actions">' +
    '<button type="button" data-act="mail" class="edit-primary">Per E-Mail senden</button>' +
    '<button type="button" data-act="copy">Text kopieren (für WhatsApp)</button>' +
    '<button type="button" data-act="file">Als Datei speichern</button>' +
    '<button type="button" data-act="reset" class="edit-danger">Alles zurücksetzen</button>' +
    '<button type="button" data-act="close">Schließen</button>' +
    '</div>';
  document.body.appendChild(dlg);

  function updateCount() {
    var n = load().length;
    bar.querySelector('.edit-count').textContent = n;
  }
  updateCount();

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'edit-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }

  function compile() {
    var list = load().slice().sort(function (a, b) { return a.page < b.page ? -1 : a.page > b.page ? 1 : 0; });
    var lines = [
      'Änderungswünsche für www.yomana.de',
      'Erstellt am ' + new Date().toLocaleString('de-DE'),
      'Anzahl: ' + list.length, ''
    ];
    list.forEach(function (e, i) {
      lines.push('[' + (i + 1) + '] Seite: ' + e.page + (e.type === 'note' ? ' – NOTIZ' : ''));
      if (e.type === 'text') {
        lines.push('VORHER: ' + e.old);
        lines.push('NACHHER: ' + e.neu);
        lines.push('STELLE: ' + e.path);
      } else {
        if (e.ref) lines.push('BEZUG: ' + e.ref);
        lines.push('NOTIZ: ' + e.text);
      }
      lines.push('');
    });
    lines.push('(¶ = neuer Absatz)');
    return lines.join('\n');
  }

  function renderList() {
    var ol = dlg.querySelector('.edit-list');
    ol.innerHTML = '';
    var list = load();
    if (!list.length) { ol.innerHTML = '<li class="edit-empty">Noch keine Änderungen.</li>'; return; }
    list.forEach(function (e, i) {
      var li = document.createElement('li');
      var head = document.createElement('div');
      head.className = 'edit-item-head';
      head.textContent = e.page + (e.type === 'note' ? ' · Notiz' : '');
      li.appendChild(head);
      function row(label, txt, cls) {
        var p = document.createElement('p');
        p.className = cls || '';
        var b = document.createElement('b'); b.textContent = label + ' ';
        p.appendChild(b); p.appendChild(document.createTextNode(txt));
        li.appendChild(p);
      }
      if (e.type === 'text') { row('Vorher:', e.old, 'edit-old'); row('Nachher:', e.neu, 'edit-new'); }
      else { if (e.ref) row('Bezug:', e.ref); row('Notiz:', e.text, 'edit-new'); }
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'edit-remove'; del.textContent = 'Entfernen';
      del.addEventListener('click', function () {
        var l = load(); l.splice(i, 1); save(l);
        if (e.type === 'text' && e.page === page) {
          var el = document.querySelector('[data-path="' + e.path + '"]');
          if (el) { el.innerText = e.old.replace(/ ¶ /g, '\n'); el.classList.remove('edit-changed'); }
        }
        renderList();
      });
      li.appendChild(del);
      ol.appendChild(li);
    });
  }

  function copyText(txt) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt);
    var ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
    return Promise.resolve();
  }

  function act(name) {
    var txt;
    if (name === 'note') return addNote('', null);
    if (name === 'review') { renderList(); return dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }
    if (name === 'close') return dlg.close ? dlg.close() : dlg.removeAttribute('open');
    if (name === 'exit') {
      var u = new URL(location.href); u.searchParams.delete('bearbeiten');
      location.href = u.toString().replace(/\?$/, '');
      return;
    }
    if (!load().length && name !== 'reset') { toast('Noch keine Änderungen'); return; }
    txt = compile();
    if (name === 'mail') {
      if (txt.length > 1800) {
        copyText(txt).then(function () {
          alert('Die Liste ist lang. Sie wurde kopiert – öffne gleich die E-Mail und füge sie dort ein (gedrückt halten → Einfügen).');
          location.href = 'mailto:?subject=' + encodeURIComponent('Änderungswünsche yomana.de');
        });
      } else {
        location.href = 'mailto:?subject=' + encodeURIComponent('Änderungswünsche yomana.de') + '&body=' + encodeURIComponent(txt);
      }
    } else if (name === 'copy') {
      copyText(txt).then(function () { toast('Kopiert – jetzt in WhatsApp einfügen'); });
    } else if (name === 'file') {
      var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'aenderungen-yomana-' + new Date().toISOString().slice(0, 10) + '.txt';
      document.body.appendChild(a); a.click(); a.remove();
    } else if (name === 'reset') {
      if (!window.confirm('Alle gespeicherten Änderungen löschen? Mach das erst, wenn Praveen sie bekommen hat.')) return;
      save([]);
      els.forEach(function (el) {
        if (el.classList.contains('edit-changed')) { el.innerText = el.dataset.orig.replace(/ ¶ /g, '\n'); el.classList.remove('edit-changed'); }
      });
      renderList();
      toast('Zurückgesetzt');
    }
  }

  [bar, dlg].forEach(function (root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (b) { e.preventDefault(); e.stopPropagation(); act(b.getAttribute('data-act')); }
    });
  });
})();
