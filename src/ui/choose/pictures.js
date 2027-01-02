/* small pictures drawn from the drawings the game already has: games, blocks, computer levels, skills */

  /* ================= small pictures ================= */

  var INK = globalThis.RowdyInk;

  function box_(x, y, w, h, fill, sw, rx) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"' +
      (sw === 0 ? '' : ' stroke="' + INK + '" stroke-width="' + (sw || 3) + '"') + '/>';
  }
  function line_(d, color, sw, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + (color || INK) + '" stroke-width="' + (sw || 3) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function svg_(vb, inner) { return '<svg viewBox="' + vb + '" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  function doll(p, x, y, size, mood) {
    return Cast ? Cast.whole(settings.cast[p], mood || 'idle', 'x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '"') : '';
  }
  function moving(how, inner) { return '<g class="m-' + how + '">' + inner + '</g>'; }

  function blockSet(id) { return Engine.BLOCK_SETS.filter(function (set) { return set.id === id; })[0]; }

  // a few blocks of a set, painted by the painter of the game. A set shows the shapes only it has
  function blocksPicture(id) {
    var plain = Engine.BLOCK_SETS[0].blocks, codes = blockSet(id).blocks;
    var own = codes.filter(function (code) { return plain.indexOf(code) < 0; });
    return shapesPicture((own.length ? own : codes).slice(0, 3), 13);
  }
  // blocks side by side, by their board codes, each cell `css` wide
  function shapesPicture(codes, css) {
    var dpr = window.devicePixelRatio || 1, S = Math.round(css * dpr), gap = Math.round(S / 2);
    var shapes = codes.map(function (code) {
      var type = code, cells = Engine.cellsOf(type, 0);
      var x = Math.min.apply(null, cells.map(function (c) { return c[0]; })), y = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
      cells = cells.map(function (c) { return [c[0] - x, c[1] - y]; });
      return { code: code, cells: cells, eye: Engine.eyeCell(type),
        w: 1 + Math.max.apply(null, cells.map(function (c) { return c[0]; })), h: 1 + Math.max.apply(null, cells.map(function (c) { return c[1]; })) };
    });
    var out = document.createElement('canvas');
    out.width = shapes.reduce(function (sum, p) { return sum + p.w * S + gap; }, -gap);
    out.height = S * Math.max.apply(null, shapes.map(function (p) { return p.h; }));
    var g = out.getContext('2d'), left = 0;
    shapes.forEach(function (p) {
      var has = function (cx, cy) { return p.cells.some(function (c) { return c[0] === cx && c[1] === cy; }); };
      p.cells.forEach(function (c, i) {
        var mask = (has(c[0], c[1] - 1) ? 1 : 0) | (has(c[0] + 1, c[1]) ? 2 : 0) | (has(c[0], c[1] + 1) ? 4 : 0) | (has(c[0] - 1, c[1]) ? 8 : 0);
        g.drawImage(globalThis.RowdyGfx.piece(p.code, mask, i === p.eye ? 1 : 0, S, dpr), left + c[0] * S, Math.round((out.height - p.h * S) / 2) + c[1] * S);
      });
      left += p.w * S + gap;
    });
    return '<img alt="" width="' + Math.round(out.width / dpr) + '" src="' + out.toDataURL() + '">';
  }

  function clockFace(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
      moving('turn', line_('M' + cx + ' ' + cy + 'v' + (-r * 0.7))) + line_('M' + cx + ' ' + cy + 'h' + r * 0.45);
  }

  /* the parts of a scene: a street, a window of a home, a cat, a brick lit from the top left */
  function street(wall, mark) {
    return box_(0, 0, 160, 96, wall, 0, 8) + line_('M12 14h12M62 9h10M132 13h14M46 52h9M146 44h6M8 60h7', mark, 3) +
      '<path d="M0 81H160V88Q160 96 152 96H8Q0 96 0 88Z" fill="#E8D9BE"/>' + line_('M0 81h160') + line_('M30 83l-4 12M80 83v12M130 83l4 12', '#C9B48F', 2);
  }
  // asleep; its chin rests at y + 18
  function cat(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M4 18q-1-9 3-8l3 3h5l3-3q4-1 3 8q8 1 9 4H4Z" fill="#F2882E" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      line_('M8 17q2 2 4 0M14 17q2 2 4 0', INK, 1.5) + '</g>';
  }
  // awning is its colour; the pane is pale in every place, so bricks read the same
  function house(x, y, w, h, awning) {
    var n = 4, step = (w + 8) / n, edge = '', stripes = '', i;
    for (i = 0; i < n; i++) edge += 'q' + (-step / 2) + ' 7 ' + (-step) + ' 0';
    for (i = 1; i < n; i += 2) stripes += 'M' + (x - 4 + i * step + step / 2) + ' ' + (y - 4) + 'v9';
    return box_(x, y, w, h, '#E4F3EC', 3, 2) + line_('M' + (x + 5) + ' ' + (y + 16) + 'l9 -6', '#fff', 3) +
      '<path d="M' + x + ' ' + (y - 8) + 'H' + (x + w) + 'L' + (x + w + 4) + ' ' + (y + 5) + edge + 'Z" fill="' + awning + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      line_(stripes, '#fff', step * 0.45, ' opacity=".75"') + box_(x - 3, y + h, w + 6, 5, '#fff', 2.5, 2);
  }
  // one joined brick with one outline, a light edge at the top left and a darker band at the bottom right
  function brick(type, x, floor, s, asleep) { // floor: the line it stands on
    var cells = Engine.cellsOf(type, 0), minX = Math.min.apply(null, cells.map(function (c) { return c[0]; })), minY = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
    cells = cells.map(function (c) { return [c[0] - minX, c[1] - minY]; });
    var y = floor - s * (1 + Math.max.apply(null, cells.map(function (c) { return c[1]; })));
    var has = function (cx, cy) { return cells.some(function (c) { return c[0] === cx && c[1] === cy; }); };
    var back = '', front = '', light = '', shade = '', t = s * 0.18;
    function flat(px, py, w, h, fill, o) { return '<rect x="' + px + '" y="' + py + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
    cells.forEach(function (c) {
      var px = x + c[0] * s, py = y + c[1] * s;
      back += box_(px, py, s, s, INK, 4, 2);
      front += flat(px, py, s + 0.4, s + 0.4, Art.PALETTE.pieces[type]);
      if (!has(c[0], c[1] - 1)) light += flat(px, py, s, t, '#fff', 0.55);
      if (!has(c[0] - 1, c[1])) light += flat(px, py, t, s, '#fff', 0.55);
      if (!has(c[0], c[1] + 1)) shade += flat(px, py + s - t, s, t, INK, 0.22);
      if (!has(c[0] + 1, c[1])) shade += flat(px + s - t, py, t, s, INK, 0.22);
    });
    var f = cells[0], ex = x + f[0] * s + s / 2, ey = y + f[1] * s + s / 2;
    function eye(dx) {
      if (asleep) return line_('M' + (ex + dx - s * 0.16) + ' ' + ey + 'q' + s * 0.16 + ' ' + s * 0.2 + ' ' + s * 0.32 + ' 0', INK, s * 0.1);
      return '<circle cx="' + (ex + dx) + '" cy="' + ey + '" r="' + s * 0.21 + '" fill="#fff"/><circle cx="' + (ex + dx) + '" cy="' + (ey + s * 0.05) + '" r="' + s * 0.11 + '" fill="' + INK + '"/>';
    }
    return back + front + light + shade + eye(-s * 0.2) + eye(s * 0.2);
  }
  // what the looks of the skills and modes draw their scenes with
  var DRAW = { box_: box_, line_: line_, moving: moving, doll: doll, clockFace: clockFace,
    street: street, house: house, cat: cat, brick: brick, // only blocks that a set still deals are drawn
    brickIds: Engine.BLOCK_SETS.reduce(function (ids, set) { return ids.concat(set.blocks.filter(function (id) { return ids.indexOf(id) < 0; })); }, []) };

  // against each other or on one team: a burst with VS, or with a heart. The card before a match and the switch of a game show it
  var HEART = 'M50 82C20 62 12 46 18 34C25 20 43 22 50 35C57 22 75 20 82 34C88 46 80 62 50 82Z';
  var BURST = 'M50 0L61 28L88 12L78 41L100 50L78 59L88 88L61 72L50 100L39 72L12 88L22 59L0 50L22 41L12 12L39 28Z';
  function versusMark(team) {
    return '<svg class="burst" viewBox="-6 -6 112 112"><path d="' + BURST + '"/>' + (team ? '<path class="vs-heart" d="' + HEART + '"/>' : '') + '</svg>' +
      (team ? '' : '<b>VS</b>');
  }

  // the card that games share shows none of them: two friends, a stack of blocks, one still falling
  function sharedPicture() {
    var D = DRAW, id = D.brickIds;
    return svg_('0 0 160 96', D.street('#FFD9A8', '#F5C384') + D.brick(id[0], 58, 81, 9, true) + D.brick(id[1], 78, 81, 9, true) +
      D.moving('drop', D.brick(id[2], 66, 38, 10)) + D.doll(0, 2, 34, 54, 'happy') + D.doll(1, 104, 34, 54, 'happy'));
  }

  function gamePicture(mode) { return svg_('0 0 160 96', gameOf(mode).picture(DRAW)); }

  // the computer's four faces: sleepy, friendly, keen, cool
  function levelFace(level) {
    var eyes = '<circle cx="17" cy="20" r="3.5" fill="' + INK + '"/><circle cx="31" cy="20" r="3.5" fill="' + INK + '"/>';
    var mouth = 'M16 31q8 7 16 0', more = '', fill = '#FFDD55';
    if (level === 'easy') { eyes = line_('M13 20q4 4 8 0M27 20q4 4 8 0'); fill = '#BFE8B0'; }
    if (level === 'hard') { more = line_('M11 12l11 4M37 12l-11 4'); mouth = 'M17 33q8 2 15 -4'; fill = '#FFB26B'; }
    if (level === 'expert') { eyes = box_(10, 15, 12, 9, INK, 0, 3) + box_(26, 15, 12, 9, INK, 0, 3) + line_('M20 18h8'); mouth = 'M17 32q10 4 15 -3'; fill = '#FF8E7A'; }
    return svg_('0 0 48 48', '<circle cx="24" cy="24" r="21" fill="' + fill + '" stroke="' + INK + '" stroke-width="3"/>' + eyes + more + line_(mouth));
  }

  // what a skill does, in one little moving scene
  function skillPicture(id) { return svg_('0 0 160 96', Looks.skill[id].picture(DRAW)); }
