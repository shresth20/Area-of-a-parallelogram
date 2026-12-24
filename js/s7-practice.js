/* ==========================================================================
 * s7-practice.js -- the practice: six parallelograms, a number pad
 * --------------------------------------------------------------------------
 * Every question is laid out and played the same way, as the recall before
 * it:
 *   - the shape is drawn in the left half of the board;
 *   - the bird stands on its perch in the right half and asks in its bubble;
 *   - under it, centred in the right half, the answer line comes up:
 *     "Area = [ ] cm²";
 *   - pressing the box opens the number pad beside the bird -- the keys
 *     (0 two wide, backspace beside it) and the check button; no hand is
 *     shown on the pad (the box breathes while it waits to be pressed);
 *   - Check. A wrong number turns the box amber and shakes it, the bubble
 *     turns amber with one of three hints, each easier than the last (the
 *     first names the slip behind that number where there is one, the third
 *     says which numbers to use) -- and the keys wait until it is said; the
 *     hints on the figure deepen with them, and then the question is back.
 *     The formula itself is never put up as a hint;
 *   - the right number turns the box green, the pad folds away, the bubble
 *     turns green and confetti bursts over the shape -- no working is
 *     written out. Then Next, and the next question opens the same way.
 *   1. guided: tap the base, tap its height (each lands under the bird),
 *      then 4 x 3. The slanting side's length and the height that belongs to
 *      it are given too, so the pair has to be matched
 *   2. solo: the base on top, 8 x 5
 *   3. the slanting side as the base: 8 x 6 (not 12 x 6)
 *   4. the area given, the height asked for: 40 / 8
 *   5. a garden bed in metres: 9 x 4
 *   6. three measurements, two needed: base 6, height 3, slanting side 5:
 *      6 x 3 (not 6 x 5)
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, P = global.Para, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s7-practice.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var SHORT = K.SHORT;
  var LEFT = 255;                         /* the middle of the left half, in figure units */

  var dom = null, group = null, layerNodes = [];
  function build(kit) { dom = kit.dom(); group = document.getElementById('figPractice'); }
  function drop(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
    var i = layerNodes.indexOf(el);
    if (i >= 0) layerNodes.splice(i, 1);
  }
  function cm(n) { return T('lblCm', { n: n }); }
  function m(n) { return T('lblM', { n: n }); }
  /* corners placed so the shape's box is centred on (LEFT, cy) */
  function place(spec, k, cy) {
    var xs = spec.map(function (p) { return p[0]; }), ys = spec.map(function (p) { return p[1]; });
    var midX = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var midY = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    return P.cm(spec, { x: LEFT - midX * k, y: (cy || 215) + midY * k }, k);
  }

  /* ---- the right half: the bird on its perch ------------------------------- */
  /* A wrong answer's reason: in the bubble, tinted amber. */
  function no(key) { return K.perchSay(key, 'confused', 'no'); }
  /* A line under the bird, centred in the right half (css/para.css:
     .perch__under). */
  function underBird() {
    var slot = W.h('div', 'perch__under', K.perchRoot());
    layerNodes.push(slot);
    return slot;
  }

  /* ---- the ask: the answer line under the bird, the pad beside it ------------
     q: { ask (key), drawn (the figure's drawing, going on while the bird
     asks), acts ([[phrase, fn]]: acted out as the phrase is heard), back
     (key: the question put back after a hint), label, unit, check, answer,
     hints ([three keys]), slips ({ number: key } -- the first hint for that
     number), point(level, value) -> what the figure does with the hint,
     right (key), onRight() }; s: the shape (its centre takes the confetti); g: its group, cleared once Next is pressed. No working is
     written out: the right answer in its box is the whole of it. */
  function askNumber(q, g, s) {
    var pad = W.keypad(K.perchRoot(), {
      label: T(q.label || 'lblAreaEq'), unit: T(q.unit || 'unitCm2'), answer: q.answer,
      check: T(q.check || 'btnCheckArea'), max: 3,
      onWrong: function (v, tries) {
        var level = Math.min(tries, q.hints.length);
        var slip = level === 1 && q.slips && q.slips[v];
        return Promise.all([no(slip || q.hints[level - 1]), q.point(level, v)]);
      },
      onAgain: function () { K.recall(q.back); }
    });
    layerNodes.push(pad.el, pad.pad);
    var acts = (q.acts || []).map(function (a) { return K.onPhrase(q.ask, a[0], a[1]); });
    return Promise.all([K.perchSay(q.ask), q.drawn].concat(acts))
      .then(function () { return pad.show(); })
      .then(function () { return pad.ask(); })
      .then(function (res) {
        var c = s.centre();
        K.burstAt(c.x, c.y);
        return Promise.all([K.perchRight(q.right, res), q.onRight ? q.onRight() : null]);
      })
      .then(function () { K.mascot().settle(); return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); })
      .then(function () { return clearQuestion(g); });
  }
  /* Next pressed: the answer line, the pad and the shape go; the bird
     stays on its perch for the next question. */
  function clearQuestion(g) {
    var nodes = layerNodes.slice();
    return Promise.all([Flow.anim(Beats.cardOut(nodes)), Flow.anim(Beats.clearFigure([g]))]).then(function () {
      nodes.forEach(drop);
      if (g.parentNode) g.parentNode.removeChild(g);
    });
  }

  /* The figure's answer to a hint: the pair of parts to use breathes from the
     second hint on (from the first when it names a slip), and their numbers
     with them at the third. */
  function pointer(lines, labels, slips) {
    return function (level, v) {
      var acts = [];
      if (level >= 2 || (slips && slips[v])) acts.push(Flow.anim(Beats.partPulse(lines, 2)));
      if (level >= 3) acts.push(Flow.anim(Beats.glowText(labels, 2)));
      return Promise.all(acts);
    };
  }

  /* ---- 1. guided: 4 x 3 --------------------------------------------------- */
  /* The slant runs 2.25 cm across for its 3 cm up, so the slanting side is
     3.75 cm and the height onto it 3.2 cm: 3.75 x 3.2 = 12 = 4 x 3, both
     pairs true of the one shape. */
  function q1() {
    var k = 58, run = 2.25, rise = 3;
    var g = P.el('g', {}, group);
    var pts = place([[0, 0], [4, 0], [4 + run, rise], [run, rise]], k, 188);
    var A = pts[0], B = pts[1], C = pts[2], D = pts[3];
    var s = P.build(g, pts, { hits: true });
    var hgt = P.height(g, D, A, B, { cls: 'is-grey', hit: true });
    /* on the open side of its line, low down: clear of the slanting side on
       its left and of the other height above */
    hgt.label = P.label(g, cm(rise), { cls: 'is-grey', anchor: 'start', at: { x: D.x + 12, y: A.y - 1.1 * k } });
    var baseLbl = P.label(g, cm(4), { cls: 'is-grey', at: { x: P.mid(A, B).x, y: A.y + 26 } });
    /* the other pair: the slanting side, and the height that meets it */
    var hgt2 = P.height(g, D, B, C, { cls: 'is-grey', hit: true });
    var hgt2Lbl = P.label(g, cm(3.2), { cls: 'is-grey', at: { x: A.x + 4.55 * k, y: A.y - 2.38 * k } });
    var slantLbl = P.label(g, cm(3.75), { cls: 'is-grey', anchor: 'start', at: P.add(P.mid(B, C), { x: 14, y: 14 }) });
    var facts = null, grid = null;
    /* the shape drawn on the left while the bird jumps onto its perch on the
       right with its first line */
    var drawn = Flow.anim(Beats.drawShape(s, { time: 1.2 }))
      .then(function () { return Flow.anim(Beats.labelIn(baseLbl)); })
      .then(function () { return Flow.anim(Beats.dashedIn(hgt.line, 0.5)); })
      .then(function () { return Promise.all([Flow.anim(Beats.growLine(hgt.ra, 0.25)), Flow.anim(Beats.labelIn(hgt.label))]); })
      .then(function () { return Flow.anim(Beats.labelIn(slantLbl)); })
      .then(function () { return Flow.anim(Beats.dashedIn(hgt2.line, 0.5)); })
      .then(function () { return Promise.all([Flow.anim(Beats.growLine(hgt2.ra, 0.25)), Flow.anim(Beats.labelIn(hgt2Lbl))]); });
    /* the bird talks on while the shape is drawn, and asks once it stands */
    var said = K.perchSay('p0Intro').then(function () { return K.perchSay('p1Ask'); });
    return Promise.all([drawn, said])
      .then(function () { return K.perchSay('p1TapBase'); })
      /* step A: the base */
      .then(function () {
        g.classList.add('is-live');
        var hits = [s.hits[0], s.hits[1], s.hits[3], hgt.hit, hgt2.hit], lines = [s.sides[0], s.sides[1], s.sides[3], hgt.line, hgt2.line];
        return K.tapOn(hits, {
          answer: 0, mark: function (i) { return lines[i]; },
          back: 'p1TapBase',
          /* the side the 3 cm height stands on (that height breathing); that
             it is at the bottom; and how long it is, lit */
          onWrong: function (i, tries) {
            var acts = [no(K.hintAt(['p1WrongBase', 'p1BaseHint2', 'p1BaseHint3'], tries))];
            if (tries === 1) acts.push(Flow.anim(Beats.partPulse([hgt.line, hgt.ra], 2)));
            if (tries >= 2) acts.push(Flow.anim(Beats.partPulse(s.sides[0], 2)));
            if (tries >= 3) acts.push(Flow.anim(Beats.glowText(baseLbl, 2)));
            return Promise.all(acts);
          }
        }).then(function () { g.classList.remove('is-live'); });
      })
      .then(function () {
        s.sides[0].classList.remove('is-right');
        s.sides[0].classList.add('is-base');
        baseLbl.classList.remove('is-grey'); baseLbl.classList.add('is-teal');
        /* what was found lands under the bird */
        facts = W.card(underBird(), { cls: 'card--formula' });
        var r1 = facts.row(T('p1BaseIs'), 'is-result');
        M.set(r1.el, { opacity: 1 });
        return Promise.all([facts.show(), Flow.anim(Beats.partPulse(s.sides[0], 1))]);
      })
      .then(function () { return K.perchSay('p1TapHeight'); })
      /* step B: its height */
      .then(function () {
        g.classList.add('is-live');
        var hits = [hgt.hit, s.hits[1], s.hits[3], hgt2.hit], lines = [hgt.line, s.sides[1], s.sides[3], hgt2.line];
        hits.forEach(function (h) { h.classList.remove('is-done'); });
        return K.tapOn(hits, {
          answer: 0, mark: function (i) { return lines[i]; },
          back: 'p1TapHeight',
          onWrong: function (i, tries) {
            /* the slanting side's own height gets an answer of its own */
            var acts = [no(K.hintAt([i === 3 ? 'p1WrongOther' : 'p1WrongHeight', 'h2Right', 'p1HeightHint3'], tries))];
            if (tries === 1 && i === 3) acts.push(Flow.anim(Beats.partPulse([s.sides[1], hgt2.ra], 2)));
            if (tries >= 2) acts.push(Flow.anim(Beats.partPulse([s.sides[0], hgt.ra], 2)));
            if (tries >= 3) acts.push(Flow.anim(Beats.partPulse(hgt.line, 2)));
            return Promise.all(acts);
          }
        }).then(function () { g.classList.remove('is-live'); });
      })
      .then(function () {
        hgt.line.classList.remove('is-grey', 'is-right');
        hgt.ra.classList.remove('is-right');
        hgt.ra.classList.add('is-orange');
        hgt.label.classList.remove('is-grey'); hgt.label.classList.add('is-orange');
        var r2 = facts.row(T('p1HeightIs'), 'is-result');
        return Promise.all([r2.show(), Flow.anim(Beats.partPulse([hgt.line, hgt.ra], 1))]);
      })
      .then(function () { return K.autoTurn(700); })
      /* step 2: the facts make way for the answer line */
      .then(function () {
        var slot = facts.el.parentNode;
        return Flow.anim(Beats.cardOut(slot)).then(function () { drop(slot); });
      })
      .then(function () {
        return askNumber({
          ask: 'p2Ask', answer: 12, right: 'p2Right', back: 'p2Title',
          acts: [
            ['base', function () { return Promise.all([Flow.anim(Beats.partPulse(s.sides[0], 1)), Flow.anim(Beats.glowText(baseLbl, 1))]); }],
            ['height', function () { return Promise.all([Flow.anim(Beats.partPulse(hgt.line, 1)), Flow.anim(Beats.glowText(hgt.label, 1))]); }]
          ],
          hints: ['p3WrongOther', 'p4WrongOther', 'p2Hint3'],
          slips: { 7: 'p2Wrong1' },
          /* the hints point at the figure only -- the formula is never shown */
          point: function (level) {
            var acts = [Flow.anim(Beats.partPulse([s.sides[0], hgt.line], 2))];
            if (level >= 2) acts.push(Flow.anim(Beats.glowText([baseLbl, hgt.label], 2)));
            if (level >= 3) {
              if (!grid) grid = P.grid(g, { x: A.x, y: A.y }, k, 4, 3, { shear: D.x - A.x });
              acts.push(Flow.anim(Beats.fadeIn(grid, 0.5)));
            }
            return Promise.all(acts);
          }
        }, g, s);
      });
  }

  /* The shape's own marks drawn in after its outline: the base's label,
     then the height -- dashed, its right angle, its label. */
  function drawMarks(s, labels, hgt) {
    return Flow.anim(Beats.drawShape(s, { time: 1.1 }))
      .then(function () { return Flow.anim(labels.length > 1 ? Beats.labelsIn(labels, 0.2) : Beats.labelIn(labels[0])); })
      .then(function () { return hgt.ext ? Flow.anim(Beats.dashedIn(hgt.ext, 0.4)) : null; })
      .then(function () { return Flow.anim(Beats.dashedIn(hgt.line, 0.5)); })
      .then(function () { return Promise.all([Flow.anim(Beats.growLine(hgt.ra, 0.25)), Flow.anim(Beats.labelIn(hgt.label))]); });
  }

  /* ---- 2. solo: the base on top, 8 x 5 --------------------------------------- */
  function q2() {
    var k = 46;
    var g = P.el('g', {}, group);
    var pts = place([[1.5, 0], [9.5, 0], [8, 5], [0, 5]], k);
    var A = pts[0], C = pts[2], D = pts[3];
    var s = P.build(g, pts, {});
    s.sides[2].classList.add('is-base');
    var hgt = P.height(g, A, D, C, { raCls: 'is-orange', label: cm(5), labelCls: 'is-orange', labelSide: -1, labelGap: 30 });
    var baseLbl = P.label(g, cm(8), { cls: 'is-teal', at: { x: P.mid(C, D).x, y: D.y - 24 } });
    return askNumber({
      drawn: drawMarks(s, [baseLbl], hgt),
      ask: 'p3Ask', answer: 40, right: 'p3Right', back: 'p3Title',
      hints: ['p3WrongOther', 'p4WrongOther', 'p3Hint3'],
      slips: { 13: 'p6Wrong13' },
      point: pointer([s.sides[2], hgt.line], [baseLbl, hgt.label]),
      onRight: function () { return Flow.anim(Beats.partPulse([s.sides[2], hgt.line], 2)); }
    }, g, s);
  }

  /* ---- 3. the slanting side as the base: 8 x 9 -------------------------------
     12 cm along the bottom, 6 cm up, so the 8 cm slanting side runs 6 up and
     sqrt(8² - 6²) across: 12 x 6 = 72 = 8 x 9, and the height to the 8 cm
     side from D lands on that side, just above B. */
  function q3() {
    var k = 30, run = Math.sqrt(64 - 36), rise = 6;
    var g = P.el('g', {}, group);
    var spec = [[0, 0], [12, 0], [12 + run, rise], [run, rise]];
    var pts = place(spec, k);
    var A = pts[0], B = pts[1], C = pts[2], D = pts[3];
    var s = P.build(g, pts, {});
    s.sides[1].classList.add('is-base');
    var hgt = P.height(g, D, B, C, { raCls: 'is-orange', label: cm(9), labelCls: 'is-orange', labelSide: 1, labelGap: 30 });
    var baseLbl = P.label(g, cm(8), { cls: 'is-teal', at: P.add(P.mid(B, C), { x: 22, y: 22 }) });
    var botLbl = P.label(g, cm(12), { cls: 'is-grey', at: { x: P.mid(A, B).x - 60, y: A.y + 26 } });
    var slips = { 108: 'p4Wrong108', 96: 'p4Wrong96' };
    return askNumber({
      drawn: drawMarks(s, [botLbl, baseLbl], hgt),
      ask: 'p4Ask', answer: 72, right: 'p4Right', back: 'p4Title',
      hints: ['p4WrongOther', 'p7Wrong30b', 'p4Hint3'],
      slips: slips,
      point: pointer([s.sides[1], hgt.line], [baseLbl, hgt.label], slips),
      onRight: function () { return Flow.anim(Beats.partPulse([s.sides[1], hgt.line], 2)); }
    }, g, s);
  }

  /* ---- 4. the area given: 40 / 8 ------------------------------------------- */
  function q4() {
    var k = 45;
    var g = P.el('g', {}, group);
    var pts = place([[0, 0], [8, 0], [10, 5], [2, 5]], k, 190);
    var A = pts[0], B = pts[1], D = pts[3];
    var s = P.build(g, pts, {});
    s.sides[0].classList.add('is-base');
    var hgt = P.height(g, D, A, B, { raCls: 'is-orange', label: T('lblQcm'), labelCls: 'is-orange', labelSide: 1, labelGap: 32 });
    var baseLbl = P.label(g, cm(8), { cls: 'is-teal', at: { x: P.mid(A, B).x, y: A.y + 26 } });
    /* what is given, over the shape */
    var area = W.card(dom.layer, { cls: 'card--formula card--msg', left: 26, top: 11, centre: true });
    layerNodes.push(area.el);
    var ar = area.row(T('p5Area'), 'is-result'); M.set(ar.el, { opacity: 1 });
    return askNumber({
      drawn: drawMarks(s, [baseLbl], hgt),
      acts: [['area is 40', function () { return area.show(); }]],
      back: 'p5Title',
      ask: 'p5Ask', label: 'lblHeightEq', unit: 'unitCm', check: 'btnCheckHeight', answer: 5, right: 'p5Right',
      /* what times 8 is 40; that it is a division; and which one */
      hints: ['p5Wrong32', 'p5Wrong320', 'p5WrongOther'],
      point: function (level) {
        var acts = [Flow.anim(Beats.emphasise(area.el))];
        if (level >= 2) acts.push(Flow.anim(Beats.partPulse(s.sides[0], 2)));
        if (level >= 3) acts.push(Flow.anim(Beats.glowText([baseLbl, area.el], 2)));
        return Promise.all(acts);
      },
      onRight: function () {
        return Flow.anim(Beats.labelsOut(hgt.label)).then(function () {
          hgt.label.textContent = cm(5);
          return Flow.anim(Beats.labelIn(hgt.label));
        });
      }
    }, g, s);
  }

  /* ---- 5. the garden bed: 9 x 4 ---------------------------------------------- */
  function q5() {
    var k = 43;
    var g = P.el('g', {}, group);
    var pts = place([[0, 0], [9, 0], [11, 4], [2, 4]], k);
    var A = pts[0], B = pts[1], D = pts[3];
    var s = P.build(g, pts, { fillCls: 'is-garden' });
    var dots = P.el('path', { 'class': 'pg__garden-dots', d: P.pathOf(pts) }, g);
    s.g.insertBefore(dots, s.outline);
    /* a few sprigs */
    var plants = P.el('g', { 'class': 'pg__plant' }, g);
    [[0.3, 0.3], [0.55, 0.65], [0.72, 0.25], [0.42, 0.78], [0.85, 0.6]].forEach(function (f) {
      var p = P.add(P.add(A, P.mul(P.sub(B, A), f[0])), P.mul(P.sub(D, A), f[1]));
      P.el('path', { d: 'M' + p.x + ' ' + (p.y + 8) + ' L' + p.x + ' ' + (p.y - 8) + ' M' + p.x + ' ' + (p.y - 2) + ' L' + (p.x - 7) + ' ' + (p.y - 9) + ' M' + p.x + ' ' + (p.y - 4) + ' L' + (p.x + 7) + ' ' + (p.y - 11) }, plants);
      P.el('circle', { cx: p.x, cy: p.y - 11, r: 3 }, plants);
    });
    s.g.insertBefore(plants, s.outline);
    s.sides[0].classList.add('is-base');
    var hgt = P.height(g, D, A, B, { raCls: 'is-orange', label: m(4), labelCls: 'is-orange', labelSide: 1, labelGap: 30 });
    var baseLbl = P.label(g, m(9), { cls: 'is-teal', at: { x: P.mid(A, B).x, y: A.y + 26 } });
    var drawn = Flow.anim(Beats.drawShape(s, { time: 1.1 }))
      .then(function () { return Flow.anim(Beats.fadeIn([dots, plants], 0.5)); })
      .then(function () { return Flow.anim(Beats.labelIn(baseLbl)); })
      .then(function () { return Flow.anim(Beats.dashedIn(hgt.line, 0.5)); })
      .then(function () { return Promise.all([Flow.anim(Beats.growLine(hgt.ra, 0.25)), Flow.anim(Beats.labelIn(hgt.label))]); });
    return askNumber({
      drawn: drawn,
      ask: 'p6Ask', unit: 'unitM2', answer: 36, right: 'p6Right', back: 'p6Title',
      hints: ['p6WrongOther', 'p4WrongOther', 'p6Hint3'],
      slips: { 13: 'p6Wrong13', 26: 'p6Wrong26' },
      point: pointer([s.sides[0], hgt.line], [baseLbl, hgt.label])
    }, g, s);
  }

  /* ---- 6. three measurements, two needed: 6 x 3 ------------------------------ */
  function q6() {
    var k = 46;
    var g = P.el('g', {}, group);
    var pts = place([[0, 0], [6, 0], [10, 3], [4, 3]], k);
    var A = pts[0], B = pts[1], C = pts[2];
    var s = P.build(g, pts, {});
    s.sides[0].classList.add('is-base');
    /* the height is 3 cm (the shape rises 3); the slanting side is 5 cm --
       the two never share a length */
    var hgt = P.height(g, C, A, B, { ext: true, raCls: 'is-orange', label: cm(3), labelCls: 'is-orange', labelSide: -1, labelGap: 30 });
    var baseLbl = P.label(g, cm(6), { cls: 'is-teal', at: { x: P.mid(A, B).x, y: A.y + 26 } });
    var slantLbl = P.label(g, cm(5), { at: P.add(P.mid(B, C), { x: -36, y: -4 }) });
    var point = pointer([s.sides[0], hgt.line], [baseLbl, hgt.label]);
    return askNumber({
      drawn: drawMarks(s, [baseLbl, slantLbl], hgt),
      ask: 'p7Ask', answer: 18, right: 'p7Right', back: 'p7Title',
      hints: ['p7WrongOther', 'p7Wrong30b', 'p7Hint3'],
      slips: { 30: 'p7Wrong30a' },
      point: function (level, v) {
        /* the slanting side taken for the height: it and its label glow
           amber; the second hint is the marker's */
        if (level === 1 && v === 30) return Flow.anim(Beats.holdClass([s.sides[1], slantLbl], 'is-wrong', 2.2));
        if (level === 2) return Flow.anim(Beats.partPulse(hgt.ra, 3, 0.8));
        return point(level, v);
      },
      onRight: function () { return Flow.anim(Beats.partPulse([s.sides[0], hgt.line], 2)); }
    }, g, s);
  }

  function scenePractice() {
    return K.wipeBoard()
      /* the header shut first, so every shape is drawn at the size it keeps
         and the bird's perch has the right half to itself */
      .then(function () { return Flow.anim(K.collapseHeader(true)); })
      .then(function () {
        /* the perch laid out for the pad (css/para.css: .perch--keypad),
           before the bird jumps onto it */
        K.perchRoot().classList.add('perch--keypad');
        group.removeAttribute('hidden');
      })
      .then(q1).then(q2).then(q3).then(q4).then(q5).then(q6);
  }

  function parts() { return [group]; }
  function wipe() { var nodes = layerNodes.slice(); return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : []; }
  function reset() {
    group.setAttribute('hidden', '');
    group.classList.remove('is-live');
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
  }
  function stage() {}

  Pages.addSection({
    name: 'Practice',
    scenes: [{ name: 'Find the area', play: scenePractice }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
