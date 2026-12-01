/* Decodability Under Control: interactive pieces. Every number is from the accepted
   CVPath short paper (UNI mean PCC over Breast, Skin and Brain, K = 512 unless noted). */
(function () {
  'use strict';
  var U = window.UI, $ = U.$, h = U.h;

  /* ---------- hero: every condition as an animated bar ---------- */
  var COND = [
    { n: 'TabPFN (matched)', s: 'frozen probe, K = 512', c: '#0072B2', p: .303, g: .135 },
    { n: 'kNN', s: 'same context', c: '#56B4E9', p: .244, g: .134 },
    { n: 'MLP (trained)', s: 'one hidden layer', c: '#8e9bb0', p: .161, g: .077 },
    { n: 'Ridge regression', s: 'same context', c: '#b3bccb', p: .141, g: .057 },
    null,
    { n: 'Within-section', s: 'permutation, K = 256', c: '#8e44ad', p: .120, g: .014 },
    { n: 'Cross-organ context', s: 'context from other organs', c: '#E69F00', p: .114, g: null },
    { n: 'Label shuffle', s: 'negative control', c: '#D55E00', p: .016, g: .020 },
    { n: 'Random features', s: 'negative control', c: '#D55E00', p: -.006, g: .002 }
  ];
  var NOTE = {
    Pathways: 'UNI reaches 0.303, about 19 times its shuffle value. The within-section control still reaches 0.120: section-level structure alone supports a substantial pathway score.',
    Genes: 'On genes, kNN matches TabPFN, and the within-section control (0.014) falls close to the shuffle value (0.020). Section structure supports almost no gene score.'
  };
  (function () {
    var host = $('demo-bars'); if (!host) return;
    var tgt = 'Pathways', MAX = .32;
    var box = U.seg($('demo-ctl'), ['Pathways', 'Genes'], tgt, function (o) { tgt = o; draw(); }, 'Target');
    var rows = COND.map(function (c) {
      if (!c) { var sp = h('div', { class: 'cond-sep' }); host.appendChild(sp); return null; }
      var r = h('div', { class: 'cond-row' }, '<span class="nm">' + c.n + '<small>' + c.s + '</small></span><span class="tr"><span class="fl" style="width:0;background:' + c.c + '"></span></span><span class="v">&nbsp;</span>');
      host.appendChild(r);
      U.tip(r, function () { var v = tgt === 'Pathways' ? c.p : c.g; return c.n + ', ' + tgt.toLowerCase() + ': <b>' + (v == null ? 'not run' : v.toFixed(3)) + '</b>'; });
      return r;
    });
    function draw() {
      COND.forEach(function (c, i) {
        if (!c) return;
        var v = tgt === 'Pathways' ? c.p : c.g, r = rows[i];
        r.querySelector('.fl').style.width = (v == null ? 0 : Math.max(.6, Math.max(0, v) / MAX * 100)) + '%';
        r.querySelector('.v').textContent = v == null ? 'n/a' : v.toFixed(3);
        r.style.opacity = v == null ? .45 : 1;
      });
      $('demo-note').textContent = NOTE[tgt];
    }
    function start() { draw(); }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { start(); io.disconnect(); } }); io.observe(host); } else start();
    U.autocycle($('demo'), [box], 4200);
  })();

  /* ---------- four tests: animated signal gauge ---------- */
  var TESTS = [
    { k: 'Matched', v: .303, c: '#0072B2', i: 'fa-check-circle', verdict: 'Baseline', t: 'UNI pathway PCC with an in-organ context of 512 labeled spots.' },
    { k: 'Label shuffle', v: .016, c: '#D55E00', i: 'fa-random', verdict: 'Signal is real', t: 'Shuffled context labels drop the score to 0.016, so the probe alone and the target marginals do not explain it.' },
    { k: 'Random features', v: -.006, c: '#D55E00', i: 'fa-dice', verdict: 'Signal is real', t: 'A random encoder gives -0.006, so the signal belongs to the UNI representation.' },
    { k: 'Perturbations', v: .294 * .72, lo: .294 * .95, c: '#009E73', i: 'fa-adjust', verdict: 'Stable', t: 'Flips and rotations keep at least 95% of the clean 0.294; heavy blur and strong color jitter keep about 72%.' },
    { k: 'Cross-organ', v: .114, c: '#E69F00', i: 'fa-exchange-alt', verdict: 'Transfers poorly', t: 'With context from other organs the score falls to 0.114, a 62% decline. Brain drops to 0.04.' },
    { k: 'Within-section', v: .120, c: '#8e44ad', i: 'fa-th', verdict: 'Section structure', t: 'Shuffling targets inside each section still leaves 0.120 at K = 256: section-level structure alone supports a substantial pathway score.' }
  ];
  (function () {
    var host = $('gauge'); if (!host) return;
    var names = TESTS.map(function (t) { return t.k; }), cur = 'Matched', shown = .303, raf = null;
    var box = U.seg($('gauge-ctl'), names, cur, function (o) { cur = o; go(); }, 'Audit test');
    var num = $('g-num'), fill = $('g-fill'), base = $('g-base'), band = $('g-band'), ver = $('g-ver'), txt = $('g-txt'), ic = $('g-ic');
    var MAX = .32;
    function pct(v) { return Math.max(0, v) / MAX * 100; }
    base.style.left = pct(.303) + '%';
    function go() {
      var T = TESTS[names.indexOf(cur)], from = shown, to = T.v, t0 = null;
      fill.style.width = pct(to) + '%'; fill.style.background = T.c;
      band.style.display = T.lo ? 'block' : 'none';
      if (T.lo) { band.style.left = pct(T.v) + '%'; band.style.width = (pct(T.lo) - pct(T.v)) + '%'; }
      ver.textContent = T.verdict; ver.style.background = T.c; txt.textContent = T.t;
      ic.className = 'fas ' + T.i; ic.parentNode.style.color = T.c;
      cancelAnimationFrame(raf);
      (function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 700), e = 1 - Math.pow(1 - p, 3); shown = from + (to - from) * e; num.textContent = shown.toFixed(3); num.style.color = T.c; if (p < 1) raf = requestAnimationFrame(step); })(performance.now());
    }
    go();
    U.autocycle(host, [box], 3600);
  })();

  /* ---------- organ switcher ---------- */
  var ORG = {
    Breast: 'Breast: UNI keeps about half of its pathway signal with a cross-organ context. Its within-section bar sits well below the matched bar, while Phikon and CTransPath score higher under the control than matched.',
    Skin: 'Skin: UNI again keeps about half of its signal across organs. For CTransPath the within-section control is close to zero.',
    Brain: 'Brain: UNI falls to 0.04 with a cross-organ context, and all four other encoders score higher than UNI there.'
  };
  (function () {
    var ctl = $('organ-ctl'); if (!ctl) return;
    var a = $('organ-ood'), b = $('organ-trust');
    function show(o) {
      var k = o.toLowerCase();
      [a, b].forEach(function (im) { im.style.opacity = .15; });
      setTimeout(function () {
        a.src = 'static/images/fig_ood_' + k + '.png'; a.alt = o + ': pathway PCC with in-organ versus cross-organ context for five encoders';
        b.src = 'static/images/fig_trust_' + k + '.png'; b.alt = o + ': matched decodability versus within-section permutation for five encoders';
        [a, b].forEach(function (im) { im.style.opacity = 1; });
      }, 180);
      $('organ-note').textContent = ORG[o];
    }
    [a, b].forEach(function (im) { im.style.transition = 'opacity .25s'; });
    var box = U.seg(ctl, ['Breast', 'Skin', 'Brain'], 'Breast', show, 'Organ');
    show('Breast');
    ['skin', 'brain'].forEach(function (k) { new Image().src = 'static/images/fig_ood_' + k + '.png'; new Image().src = 'static/images/fig_trust_' + k + '.png'; });
    U.autocycle($('organs'), [box], 4200);
  })();

  /* ---------- meters grow on scroll ---------- */
  (function () {
    var fl = document.querySelectorAll('.meter .fl[data-w]'); if (!fl.length) return;
    function grow() { fl.forEach(function (f) { f.style.width = f.dataset.w + '%'; }); }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { grow(); io.disconnect(); } }); io.observe(fl[0].closest('.meters')); } else grow();
  })();
})();
