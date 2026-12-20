/* Kiltakoe — The Ember Oath. Original canvas artwork; no external assets. */
(function () {
  'use strict';

  var W = 1120;
  var H = 630;
  var TAU = Math.PI * 2;
  var backgrounds = {};
  var motion = typeof WeakMap === 'function' ? new WeakMap() : null;
  var TORCHES = [[104, 188], [1016, 188], [300, 142], [820, 142]];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function poly(c, points, fill, stroke, width) {
    if (!points.length) return;
    c.beginPath();
    c.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width || 1;
      c.stroke();
    }
  }

  function line(c, x1, y1, x2, y2, color, width) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = width || 1;
    c.stroke();
  }

  function ellipse(c, x, y, rx, ry, fill, stroke, width) {
    c.beginPath();
    if (c.ellipse) c.ellipse(x, y, rx, ry, 0, 0, TAU);
    else c.arc(x, y, Math.max(rx, ry), 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width || 1;
      c.stroke();
    }
  }

  function ring(c, x, y, r, color, width, dash) {
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    c.strokeStyle = color;
    c.lineWidth = width || 1;
    if (dash && c.setLineDash) c.setLineDash(dash);
    c.stroke();
    if (dash && c.setLineDash) c.setLineDash([]);
  }

  function glow(c, x, y, radius, color, alpha) {
    var g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    c.restore();
  }

  function palette(stage) {
    if (stage === 2) return {
      sky: '#06161f', wall: '#173b43', wall2: '#102e38', wall3: '#24515a',
      floor: '#0d2931', floor2: '#102f38', tile: '#28515a', dark: '#061117',
      sigil: '#4ea6a0', glow: '#62e6e0', moss: '#387667', ember: '#8de8df'
    };
    if (stage === 3) return {
      sky: '#170f19', wall: '#3b2932', wall2: '#281d29', wall3: '#593641',
      floor: '#211b25', floor2: '#2b2029', tile: '#59404a', dark: '#100b13',
      sigil: '#c65b45', glow: '#ff7848', moss: '#665044', ember: '#ffb05c'
    };
    return {
      sky: '#071a20', wall: '#1b4245', wall2: '#12343a', wall3: '#2b5b5b',
      floor: '#102e34', floor2: '#15383d', tile: '#315c60', dark: '#061318',
      sigil: '#b47a43', glow: '#ffad55', moss: '#477553', ember: '#ffd17a'
    };
  }

  function arch(c, x, y, w, h, fill, stroke) {
    c.beginPath();
    c.moveTo(x, y + h);
    c.lineTo(x, y + w * 0.5);
    c.quadraticCurveTo(x, y, x + w * 0.5, y);
    c.quadraticCurveTo(x + w, y, x + w, y + w * 0.5);
    c.lineTo(x + w, y + h);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 5;
      c.stroke();
    }
  }

  function column(c, x, y, h, p) {
    rect(c, x - 17, y + h - 15, 34, 15, p.dark);
    rect(c, x - 13, y + h - 12, 26, 9, p.wall3);
    rect(c, x - 12, y + 12, 24, h - 24, p.dark);
    rect(c, x - 8, y + 15, 16, h - 30, p.wall);
    rect(c, x - 5, y + 18, 4, h - 36, p.wall3);
    rect(c, x - 20, y + 5, 40, 12, p.dark);
    rect(c, x - 16, y + 7, 32, 6, p.wall3);
    line(c, x + 5, y + 30, x - 3, y + 62, p.dark, 2);
    line(c, x - 3, y + 62, x + 7, y + 88, p.dark, 2);
  }

  function torchBase(c, x, y, p) {
    rect(c, x - 4, y + 8, 8, 28, p.dark);
    rect(c, x - 2, y + 9, 4, 25, '#806044');
    poly(c, [[x - 13, y + 5], [x + 13, y + 5], [x + 8, y + 15], [x - 8, y + 15]], p.dark, '#a77545', 2);
    rect(c, x - 10, y + 5, 20, 4, '#d19a52');
    rect(c, x - 18, y + 32, 36, 5, p.dark);
  }

  function drawSigil(c, stage, p) {
    c.save();
    c.translate(560, 414);
    c.scale(1, 0.52);
    c.globalAlpha = 0.72;
    ring(c, 3, 4, 177, 'rgba(0,0,0,.75)', 10);
    ring(c, 0, 0, 177, p.sigil, 3);
    ring(c, 0, 0, 164, p.dark, 5);
    ring(c, 0, 0, 160, p.sigil, 2);
    ring(c, 0, 0, 112, p.dark, 5);
    ring(c, 0, 0, 108, p.sigil, 2);
    ring(c, 0, 0,  forty(), p.sigil, 2);
    for (var i = 0; i < 16; i++) {
      var a = i * TAU / 16;
      var ca = Math.cos(a);
      var sa = Math.sin(a);
      line(c, ca * 116, sa * 116, ca * 154, sa * 154, p.dark, 5);
      line(c, ca * 116, sa * 116, ca * 154, sa * 154, p.sigil, 2);
      c.save();
      c.translate(ca * 139, sa * 139);
      c.rotate(a + Math.PI / 2);
      rect(c, -3, -7, 6, 14, p.dark);
      rect(c, -1, -5, 2, 10, p.sigil);
      if (i % 2 === 0) rect(c, -6, -2, 12, 3, p.sigil);
      c.restore();
    }
    var star = [];
    for (var j = 0; j < 8; j++) {
      var ang = j * TAU / 8 - Math.PI / 2;
      var rr = j % 2 ? 47 : 101;
      star.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
    }
    poly(c, star, null, p.dark, 7);
    poly(c, star, null, p.sigil, 2);
    ring(c, 0, 0, 24, p.dark, 6);
    ring(c, 0, 0, 21, p.sigil, 2);
    poly(c, [[0, -17], [5, -5], [17, 0], [5, 5], [0, 17], [-5, 5], [-17, 0], [-5, -5]], p.sigil);
    c.restore();
  }

  function forty() {
    return 40;
  }

  function drawBackground(c, stage) {
    var p = palette(stage);
    var sky = c.createLinearGradient(0, 0, 0, 240);
    sky.addColorStop(0, p.sky);
    sky.addColorStop(1, p.wall2);
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    for (var row = 0; row < 7; row++) {
      var y = row * 34 - 12;
      for (var col = -1; col < 18; col++) {
        var x = col * 70 + (row % 2) * 35;
        var n = hash(row * 41 + col * 19 + stage * 83);
        c.fillStyle = n > 0.52 ? p.wall : p.wall2;
        c.fillRect(x + 2, y + 2, 66, 30);
        c.fillStyle = p.wall3;
        c.globalAlpha = 0.28;
        c.fillRect(x + 5, y + 4, 58, 2);
        c.fillRect(x + 5, y + 27, 58, 2);
        c.globalAlpha = 1;
        if (n > 0.72) line(c, x + 18, y + 8, x + 29, y + 18, p.dark, 2);
      }
    }

    arch(c, 62, 28, 166, 202, p.dark, p.wall3);
    arch(c, 477, 18, 166, 212, p.dark, p.wall3);
    arch(c, 892, 28, 166, 202, p.dark, p.wall3);
    arch(c, 82, 48, 126, 182, '#08171d', p.wall);
    arch(c, 497, 38, 126, 192, '#08171d', p.wall);
    arch(c, 912, 48, 126, 182, '#08171d', p.wall);
    for (var ai = 0; ai < 3; ai++) {
      var ax = [145, 560, 975][ai];
      line(c, ax, 54, ax, 211, p.wall3, 3);
      line(c, ax - 42, 113, ax + 42, 113, p.wall, 3);
    }

    column(c, 38, 54, 190, p);
    column(c, 272, 42, 202, p);
    column(c, 848, 42, 202, p);
    column(c, 1082, 54, 190, p);

    c.fillStyle = p.floor;
    c.fillRect(0, 214, W, H - 214);
    var floorGlow = c.createLinearGradient(0, 214, 0, H);
    floorGlow.addColorStop(0, 'rgba(0,0,0,.32)');
    floorGlow.addColorStop(0.45, 'rgba(255,255,255,.025)');
    floorGlow.addColorStop(1, 'rgba(0,0,0,.22)');
    c.fillStyle = floorGlow;
    c.fillRect(0, 214, W, H - 214);

    for (var fy = 232; fy < H; fy += 54) {
      line(c, 0, fy, W, fy, p.dark, 3);
      line(c, 0, fy + 3, W, fy + 3, p.tile, 1);
    }
    for (var fx = -240; fx <= 1360; fx += 104) {
      line(c, 560 + (fx - 560) * 0.12, 214, fx, H, p.dark, 3);
      line(c, 563 + (fx - 560) * 0.12, 214, fx + 3, H, p.tile, 1);
    }
    for (var tile = 0; tile < 70; tile++) {
      var tx = hash(tile * 13 + stage) * W;
      var ty = 230 + hash(tile * 29 + 4) * 385;
      c.globalAlpha = 0.18 + hash(tile) * 0.15;
      rect(c, tx, ty, 10 + hash(tile + 8) * 24, 3, p.tile);
      c.globalAlpha = 1;
    }

    drawSigil(c, stage, p);

    for (var crack = 0; crack < 24; crack++) {
      var cx = hash(crack * 37 + stage * 7) * W;
      var cy = 238 + hash(crack * 61 + 2) * 370;
      var len = 12 + hash(crack + 9) * 34;
      c.globalAlpha = 0.65;
      line(c, cx, cy, cx + len * 0.45, cy + len * 0.25, p.dark, 2);
      line(c, cx + len * 0.45, cy + len * 0.25, cx + len, cy + len * 0.1, p.dark, 2);
      if (crack % 3 === 0) line(c, cx + len * 0.45, cy + len * 0.25, cx + len * 0.2, cy + len * 0.65, p.dark, 1);
      c.globalAlpha = 1;
    }

    for (var moss = 0; moss < 90; moss++) {
      var mx = hash(moss * 17 + stage * 31) * W;
      var my = 218 + hash(moss * 43 + 8) * 400;
      if (mx > 360 && mx < 760 && my > 280 && my < 550 && moss % 3) continue;
      c.globalAlpha = 0.35 + hash(moss) * 0.35;
      rect(c, mx, my, 3 + hash(moss + 2) * 8, 2 + hash(moss + 5) * 4, p.moss);
      if (moss % 4 === 0) rect(c, mx + 4, my - 3, 3, 4, p.moss);
      c.globalAlpha = 1;
    }

    if (stage === 2) {
      for (var puddle = 0; puddle < 9; puddle++) {
        var px = 80 + hash(puddle * 23) * 960;
        var py = 280 + hash(puddle * 47) * 310;
        ellipse(c, px, py, 28 + hash(puddle) * 42, 5 + hash(puddle + 3) * 7, 'rgba(40,119,126,.18)', 'rgba(100,205,199,.18)', 1);
        line(c, px - 15, py - 1, px + 17, py - 1, 'rgba(157,235,221,.22)', 1);
      }
    } else if (stage === 3) {
      for (var lava = 0; lava < 8; lava++) {
        var lx = 35 + hash(lava * 31) * 1050;
        var ly = 260 + hash(lava * 59) * 340;
        line(c, lx, ly, lx + 24, ly + 9, '#6e2928', 6);
        line(c, lx, ly, lx + 24, ly + 9, '#e26038', 2);
        line(c, lx + 24, ly + 9, lx + 43, ly + 4, '#ff9a4b', 1);
      }
      for (var bone = 0; bone < 7; bone++) {
        var bx = 90 + hash(bone * 71) * 940;
        var by = 300 + hash(bone * 37) * 280;
        c.save();
        c.translate(bx, by);
        c.rotate(hash(bone) * TAU);
        line(c, -13, 0, 13, 0, '#8d8172', 4);
        ellipse(c, -14, 0, 4, 4, '#b4a58c');
        ellipse(c, 14, 0, 4, 4, '#b4a58c');
        c.restore();
      }
    }

    for (var t = 0; t < TORCHES.length; t++) torchBase(c, TORCHES[t][0], TORCHES[t][1], p);

    poly(c, [[0, 214], [55, 214], [22, 630], [0, 630]], 'rgba(3,12,16,.48)');
    poly(c, [[1120, 214], [1065, 214], [1098, 630], [1120, 630]], 'rgba(3,12,16,.48)');
    rect(c, 0, 214, W, 5, p.dark);
    rect(c, 0, 219, W, 2, p.wall3);
  }

  function getBackground(stage) {
    if (typeof document === 'undefined') return null;
    if (!backgrounds[stage]) {
      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var c = canvas.getContext('2d');
      drawBackground(c, stage);
      backgrounds[stage] = canvas;
    }
    return backgrounds[stage];
  }

  function drawAmbient(c, stage, seconds, p) {
    for (var i = 0; i < TORCHES.length; i++) {
      var x = TORCHES[i][0];
      var y = TORCHES[i][1];
      var flicker = Math.sin(seconds * 11 + i * 2.7) * 3 + Math.sin(seconds * 19 + i) * 2;
      glow(c, x, y - 8, 74 + flicker, p.glow, stage === 2 ? 0.15 : 0.2);
      poly(c, [[x - 7, y + 5], [x - 5, y - 9 - flicker], [x, y - 22 - flicker], [x + 5, y - 8], [x + 8, y + 5]], '#d84e32');
      poly(c, [[x - 4, y + 4], [x - 2, y - 8], [x + 1, y - 16 - flicker * 0.4], [x + 4, y - 5], [x + 5, y + 4]], p.ember);
      rect(c, x - 2, y - 5, 4, 9, '#fff2b0');
    }

    for (var i = 0; i < 34; i++) {
      var life = (seconds * (0.08 + hash(i) * 0.06) + hash(i * 19)) % 1;
      var x = hash(i * 31 + stage) * W + Math.sin(seconds * 1.7 + i) * 13;
      var y = 590 - life * 430;
      var alpha = (1 - life) * 0.65;
      c.globalAlpha = alpha;
      var color = stage === 2 ? '#8de8df' : (stage === 3 ? '#ff8a4c' : '#ffc56d');
      rect(c, x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2, color);
      c.globalAlpha = 1;
    }

    if (stage === 2) {
      c.save();
      c.globalAlpha = 0.12;
      c.strokeStyle = '#9cebe0';
      c.lineWidth = 1;
      for (var rain = 0; rain < 28; rain++) {
        var rx = (hash(rain * 17) * W + seconds * 37) % W;
        var ry = (hash(rain * 43) * H + seconds * 91) % H;
        line(c, rx, ry, rx - 5, ry + 15, '#9cebe0', 1);
      }
      c.restore();
    }
  }

  function drawZones(c, s, seconds, stage) {
    var zones = s.zones || [];
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      if (!z || typeof z.x !== 'number' || typeof z.y !== 'number') continue;
      var max = Math.max(0.001, z.max || 1);
      var remain = clamp(z.t || 0, 0, max);
      var progress = 1 - remain / max;
      var friendly = z.hostile === false || z.friendly === true;
      var color = z.color || (friendly ? '#71f0c1' : (stage === 3 ? '#ff503f' : '#ff7048'));
      var r = Math.max(4, z.r || 30);
      c.save();
      c.globalAlpha = friendly ? 0.18 : 0.13 + progress * 0.16;
      ellipse(c, z.x, z.y, r, r, color);
      c.globalAlpha = 0.9;
      ring(c, z.x, z.y, r, color, 3, [12, 8]);
      ring(c, z.x, z.y, r * (0.18 + progress * 0.82), color, 2);
      c.globalAlpha = 0.5 + Math.sin(seconds * 9 + i) * 0.2;
      ring(c, z.x, z.y, r + 5, friendly ? '#d2ffe9' : '#ffd09a', 1, [3, 11]);
      for (var k = 0; k < 4; k++) {
        var a = k * Math.PI / 2 + seconds * 0.35;
        var tx = z.x + Math.cos(a) * (r + 10);
        var ty = z.y + Math.sin(a) * (r + 10);
        poly(c, [[tx, ty - 5], [tx + 5, ty], [tx, ty + 5], [tx - 5, ty]], color);
      }
      c.restore();
    }
  }

  function rolePalette(role) {
    var roles = {
      leader: { skin: '#f2b38c', cloth: '#32799a', cloak: '#174c78', metal: '#d5e5e7', accent: '#ffd166', hair: '#6b3028' },
      knight: { skin: '#e7aa86', cloth: '#537f91', cloak: '#284e68', metal: '#b9cdd2', accent: '#edf6f2', hair: '#49352e' },
      healer: { skin: '#efb58f', cloth: '#e5dfbd', cloak: '#4b8b71', metal: '#f7efd1', accent: '#8ff0c1', hair: '#825039' },
      wizard: { skin: '#dca17f', cloth: '#7650a8', cloak: '#392b68', metal: '#b9a5e8', accent: '#78e7ff', hair: '#d8d0c1' },
      archer: { skin: '#e8aa7e', cloth: '#4d8b57', cloak: '#274f3d', metal: '#b7c58a', accent: '#d4e157', hair: '#553526' },
      grunt: { skin: '#b95f4b', cloth: '#71392f', cloak: '#3b2528', metal: '#8e7770', accent: '#ffb15c', hair: '#2b1b20' },
      brute: { skin: '#c8754e', cloth: '#5b3540', cloak: '#352536', metal: '#8c7770', accent: '#ff9b55', hair: '#271a20' },
      shooter: { skin: '#aaa1b8', cloth: '#493b63', cloak: '#282337', metal: '#8f86a8', accent: '#ef78c8', hair: '#191826' },
      boss: { skin: '#9b4c45', cloth: '#6e3038', cloak: '#351d31', metal: '#d17a54', accent: '#ffb34f', hair: '#241521' }
    };
    return roles[role] || roles.grunt;
  }

  function nearestTarget(a, s, party) {
    var list = party ? (s.enemies || []) : (s.party || []);
    var best = null;
    var dist = Infinity;
    for (var i = 0; i < list.length; i++) {
      var other = list[i];
      if (!other || other === a) continue;
      var d = Math.abs(other.x - a.x) + Math.abs(other.y - a.y) * 0.35;
      if (d < dist) {
        dist = d;
        best = other;
      }
    }
    return best;
  }

  function facingFor(a, s, party) {
    if (typeof a.facing === 'number') return a.facing < 0 ? -1 : 1;
    if (typeof a.dir === 'number') return a.dir < 0 ? -1 : 1;
    var target = nearestTarget(a, s, party);
    if (target && Math.abs(target.x - a.x) > 3) return target.x < a.x ? -1 : 1;
    return party ? 1 : -1;
  }

  function actorMotion(a, seconds, index) {
    var moving = !!(a.moving || Math.abs(a.vx || 0) + Math.abs(a.vy || 0) > 2);
    if (motion && a && (typeof a === 'object')) {
      var old = motion.get(a);
      if (old) {
        var dt = seconds - old.t;
        if (dt > 0.001) {
          var d = Math.abs(a.x - old.x) + Math.abs(a.y - old.y);
          moving = moving || d / dt > 8;
        }
        motion.set(a, { x: a.x, y: a.y, t: seconds });
      } else motion.set(a, { x: a.x, y: a.y, t: seconds });
    }
    return {
      phase: seconds * (moving ? 11 : 2.2) + index * 1.73,
      step: moving ? Math.sin(seconds * 11 + index * 1.73) * 4 : Math.sin(seconds * 2.2 + index) * 0.45,
      bob: moving ? Math.abs(Math.sin(seconds * 11 + index * 1.73)) * 1.5 : Math.sin(seconds * 2.2 + index) * 0.6
    };
  }

  function drawStaff(c, p, role) {
    line(c, 15, -3, 20, -52, '#08141b', 5);
    line(c, 16, -4, 20, -51, role === 'wizard' ? '#8a6ab0' : '#b58a55', 2);
    var orb = role === 'wizard' ? '#78e7ff' : '#8ff0c1';
    c.save();
    c.globalAlpha = 0.28;
    ellipse(c, 20, -56, 12, 12, orb);
    c.restore();
    ellipse(c, 20, -56, 6, 6, '#08141b');
    ellipse(c, 20, -56, 4, 4, orb);
    rect(c, 18, -59, 3, 3, '#ffffff');
  }

  function drawWeapon(c, role, p) {
    if (role === 'leader' || role === 'knight') {
      poly(c, [[-24, -36], [-11, -39], [-8, -19], [-17, -10], [-26, -20]], '#08141b');
      poly(c, [[-21, -33], [-13, -35], [-11, -20], [-17, -14], [-22, -21]], p.metal, p.accent, 1);
      rect(c, -18, -29, 5, 8, p.accent);
      line(c, 13, -18, 24, -51, '#08141b', 6);
      line(c, 14, -19, 24, -50, '#d9e5e5', 3);
      poly(c, [[22, -51], [26, -66], [29, -51], [26, -46]], p.metal, '#08141b', 1);
      rect(c, 17, -30, 13, 3, p.accent);
      rect(c, 22, -27, 4, 8, '#6b4434');
    } else if (role === 'healer' || role === 'wizard') {
      drawStaff(c, p, role);
    } else if (role === 'archer') {
      c.beginPath();
      c.arc(17, -29, 19, -Math.PI / 2, Math.PI / 2);
      c.strokeStyle = '#08141b';
      c.lineWidth = 5;
      c.stroke();
      c.beginPath();
      c.arc(17, -29, 19, -Math.PI / 2, Math.PI / 2);
      c.strokeStyle = '#c49a5a';
      c.lineWidth = 2;
      c.stroke();
      line(c, 17, -48, 17, -10, '#d8e2cf', 1);
      line(c, 7, -29, 30, -29, '#08141b', 3);
      poly(c, [[30, -29], [24, -33], [24, -25]], p.accent);
    } else if (role === 'shooter') {
      line(c, 3, -28, 31, -28, '#08141b', 6);
      line(c, 4, -28, 31, -28, p.metal, 3);
      line(c, 12, -39, 12, -17, '#08141b', 4);
      line(c, 12, -38, 12, -18, p.accent, 2);
      line(c, 12, -38, 28, -28, '#d8d0e8', 1);
      line(c, 12, -18, 28, -28, '#d8d0e8', 1);
    } else {
      line(c, 12, -17, 26, -49, '#08141b', 7);
      line(c, 13, -18, 26, -48, role === 'brute' ? '#76513c' : '#8c6245', 4);
      if (role === 'brute') {
        ellipse(c, 28, -53, 12, 15, '#08141b');
        ellipse(c, 28, -53, 8, 11, '#8c7770');
        rect(c, 23, -61, 4, 5, '#c2a58a');
      } else {
        poly(c, [[19, -48], [31, -60], [36, -48], [27, -40]], p.metal, '#08141b', 2);
      }
    }
  }

  function drawHead(c, role, p) {
    rect(c, -11, -53, 22, 20, '#08141b');
    rect(c, -8, -50, 16, 15, p.skin);
    rect(c, -7, -49, 14, 3, p.hair);
    rect(c, -7, -43, 3, 3, '#17232a');
    rect(c, 3, -43, 3, 3, '#17232a');
    rect(c, -6, -43, 1, 1, '#ffffff');
    rect(c, 4, -43, 1, 1, '#ffffff');
    rect(c, 7, -40, 3, 3, p.skin);
    rect(c, -2, -37, 7, 2, '#713f3d');
    rect(c, -10, -45, 3, 6, p.skin);

    if (role === 'leader') {
      poly(c, [[-11, -52], [-11, -63], [-5, -58], [0, -67], [5, -58], [11, -63], [11, -52]], '#08141b');
      poly(c, [[-8, -53], [-8, -60], [-4, -56], [0, -63], [4, -56], [8, -60], [8, -53]], '#ffd166', '#9b6234', 1);
      rect(c, -2, -59, 4, 4, '#e85d4f');
      poly(c, [[-2, -66], [3, -75], [8, -68], [4, -62]], '#d94b45', '#08141b', 1);
    } else if (role === 'knight') {
      poly(c, [[-12, -51], [-10, -61], [0, -66], [11, -59], [12, -49], [7, -54], [-7, -54]], p.metal, '#08141b', 2);
      rect(c, -8, -47, 17, 4, '#08141b');
      rect(c, -5, -46, 11, 1, p.accent);
      poly(c, [[-2, -65], [4, -75], [10, -67], [5, -60]], '#d95c50', '#08141b', 1);
    } else if (role === 'healer') {
      poly(c, [[-14, -48], [-12, -61], [0, -67], [13, -59], [14, -43], [8, -50], [-8, -50]], p.cloak, '#08141b', 2);
      rect(c, -8, -50, 16, 4, p.skin);
      rect(c, -8, -43, 3, 3, '#17232a');
      rect(c, 3, -43, 3, 3, '#17232a');
      rect(c, -9, -57, 18, 3, p.accent);
      rect(c, -2, -61, 4, 7, p.metal);
    } else if (role === 'wizard') {
      poly(c, [[-15, -51], [-5, -75], [4, -52], [16, -51], [12, -46], [-12, -46]], p.cloak, '#08141b', 2);
      poly(c, [[-10, -52], [-3, -70], [3, -52]], p.cloth);
      rect(c, -12, -52, 25, 4, p.metal);
      poly(c, [[-7, -37], [0, -29], [7, -37], [4, -45], [-4, -45]], p.hair, '#08141b', 1);
      rect(c, -6, -43, 3, 3, '#17232a');
      rect(c, 3, -43, 3, 3, '#17232a');
    } else if (role === 'archer') {
      poly(c, [[-14, -47], [-12, -61], [0, -67], [13, -59], [14, -43], [8, -50], [-8, -50]], p.cloak, '#08141b', 2);
      rect(c, -8, -50, 16, 4, p.skin);
      rect(c, -7, -43, 3, 3, '#17232a');
      rect(c, 3, -43, 3, 3, '#17232a');
      poly(c, [[7, -62], [18, -75], [15, -59]], p.accent, '#08141b', 1);
    } else if (role === 'grunt' || role === 'brute') {
      poly(c, [[-10, -52], [-18, -65], [-5, -57]], p.metal, '#08141b', 2);
      poly(c, [[10, -52], [18, -65], [5, -57]], p.metal, '#08141b', 2);
      rect(c, -7, -42, 3, 3, '#ffe08a');
      rect(c, 3, -42, 3, 3, '#ffe08a');
      poly(c, [[-5, -37], [-2, -31], [1, -37]], '#f1e1bd');
      poly(c, [[3, -37], [6, -31], [8, -38]], '#f1e1bd');
      if (role === 'brute') {
        rect(c, -13, -52, 26, 5, p.metal);
        rect(c, -10, -57, 5, 5, p.accent);
        rect(c, 6, -57, 5, 5, p.accent);
      }
    } else if (role === 'shooter') {
      poly(c, [[-14, -48], [-11, -62], [0, -67], [13, -59], [14, -43], [8, -50], [-8, -50]], p.cloak, '#08141b', 2);
      rect(c, -8, -44, 16, 7, p.metal);
      rect(c, -6, -43, 4, 2, p.accent);
      rect(c, 2, -43, 4, 2, p.accent);
    }
  }

  function drawHumanoid(c, a, s, seconds, index, party) {
    var role = a.role || (party ? 'leader' : 'grunt');
    var p = rolePalette(role);
    var r = a.r || 16;
    var sc = clamp(r / 16, 0.72, 1.45);
    if (role === 'brute') sc *= 1.16;
    var foot = a.y + r * 0.72;
    var face = facingFor(a, s, party);
    var m = actorMotion(a, seconds, index);
    c.save();
    c.translate(Math.round(a.x), Math.round(foot - m.bob));
    c.scale(face * sc, sc);

    poly(c, [[-13, -36], [13, -36], [18, -7], [8, -2], [-8, -2], [-18, -7]], '#08141b');
    poly(c, [[-10, -34], [10, -34], [14, -9], [0, -13], [-14, -9]], p.cloak);
    line(c, -10, -30, -13, -9, p.metal, 1);
    line(c, 10, -30, 13, -9, p.metal, 1);

    var step = m.step;
    rect(c, -10 + step, -15, 8, 15, '#08141b');
    rect(c, -8 + step, -14, 5, 12, p.cloth);
    rect(c, -11 + step, -4, 10, 5, '#08141b');
    rect(c, -9 + step, -4, 8, 3, p.hair);
    rect(c, 3 - step, -15, 8, 15, '#08141b');
    rect(c, 4 - step, -14, 5, 12, p.cloth);
    rect(c, 2 - step, -4, 10, 5, '#08141b');
    rect(c, 3 - step, -4, 8, 3, p.hair);

    poly(c, [[-13, -37], [13, -37], [16, -16], [8, -10], [-8, -10], [-16, -16]], '#08141b');
    poly(c, [[-10, -34], [10, -34], [12, -17], [7, -13], [-7, -13], [-12, -17]], p.cloth);
    rect(c, -11, -22, 22, 4, '#08141b');
    rect(c, -9, -21, 18, 2, p.accent);
    rect(c, -2, -22, 4, 4, p.metal);
    poly(c, [[-12, -33], [-5, -35], [-7, -16], [-13, -18]], p.metal);
    rect(c, 5, -32, 5, 12, p.metal);
    rect(c, 6, -31, 2, 8, '#ffffff');

    rect(c, -19, -34, 7, 20, '#08141b');
    rect(c, -17, -32, 4, 15, p.skin);
    rect(c, 13, -34, 7, 20, '#08141b');
    rect(c, 14, -32, 4, 15, p.skin);
    drawWeapon(c, role, p);
    drawHead(c, role, p);

    if (a.item) {
      var rare = a.item.rare;
      poly(c, [[-4, -17], [0, -21], [4, -17], [0, -13]], rare ? '#ffe27a' : p.accent, '#08141b', 1);
      if (rare) rect(c, -1, -19, 2, 2, '#ffffff');
    }
    c.restore();

    if (a.guarding) drawGuard(c, a, face);
    drawHealth(c, a, false);
    if ((a.flash || 0) > 0) drawHit(c, a);
  }

  function drawGuard(c, a, face) {
    var r = a.r || 16;
    c.save();
    c.translate(a.x, a.y - r * 0.15);
    c.scale(face, 1);
    c.globalAlpha = 0.22;
    ellipse(c, 7, 0, r * 1.65, r * 1.9, '#69e6ff');
    c.globalAlpha = 0.95;
    c.beginPath();
    c.arc(5, 0, r * 1.55, -1.12, 1.12);
    c.strokeStyle = '#b9fbff';
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.arc(5, 0, r * 1.25, -1.05, 1.05);
    c.strokeStyle = '#42b9d2';
    c.lineWidth = 2;
    c.stroke();
    poly(c, [[r * 1.25, -r * 0.8], [r * 1.65, -r * 0.55], [r * 1.55, r * 0.35], [r * 1.25, r * 0.75], [r * 1.05, r * 0.25], [r * 1.05, -r * 0.45]], 'rgba(104,225,241,.32)', '#d5ffff', 2);
    c.restore();
  }

  function drawHealth(c, a, dragon) {
    var max = Math.max(1, a.max || a.hp || 1);
    var ratio = clamp((a.hp || 0) / max, 0, 1);
    var width = dragon ? 116 : (a.role === 'brute' ? 44 : 34);
    var height = dragon ? 7 : 5;
    var x = a.x - width / 2;
    var y = dragon ? a.y - (a.r || 58) * 2.05 : a.y - (a.r || 16) * 3.25 - 18;
    y = Math.max(8, y);
    rect(c, x - 2, y - 2, width + 4, height + 4, 'rgba(3,10,15,.9)');
    rect(c, x, y, width, height, '#351f28');
    rect(c, x, y, width * ratio, height, ratio > 0.35 ? '#73d68a' : '#f06b52');
    rect(c, x, y, width * ratio, 1, 'rgba(255,255,255,.55)');
    if (dragon) {
      rect(c, x + width * 0.5 - 1, y - 3, 2, height + 6, '#d8b36a');
    }
  }

  function drawHit(c, a) {
    var alpha = clamp((a.flash || 0) * 5, 0, 1);
    var r = a.r || 16;
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(a.x, a.y - r * 0.5, r * 1.45, 0, TAU);
    c.stroke();
    for (var i = 0; i < 8; i++) {
      var ang = i * TAU / 8;
      line(c, a.x + Math.cos(ang) * r * 1.1, a.y - r * 0.5 + Math.sin(ang) * r * 1.1,
        a.x + Math.cos(ang) * r * 1.8, a.y - r * 0.5 + Math.sin(ang) * r * 1.8, '#fff4c7', 2);
    }
    c.restore();
  }

  function drawDragon(c, a, s, seconds, index) {
    var r = a.r || 58;
    var sc = clamp(r / 52, 0.78, 2.15);
    var foot = a.y + r * 0.42;
    var face = facingFor(a, s, false);
    var flap = Math.sin(seconds * 3.2 + index) * 6;
    var bob = Math.sin(seconds * 2.4) * 2;
    c.save();
    c.translate(Math.round(a.x), Math.round(foot - bob));
    c.scale(face * sc, sc);

    poly(c, [[-22, - thirty()], [- sixty(), -18], [-105, 2], [-126, -9], [-111, 13], [- seventy(), 17], [-30, 2]], '#08141b');
    poly(c, [[-25, -27], [- sixty() + 5, -15], [-103, 3], [-117, -5], [-103, 7], [- seventy() + 5, 10], [-31, -3]], '#71343e');
    poly(c, [[-112, -8], [-132, -22], [-126, 1], [-140, 12], [-111, 13]], '#b55a48', '#08141b', 2);

    poly(c, [[-17, - sixty()], [- seventy(), -113 - flap], [-108, - seventy()], [-88, -37], [-42, -29]], '#08141b');
    poly(c, [[-20, -62], [-72, -106 - flap], [-99, -67], [-80, -43], [-43, -35]], '#71384b');
    poly(c, [[7, -62], [ sixty(), -113 + flap], [105, -67], [86, -37], [ forty(), -29]], '#08141b');
    poly(c, [[10, -62], [62, -106 + flap], [96, -67], [78, -43], [42, -35]], '#71384b');
    line(c, -20, -62, -72, -106 - flap, '#c26a58', 4);
    line(c, -72, -106 - flap, -80, -43, '#c26a58', 3);
    line(c, -72, -106 - flap, -43, -35, '#c26a58', 3);
    line(c, 10, -62, 62, -106 + flap, '#c26a58', 4);
    line(c, 62, -106 + flap, 78, -43, '#c26a58', 3);
    line(c, 62, -106 + flap, 42, -35, '#c26a58', 3);

    rect(c, - thirty(), -24, 19, 27, '#08141b');
    rect(c, -27, -22, 12, 22, '#8d4744');
    rect(c, -35, -5, 28, 8, '#08141b');
    rect(c, -32, -4, 22, 4, '#b66a50');
    poly(c, [[-34, 1], [-43, 5], [-31, 5]], '#e0c39a');
    poly(c, [[-12, 1], [-20, 6], [-9, 5]], '#e0c39a');

    ellipse(c, 0, -48, 43, 36, '#08141b');
    ellipse(c, 0, -49, 37, 30, '#83413f');
    ellipse(c, 13, -43, 22, 25, '#b46a50');
    for (var scale = 0; scale < 7; scale++) {
      var sy = -70 + scale * 8;
      rect(c, -24 + (scale % 2) * 5, sy, 9, 4, '#c07a59');
      rect(c, 4 + (scale % 2) * 4, sy + 2, 8, 3, '#d18a62');
    }
    poly(c, [[-34, -62], [-47, -79], [-29, -75], [-20, -91], [-12, -72]], '#3b2434', '#08141b', 2);
    poly(c, [[-18, -76], [-25, -96], [-7, -84]], '#d17a54', '#08141b', 2);

    rect(c,  twenty(), -24, 20, 27, '#08141b');
    rect(c, 23, -22, 13, 22, '#9e5147');
    rect(c, 18, -5, 31, 8, '#08141b');
    rect(c, 22, -4, 24, 4, '#c47752');
    poly(c, [[45, 1], [55, 5], [43, 5]], '#e0c39a');
    poly(c, [[23, 1], [15, 6], [26, 5]], '#e0c39a');

    poly(c, [[18, - sixty()], [26, -94], [48, -105], [ sixty(), -87], [42, -62]], '#08141b');
    poly(c, [[23, -65], [30, -91], [47, -99], [55, -85], [40, -65]], '#9e5147');
    poly(c, [[ thirty(), -96], [ forty(), -119], [48, -98], [67, -111], [57, -91]], '#3b2434', '#08141b', 3);
    poly(c, [[34, -98], [39, -113], [44, -98]], '#e0a06a');
    poly(c, [[51, -96], [63, -105], [56, -89]], '#e0a06a');
    poly(c, [[42, -91], [ seventy(), -91], [86, -79], [ sixty(), -69], [39, -73]], '#08141b');
    poly(c, [[45, -87], [72, -86], [80, -79], [58, -74], [42, -77]], '#a95848');
    rect(c,  sixty(), -84, 17, 5, '#c87555');
    rect(c, 51, -88, 8, 5, '#ffd36a');
    rect(c, 54, -87, 3, 3, '#fff2b0');
    poly(c, [[72, -76], [78, -70], [66, -72]], '#f1e1bd');
    poly(c, [[59, -73], [62, -67], [54, -72]], '#f1e1bd');
    c.save();
    c.globalAlpha = 0.35 + Math.sin(seconds * 8) * 0.1;
    ellipse(c, 84, -77, 13, 8, '#ff8b45');
    c.restore();
    ellipse(c, 84, -77, 5, 4, '#ffd36a');

    for (var spike = 0; spike < 5; spike++) {
      var sx = -28 + spike * 13;
      poly(c, [[sx, -77 - (spike % 2) * 4], [sx + 5, -94 - (spike % 2) * 5], [sx + 10, -75]], '#d17a54', '#08141b', 1);
    }
    c.restore();

    if (a.guarding) drawGuard(c, a, face);
    drawHealth(c, a, true);
    if ((a.flash || 0) > 0) drawHit(c, a);
  }

  function thirty() { return 30; }
  function sixty() { return 60; }
  function seventy() { return 70; }
  function twenty() { return 20; }

  function drawShots(c, s) {
    var shots = s.shots || [];
    for (var i = 0; i < shots.length; i++) {
      var q = shots[i];
      if (!q || typeof q.x !== 'number' || typeof q.y !== 'number') continue;
      var vx = q.vx || 0;
      var vy = q.vy || 0;
      var hostile = !!q.hostile;
      var color = q.color || (hostile ? '#ff6652' : '#79e8ff');
      var speed = Math.sqrt(vx * vx + vy * vy);
      var angle = Math.atan2(vy, vx);
      var tail = speed > 0.001 ? clamp(speed * 0.035, 6, 14) : 0;
      var tx = q.x - Math.cos(angle) * tail;
      var ty = q.y - Math.sin(angle) * tail;
      c.save();
      c.globalAlpha = 0.85;
      line(c, tx, ty, q.x, q.y, '#08141b', hostile ? 7 : 6);
      c.globalAlpha = 0.9;
      line(c, tx, ty, q.x, q.y, color, hostile ? 3 : 2);
      c.globalAlpha = 1;
      c.translate(q.x, q.y);
      c.rotate(angle);
      if (hostile) {
        poly(c, [[-8, -5], [4, -5], [8, 0], [4, 5], [-8, 5], [-5, 0]], '#08141b');
        poly(c, [[-6, -3], [3, -3], [6, 0], [3, 3], [-6, 3], [-3, 0]], color);
        ellipse(c, 1, 0, 3.2, 3.2, '#fff1c7');
        rect(c, 0, -1, 3, 2, '#ffffff');
      } else {
        poly(c, [[-7, -5], [7, 0], [-7, 5], [-3, 0]], '#08141b');
        poly(c, [[-5, -3], [5, 0], [-5, 3], [-2, 0]], color);
        rect(c, -1, -1, 4, 2, '#ffffff');
      }
      c.restore();
    }
  }

  function drawFx(c, s) {
    var fx = s.fx || [];
    for (var i = 0; i < fx.length; i++) {
      var f = fx[i];
      if (!f || typeof f.x !== 'number' || typeof f.y !== 'number') continue;
      var max = Math.max(0.001, f.max || 1);
      var life = clamp((f.t || 0) / max, 0, 1);
      var alpha = clamp(life * 3, 0, 1);
      var rise = (1 - life) * 30;
      c.save();
      c.globalAlpha = alpha;
      if (f.text !== undefined && f.text !== null && String(f.text).length) {
        c.font = 'bold 16px "Courier New", monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = 4;
        c.strokeStyle = '#071218';
        c.strokeText(String(f.text), f.x, f.y - rise);
        c.fillStyle = f.color || '#fff2b0';
        c.fillText(String(f.text), f.x, f.y - rise);
      } else {
        var r = 5 + (1 - life) * 15;
        c.strokeStyle = f.color || '#fff2b0';
        c.lineWidth = 3;
        for (var k = 0; k < 8; k++) {
          var a = k * TAU / 8;
          line(c, f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.35,
            f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, f.color || '#fff2b0', 2);
        }
      }
      c.restore();
    }
  }

  function drawForeground(c, stage) {
    var p = palette(stage);
    c.save();
    var vignette = c.createRadialGradient(560, 330, 250, 560, 330, 690);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(0.72, 'rgba(0,0,0,.08)');
    vignette.addColorStop(1, 'rgba(0,0,0,.58)');
    c.fillStyle = vignette;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.65;
    for (var i = 0; i < 18; i++) {
      var x = hash(i * 73 + stage) * W;
      var y = 600 + hash(i * 19) * 30;
      poly(c, [[x, y], [x + 5, y - 18 - hash(i) * 18], [x + 9, y]], p.dark);
    }
    c.restore();
  }

  function paint(ctx, s, seconds) {
    if (!ctx) return;
    s = s || {};
    seconds = typeof seconds === 'number' ? seconds : 0;
    var stage = clamp(Math.floor(s.stage || 1), 1, 3);
    var p = palette(stage);
    var cw = ctx.canvas && ctx.canvas.width ? ctx.canvas.width : W;
    var ch = ctx.canvas && ctx.canvas.height ? ctx.canvas.height : H;
    ctx.save();
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.scale(cw / W, ch / H);
    ctx.imageSmoothingEnabled = false;
  
    var background = getBackground(stage);
    if (background) ctx.drawImage(background, 0, 0);
    else drawBackground(ctx, stage);
    drawAmbient(ctx, stage, seconds, p);
    drawZones(ctx, s, seconds, stage);
  
    var actors = (s.party || []).concat(s.enemies || []);
    actors.sort(function (a, b) { return (a.y || 0) - (b.y || 0); });
    var party = s.party || [];
    var order = [];
    for (var oi = 0; oi < actors.length; oi++) order.push(oi);
    order.sort(function (a, b) {
      var aa = actors[a];
      var bb = actors[b];
      var aParty = party.indexOf(aa) !== -1;
      var bParty = party.indexOf(bb) !== -1;
      if (aParty !== bParty) return aParty ? 1 : -1;
      var aLeader = aParty && aa.role === 'leader';
      var bLeader = bParty && bb.role === 'leader';
      if (aLeader !== bLeader) return aLeader ? 1 : -1;
      return a - b;
    });
    for (var oi = 0; oi < order.length; oi++) {
      var i = order[oi];
      var a = actors[i];
      if (!a || typeof a.x !== 'number' || typeof a.y !== 'number') continue;
      var isParty = party.indexOf(a) !== -1;
      var r = a.r || 16;
      ellipse(ctx, a.x, a.y + r * 0.78, r * 1.12, r * 0.34, 'rgba(2,8,12,.42)');
      var role = a.role || (isParty ? 'leader' : 'grunt');
      if (isParty) {
        ctx.save();
        ctx.globalAlpha = 0.58;
        ellipse(ctx, a.x, a.y + r * 0.86, r * 0.55, r * 0.14, null, rolePalette(role).accent, 1.5);
        ctx.restore();
      }
      if (role === 'boss' || a.kind === 'dragon' || a.type === 'dragon') drawDragon(ctx, a, s, seconds, i);
      else drawHumanoid(ctx, a, s, seconds, i, isParty);
    }
  
    drawShots(ctx, s);
    drawFx(ctx, s);
    drawForeground(ctx, stage);
    ctx.restore();
  }

  if (typeof window !== 'undefined') window.paint = paint;
}());
