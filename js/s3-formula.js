/* ==========================================================================
 * s3-formula.js -- discovering the formula
 * --------------------------------------------------------------------------
 * Two pages:
 *   1. the explanation -- the rectangle the cut section made is carried on
 *      from where it stands: it glides to the right, and out of it comes the
 *      parallelogram it was cut from, gliding to the left as its triangle
 *      slides back to its own end. Then the matching parts, a pair at a
 *      time, each lit and named the moment it is said:
 *        height (parallelogram)  =  breadth (rectangle)   -- orange
 *        base   (parallelogram)  =  length  (rectangle)   -- teal
 *      Then the connection: both shapes glow as the bird says they have the
 *      same area, and the rectangle's formula comes up in a box under it as
 *      it is recalled (stated, not asked: the cut section asked it). Next
 *      appears once it is all said.
 *   2. the area of the parallelogram -- the rectangle goes, the
 *      parallelogram stays on the left, and the bird perches on the right.
 *      It says the rectangle's formula once more, then asks for the
 *      parallelogram's; three answers under it (shuffled). A wrong pick gets
 *      one of three hints, each easier than the last (the bubble amber), and
 *      then the question again. The right one turns the bubble green, and
 *      "Area = base × height" comes up in a box under the parallelogram, as
 *      the rectangle's did; then Next, on to the height.
  * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, P = global.Para, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s3-formula.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the layout: both shapes larger than the cut left them ----------------
     The parallelogram A(0,0) B(6,0) C(8,3) D(2,3) cm on the left, the 6 by 3
     rectangle on the right, both at KF figure units per cm, standing on the
     same line so their heights read level. */
  var KF = 53;
  var BOTTOM = 246;
  var PARA_O = { x: 30, y: BOTTOM };
  var RECT_X = 505;            /* the rectangle's left side                       */
  var COPY_ALPHA = 0.8;        /* the copy laid over the shape in the second hint */
  /* the formula's box, under each shape and its bottom side's name */
  var BOX_Y = BOTTOM + 58, BOX_H = 58, BOX_PAD = 24, WORD_GAP = 9;

  var group = null;
  var para = null, rect = null, pts = null, rpts = null, F = null;
  var paraG = null, copyG = null, rectG = null, rectGlow = null, paraGlow = null;
  var copyTri = null, baseLen = 0;
  /* the four matching parts: { ink, glow, label, ra?, dashed? } */
  var part = {};
  /* the formula in its box under each shape (formulaBox) */
  var rectBox = null, paraBox = null;

  function build() {
    group = document.getElementById('figFormula');
  }

  /* A soft glow laid along a line, under its ink: the highlight. Faded in
     and out by opacity alone. */
  function glowAlong(host, a, b, cls) {
    return P.el('path', { 'class': 'pg__glowline ' + cls, d: P.seg(a, b) }, host);
  }

  /* A formula in a box of its own, its middle on cx: "Area = length ×
     breadth", the two words in their parts' colours. Measured from the words
     themselves, so any language's fit. Built hidden: `show` brings up the
     box with "Area =", `write` the rest, word by word. */
  function formulaBox(cx, tone, first, second) {
    var g = P.el('g', { 'class': 'pg__fbox ' + tone }, group);
    var plate = P.el('rect', { 'class': 'pg__fbox-plate', y: BOX_Y, height: BOX_H, rx: 18 }, g);
    function word(key, cls) {
      return P.label(g, T(key), { cls: cls, anchor: 'start', at: { x: 0, y: BOX_Y + BOX_H / 2 + 2 } });
    }
    var words = [word('lblAreaEq', 'is-lime'), word(first, 'is-teal is-italic'), word('lblTimes', ''), word(second, 'is-orange is-italic')];
    var wide = words.map(function (w) { return w.getComputedTextLength(); });
    var total = wide.reduce(function (a, b) { return a + b; }, WORD_GAP * (words.length - 1));
    var x = cx - total / 2;
    plate.setAttribute('x', P.round2(x - BOX_PAD));
    plate.setAttribute('width', P.round2(total + 2 * BOX_PAD));
    words.forEach(function (w, i) { w.setAttribute('x', P.round2(x)); x += wide[i] + WORD_GAP; });
    return {
      g: g,
      show: function () {
        M.set(words[0], { opacity: 1 });
        return Flow.anim(Beats.ruleIn(g));
      },
      write: function () { return Flow.anim(Beats.labelsIn(words.slice(1), 0.16)); }
    };
  }

  /* Everything the explanation shows, built hidden: the parallelogram, the
     copy of it in its two pieces (what stays, and the triangle that moves),
     the rectangle, and the four parts with their glows and names. */
  function buildFigures() {
    if (para) return;
    group.removeAttribute('hidden');
    paraG = P.el('g', { 'class': 'pg-explain-para' }, group);
    copyG = P.el('g', { 'class': 'pg-explain-copy' }, group);
    /* the rectangle in its own colour, so the two shapes read apart */
    rectG = P.el('g', { 'class': 'pg-explain-rect pg--violet' }, group);

    /* the parallelogram */
    pts = P.cm(P.MAIN.cm, PARA_O, KF);
    var A = pts[0], B = pts[1], C = pts[2], D = pts[3];
    F = { x: D.x, y: A.y };
    baseLen = B.x - A.x;
    para = P.build(paraG, pts, {});
    paraGlow = P.el('path', { 'class': 'pg__outline', d: P.pathOf(pts) }, paraG);
    paraGlow.style.filter = 'url(#partGlow)';

    /* the copy: the piece that stays, and the triangle that moves */
    var rest = P.el('path', { 'class': 'pg__tri is-blue', d: P.pathOf([F, B, C, D]) }, copyG);
    copyTri = P.el('path', { 'class': 'pg__tri is-blue', d: P.pathOf([A, D, F]) }, copyG);
    M.set([rest, copyTri], { opacity: 1 });
    M.set(copyG, { opacity: 0 });

    /* the rectangle */
    rpts = [{ x: RECT_X, y: BOTTOM }, { x: RECT_X + baseLen, y: BOTTOM },
            { x: RECT_X + baseLen, y: D.y }, { x: RECT_X, y: D.y }];
    rect = P.build(rectG, rpts, {});
    rectGlow = P.el('path', { 'class': 'pg__outline', d: P.pathOf(rpts) }, rectG);
    rectGlow.style.filter = 'url(#partGlow)';

    /* the parallelogram's parts: its height (dashed, with the right-angle
       marker) and its base */
    var midH = (D.y + F.y) / 2;
    part.base = {
      glow: glowAlong(paraG, A, B, 'is-teal'),
      ink: P.el('path', { 'class': 'pg__side is-base', d: P.seg(A, B) }, paraG),
      label: P.label(paraG, T('lblBaseLower'), { cls: 'is-teal is-italic', at: { x: P.mid(A, B).x, y: BOTTOM + 30 } })
    };
    var hGlow = glowAlong(paraG, D, F, 'is-orange');
    var h = P.height(paraG, D, A, B, { raCls: 'is-orange' });
    part.height = {
      glow: hGlow, ink: h.line, ra: h.ra, dashed: true,
      label: P.label(paraG, T('lblHeightLower'), { cls: 'is-orange is-italic', at: { x: F.x + 14, y: midH }, anchor: 'start' })
    };

    /* the rectangle's parts: its length along the bottom, its breadth up
       the right side (the side the moved triangle brings) */
    part.length = {
      glow: glowAlong(rectG, rpts[0], rpts[1], 'is-teal'),
      ink: P.el('path', { 'class': 'pg__side is-base', d: P.seg(rpts[0], rpts[1]) }, rectG),
      label: P.label(rectG, T('lblLength'), { cls: 'is-teal is-italic', at: { x: P.mid(rpts[0], rpts[1]).x, y: BOTTOM + 30 } })
    };
    part.breadth = {
      glow: glowAlong(rectG, rpts[2], rpts[1], 'is-orange'),
      ink: P.el('path', { 'class': 'pg__side is-orange', d: P.seg(rpts[2], rpts[1]) }, rectG),
      label: P.label(rectG, T('lblBreadth'), { cls: 'is-orange is-italic', at: { x: rpts[1].x + 14, y: midH }, anchor: 'start' })
    };

    /* the formulas, in a box under each shape's bottom side */
    rectBox = formulaBox(P.mid(rpts[0], rpts[1]).x, 'is-violet', 'lblLength', 'lblBreadth');
    paraBox = formulaBox(P.mid(A, B).x, 'is-blue', 'lblBaseLower', 'lblHeightLower');
  }

  /* ---- the rectangle, carried on from the cut section ------------------------ */
  /* The copy's pieces and the rectangle laid exactly over the rectangle the
     cut section left in the middle of the board, at its size: the triangle
     at the far end, the violet one over it still unseen. */
  function poseAtCut() {
    var at = global.Cut.rectAt(), k = at.k / KF;
    M.set(copyG, { opacity: 1, x: at.x - F.x, y: at.y - BOTTOM, scale: k, svgOrigin: F.x + ' ' + BOTTOM });
    M.set(copyTri, { x: baseLen });
    M.set(rectG, { x: at.x - RECT_X, y: at.y - BOTTOM, scale: k, svgOrigin: RECT_X + ' ' + BOTTOM });
  }
  /* One figure becoming two: the rectangle glides to the right, taking its
     own colour, while its pieces glide to the left, the triangle sliding
     back to the end it was cut from -- the parallelogram again. */
  function partFigures() {
    var own = rect.sides.concat([rect.fill]);
    var tl = M.timeline({ willChange: [copyG, copyTri, rectG], willChangeValue: 'transform, opacity' });
    tl.to(own, { opacity: 1, duration: M.dur(0.5), ease: 'power2.out' }, 0);
    tl.to([copyG, rectG], { x: 0, y: 0, scale: 1, duration: M.dur(1.3), ease: 'power2.inOut' }, M.gap(0.15));
    tl.to(copyTri, { x: 0, duration: M.dur(0.9), ease: 'power2.inOut' }, M.gap(0.75));
    tl.call(Beats.pop, null, M.gap(1.65));
    /* whole again: the shape itself comes up under its pieces */
    tl.to(para.sides.concat([para.fill]), { opacity: 1, duration: M.dur(0.2), ease: 'power2.out' }, M.gap(1.65));
    tl.to(copyG, { opacity: 0, duration: M.dur(0.25), ease: 'power2.in' }, M.gap(1.85));
    return tl;
  }
  /* The cut section's own picture, faded from under the pieces laid over it. */
  function dropCut() {
    var cutG = document.getElementById('figCut');
    if (!cutG) return Promise.resolve();
    function empty() {
      cutG.setAttribute('hidden', '');
      cutG.textContent = '';
      M.set(cutG, { clearProps: 'opacity' });
    }
    if (cutG.hasAttribute('hidden') || !cutG.childNodes.length) { empty(); return Promise.resolve(); }
    return Flow.anim(Beats.fadeTo(cutG, 0, 0.2)).then(empty);
  }

  /* ---- a part lit and named ------------------------------------------------ */
  /* Its ink traced along it, the glow rising under it, its name popping in. */
  function lightPart(pt) {
    var tl = M.timeline({ willChange: pt.glow, willChangeValue: 'opacity' });
    tl.add(pt.dashed ? Beats.dashedIn(pt.ink, 0.6) : Beats.growLine(pt.ink, 0.6), 0);
    if (pt.ra) tl.add(Beats.growLine(pt.ra, 0.3), M.gap(0.5));
    tl.to(pt.glow, { opacity: 1, duration: M.dur(0.4), ease: 'power2.out' }, M.gap(0.15));
    tl.add(Beats.labelIn(pt.label), M.gap(0.3));
    return tl;
  }
  /* The parts of a pair breathing together: these match. */
  function pulsePair(pts2) {
    var glows = pts2.map(function (p) { return p.glow; });
    var labels = pts2.map(function (p) { return p.label; });
    var tl = M.timeline({ willChange: glows.concat(labels), willChangeValue: 'transform, opacity' });
    tl.fromTo(glows, { opacity: 1 }, { opacity: 0.3, duration: M.dur(0.35), ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
    tl.to(labels, { scale: 1.15, transformOrigin: 'center center', duration: M.dur(0.35), ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
    return tl;
  }
  /* A pair's glow put away: the colour and the names stay. */
  function settle(pts2) {
    var glows = pts2.map(function (p) { return p.glow; });
    var tl = M.timeline({ willChange: glows, willChangeValue: 'opacity' });
    tl.to(glows, { opacity: 0, duration: M.dur(0.35), ease: 'power2.in' });
    return tl;
  }
  /* Parts pointed at for a beat: they breathe, then rest again. */
  function pointAt(list) {
    return Flow.anim(pulsePair(list)).then(function () { return Flow.anim(settle(list)); });
  }
  /* One line of the bird's, and a pair lit as each of its two words is said. */
  function sayPair(key, first, firstWord, second, secondWord) {
    var a = K.onPhrase(key, firstWord, function () { return Flow.anim(lightPart(first)); });
    var b = K.onPhrase(key, secondWord, function () {
      return a.then(function () { return Flow.anim(lightPart(second)); });
    });
    return Promise.all([K.say(key), a, b])
      .then(function () { return Flow.anim(pulsePair([first, second])); });
  }

  /* ---- page 1: the explanation ---------------------------------------------- */
  function pageExplain() {
    buildFigures();
    poseAtCut();
    return Promise.all([dropCut(), Flow.anim(partFigures())])
      /* height = breadth */
      .then(function () { return sayPair('f1Height', part.height, 'height', part.breadth, 'breadth'); })
      .then(function () { return Flow.wait(BEAT); })
      /* base = length */
      .then(function () {
        return Promise.all([
          Flow.anim(settle([part.height, part.breadth])),
          sayPair('f1Base', part.base, 'base', part.length, 'length')
        ]);
      })
      .then(function () { return Flow.anim(settle([part.base, part.length])); })
      .then(function () { return Flow.wait(BEAT); })
      /* the connection: "the same area" -- both outlines glow together */
      .then(function () {
        var same = K.onPhrase('f1Same', 'same area', function () {
          return Promise.all([Flow.anim(Beats.glowOnce(paraGlow)), Flow.anim(Beats.glowOnce(rectGlow))]);
        });
        return Promise.all([K.say('f1Same'), same]);
      })
      .then(function () { return Flow.wait(BEAT); })
      /* the rectangle's formula recalled, in a box under it as it is said */
      .then(function () {
        var boxed = K.onPhrase('c7Reveal', 'area', function () { return rectBox.show(); });
        var written = K.onPhrase('c7Reveal', 'length times breadth', function () {
          return boxed.then(function () { return rectBox.write(); });
        });
        return Promise.all([K.say('c7Reveal'), boxed, written]);
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  /* ---- a question asked from the perch ---------------------------------------
     The bird says what is known (q.first), then asks, in its bubble on the
     right; the three answers come up under it, shuffled. A wrong pick is
     answered by q.wrong(key, tries) -- its hint, the bubble amber, and what
     the figure does with it -- and then the question is back. The right
     pick is answered in one short line, the bubble green, with q.cheer(res)
     acted out on the figure. */
  function askOnPerch(q) {
    var order = K.shuffle(q.opts);
    return K.perchSay(q.first)
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.perchSay(q.ask); })
      .then(function () { return K.perchChoices(order.map(function (k) { return T(k); })); })
      .then(function (btns) {
        return K.perchAsk(btns, order.indexOf(q.right), {
          back: q.ask,
          onWrong: function (i, tries) { return q.wrong(order[i], tries); }
        });
      })
      .then(function (res) {
        return Promise.all([K.perchRight(q.say, res), q.cheer(res)]);
      });
  }
  function no(key) { return K.perchSay(key, 'confused', 'no'); }
  /* The second hint, acted out: the shape's own triangle slides across to
     make the rectangle, and back again. */
  function rearrange() {
    var tl = M.timeline({ willChange: [copyG, copyTri], willChangeValue: 'transform, opacity' });
    M.set(copyTri, { x: 0 });
    tl.to(copyG, { opacity: COPY_ALPHA, duration: M.dur(0.3), ease: 'power2.out' }, 0);
    tl.to(copyTri, { x: baseLen, duration: M.dur(0.9), ease: 'power2.inOut' }, M.gap(0.3));
    tl.to(copyTri, { x: 0, duration: M.dur(0.9), ease: 'power2.inOut' }, M.gap(2.2));
    tl.to(copyG, { opacity: 0, duration: M.dur(0.3), ease: 'power2.in' }, M.gap(3.1));
    return tl;
  }

  /* ---- page 2: the area of the parallelogram ------------------------------- */
  var PARA_Q = {
    ask: 'f2Ask',
    opts: ['f2OptA', 'f2OptB', 'f2OptC'],
    right: 'f2OptB',
    say: 'f2Right',
    first: 'c7Reveal',
    wrong: function (key, tries) {
      /* 1: what is wrong with that answer */
      if (tries === 1) {
        return Promise.all([no(key === 'f2OptC' ? 'f2WrongHalf' : 'f2WrongA'), Flow.anim(Beats.glowOnce(paraGlow))]);
      }
      /* 2: it is the rectangle's area, the triangle moved across */
      if (tries === 2) return Promise.all([no('f1Same'), Flow.anim(rearrange())]);
      /* 3: which of the rectangle's sides is which here */
      return Promise.all([no('f1Base'), pointAt([part.base])])
        .then(function () { return Promise.all([no('f1Height'), pointAt([part.height])]); });
    },
    /* the formula in its box under the parallelogram, as the rectangle's was */
    cheer: function (res) {
      var c = para.centre();
      K.burstAt(c.x, c.y);
      var said = res.auto ? Promise.resolve() : K.onPhrase('f2Right', 'base times height', function () {});
      return Promise.all([
        pointAt([part.base, part.height]),
        paraBox.show().then(function () { return said; }).then(function () { return paraBox.write(); })
      ]);
    }
  };
  function pageParaArea() {
    /* the rectangle goes; the parallelogram stays on the left, and the bird
       leaves the header for its perch on the right as it asks */
    return Flow.anim(Beats.clearFigure([rectG, rectBox.g]))
      .then(function () { return askOnPerch(PARA_Q); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  function sceneFormula() {
    return pageExplain().then(pageParaArea);
  }

  function parts() { return [group]; }
  function reset() {
    group.setAttribute('hidden', '');
    group.classList.remove('is-live');
    group.textContent = '';
    para = null; rect = null; pts = null; rpts = null; F = null;
    paraG = null; copyG = null; rectG = null; rectGlow = null; paraGlow = null; copyTri = null;
    part = {};
    rectBox = null; paraBox = null;
  }
  /* A jump here: the rectangle standing where the cut section leaves it. */
  function stage() {
    var cutG = document.getElementById('figCut');
    if (cutG) { cutG.setAttribute('hidden', ''); cutG.textContent = ''; }
    buildFigures();
    poseAtCut();
  }

  Pages.addSection({
    name: 'The formula',
    scenes: [{ name: 'Discover the formula', play: sceneFormula }],
    build: build, parts: parts, reset: reset, stage: stage
  });
})(window);
