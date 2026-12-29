(function () {
  var rot = document.getElementById('namn-med-grundamnen');
  if (!rot || rot.dataset.klar) return;
  rot.dataset.klar = '1';
  // tecken|namn|atommassa|grupp, i ordning efter atomnummer. Massa inom [ ] är masstalet för en radioaktiv isotop.
  var AMNEN = '__AMNEN__'.split(';').map(function (r, i) {
    var d = r.split('|'), m = d[2];
    return { z: i + 1, t: d[0], n: d[1], m: m, v: parseFloat(m.replace('[', '')), g: d[3] };
  });
  var TECKEN = {};
  AMNEN.forEach(function (a) { TECKEN[a.t.toLowerCase()] = a; });
  var TAL = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'];

  // Alla uppdelningar av ett ord: så få bokstäver över som möjligt, sedan så få rutor som möjligt.
  function dela(ord) {
    var b = Array.from(ord), n = b.length, kvar = new Array(n + 1), i;
    kvar[n] = [0, 0];
    for (i = n - 1; i >= 0; i--) {
      var val = [[kvar[i + 1][0] + 1, kvar[i + 1][1] + 1]];
      if (TECKEN[b[i].toLowerCase()]) val.push([kvar[i + 1][0], kvar[i + 1][1] + 1]);
      if (i + 1 < n && TECKEN[(b[i] + b[i + 1]).toLowerCase()]) val.push([kvar[i + 2][0], kvar[i + 2][1] + 1]);
      val.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
      kvar[i] = val[0];
    }
    var ut = [];
    (function ga(i, rutor, over) {
      if (ut.length >= 400 || over + kvar[i][0] > kvar[0][0]) return;
      if (i === n) { ut.push(rutor); return; }
      var par = i + 1 < n && TECKEN[(b[i] + b[i + 1]).toLowerCase()];
      if (par) ga(i + 2, rutor.concat(par), over);
      var en = TECKEN[b[i].toLowerCase()];
      if (en) ga(i + 1, rutor.concat(en), over);
      else ga(i + 1, rutor.concat(b[i].toUpperCase()), over + 1);
    })(0, [], 0);
    ut.sort(function (x, y) { return x.length - y.length; });
    return ut.slice(0, 12);
  }

  var falt = rot.querySelector('.ng__falt'), rensa = rot.querySelector('.ng__rensa'),
    rutor = rot.querySelector('.ng__rutor'), svar = rot.querySelector('.ng__svar'),
    fakta = rot.querySelector('.ng__fakta'), gor = rot.querySelector('.ng__gor'),
    annan = rot.querySelector('.ng__annan'), delaKnapp = rot.querySelector('.ng__dela');
  var nu = { text: '', val: 0, antal: 1, rader: [] }, forra = [], spara;

  function el(tagg, klass, text) {
    var e = document.createElement(tagg);
    e.className = klass;
    if (text != null) e.textContent = text;
    return e;
  }
  function lista(ord) {
    return ord.length < 2 ? ord.join('') : ord.slice(0, -1).join(', ') + ' och ' + ord[ord.length - 1];
  }
  function stor(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function stada(s) {
    return s.normalize('NFC').replace(/[^\p{L}\s\-]/gu, '').replace(/\s+/g, ' ').replace(/^[\s\-]+|[\s\-]+$/g, '').slice(0, 30);
  }

  // Rutorna blir så stora som får plats: helst hela ordet på en rad.
  function storlek() {
    if (!nu.rader.length) return;
    var bredd = rutor.clientWidth, glipa = 6, minst = 120;
    nu.rader.forEach(function (rad) {
      var rader = 1, s;
      do { s = (bredd - glipa * (Math.ceil(rad.length / rader) - 1)) / Math.ceil(rad.length / rader); rader++; } while (s < 54 && rader < 8);
      minst = Math.min(minst, Math.floor(s));
    });
    rutor.style.setProperty('--ng-r', minst + 'px');
    rutor.classList.toggle('ng__rutor--sma', minst < 84);
  }

  function rita() {
    var ord = nu.text ? nu.text.split(/[\s\-]+/).filter(Boolean) : [];
    rensa.hidden = !falt.value;
    rutor.textContent = '';
    if (!ord.length) {
      nu.rader = forra = [];
      svar.textContent = 'Skriv ett namn så visas det här.';
      fakta.textContent = '';
      annan.hidden = true;
      gor.textContent = 'Gör en tavla av ditt namn';
      gor.href = gor.dataset.till;
      return;
    }
    var delar = ord.map(dela);
    nu.antal = delar.reduce(function (a, d) { return Math.min(a * d.length, 999); }, 1);
    var rest = nu.val % nu.antal;
    nu.rader = [];
    for (var i = delar.length - 1; i >= 0; i--) {
      nu.rader.unshift(delar[i][rest % delar[i].length]);
      rest = Math.floor(rest / delar[i].length);
    }
    var amnen = [], over = [], k = 0, visas = [], samma = 0;
    nu.rader.forEach(function (rad) { rad.forEach(function (a) { visas.push(a.t || a); }); });
    while (samma < visas.length && visas[samma] === forra[samma]) samma++;
    forra = visas;
    nu.rader.forEach(function (rad) {
      var r = el('div', 'ng__ord');
      rad.forEach(function (a) {
        var ruta = el('div', 'ng__ruta' + (typeof a === 'string' ? ' ng__ruta--tom' : ' ng-' + a.g));
        if (k < samma) ruta.classList.add('ng__ruta--kvar');
        else ruta.style.setProperty('--i', k - samma);
        k++;
        if (typeof a === 'string') {
          if (over.indexOf(a) < 0) over.push(a);
          ruta.appendChild(el('span', 'ng__te', a));
        } else {
          amnen.push(a);
          ruta.appendChild(el('span', 'ng__nr', a.z));
          ruta.appendChild(el('span', 'ng__te', a.t));
          ruta.appendChild(el('span', 'ng__na', stor(a.n)));
          ruta.appendChild(el('span', 'ng__ma', a.m.replace('.', ',')));
        }
        r.appendChild(ruta);
      });
      rutor.appendChild(r);
    });
    storlek();

    var namn = nu.text.split(' ').map(stor).join(' ');
    svar.textContent = '';
    svar.appendChild(el('strong', '', !over.length ? 'Ja!' : !amnen.length ? 'Nej.' : over.length < 2 ? 'Nästan!' : 'Inte hela vägen.'));
    svar.appendChild(document.createTextNode(' ' + (!over.length
      ? namn + ' går att skriva med ' + (TAL[amnen.length] || amnen.length) + (amnen.length < 2 ? ' grundämne.' : ' grundämnen.')
      : !amnen.length ? 'Ingen bokstav i ' + namn + ' är ett kemiskt tecken.'
        : lista(over) + ' blir över i ' + namn + '.')));
    fakta.textContent = !amnen.length ? '' : stor(lista(amnen.map(function (a) { return a.n; }))) + '. ' +
      amnen.reduce(function (s, a) { return s + a.z; }, 0) + '\u00a0protoner, molmassa ' +
      amnen.reduce(function (s, a) { return s + a.v; }, 0).toFixed(1).replace('.', ',') + '\u00a0g/mol.';
    annan.hidden = nu.antal < 2;
    annan.textContent = 'Annan stavning (' + (nu.val % nu.antal + 1) + ' av ' + nu.antal + ')';
    var egen = namn !== 'Namn';
    gor.textContent = 'Gör en tavla av ' + (!egen ? 'ditt namn' : namn.length < 15 ? namn : 'namnet');
    gor.href = gor.dataset.till + (egen ? '?namn=' + encodeURIComponent(namn) : '');
  }

  function lank() { return location.href.split('#')[0].split('?')[0] + '#namn=' + encodeURIComponent(nu.text); }
  function visa(text, fran) {
    nu.text = stada(text);
    nu.val = 0;
    if (fran !== 'falt') falt.value = nu.text;
    rita();
    clearTimeout(spara);
    if (fran) spara = setTimeout(function () {
      try { history.replaceState(history.state, '', nu.text ? lank() : location.href.split('#')[0]); } catch (e) { /* för många byten */ }
    }, 600);
  }
  function franAdress() {
    var m = /[#&?]namn=([^&]*)/.exec(location.hash) || /[?&]namn=([^&#]*)/.exec(location.search);
    try { return m ? stada(decodeURIComponent(m[1].replace(/\+/g, ' '))) : ''; } catch (e) { return ''; }
  }

  // Nyhetsbrevsrutan väntar medan någon provar namn (temats newsletter-popup.js läser arthenaBusyAt).
  ['input', 'click', 'focusin'].forEach(function (h) {
    rot.addEventListener(h, function () { window.arthenaBusyAt = Date.now(); });
  });
  falt.addEventListener('input', function () { visa(falt.value, 'falt'); });
  falt.addEventListener('focus', function () { setTimeout(function () { falt.select(); }, 0); });
  rot.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); falt.blur(); });
  rensa.addEventListener('click', function () { visa('', 'knapp'); falt.focus(); });
  annan.addEventListener('click', function () { nu.val = (nu.val + 1) % nu.antal; rita(); });
  if (navigator.share || (navigator.clipboard && window.isSecureContext)) {
    delaKnapp.hidden = false;
    delaKnapp.addEventListener('click', function () {
      var namn = nu.text || 'Namn', url = nu.text ? lank() : location.href.split('#')[0];
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        navigator.share({ title: namn + ' i grundämnen', url: url }).catch(function () {});
      } else {
        navigator.clipboard.writeText(url).then(function () {
          delaKnapp.textContent = 'Länken är kopierad';
          setTimeout(function () { delaKnapp.textContent = 'Dela'; }, 2500);
        }, function () {});
      }
    });
  }
  // Namnen längre ner på sidan visas i verktyget.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-ng]');
    if (!a) return;
    e.preventDefault();
    window.arthenaBusyAt = Date.now();
    visa(a.dataset.ng || a.textContent, 'lista');
    var lugn = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var topp = rot.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: topp, behavior: lugn ? 'auto' : 'smooth' });
  });
  window.addEventListener('hashchange', function () { var n = franAdress(); if (n) visa(n); });
  if ('ResizeObserver' in window) new ResizeObserver(storlek).observe(rutor.parentNode);
  else window.addEventListener('resize', storlek);
  visa(franAdress() || falt.value);
})();
