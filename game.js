(function (root) {
  'use strict';

  var W = 1120, H = 630, TAU = Math.PI * 2;
  var BASE = {
    leader:  { hp: 150, r: 16, speed: 195, damage: 26, rate: 0.52, range: 82 },
    knight:  { hp: 180, r: 17, speed: 150, damage: 24, rate: 0.78, range: 70 },
    healer:  { hp: 105, r: 14, speed: 165, damage: 0,  rate: 1.35, range: 320 },
    wizard:  { hp: 95,  r: 14, speed: 160, damage: 36, rate: 1.40, range: 380 },
    archer:  { hp: 100, r: 14, speed: 175, damage: 20, rate: 0.78, range: 350 },
    grunt:   { hp: 46,  r: 13, speed: 88,  damage: 12, rate: 1.05, range: 30 },
    brute:   { hp: 135, r: 21, speed: 55,  damage: 22, rate: 1.50, range: 42 },
    shooter: { hp: 60,  r: 14, speed: 70,  damage: 11, rate: 1.90, range: 430 },
    boss:    { hp: 2200,r: 38, speed: 52,  damage: 20, rate: 1.45, range: 76 }
  };
  var COLOR = {
    leader: '#ffd166', knight: '#74a7ff', healer: '#70e1a1', wizard: '#c77dff',
    archer: '#56d6c9', grunt: '#a7adb8', brute: '#e78a4e', shooter: '#ff7070',
    boss: '#d83a4e'
  };
  var ITEM_DEFS = {
    blade:  { name: 'Ember Blade', role: 'leader', desc: 'Sword damage +10', rare: false, effect: { damage: 10 } },
    plate:  { name: 'Knight Plate', role: 'knight', desc: 'Max HP +45', rare: false, effect: { max: 45 } },
    string: { name: 'Swift String', role: 'archer', desc: 'Attack speed +25%', rare: false, effect: { haste: 0.25 } },
    charm:  { name: 'Healer Charm', role: 'healer', desc: 'Healing +12', rare: false, effect: { heal: 12 } },
    staff:  { name: 'INT Staff of Embers', role: 'wizard', desc: 'INT +14; blast +14', rare: true, effect: { damage: 14, blast: 14 } },
    focus:  { name: 'Ash Focus', role: 'wizard', desc: 'Blast radius +30', rare: false, effect: { blast: 30 } },
    boots:  { name: 'Scout Boots', role: 'archer', desc: 'Move speed +25', rare: false, effect: { speed: 25 } }
  };
  var EFFECT_BY_NAME = {};
  Object.keys(ITEM_DEFS).forEach(function (key) {
    EFFECT_BY_NAME[ITEM_DEFS[key].name] = ITEM_DEFS[key].effect;
  });

  var SHOP_PRICES = {
    blade: 25, plate: 20, string: 20, charm: 20, boots: 15, focus: 15
  };
  var SHOP_ORDER = ['blade', 'plate', 'string', 'charm', 'boots', 'focus'];

  var JOB_DEFS = {
    1: [
      { id: 'clear',   title: 'Clear',   desc: 'Kill 16 foes',          reward: '30 gold + Ember Blade' },
      { id: 'collect', title: 'Collect', desc: 'Pick 7 amber relics',    reward: '65 gold' }
    ],
    2: [
      { id: 'survive', title: 'Survive', desc: 'Survive 40 seconds',     reward: '35 gold + Healer Charm' },
      { id: 'collect', title: 'Collect', desc: 'Pick 10 amber relics',   reward: '65 gold' }
    ],
    3: [
      { id: 'boss',    title: 'Boss',    desc: 'Defeat the Ash Wyrm',    reward: 'Guild victory' }
    ]
  };

  var RELIC_TARGET = { 1: 7, 2: 10 };
  var RELIC_COLOR = '#ffb347';
  var RELIC_PICKUP_R = 28;
  var RELIC_MIN_SPACING = 140;
  var RELIC_EDGE_MARGIN = 70;
  var CLEAR_TARGET = 16;
  var SURVIVE_TARGET = 40;
  var DAMAGE_TAKEN_MULT = 0.7;
  var LEADER_HIT_IFRAMES = 0.55;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function distance(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function random(s) {
    s.rng = (s.rng * 1664525 + 1013904223) >>> 0;
    return s.rng / 4294967296;
  }
  function living(a) { return !!a && !a.down && a.hp > 0; }
  function roleActor(s, role) {
    for (var i = 0; i < s.party.length; i++) if (s.party[i].role === role) return s.party[i];
    return null;
  }
  function effectOf(a, key) {
    var e = a.item && EFFECT_BY_NAME[a.item.name];
    return e && e[key] ? e[key] : 0;
  }
  function speedOf(a) { return a.speed + effectOf(a, 'speed'); }
  function makeItem(key) {
    var d = ITEM_DEFS[key];
    return { name: d.name, role: d.role, desc: d.desc, rare: d.rare };
  }
  function applyItem(a, it, sign) {
    var e = it && EFFECT_BY_NAME[it.name];
    if (!e || !e.max) return;
    a.max += sign * e.max;
    if (sign > 0) a.hp += e.max;
    else a.hp = Math.min(a.hp, a.max);
  }
  function makeActor(role, x, y) {
    var b = BASE[role];
    return {
      x: x, y: y, r: b.r, hp: b.hp, max: b.hp, role: role, item: null,
      flash: 0, guarding: false, cool: 0, think: 0, mark: 0, down: false,
      invuln: 0, dash: 0, vx: 0, vy: 0, faceX: 1, faceY: 0,
      power: b.damage, speed: b.speed, zone: 1.8, ring: 2.8,
      charge: 0, dead: false
    };
  }
  function addFx(s, x, y, text, color, t) {
    t = t || 0.65;
    s.fx.push({ x: x, y: y, text: text, color: color || '#ffffff', t: t, max: t });
    if (s.fx.length > 80) s.fx.shift();
  }
  function addShot(s, x, y, vx, vy, hostile, color, damage, source, options) {
    options = options || {};
    s.shots.push({
      x: x, y: y, vx: vx, vy: vy, hostile: !!hostile, color: color,
      life: options.life || 4.5, radius: options.radius || 5,
      damage: damage || 0, source: source || null, mark: !!options.mark,
      blast: options.blast || 0, dead: false
    });
  }
  function addZone(s, x, y, r, t, damage) {
    s.zones.push({ x: x, y: y, r: r, t: t, max: t, damage: damage, dead: false });
  }

function newRun() {
  var leader = makeActor('leader', W / 2, H / 2 + 80);
  var s = {
    phase: 'camp', stage: 1, time: 0, total: 0, kills: 0, level: 1, xp: 0, next: 6,
    gold: 15, jobs: jobsFor(1), job: '', relics: [], shop: shopFor(), contractsDone: 0,
    objective: 'Choose knight or archer', offers: ['knight', 'archer'], picked: false,
    bag: [], party: [leader], enemies: [], shots: [], zones: [], fx: [],
    dash: 0, skill: 0, stageKills: 0, toSpawn: 0, spawn: 0,
    rng: 0x51f15e, combo: 0, comboTime: 0, bossSpawned: false
  };
  updateObjective(s);
  return s;
}

  function offersFor(s, stage) {
    var list;
    if (stage === 1) list = ['knight', 'archer'];
    else if (stage === 2) list = ['healer', roleActor(s, 'knight') ? 'archer' : 'knight'];
    else list = ['wizard', 'knight', 'archer', 'healer'];
    return list.filter(function (role, i) {
      return list.indexOf(role) === i && !roleActor(s, role);
    });
  }

  function jobsFor(stage) {
    return (JOB_DEFS[stage] || []).map(function (j) {
      return { id: j.id, title: j.title, desc: j.desc, reward: j.reward };
    });
  }

  function shopFor() {
    return SHOP_ORDER.map(function (key) {
      var item = makeItem(key);
      item.price = SHOP_PRICES[key];
      item.key = key;
      return item;
    });
  }

  function giveLoot(s, key) {
    var it = makeItem(key);
    if (key === 'staff' && s.bag.some(function (b) { return b.name === it.name; })) return;
    s.bag.push(it);
  }

  function enterCamp(s, stage) {
    s.phase = 'camp';
    s.stage = stage;
    s.time = 0;
    s.stageKills = 0;
    s.toSpawn = 0;
    s.spawn = 0;
    s.picked = false;
    s.dash = 0;
    s.skill = 0;
    s.combo = 0;
    s.comboTime = 0;
    s.bossSpawned = false;
    s.enemies.length = 0;
    s.shots.length = 0;
    s.zones.length = 0;
    s.fx.length = 0;
    s.relics.length = 0;
    s.jobs = jobsFor(stage);
    s.job = stage === 3 ? 'boss' : '';
    s.shop = shopFor();
    s.offers = offersFor(s, stage);
    if (s.offers.length === 0) s.picked = true;
    s.party.forEach(function (a) {
      a.hp = a.max;
      a.down = false;
      a.flash = 0;
      a.guarding = false;
      a.invuln = 0;
      a.dash = 0;
      a.cool = 0;
      a.mark = 0;
      a.dead = false;
    });
    updateObjective(s);
  }

  function spawnEnemy(s, role, x, y) {
    if (x === undefined) {
      var edge = Math.floor(random(s) * 4), m = 42;
      if (edge === 0) { x = m; y = m + random(s) * (H - 2 * m); }
      else if (edge === 1) { x = W - m; y = m + random(s) * (H - 2 * m); }
      else if (edge === 2) { x = m + random(s) * (W - 2 * m); y = m; }
      else { x = m + random(s) * (W - 2 * m); y = H - m; }
    }
    var e = makeActor(role, x, y);
    var scale = 1 + (s.stage - 1) * 0.12 + (s.level - 1) * 0.035;
    e.max = Math.round(e.max * scale);
    e.hp = e.max;
    e.power = Math.round(e.power * (1 + (s.stage - 1) * 0.10));
    e.speed *= 1 + (s.stage - 1) * 0.035;
    e.cool = random(s) * 0.7;
    s.enemies.push(e);
    return e;
  }
  function swarmRole(s) {
    var r = random(s);
    if (s.stage === 1) return r < 0.60 ? 'grunt' : (r < 0.84 ? 'shooter' : 'brute');
    return r < 0.48 ? 'grunt' : (r < 0.76 ? 'shooter' : 'brute');
  }

  function spawnRelics(s, count) {
    s.relics.length = 0;
    var attempts = 0;
    while (s.relics.length < count && attempts < count * 60) {
      attempts++;
      var x = RELIC_EDGE_MARGIN + random(s) * (W - 2 * RELIC_EDGE_MARGIN);
      var y = RELIC_EDGE_MARGIN + random(s) * (H - 2 * RELIC_EDGE_MARGIN);
      var ok = true;
      for (var i = 0; i < s.relics.length; i++) {
        var r = s.relics[i];
        var dx = r.x - x, dy = r.y - y;
        if (Math.sqrt(dx * dx + dy * dy) < RELIC_MIN_SPACING) { ok = false; break; }
      }
      if (ok) s.relics.push({ x: x, y: y });
    }
  }

  function startFight(s) {
    s.phase = 'fight';
    s.time = 0;
    s.stageKills = 0;
    s.enemies.length = 0;
    s.shots.length = 0;
    s.zones.length = 0;
    s.fx.length = 0;
    s.relics.length = 0;
    s.spawn = 0.8;
    s.toSpawn = 0;
    s.bossSpawned = false;
    var i;
    if (s.job === 'clear') {
      s.toSpawn = 24;
      for (i = 0; i < 4; i++) { spawnEnemy(s, i === 3 ? 'shooter' : 'grunt'); s.toSpawn--; }
      s.spawn = 0.9;
    } else if (s.job === 'collect') {
      var target = RELIC_TARGET[s.stage] || 7;
      spawnRelics(s, target);
      var initial = s.stage === 2 ? 5 : 3;
      for (i = 0; i < initial; i++) spawnEnemy(s, swarmRole(s));
      s.spawn = s.stage === 2 ? 0.55 : 0.8;
    } else if (s.job === 'survive') {
      for (i = 0; i < 4; i++) spawnEnemy(s, swarmRole(s));
      s.spawn = 0.7;
    } else {
      var boss = spawnEnemy(s, 'boss', W / 2, 92);
      s.bossSpawned = true;
      boss.zone = 1.8;
      boss.ring = 2.8;
      spawnEnemy(s, 'grunt');
      spawnEnemy(s, 'shooter');
      s.toSpawn = 6;
      s.spawn = 3.2;
    }
    updateObjective(s);
  }

  function act(s, action, arg) {
    if (!s) return s;
    if (action === 'job') {
      if (s.phase !== 'camp') return s;
      for (var i = 0; i < s.jobs.length; i++) {
        if (s.jobs[i].id === arg) { s.job = arg; updateObjective(s); return s; }
      }
      return s;
    } else if (action === 'buy') {
      if (s.phase !== 'camp') return s;
      if (typeof arg !== 'number' || arg % 1 !== 0 || arg < 0 || arg >= s.shop.length) return s;
      var entry = s.shop[arg];
      if (s.gold < entry.price) return s;
      s.gold -= entry.price;
      var item = makeItem(entry.key);
      s.bag.push(item);
      s.shop.splice(arg, 1);
      addFx(s, s.party[0].x, s.party[0].y - 30, '-' + entry.price + 'g', '#ffd166', 0.7);
      return s;
    } else if (action === 'recruit') {
      if (s.phase !== 'camp' || s.picked || s.offers.indexOf(arg) < 0 || roleActor(s, arg)) return s;
      var p = s.party[0];
      var a = makeActor(arg, p.x + (s.party.length % 2 ? 48 : -48), p.y + 42);
      s.party.push(a);
      s.picked = true;
      updateObjective(s);
    } else if (action === 'equip') {
      if (typeof arg !== 'number' || arg % 1 !== 0 || arg < 0 || arg >= s.bag.length) return s;
      var it = s.bag[arg], target = roleActor(s, it.role);
      if (!target) return s;
      var old = target.item;
      applyItem(target, old, -1);
      target.item = it;
      applyItem(target, it, 1);
      if (old) s.bag[arg] = old;
      else s.bag.splice(arg, 1);
    } else if (action === 'unequip') {
      var owner = roleActor(s, arg);
      if (owner && owner.item) {
        var oldItem = owner.item;
        applyItem(owner, oldItem, -1);
        owner.item = null;
        s.bag.push(oldItem);
      }
    } else if (action === 'go') {
      if (s.phase === 'camp' && s.picked && s.job) startFight(s);
    }
    return s;
  }

  function held(keys, code) {
    return !!keys && (typeof keys.has === 'function' ? keys.has(code) : !!keys[code]);
  }
  function axis(keys) {
    var x = 0, y = 0;
    if (held(keys, 'KeyA') || held(keys, 'ArrowLeft')) x--;
    if (held(keys, 'KeyD') || held(keys, 'ArrowRight')) x++;
    if (held(keys, 'KeyW') || held(keys, 'ArrowUp')) y--;
    if (held(keys, 'KeyS') || held(keys, 'ArrowDown')) y++;
    var d = Math.sqrt(x * x + y * y);
    return d ? { x: x / d, y: y / d } : { x: 0, y: 0 };
  }
  function moveToward(a, x, y, dt, speed) {
    var dx = x - a.x, dy = y - a.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 3) {
      var step = Math.min(d, speed * dt);
      a.x += dx / d * step;
      a.y += dy / d * step;
      a.faceX = dx / d;
      a.faceY = dy / d;
    }
    a.x = clamp(a.x, a.r, W - a.r);
    a.y = clamp(a.y, a.r, H - a.r);
  }
  function moveAway(a, x, y, dt, speed) {
    var dx = a.x - x, dy = a.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    a.x = clamp(a.x + dx / d * speed * dt, a.r, W - a.r);
    a.y = clamp(a.y + dy / d * speed * dt, a.r, H - a.r);
  }
  function nearestEnemy(s, x, y, maxDistance) {
    var best = null, bd = maxDistance === undefined ? Infinity : maxDistance;
    for (var i = 0; i < s.enemies.length; i++) {
      var e = s.enemies[i];
      if (!living(e)) continue;
      var d = Math.sqrt((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y));
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function nearestParty(s, x, y) {
    var best = null, bd = Infinity;
    for (var i = 0; i < s.party.length; i++) {
      var a = s.party[i];
      if (!living(a)) continue;
      var d = Math.sqrt((a.x - x) * (a.x - x) + (a.y - y) * (a.y - y));
      if (a.role === 'leader') d *= 0.88;
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  function fireAt(s, a, target, hostile, color, damage, speed, options) {
    var dx = target.x - a.x, dy = target.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    addShot(s, a.x, a.y, dx / d * speed, dy / d * speed, hostile, color, damage, a, options);
  }

  function gainXp(s, amount, e) {
    s.xp += amount;
    while (s.xp >= s.next) {
      s.xp -= s.next;
      s.level++;
      s.next = Math.round(s.next * 1.35 + 2);
      s.party.forEach(function (a) {
        a.max += 6;
        a.hp = Math.min(a.max, a.hp + 14);
      });
      addFx(s, s.party[0].x, s.party[0].y - 28, 'LEVEL ' + s.level, '#ffd166', 1.1);
    }
    if (e && e.role === 'boss') addFx(s, e.x, e.y, 'WYRM FELLED', '#ffd166', 1.4);
  }
  function killEnemy(s, e) {
    if (e.dead) return;
    e.dead = true;
    e.hp = 0;
    s.kills++;
    s.stageKills++;
    gainXp(s, e.role === 'brute' ? 2 : (e.role === 'boss' ? 12 : 1), e);
  }
  function damageEnemy(s, e, amount, source) {
    if (!living(e) || e.dead) return;
    if (e.mark > 0 && source !== 'archer') {
      amount *= 1.35;
      s.combo++;
      s.comboTime = 2.4;
      if (s.combo % 4 === 0) addFx(s, e.x, e.y - e.r, 'COMBO x' + s.combo, '#56d6c9', 0.7);
    }
    e.hp -= amount;
    e.flash = 0.13;
    if (e.hp <= 0) killEnemy(s, e);
  }
  function hurt(s, target, amount, source) {
    if (s.phase !== 'fight' || !living(target) || target.invuln > 0) return false;
    amount *= DAMAGE_TAKEN_MULT;
    var original = target;
    if (target.role === 'leader' || target.role === 'healer') {
      var knight = roleActor(s, 'knight');
      if (living(knight) && knight !== target &&
          (distance(knight, target) <= 55 || (source && distance(knight, source) <= 55))) {
        target = knight;
        knight.guarding = true;
        addFx(s, knight.x, knight.y - 25, 'GUARD', '#74a7ff', 0.45);
      }
    }
    target.hp -= amount;
    target.flash = 0.18;
    if (target.role === 'leader') {
      target.invuln = Math.max(target.invuln, LEADER_HIT_IFRAMES);
    }
    if (target.hp <= 0) {
      target.hp = 0;
      if (target.role === 'leader') {
        s.phase = 'lose';
        s.objective = 'The guild has fallen';
        s.shots.length = 0;
        s.zones.length = 0;
      } else {
        target.down = true;
        target.guarding = false;
        addFx(s, target.x, target.y - 25, 'DOWN', '#ff7070', 0.9);
      }
    }
    return target !== original || true;
  }

  function leaderUpdate(s, dt, keys) {
    var p = s.party[0], a = axis(keys);
    if (a.x || a.y) { p.faceX = a.x; p.faceY = a.y; }
    if (held(keys, 'Space') && s.dash <= 0) {
      var dx = a.x || p.faceX, dy = a.y || p.faceY;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      p.vx = dx / d; p.vy = dy / d;
      p.dash = 0.20;
      p.invuln = 0.34;
      s.dash = 2;
      addFx(s, p.x, p.y - 25, 'DASH', '#ffd166', 0.4);
    }
    if (p.dash > 0) {
      p.dash -= dt;
      p.x = clamp(p.x + p.vx * 540 * dt, p.r, W - p.r);
      p.y = clamp(p.y + p.vy * 540 * dt, p.r, H - p.r);
    } else {
      p.x = clamp(p.x + a.x * speedOf(p) * dt, p.r, W - p.r);
      p.y = clamp(p.y + a.y * speedOf(p) * dt, p.r, H - p.r);
    }
    if (held(keys, 'KeyE') && s.skill <= 0) {
      s.skill = 6;
      var radius = 155;
      s.enemies.slice().forEach(function (e) {
        if (living(e) && distance(p, e) <= radius + e.r) {
          damageEnemy(s, e, 44 + s.level * 5, 'nova');
        }
      });
      s.shots.forEach(function (shot) {
        if (shot.hostile && distance(p, shot) <= radius) shot.dead = true;
      });
      addFx(s, p.x, p.y - 30, 'NOVA', '#ffd166', 0.55);
    }
    if (p.cool <= 0) {
      var hitAny = false;
      var swordDmg = BASE.leader.damage + (s.level - 1) * 1.5 + effectOf(p, 'damage');
      var swordRange = BASE.leader.range + p.r;
      s.enemies.slice().forEach(function (e) {
        if (living(e) && distance(p, e) <= swordRange + e.r) {
          damageEnemy(s, e, swordDmg, 'leader');
          hitAny = true;
        }
      });
      if (hitAny) {
        p.cool = BASE.leader.rate;
        addFx(s, p.x + p.faceX * 30, p.y + p.faceY * 30 - 10, 'SLASH', '#ffd166', 0.28);
      }
    }
  }

  function follow(s, a, dt) {
    var p = s.party[0];
    var ox = a.role === 'healer' ? -52 : (a.role === 'wizard' ? -70 : (a.role === 'archer' ? 55 : 0));
    var oy = a.role === 'healer' ? 48 : (a.role === 'wizard' ? -52 : (a.role === 'archer' ? -42 : 38));
    var enemy = nearestEnemy(s, a.x, a.y, 150);
    if ((a.role === 'archer' || a.role === 'wizard') && enemy) moveAway(a, enemy.x, enemy.y, dt, speedOf(a));
    else moveToward(a, p.x + ox, p.y + oy, dt, speedOf(a));
  }
  function knightUpdate(s, a, dt) {
    var leader = s.party[0], healer = roleActor(s, 'healer'), ward = healer || leader;
    var nearest = nearestEnemy(s, ward.x, ward.y);
    var previous = a.guarding ? 'guard' : 'follow';
    var g = null;
    if (typeof root.guard === 'function') {
      try {
        g = root.guard({ leader: leader, knight: a, healer: healer || leader, boss: nearest, previous: previous });
      } catch (ignore) { g = null; }
    }
    if (!g || typeof g.x !== 'number' || typeof g.y !== 'number') {
      if (nearest && distance(ward, nearest) < 280) {
        g = { mode: 'guard', x: (ward.x + nearest.x) / 2, y: (ward.y + nearest.y) / 2 };
      } else g = { mode: 'follow', x: leader.x - 38, y: leader.y + 35 };
    }
    a.guarding = g.mode === 'guard';
    moveToward(a, g.x, g.y, dt, speedOf(a));
    var target = nearestEnemy(s, a.x, a.y, BASE.knight.range + a.r);
    if (target && a.cool <= 0) {
      damageEnemy(s, target, BASE.knight.damage + (s.level - 1) * 1.5 + effectOf(a, 'damage'), 'knight');
      a.cool = BASE.knight.rate;
    }
  }
  function healerUpdate(s, a) {
    if (a.cool > 0) return;
    var target = null, worst = 1;
    s.party.forEach(function (p) {
      if (!living(p) || p.hp >= p.max) return;
      var ratio = p.hp / p.max;
      if (ratio < worst && distance(a, p) < BASE.healer.range) { worst = ratio; target = p; }
    });
    if (target) {
      var amount = 16 + s.level * 2 + effectOf(a, 'heal');
      target.hp = Math.min(target.max, target.hp + amount);
      a.cool = BASE.healer.rate;
      addFx(s, target.x, target.y - 25, '+' + Math.round(amount), '#70e1a1', 0.7);
    }
  }
  function archerUpdate(s, a) {
    var target = nearestEnemy(s, a.x, a.y, BASE.archer.range);
    if (target && a.cool <= 0) {
      fireAt(s, a, target, false, COLOR.archer,
        BASE.archer.damage + (s.level - 1) * 1.5 + effectOf(a, 'damage'), 390,
        { mark: true, radius: 5, life: 3 });
      a.cool = BASE.archer.rate / (1 + effectOf(a, 'haste'));
    }
  }
  function wizardUpdate(s, a) {
    var target = nearestEnemy(s, a.x, a.y, BASE.wizard.range);
    if (target && a.cool <= 0) {
      fireAt(s, a, target, false, COLOR.wizard,
        BASE.wizard.damage + (s.level - 1) * 2 + effectOf(a, 'damage'), 280,
        { blast: 58 + effectOf(a, 'blast'), radius: 7, life: 4 });
      a.cool = BASE.wizard.rate;
    }
  }
  function partyUpdate(s, dt) {
    for (var i = 1; i < s.party.length; i++) {
      var a = s.party[i];
      if (!living(a)) continue;
      if (a.role === 'knight') knightUpdate(s, a, dt);
      else {
        follow(s, a, dt);
        if (a.role === 'healer') healerUpdate(s, a);
        else if (a.role === 'archer') archerUpdate(s, a);
        else if (a.role === 'wizard') wizardUpdate(s, a);
      }
    }
  }

  function spawnUpdate(s, dt) {
    s.spawn -= dt;
    if (s.spawn > 0) return;
    if (s.job === 'clear') {
      if (s.toSpawn > 0 && s.enemies.length < 9) {
        spawnEnemy(s, swarmRole(s));
        s.toSpawn--;
        s.spawn = 0.85 + random(s) * 0.3;
      } else s.spawn = 0.25;
    } else if (s.job === 'collect') {
      var cap = s.stage === 2 ? 13 : 9;
      var interval = s.stage === 2 ? 0.6 : 0.85;
      if (s.relics.length > 0 && s.enemies.length < cap) {
        spawnEnemy(s, swarmRole(s));
        if (s.stage === 2 && s.time > 15 && random(s) < 0.3) spawnEnemy(s, swarmRole(s));
        s.spawn = interval + random(s) * 0.3;
      } else s.spawn = 0.3;
    } else if (s.job === 'survive') {
      if (s.enemies.length < 12) {
        spawnEnemy(s, swarmRole(s));
        if (s.time > 20 && random(s) < 0.3) spawnEnemy(s, swarmRole(s));
        s.spawn = 0.75 + random(s) * 0.3;
      } else s.spawn = 0.25;
    } else if (s.toSpawn > 0 && s.enemies.length < 8) {
      spawnEnemy(s, swarmRole(s));
      s.toSpawn--;
      s.spawn = 3.2 + random(s) * 0.8;
    } else s.spawn = 0.5;
  }

  function relicUpdate(s, dt) {
    if (s.job !== 'collect' || s.relics.length === 0) return;
    var p = s.party[0];
    if (!living(p)) return;
    for (var i = s.relics.length - 1; i >= 0; i--) {
      var r = s.relics[i];
      if (distance(p, r) <= RELIC_PICKUP_R + p.r) {
        s.relics.splice(i, 1);
        var remaining = s.relics.length;
        var target = RELIC_TARGET[s.stage] || 7;
        var picked = target - remaining;
        addFx(s, r.x, r.y - 20, 'RELIC ' + picked + '/' + target, RELIC_COLOR, 0.9);
        addFx(s, r.x, r.y, '+', RELIC_COLOR, 0.5);
      }
    }
  }

  function enemyUpdate(s, dt) {
    for (var i = 0; i < s.enemies.length; i++) {
      var e = s.enemies[i];
      if (!living(e) || e.dead) continue;
      var target = nearestParty(s, e.x, e.y);
      if (!living(target)) continue;
      var d = distance(e, target);
      if (e.role === 'shooter') {
        if (d > 280) moveToward(e, target.x, target.y, dt, e.speed);
        else if (d < 180) moveAway(e, target.x, target.y, dt, e.speed);
        if (e.cool <= 0 && d < BASE.shooter.range) {
          fireAt(s, e, target, true, '#ff7070', e.power, 185 + s.stage * 8,
            { radius: 6, life: 5 });
          e.cool = 1.65 + random(s) * 0.55;
        }
      } else if (e.role === 'boss') {
        if (d > 100) moveToward(e, target.x, target.y, dt, e.speed);
        if (d < e.r + target.r + 18 && e.cool <= 0) {
          hurt(s, target, e.power, e);
          e.cool = BASE.boss.rate;
        }
        e.zone -= dt;
        if (e.zone <= 0) {
          addZone(s, target.x, target.y, 78, 1.25, e.power * 1.2);
          e.zone = 3.4;
        }
        e.ring -= dt;
        if (e.ring <= 0) {
          var n = 10, offset = random(s) * TAU;
          for (var j = 0; j < n; j++) {
            var angle = offset + j * TAU / n;
            addShot(s, e.x, e.y, Math.cos(angle) * 135, Math.sin(angle) * 135,
              true, '#ff4d5e', e.power * 0.55, e, { radius: 6, life: 6 });
          }
          e.ring = 4.6;
        }
      } else {
        if (e.role === 'brute') {
          e.think -= dt;
          if (e.think <= 0 && d > 90 && d < 310) {
            e.charge = 0.42;
            e.vx = (target.x - e.x) / (d || 1);
            e.vy = (target.y - e.y) / (d || 1);
            e.think = 3.4;
          }
          if (e.charge > 0) {
            e.charge -= dt;
            e.x = clamp(e.x + e.vx * 235 * dt, e.r, W - e.r);
            e.y = clamp(e.y + e.vy * 235 * dt, e.r, H - e.r);
          } else if (d > e.r + target.r + 5) moveToward(e, target.x, target.y, dt, e.speed);
        } else if (d > e.r + target.r + 5) moveToward(e, target.x, target.y, dt, e.speed);
        if (distance(e, target) < e.r + target.r + 14 && e.cool <= 0) {
          hurt(s, target, e.power, e);
          e.cool = BASE[e.role].rate;
        }
      }
      if (s.phase !== 'fight') return;
    }
  }

  function shotUpdate(s, dt) {
    for (var i = 0; i < s.shots.length; i++) {
      var shot = s.shots[i];
      if (shot.dead) continue;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      if (shot.life <= 0 || shot.x < -70 || shot.x > W + 70 || shot.y < -70 || shot.y > H + 70) {
        shot.dead = true;
        continue;
      }
      if (shot.hostile) {
        for (var j = 0; j < s.party.length; j++) {
          var a = s.party[j];
          if (living(a) && distance(shot, a) < shot.radius + a.r) {
            hurt(s, a, shot.damage, shot);
            shot.dead = true;
            break;
          }
        }
      } else {
        for (var k = 0; k < s.enemies.length; k++) {
          var e = s.enemies[k];
          if (!living(e) || e.dead || distance(shot, e) >= shot.radius + e.r) continue;
          if (shot.mark) {
            e.mark = 3;
            addFx(s, e.x, e.y - e.r - 8, 'MARK', '#56d6c9', 0.55);
          }
          if (shot.blast) {
            var victims = s.enemies.slice();
            for (var v = 0; v < victims.length; v++) {
              var other = victims[v];
              if (living(other) && distance(shot, other) <= shot.blast + other.r) {
                damageEnemy(s, other, shot.damage * (other === e ? 1 : 0.7),
                  shot.source ? shot.source.role : 'wizard');
              }
            }
            addFx(s, shot.x, shot.y, 'BLAST', '#c77dff', 0.45);
          } else {
            damageEnemy(s, e, shot.damage, shot.source ? shot.source.role : 'shot');
          }
          shot.dead = true;
          break;
        }
      }
      if (s.phase !== 'fight') return;
    }
  }
  function zoneUpdate(s, dt) {
    for (var i = 0; i < s.zones.length; i++) {
      var z = s.zones[i];
      if (z.dead) continue;
      z.t -= dt;
      if (z.t <= 0) {
        for (var j = 0; j < s.party.length; j++) {
          var a = s.party[j];
          if (living(a) && distance(z, a) <= z.r + a.r) hurt(s, a, z.damage, z);
        }
        addFx(s, z.x, z.y, 'ERUPTION', '#ff4d5e', 0.65);
        z.dead = true;
        if (s.phase !== 'fight') return;
      }
    }
  }
  function timers(s, dt) {
    var all = s.party.concat(s.enemies);
    for (var i = 0; i < all.length; i++) {
      var a = all[i];
      a.cool = Math.max(0, a.cool - dt);
      a.flash = Math.max(0, a.flash - dt);
      a.invuln = Math.max(0, a.invuln - dt);
      a.mark = Math.max(0, a.mark - dt);
    }
  }
  function fxUpdate(s, dt) {
    for (var i = 0; i < s.fx.length; i++) s.fx[i].t -= dt;
    s.fx = s.fx.filter(function (f) { return f.t > 0; });
  }
  function cleanup(s) {
    s.enemies = s.enemies.filter(function (e) { return !e.dead && e.hp > 0; });
    s.shots = s.shots.filter(function (shot) { return !shot.dead; });
    s.zones = s.zones.filter(function (z) { return !z.dead; });
  }

  function completeJob(s) {
    var rewardGold = 0;
    var rewardItem = null;
    if (s.job === 'clear') { rewardGold = 30; rewardItem = 'blade'; }
    else if (s.job === 'collect') { rewardGold = 65; }
    else if (s.job === 'survive') { rewardGold = 35; rewardItem = 'charm'; }

    s.gold += rewardGold;
    if (rewardGold > 0) {
      addFx(s, s.party[0].x, s.party[0].y - 40, '+' + rewardGold + ' GOLD', '#ffd166', 1.2);
    }
    if (rewardItem) {
      giveLoot(s, rewardItem);
      addFx(s, s.party[0].x, s.party[0].y - 55, ITEM_DEFS[rewardItem].name, '#ffd166', 1.2);
    }
    if (s.contractsDone === 0 && s.job !== 'boss') {
      giveLoot(s, 'staff');
      addFx(s, s.party[0].x, s.party[0].y - 70, 'INT Staff of Embers', '#c77dff', 1.4);
    }
    s.contractsDone++;
  }

  function updateObjective(s) {
    if (s.phase === 'camp') {
      var jobTitle = '';
      for (var i = 0; i < s.jobs.length; i++) {
        if (s.jobs[i].id === s.job) { jobTitle = s.jobs[i].title; break; }
      }
      var jobPart = s.job ? ('Job: ' + jobTitle) : 'Select a job';
      var recruitPart = s.picked ? 'Inn: done' : 'Inn: recruit 1';
      s.objective = 'Camp ' + s.stage + ' | ' + jobPart + ' | ' + recruitPart +
        ' | Gold: ' + s.gold + (s.picked && s.job ? ' | READY - go!' : '');
    } else if (s.phase === 'fight') {
      if (s.job === 'clear') {
        s.objective = 'Clear: ' + Math.min(CLEAR_TARGET, s.stageKills) + '/' + CLEAR_TARGET + ' kills';
      } else if (s.job === 'collect') {
        var target = RELIC_TARGET[s.stage] || 7;
        var picked = target - s.relics.length;
        s.objective = 'Collect relics: ' + picked + '/' + target;
      } else if (s.job === 'survive') {
        s.objective = 'Survive: ' + Math.max(0, SURVIVE_TARGET - s.time).toFixed(1) + 's';
      } else {
        var boss = null;
        for (var j = 0; j < s.enemies.length; j++) if (s.enemies[j].role === 'boss') boss = s.enemies[j];
        s.objective = boss ? 'Ash Wyrm ' + Math.max(0, Math.ceil(boss.hp)) + '/' + boss.max : 'Ash Wyrm';
      }
    } else if (s.phase === 'win') s.objective = 'The Ember Oath is kept';
    else s.objective = 'The guild has fallen';
  }

  function checkProgress(s) {
    if (s.phase !== 'fight') return;
    if (!living(s.party[0])) {
      s.phase = 'lose';
      s.objective = 'The guild has fallen';
      return;
    }
    var done = false;
    if (s.job === 'clear') {
      if (s.stageKills >= CLEAR_TARGET) done = true;
    } else if (s.job === 'collect') {
      if (s.relics.length === 0) done = true;
    } else if (s.job === 'survive') {
      if (s.time >= SURVIVE_TARGET) done = true;
    } else if (s.job === 'boss') {
      var bossAlive = s.enemies.some(function (e) { return e.role === 'boss' && living(e); });
      if (!bossAlive) {
        s.phase = 'win';
        s.objective = 'The Ember Oath is kept';
        s.shots.length = 0;
        s.zones.length = 0;
        return;
      }
    }
    if (done) {
      completeJob(s);
      if (s.stage === 1) enterCamp(s, 2);
      else if (s.stage === 2) enterCamp(s, 3);
      return;
    }
    updateObjective(s);
  }

  function updateFight(s, dt, keys) {
    s.time += dt;
    s.total += dt;
    s.dash = Math.max(0, s.dash - dt);
    s.skill = Math.max(0, s.skill - dt);
    s.comboTime = Math.max(0, s.comboTime - dt);
    if (s.comboTime <= 0) s.combo = 0;
    timers(s, dt);
    leaderUpdate(s, dt, keys);
    if (s.phase !== 'fight') return;
    partyUpdate(s, dt);
    relicUpdate(s, dt);
    spawnUpdate(s, dt);
    enemyUpdate(s, dt);
    if (s.phase !== 'fight') return;
    shotUpdate(s, dt);
    if (s.phase !== 'fight') return;
    zoneUpdate(s, dt);
    cleanup(s);
    fxUpdate(s, dt);
    checkProgress(s);
  }
  function resetInPlace(s) {
    var fresh = newRun();
    Object.keys(s).forEach(function (key) { delete s[key]; });
    Object.keys(fresh).forEach(function (key) { s[key] = fresh[key]; });
  }
  function tick(s, dt, keys) {
    if (!s) return s;
    keys = keys || new Set();
    dt = Number(dt);
    if (!isFinite(dt) || dt < 0) dt = 0;
    if ((s.phase === 'win' || s.phase === 'lose') && held(keys, 'KeyR')) {
      resetInPlace(s);
      return s;
    }
    if (s.phase !== 'fight') {
      fxUpdate(s, Math.min(dt, 0.1));
      return s;
    }
    var left = dt;
    while (left > 0 && s.phase === 'fight') {
      var step = Math.min(0.05, left);
      updateFight(s, step, keys);
      left -= step;
    }
    updateObjective(s);
    return s;
  }

  root.newRun = newRun;
  root.act = act;
  root.tick = tick;
}(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this)));

