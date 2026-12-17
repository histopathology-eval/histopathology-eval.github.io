/* Tissue lab and interactive result charts.
   Spot colors (SPOTS) are read from the paper's spatial figure: one example section per organ,
   order = measured, TabPFN, kNN, ridge, MLP. Printed PCCs are the figure's own labels.
   Per-organ bars (R) are read from the paper's vector figures. */
(function () {
  'use strict';
  var U = window.UI, $ = U.$, s = U.s, h = U.h, STILL = U.still;
  var ENC = ['UNI', 'Phikon', 'Phikon-v2', 'Lunit', 'CTransPath'], COL = ['#0072B2', '#E69F00', '#009E73', '#56B4E9', '#D55E00'], ORGS = ['Breast', 'Skin', 'Brain'];
  var STOPS = [[59, 15, 112], [140, 41, 129], [222, 73, 104], [254, 159, 109], [252, 253, 191]];
  function ramp(v) { var t = Math.max(0, Math.min(.9999, v)) * 4, i = Math.floor(t), f = t - i, a = STOPS[i], b = STOPS[i + 1]; return 'rgb(' + a.map(function (q, k) { return Math.round(q + (b[k] - q) * f); }).join(',') + ')'; }

  /* ---------- hero: drag between measured and predicted, or shuffle the labels ---------- */
  (function () {
    var host = $('lab'); if (!host || !window.SPOTS) return;
    var PR = ['TabPFN', 'kNN', 'Ridge', 'MLP'], PRINT = { Breast: [.24, .20, .13, .22], Skin: [.61, .60, .33, .50], Brain: [.16, .11, -.05, .09] };
    var PATH = { Breast: 'Viral RNP Complexes in the Host Cell Nucleus', Skin: 'Virus Assembly and Release', Brain: 'Assembly of Viral Components at the Budding Site' };
    var D = {}; ORGS.forEach(function (o) { var q = window.SPOTS[o]; D[o] = { x: q.x, y: q.y, w: q.w, h: q.h, v: q.v.map(function (t) { return t.match(/../g).map(function (z) { return parseInt(z, 16) / 255; }); }) }; });
    var org = 'Skin', pr = 0, cut = .5, shuf = false, perm = null, p = 1, raf = null, num = 0, nraf = null;
    var wrap = $('lab-c'), cv = h('canvas', { 'aria-hidden': 'true' }); wrap.insertBefore(cv, wrap.firstChild);
    var cx = cv.getContext('2d'), W = 0, H = 0, sc = 1, ox = 0, oy = 0, hov = -1;
    U.seg($('lab-o'), ORGS, org, function (o) { org = o; shuf = false; perm = null; p = 1; paint(); }, 'Organ');
    U.seg($('lab-p'), PR, 'TabPFN', function (o) { pr = PR.indexOf(o); paint(); }, 'Probe');
    function pcc(a, b) { var n = a.length, i, ma = 0, mb = 0, c = 0, x = 0, y = 0; for (i = 0; i < n; i++) { ma += a[i] / n; mb += b[i] / n; } for (i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); x += Math.pow(a[i] - ma, 2); y += Math.pow(b[i] - mb, 2); } return c / Math.sqrt(x * y); }
    function labels() { var m = D[org].v[0]; return shuf ? perm.map(function (j) { return m[j]; }) : m; }
    function size() { W = wrap.clientWidth; H = Math.min(430, Math.max(270, W * .72)); var r = window.devicePixelRatio || 1; cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; cx.setTransform(r, 0, 0, r, 0, 0); frame(); }
    function frame() {
      var d = D[org], m = d.v[0], q = d.v[pr + 1], i, x, y, e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      sc = Math.min((W - 28) / d.w, (H - 46) / d.h); ox = (W - d.w * sc) / 2; oy = 34 + (H - 46 - d.h * sc) / 2;
      var r = Math.max(2, sc * (org === 'Brain' ? 1.35 : org === 'Breast' ? 1.45 : 1.5)), X = cut * W;
      cx.clearRect(0, 0, W, H);
      for (i = 0; i < m.length; i++) {
        x = ox + d.x[i] * sc; y = oy + d.y[i] * sc;
        if (x < X) {
          if (perm) { var j = perm[i], a = shuf ? j : i, b = shuf ? i : j, src = shuf ? j : i, fx = ox + d.x[a] * sc, fy = oy + d.y[a] * sc; if (p < 1 && shuf) { x = fx + (x - fx) * e; y = fy + (y - fy) * e; } cx.fillStyle = ramp(m[src]); }
          else cx.fillStyle = ramp(m[i]);
        } else cx.fillStyle = ramp(q[i]);
        cx.beginPath(); cx.arc(x, y, i === hov ? r * 1.7 : r, 0, 7); cx.fill();
        if (i === hov) { cx.lineWidth = 2; cx.strokeStyle = '#fff'; cx.stroke(); }
      }
      cx.fillStyle = '#fff'; cx.fillRect(X - 1.5, 0, 3, H); cx.beginPath(); cx.arc(X, H / 2, 17, 0, 7); cx.fill();
      cx.fillStyle = '#14284b'; cx.font = '700 17px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('\u2194', X, H / 2 + 1);
    }
    function count(to) { var from = num, t0 = null; cancelAnimationFrame(nraf); if (STILL) { num = to; $('lab-n').textContent = to.toFixed(2); return; } (function st(t) { if (t0 === null) t0 = t; var k = Math.max(0, Math.min(1, (t - t0) / 700)); num = from + (to - from) * (1 - Math.pow(1 - k, 3)); $('lab-n').textContent = num.toFixed(2).replace('-', '\u2212').replace('\u22120.00', '0.00'); if (k < 1) nraf = requestAnimationFrame(st); })(performance.now()); }
    function paint() {
      var c = shuf ? pcc(labels(), D[org].v[pr + 1]) : PRINT[org][pr];
      count(c); $('lab-n').style.color = shuf ? '#FF8A7A' : '#FFC44D';
      $('lab-f1').style.width = Math.max(1, c * 100) + '%'; $('lab-f1').style.background = shuf ? '#FF8A7A' : '#FFC44D'; $('lab-f2').style.width = '100%';
      $('lab-l').textContent = shuf ? 'Shuffled labels' : 'Measured'; $('lab-r').textContent = PR[pr] + ' prediction';
      $('lab-b').textContent = shuf ? 'Put the labels back' : 'Shuffle the labels'; $('lab-b').classList.toggle('back', shuf);
      $('lab-t').innerHTML = shuf ? 'The spots traded labels inside this section. The section keeps the same values, but they no longer sit where the tissue put them, so the match is gone here. <b>Across all sections, UNI still scores 0.120 under this control</b>, because section-level structure alone supports a score.'
        : 'One ' + org.toLowerCase() + ' section, pathway <b>' + PATH[org] + '</b>. Drag the handle to compare the measured map with the ' + PR[pr] + ' prediction. Then shuffle the labels.';
      frame();
    }
    $('lab-b').addEventListener('click', function () {
      shuf = !shuf; cancelAnimationFrame(raf);
      if (shuf) { var n = D[org].x.length, i, j, t; perm = []; for (i = 0; i < n; i++) perm.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = perm[i]; perm[i] = perm[j]; perm[j] = t; } if (cut < .6) cut = .62; } else perm = null;
      paint(); if (!shuf || STILL) { p = 1; frame(); return; }
      var t0 = null; p = 0; (function st(t) { if (t0 === null) t0 = t; p = Math.max(0, Math.min(1, (t - t0) / 1300)); frame(); if (p < 1) raf = requestAnimationFrame(st); })(performance.now());
    });
    var drag = false, touched = false;
    function mv(ev) { var b = cv.getBoundingClientRect(); cut = Math.max(.02, Math.min(.98, (ev.clientX - b.left) / b.width)); wrap.setAttribute('aria-valuenow', Math.round(cut * 100)); frame(); }
    wrap.addEventListener('pointerdown', function (ev) { drag = touched = true; wrap.setPointerCapture(ev.pointerId); mv(ev); });
    wrap.addEventListener('pointermove', function (ev) {
      if (drag) return mv(ev); if (ev.pointerType !== 'mouse') return;
      var b = cv.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, d = D[org], best = 90, k = -1; d.x.forEach(function (q, i) { var z = Math.pow(ox + q * sc - x, 2) + Math.pow(oy + d.y[i] * sc - y, 2); if (z < best) { best = z; k = i; } }); if (k !== hov) { hov = k; frame(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (e) { wrap.addEventListener(e, function () { drag = false; }); });
    wrap.addEventListener('pointerleave', function () { hov = -1; frame(); });
    wrap.addEventListener('keydown', function (ev) { var k = { ArrowLeft: -.04, ArrowRight: .04 }[ev.key]; if (k) { touched = true; ev.preventDefault(); cut = Math.max(.02, Math.min(.98, cut + k)); wrap.setAttribute('aria-valuenow', Math.round(cut * 100)); frame(); } });
    new ResizeObserver(function () { if (Math.abs(wrap.clientWidth - W) > 2) size(); }).observe(wrap); size(); paint();
    /* one slow sweep shows that the handle moves */
    var sw = null, s0 = null; U.autoplay(host, function () { if (sw || touched) return; sw = requestAnimationFrame(function st(t) { if (touched) { sw = null; return; } if (s0 === null) s0 = t; var k = (t - s0) / 7000; if (!drag) { cut = .5 + .34 * Math.sin(k * 2 * Math.PI); frame(); } if (k < 2) sw = requestAnimationFrame(st); else sw = null; }); }, function () { cancelAnimationFrame(sw); sw = null; s0 = null; });
  })();

  /* ---------- per-organ values, read from the paper's figures ---------- */
  var R = { // [same organ, other organs, shuffled within section]
    Breast: [[.314, .156, .090], [.042, -.019, .083], [.059, -.042, .042], [.057, -.050, .031], [.066, -.036, .072]],
    Skin: [[.332, .147, .149], [.050, .037, .067], [.048, .045, .155], [.039, .040, .058], [.050, .027, .001]],
    Brain: [[.264, .039, .121], [.072, .089, .101], [.053, .078, .061], [.036, .074, .081], [.045, .057, .070]]
  };
  function f(v) { return v.toFixed(2).replace('-', '\u2212'); }
  function pair(host, ctl, idx, la, lb, note) {
    if (!$(host)) return; var cur = 0, bs = [], box = h('div', { class: 'picks', role: 'group', 'aria-label': 'Encoder' }); $(ctl).appendChild(box);
    ENC.forEach(function (e, i) { var b = h('button', { type: 'button', class: 'pick' + (i ? '' : ' on') + (i === 1 || i === 3 ? ' dk' : ''), style: '--c:' + COL[i], 'aria-pressed': String(!i) }, e); b.addEventListener('click', function () { cur = i; bs.forEach(function (q, k) { q.classList.toggle('on', k === i); q.setAttribute('aria-pressed', String(k === i)); }); redraw(); }); bs.push(b); box.appendChild(b); });
    function draw(W) {
      var el = $(host); el.innerHTML = ''; var narrow = W < 620, n = narrow ? 1 : 3, pw = W / n, ph = 270, T = 40, B = 34, L = 40;
      var svg = s('svg', { class: 'ch', width: W, height: ph * (narrow ? 3 : 1), role: 'img', 'aria-label': 'Pathway PCC per organ: ' + la + ' against ' + lb });
      ORGS.forEach(function (o, k) {
        var g = s('g', { transform: 'translate(' + (narrow ? 0 : k * pw) + ',' + (narrow ? k * ph : 0) + ')' }), x0 = L, x1 = pw - 14, xa = x0 + (x1 - x0) * .2, xb = x0 + (x1 - x0) * .8;
        function Y(v) { return T + (ph - T - B) * (1 - (v + .07) / .42); }
        g.appendChild(s('text', { x: (x0 + x1) / 2, y: 18, 'text-anchor': 'middle', class: 'lab b' }, o));
        [0, .1, .2, .3].forEach(function (t) { g.appendChild(s('line', { x1: x0, x2: x1, y1: Y(t), y2: Y(t), class: t ? 'grid' : 'ax' })); g.appendChild(s('text', { x: x0 - 6, y: Y(t) + 4, 'text-anchor': 'end', class: 'tick' }, t.toFixed(1))); });
        g.appendChild(s('text', { x: xa, y: ph - 10, 'text-anchor': 'middle', class: 'lab' }, la)); g.appendChild(s('text', { x: xb, y: ph - 10, 'text-anchor': 'middle', class: 'lab' }, lb));
        [0, 1, 2, 3, 4].filter(function (i) { return i !== cur; }).concat(cur).forEach(function (i) {
          var a = R[o][i][0], b = R[o][i][idx], on = i === cur, sg = s('g', { opacity: on ? 1 : .28, style: 'cursor:pointer' });
          sg.appendChild(s('line', { x1: xa, x2: xb, y1: Y(a), y2: Y(b), stroke: COL[i], 'stroke-width': on ? 6 : 3, 'stroke-linecap': 'round' }));
          sg.appendChild(s('circle', { cx: xa, cy: Y(a), r: on ? 9 : 5, fill: COL[i] })); sg.appendChild(s('circle', { cx: xb, cy: Y(b), r: on ? 9 : 5, fill: on && idx === 2 ? '#fff' : COL[i], stroke: COL[i], 'stroke-width': on ? 4 : 0 }));
          if (on) { sg.appendChild(s('text', { x: xa, y: Y(a) - 15, 'text-anchor': 'middle', class: 'lab b', 'font-size': 15 }, f(a))); sg.appendChild(s('text', { x: xb, y: Y(b) - 15, 'text-anchor': 'middle', class: 'lab b', 'font-size': 15 }, f(b))); }
          U.tip(sg, function () { return '<b>' + ENC[i] + '</b>, ' + o + '<br>' + la + ': ' + f(a) + '<br>' + lb + ': ' + f(b); }); sg.addEventListener('click', function () { bs[i].click(); }); g.appendChild(sg);
        });
        svg.appendChild(g);
      });
      el.appendChild(svg); $(host + '-n').innerHTML = note(cur);
    }
    var redraw = U.responsive($(host), draw);
  }
  pair('ch-ood', 'ood-ctl', 1, 'Same organ', 'Other organs', function (i) { return i ? '<b>' + ENC[i] + '</b> starts low in every organ, so there is little signal to lose.' : '<b>UNI</b> loses about half of its score on breast and skin, and most of it on brain.'; });
  pair('ch-sec', 'sec-ctl', 2, 'Matched', 'Shuffled', function (i) {
    if (!i) return '<b>UNI</b> falls in every organ but stays well above zero: section structure alone supports a score.';
    var up = ORGS.filter(function (o) { return R[o][i][2] > R[o][i][0]; }); return '<b>' + ENC[i] + '</b> scores higher after the shuffle on ' + (up.length === 3 ? 'all three organs' : up.join(' and ').toLowerCase()) + '. The shuffled run uses half the labeled spots.';
  });

  /* ---------- patch lab ---------- */
  (function () {
    var host = $('patches'); if (!host) return;
    var P = [['p_clean', 'Original', 100, '100%', '#0072B2'], ['p_rot', 'Flip or rotate', 95, '\u2265 95%', '#009E73'], ['p_blur', 'Heavy blur', 72, '~72%', '#E69F00'], ['p_jit', 'Color jitter', 72, '~72%', '#E69F00']], bs = [], c = $('cmp'), top = $('cmp-a'), hd = $('cmp-h'), x = .5;
    function wipe() { top.style.clipPath = 'inset(0 ' + (100 - x * 100) + '% 0 0)'; hd.style.left = x * 100 + '%'; c.setAttribute('aria-valuenow', Math.round(x * 100)); }
    function pick(i) { $('cmp-b').src = 'static/images/' + P[i][0] + '.jpg'; $('cmp-t').textContent = P[i][1]; bs.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); }); }
    P.forEach(function (q, i) { var b = h('button', { type: 'button', class: 'patch', style: '--c:' + q[4] + ';--p:' + q[2] }, '<span class="rg" style="display:block"><img src="static/images/' + q[0] + '.jpg" alt="" loading="lazy"></span><b>' + q[3] + '</b><span>' + q[1] + '</span>'); b.addEventListener('click', function () { pick(i); }); bs.push(b); host.appendChild(b); });
    var d = false; function mv(ev) { var b = c.getBoundingClientRect(); x = Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)); wipe(); }
    c.addEventListener('pointerdown', function (ev) { d = true; c.setPointerCapture(ev.pointerId); mv(ev); }); c.addEventListener('pointermove', function (ev) { if (d) mv(ev); }); ['pointerup', 'pointercancel'].forEach(function (e) { c.addEventListener(e, function () { d = false; }); });
    c.addEventListener('keydown', function (ev) { var k = { ArrowLeft: -.05, ArrowRight: .05 }[ev.key]; if (k) { ev.preventDefault(); x = Math.max(0, Math.min(1, x + k)); wipe(); } });
    pick(2); wipe();
  })();
})();
