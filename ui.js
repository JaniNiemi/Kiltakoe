(function () {
  'use strict';

  var root = document.getElementById('app');
  if (!root) return;

  var ROLE_NAMES = {
    leader: 'Oathleader',
    knight: 'Knight',
    healer: 'Healer',
    wizard: 'Wizard',
    archer: 'Archer',
    grunt: 'Grunt',
    brute: 'Brute',
    shooter: 'Shooter',
    boss: 'Ash Wyrm'
  };

  var ROLE_BLURBS = {
    leader: 'Command the guild and hold the ember oath.',
    knight: 'Guard the healer or leader with a steadfast shield.',
    healer: 'Restore wounded allies and keep the oath alive.',
    wizard: 'Blast groups with arcane fire and ancient intensity.',
    archer: 'Mark prey so every marked hit can combo.',
    grunt: 'Hold the line with reliable close-quarters steel.',
    brute: 'Break armor and crowds with heavy melee blows.',
    shooter: 'Pressure distant foes with a steady ranged volley.',
    boss: 'The ash-crowned wyrm waiting at the final gate.'
  };

  var STAGE_NAMES = {
    1: 'Emberfall Camp',
    2: 'The Hollow Reach',
    3: 'The Wyrm Gate'
  };

  var CONTROL_CODES = {
    KeyW: true, KeyA: true, KeyS: true, KeyD: true,
    ArrowUp: true, ArrowDown: true, ArrowLeft: true, ArrowRight: true,
    Space: true, KeyE: true
  };

  var state = null;
  var keys = new Set();
  var lastFrame = performance.now();
  var visualTime = 0;
  var lastPhase = null;
  var lastCampStage = null;
  var manualPaused = false;
  var focusPaused = false;
  var campNotice = '';
  var campTab = 'contracts';
  var combat = null;
  var canvas = null;
  var ctx = null;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function roleName(role) {
    return ROLE_NAMES[role] || String(role || 'Unknown');
  }

  function roleBlurb(role) {
    return ROLE_BLURBS[role] || 'Answer the call and defend the guild.';
  }

  function stageName(stage) {
    return STAGE_NAMES[stage] || 'The Ember Road';
  }

  function roman(stage) {
    return ({ 1: 'I', 2: 'II', 3: 'III' })[stage] || String(stage || 'I');
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function formatTime(value) {
    var seconds = Math.max(0, Number(value) || 0);
    var minutes = Math.floor(seconds / 60);
    var remainder = Math.floor(seconds % 60);
    return String(minutes).padStart(2, '0') + ':' + String(remainder).padStart(2, '0');
  }

  function setText(element, value) {
    if (!element) return;
    var next = String(value == null ? '' : value);
    if (element.textContent !== next) element.textContent = next;
  }

  function setWidth(element, percent) {
    if (!element) return;
    var next = clamp(Number(percent) || 0, 0, 100).toFixed(2) + '%';
    if (element.style.width !== next) element.style.width = next;
  }

  function sigil() {
    return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<path d="M32 3 55 17v30L32 61 9 47V17Z" fill="#0d2532" stroke="#c9a75d" stroke-width="2"/>' +
      '<path d="M32 10 48 20v23L32 54 16 43V20Z" fill="none" stroke="#6f5a35"/>' +
      '<path d="M32 15c7 9 12 13 12 21a12 12 0 0 1-24 0c0-6 4-10 8-15 0 6 2 8 4 10 3-5 2-10 0-16Z" fill="#d66d4f"/>' +
      '<path d="M32 29c3 5 5 7 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11Z" fill="#f3d58a"/>' +
      '</svg>';
  }

  function portrait(role) {
    var safeRole = ROLE_NAMES[role] ? role : 'leader';
    var art = {
      leader: '<path d="M25 45c2-12 8-18 23-18s21 6 23 18l5 25H20Z" fill="#243d4b"/>' +
        '<path d="M31 29c0-13 5-20 17-20s17 7 17 20v12H31Z" fill="#d7b58a"/>' +
        '<path d="M28 28c2-15 9-22 20-22 12 0 19 8 20 22l-8-6-4 7-8-9-8 9-5-7Z" fill="#e8e0c8"/>' +
        '<path d="m31 16 5-9 8 7 8-7 5 9-13 5Z" fill="#c9a75d"/>' +
        '<path d="M39 34h2m10 0h2" stroke="#172531" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="m48 50 7 5-7 5-7-5Z" fill="#54c6bd"/>',
      knight: '<path d="M19 48c4-13 13-19 29-19s25 6 29 19l6 27H13Z" fill="#35515a"/>' +
        '<path d="M27 25 32 9h32l5 16v22H27Z" fill="#91a5a7" stroke="#d4d7ca" stroke-width="2"/>' +
        '<path d="M32 9 28 2l16 5L60 2l-4 7" fill="#b85f4d"/>' +
        '<path d="M29 28h38v8H29Z" fill="#172b36"/>' +
        '<path d="M35 31h7m12 0h7" stroke="#f0d58a" stroke-width="2"/>' +
        '<path d="M48 36v11M27 45l-8 4v22l29 12 29-12V49l-8-4-21 9Z" fill="#1d3b47" stroke="#c9a75d" stroke-width="2"/>' +
        '<path d="m48 53 6 6-6 6-6-6Z" fill="#c9a75d"/>',
      healer: '<path d="M18 49c4-14 13-20 30-20s26 6 30 20l5 26H13Z" fill="#285b5b"/>' +
        '<path d="M25 31c0-17 8-25 23-25s23 8 23 25l-8 17H33Z" fill="#d8b98e"/>' +
        '<path d="M20 34C20 12 32 2 48 2s28 10 28 32L63 24 48 12 33 24Z" fill="#e7e2cf"/>' +
        '<path d="M25 25c7-12 15-17 23-17s16 5 23 17" fill="none" stroke="#54c6bd" stroke-width="3"/>' +
        '<path d="M39 34h2m14 0h2" stroke="#17333a" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M48 45v18M39 54h18" stroke="#f0d58a" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M17 63c8-8 15-8 23 0m16 0c8-8 15-8 23 0" fill="none" stroke="#54c6bd" stroke-width="2"/>',
      wizard: '<path d="M17 51c5-14 14-20 31-20s26 6 31 20l5 24H12Z" fill="#3c365d"/>' +
        '<path d="M32 30c0-12 6-19 16-19s16 7 16 19v14H32Z" fill="#c99e7d"/>' +
        '<path d="M19 25 48 2l29 23-17-3-12 8-12-8Z" fill="#565078" stroke="#a99bc4" stroke-width="2"/>' +
        '<path d="M25 25h46l-5 7H30Z" fill="#c9a75d"/>' +
        '<path d="M39 35h2m14 0h2" stroke="#211d35" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M75 35v40M70 39l5-12 5 12-5 7Z" stroke="#d7b56d" stroke-width="3" fill="#54c6bd"/>' +
        '<path d="m25 53 4 4-4 4-4-4Zm46 5 3 3-3 3-3-3Z" fill="#f0d58a"/>',
      archer: '<path d="M17 50c5-14 14-20 31-20s26 6 31 20l5 25H12Z" fill="#3d513d"/>' +
        '<path d="M31 30c0-13 6-20 17-20s17 7 17 20v14H31Z" fill="#d2aa82"/>' +
        '<path d="M24 32C22 12 33 3 48 3s26 9 24 29L60 20 48 11 36 20Z" fill="#6f8054"/>' +
        '<path d="M28 24 48 7l20 17" fill="none" stroke="#b7c58d" stroke-width="3"/>' +
        '<path d="M38 34h2m14 0h2" stroke="#253328" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M72 18c-18 14-18 38 0 52M72 18v52M60 44h25m-7-7 7 7-7 7" fill="none" stroke="#d7b56d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
      grunt: '<path d="M15 51c5-14 15-20 33-20s28 6 33 20l4 24H11Z" fill="#4b4b42"/>' +
        '<path d="M28 27 33 10h30l5 17v18H28Z" fill="#7f8580"/>' +
        '<path d="M25 25h46l-5-9H30Z" fill="#a2a49a"/>' +
        '<path d="M31 32h34v8H31Z" fill="#252e2d"/>' +
        '<path d="M37 35h5m12 0h5" stroke="#e2c47e" stroke-width="2"/>' +
        '<path d="m72 27 10-9 4 4-9 12m-5-7-8 38" fill="#a67c4f" stroke="#d0b077" stroke-width="3"/>' +
        '<path d="M25 55h46" stroke="#c9a75d" stroke-width="3"/>',
      brute: '<path d="M10 53c6-17 17-24 38-24s32 7 38 24l5 23H5Z" fill="#593f3b"/>' +
        '<path d="M25 29c0-15 8-23 23-23s23 8 23 23v17H25Z" fill="#a87560"/>' +
        '<path d="M28 17C18 13 15 6 17 2c9 1 15 5 19 11m32 4c10-4 13-11 11-15-9 1-15 5-19 11" fill="#d4c3a1" stroke="#6e5145" stroke-width="2"/>' +
        '<path d="M34 32h7m14 0h7" stroke="#2b2020" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M38 43h20l-10 7Z" fill="#e0c6a1"/>' +
        '<path d="M9 54 2 72l18-5m67-13 7 18-18-5" fill="#a87560" stroke="#d09a78" stroke-width="3"/>',
      shooter: '<path d="M16 50c5-14 14-20 32-20s27 6 32 20l5 25H11Z" fill="#374b55"/>' +
        '<path d="M30 29c0-13 7-20 18-20s18 7 18 20v15H30Z" fill="#c99e7d"/>' +
        '<path d="M25 27C25 10 35 3 48 3s23 7 23 24L59 17 48 10 37 17Z" fill="#596d73"/>' +
        '<path d="M29 25h38" stroke="#c9a75d" stroke-width="3"/>' +
        '<path d="M37 34h4m14 0h4" stroke="#1d2c32" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M17 48h62M28 39v25m40-25v25M17 48l11 8m54-8-11 8" fill="none" stroke="#d7b56d" stroke-width="3"/>' +
        '<path d="m48 43 5 5-5 5-5-5Z" fill="#54c6bd"/>',
      boss: '<path d="M12 57C4 38 13 20 30 17L20 3l20 10L60 3 66 17c17 3 26 21 18 40L70 72H26Z" fill="#4b2d35" stroke="#a85e50" stroke-width="2"/>' +
        '<path d="m27 22-9-15m51 15 9-15M30 17 48 7l18 10" fill="none" stroke="#d0b077" stroke-width="4"/>' +
        '<path d="M25 35 48 24l23 11-8 25H33Z" fill="#7e4642"/>' +
        '<path d="m31 37 12 5-12 5m34-10-12 5 12 5" fill="#f0d58a"/>' +
        '<path d="M38 57h20l-10 9Z" fill="#e7d3a5"/>' +
        '<path d="M17 48 3 60l20 2m56-14 14 12-20 2" fill="#4b2d35" stroke="#a85e50" stroke-width="3"/>'
    };
    return '<svg class="portrait portrait-' + safeRole + '" viewBox="0 0 96 96" role="img" aria-label="' + esc(roleName(safeRole)) + ' portrait" focusable="false">' +
      '<rect x="1" y="1" width="94" height="94" rx="18" fill="#0b1d29" stroke="#6f5a35" stroke-width="2"/>' +
      '<path d="M8 74 74 8h14v14L22 88H8Z" fill="#12303a" opacity=".55"/>' +
      '<circle cx="48" cy="46" r="39" fill="none" stroke="#c9a75d" stroke-opacity=".22"/>' +
      art[safeRole] + '</svg>';
  }

  var style = document.createElement('style');
  style.textContent = `
    :root {
      color-scheme: dark;
      --ink-0: #050d16;
      --ink-1: #081522;
      --ink-2: #0d2230;
      --ink-3: #13303c;
      --parchment: #f0dfba;
      --parchment-dim: #c8bda7;
      --muted: #8fa6a8;
      --gold: #c9a75d;
      --gold-bright: #f0d58a;
      --gold-dark: #6f5a35;
      --teal: #54c6bd;
      --teal-dark: #245f64;
      --danger: #d86c62;
      --danger-dark: #6e353b;
      --panel: rgba(12, 31, 43, .94);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; min-width: 320px; min-height: 100%; }
    body {
      background:
        radial-gradient(ellipse at 50% -20%, rgba(34, 85, 91, .28), transparent 58%),
        radial-gradient(ellipse at 100% 100%, rgba(111, 90, 53, .12), transparent 45%),
        var(--ink-0);
      color: var(--parchment);
      font-family: "Segoe UI", Arial, sans-serif;
      overflow-x: hidden;
    }
    button { font: inherit; }
    button:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
    button:disabled { cursor: not-allowed; }
    [hidden] { display: none !important; }
    #app {
      min-height: 100vh;
      padding: 14px 22px 10px;
      display: flex;
      justify-content: center;
    }
    .game-shell {
      width: min(1280px, 100%);
      min-height: calc(100vh - 24px);
      display: flex;
      flex-direction: column;
      position: relative;
    }
    .game-shell::before {
      content: "";
      position: absolute;
      inset: 0 -10px;
      border-left: 1px solid rgba(201, 167, 93, .09);
      border-right: 1px solid rgba(201, 167, 93, .09);
      pointer-events: none;
    }
    .topbar {
      min-height: 60px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 1px solid rgba(201, 167, 93, .38);
      position: relative;
    }
    .topbar::after {
      content: "";
      position: absolute;
      bottom: -3px;
      left: 0;
      width: 112px;
      height: 5px;
      border-top: 1px solid var(--gold);
      border-bottom: 1px solid rgba(201, 167, 93, .35);
    }
    .brand { display: flex; align-items: center; gap: 11px; }
    .brand-sigil { width: 42px; height: 42px; flex: 0 0 auto; }
    .brand-sigil svg { display: block; width: 100%; height: 100%; }
    .brand h1 {
      margin: 0;
      color: var(--parchment);
      font-family: Georgia, "Times New Roman", serif;
      font-size: 20px;
      font-weight: 500;
      letter-spacing: .2em;
      line-height: 1.1;
    }
    .brand p {
      margin: 5px 0 0;
      color: var(--gold);
      font-size: 9px;
      letter-spacing: .28em;
      text-transform: uppercase;
    }
    .top-actions { display: flex; align-items: center; gap: 10px; }
    .stage-chip {
      padding: 7px 11px;
      border: 1px solid rgba(201, 167, 93, .28);
      color: var(--parchment-dim);
      background: rgba(8, 21, 34, .65);
      font-family: Georgia, "Times New Roman", serif;
      font-size: 12px;
      letter-spacing: .08em;
    }
    .icon-button, .secondary-button {
      border: 1px solid rgba(201, 167, 93, .45);
      background: rgba(15, 39, 50, .8);
      color: var(--parchment);
      cursor: pointer;
      padding: 8px 12px;
      transition: border-color .15s, background .15s, color .15s;
    }
    .icon-button:hover, .secondary-button:hover { border-color: var(--gold-bright); background: #173b47; }
    kbd {
      display: inline-block;
      min-width: 20px;
      padding: 2px 5px;
      border: 1px solid rgba(240, 223, 186, .28);
      border-bottom-color: rgba(240, 223, 186, .5);
      border-radius: 3px;
      color: var(--gold-bright);
      background: rgba(3, 12, 19, .55);
      font-family: inherit;
      font-size: 10px;
      text-align: center;
    }
    .icon-button kbd { margin-left: 7px; }
    .view { flex: 1; min-height: 0; }
    .panel, .hud-panel, .end-card, .pause-card {
      position: relative;
      border: 1px solid rgba(201, 167, 93, .3);
      background: linear-gradient(145deg, rgba(18, 46, 58, .96), rgba(7, 21, 32, .97));
      box-shadow: inset 0 0 24px rgba(0, 0, 0, .18), 0 8px 24px rgba(0, 0, 0, .16);
    }
    .panel::before, .hud-panel::before, .end-card::before, .pause-card::before {
      content: "";
      position: absolute;
      top: 5px;
      left: 5px;
      right: 5px;
      height: 1px;
      background: linear-gradient(90deg, var(--gold), transparent 35%, transparent 65%, var(--gold));
      opacity: .45;
      pointer-events: none;
    }
    .panel::after, .hud-panel::after, .end-card::after, .pause-card::after {
      content: "";
      position: absolute;
      right: 5px;
      bottom: 5px;
      width: 13px;
      height: 13px;
      border-right: 1px solid var(--gold);
      border-bottom: 1px solid var(--gold);
      opacity: .65;
      pointer-events: none;
    }
    .eyebrow {
      margin: 0 0 5px;
      color: var(--teal);
      font-size: 9px;
      font-weight: 600;
      letter-spacing: .22em;
      text-transform: uppercase;
    }
    .section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      padding: 17px 2px 13px;
    }
    .section-heading h2, .combat-heading h2 {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      font-weight: 400;
      letter-spacing: .04em;
    }
    .section-heading h2 { font-size: 27px; }
    .section-heading p:not(.eyebrow) { margin: 6px 0 0; color: var(--muted); font-size: 12px; }
    .stage-seal {
      min-width: 116px;
      padding: 9px 14px;
      border-top: 1px solid var(--gold-dark);
      border-bottom: 1px solid var(--gold-dark);
      color: var(--gold-bright);
      font-family: Georgia, "Times New Roman", serif;
      text-align: center;
    }
    .stage-seal strong { display: block; font-size: 20px; font-weight: 400; }
    .stage-seal small { display: block; margin-top: 2px; color: var(--muted); font-family: "Segoe UI", Arial, sans-serif; font-size: 9px; letter-spacing: .14em; text-transform: uppercase; }
    .panel-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      padding: 13px 14px 10px;
      border-bottom: 1px solid rgba(201, 167, 93, .18);
    }
    .panel-header h3, .hud-title {
      margin: 0;
      color: var(--gold-bright);
      font-family: Georgia, "Times New Roman", serif;
      font-size: 14px;
      font-weight: 400;
      letter-spacing: .08em;
    }
    .panel-header span { color: var(--muted); font-size: 9px; text-transform: uppercase; letter-spacing: .1em; }
    .panel-body { padding: 11px; }
    .party-list { display: grid; gap: 8px; }
    .party-card { padding: 8px; border: 1px solid rgba(143, 166, 168, .16); background: rgba(4, 15, 24, .32); }
    .party-identity { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .portrait { display: block; width: 54px; height: 54px; flex: 0 0 auto; }
    .party-card .portrait { width: 40px; height: 40px; }
    .party-identity strong { display: block; color: var(--parchment); font-family: Georgia, "Times New Roman", serif; font-size: 14px; font-weight: 400; }
    .party-identity small { display: block; margin-top: 3px; color: var(--muted); font-size: 9px; letter-spacing: .08em; text-transform: uppercase; }
    .leader-tag { color: var(--teal) !important; }
    .gear-slot { margin-top: 7px; min-height: 31px; }
    .gear-button {
      display: block;
      width: 100%;
      padding: 6px 7px;
      border: 1px solid rgba(84, 198, 189, .28);
      background: rgba(36, 95, 100, .13);
      color: var(--parchment-dim);
      cursor: pointer;
      text-align: left;
    }
    .gear-button:hover { border-color: var(--teal); color: var(--parchment); }
    .gear-button strong { display: block; overflow: hidden; color: var(--teal); font-size: 10px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
    .gear-button small { display: block; overflow: hidden; margin-top: 2px; color: var(--muted); font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
    .empty-slot { display: block; padding: 7px; border: 1px dashed rgba(143, 166, 168, .2); color: #6f888d; font-size: 10px; text-align: center; }
    .recruit-warning { grid-column:1/-1; margin:0; color:var(--gold); text-align:center; font-size:14px }
    .recruit-card p.recruit-tactic { font-size:13px; color:var(--parchment) }
    .recruit-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .recruit-card {
      display: flex;
      min-width: 0;
      flex-direction: column;
      align-items: center;
      padding: 12px 10px 10px;
      border: 1px solid rgba(201, 167, 93, .24);
      background: radial-gradient(ellipse at 50% 0%, rgba(84, 198, 189, .09), transparent 65%), rgba(4, 15, 24, .3);
      text-align: center;
    }
    .recruit-card.selected { border-color: rgba(84, 198, 189, .65); background: radial-gradient(ellipse at 50% 0%, rgba(84, 198, 189, .16), transparent 65%), rgba(4, 15, 24, .3); }
    .recruit-card .portrait { width: 78px; height: 78px; margin-bottom: 8px; filter: drop-shadow(0 5px 8px rgba(0, 0, 0, .35)); }
    .recruit-card h4 { margin: 0; color: var(--parchment); font-family: Georgia, "Times New Roman", serif; font-size: 18px; font-weight: 400; }
    .recruit-card p { min-height: 32px; margin: 6px 0 10px; color: var(--muted); font-size: 10px; line-height: 1.45; }
    .recruit-button, .primary-button {
      border: 1px solid var(--gold);
      background: linear-gradient(180deg, #b8954f, #806536);
      color: #07131d;
      cursor: pointer;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      transition: filter .15s, transform .15s;
    }
    .recruit-button { width: 100%; padding: 8px 5px; font-size: 10px; }
    .recruit-button:hover:not(:disabled), .primary-button:hover:not(:disabled) { filter: brightness(1.18); transform: translateY(-1px); }
    .recruit-button:disabled { border-color: rgba(143, 166, 168, .22); background: rgba(143, 166, 168, .1); color: #71878a; }
    .recruit-button.sworn { border-color: var(--teal-dark); background: rgba(84, 198, 189, .12); color: var(--teal); }
    .bag-list { display: grid; gap: 7px; max-height: 324px; overflow-y: auto; padding-right: 3px; scrollbar-color: var(--gold-dark) var(--ink-1); scrollbar-width: thin; }
    .bag-item {
      display: block;
      width: 100%;
      padding: 8px 9px;
      border: 1px solid rgba(143, 166, 168, .2);
      background: rgba(4, 15, 24, .38);
      color: var(--parchment-dim);
      cursor: pointer;
      text-align: left;
      transition: border-color .15s, background .15s;
    }
    .bag-item.compatible:hover { border-color: var(--teal); background: rgba(36, 95, 100, .18); }
    .bag-item.incompatible { border-style: dashed; opacity: .67; }
    .bag-item.incompatible:hover { border-color: var(--danger); opacity: .9; }
    .bag-item.rare { border-color: rgba(201, 167, 93, .65); background: linear-gradient(110deg, rgba(111, 90, 53, .2), rgba(4, 15, 24, .4)); }
    .bag-item-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .bag-item strong { overflow: hidden; color: var(--parchment); font-family: Georgia, "Times New Roman", serif; font-size: 12px; font-weight: 400; text-overflow: ellipsis; white-space: nowrap; }
    .rare-tag { flex: 0 0 auto; padding: 2px 4px; border: 1px solid var(--gold-dark); color: var(--gold-bright); font-size: 8px; letter-spacing: .1em; text-transform: uppercase; }
    .bag-role { display: block; margin-top: 4px; color: var(--teal); font-size: 9px; }
    .incompatible .bag-role { color: #c58b7e; }
    .bag-desc { display: block; margin-top: 4px; color: var(--muted); font-size: 10px; line-height: 1.35; }
    .empty-note { padding: 18px 10px; border: 1px dashed rgba(143, 166, 168, .2); color: var(--muted); font-size: 11px; line-height: 1.5; text-align: center; }
    .camp-notice { min-height: 17px; margin: 9px 2px 0; color: var(--teal); font-size: 11px; }
    .camp-notice.warning { color: #e49a85; }
    .camp-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-top: 9px;
      padding: 11px 13px;
      border-top: 1px solid rgba(201, 167, 93, .22);
      border-bottom: 1px solid rgba(201, 167, 93, .12);
      background: rgba(8, 21, 34, .45);
    }
    .camp-actions p { margin: 0; color: var(--muted); font-size: 11px; line-height: 1.4; }
    .camp-actions p strong { color: var(--parchment-dim); font-weight: 500; }
    .primary-button { min-width: 210px; padding: 11px 17px; font-size: 11px; }
    .primary-button:disabled { border-color: rgba(143, 166, 168, .2); background: rgba(143, 166, 168, .09); color: #65797d; }
    .combat-view { padding-top: 10px; }
    .combat-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; min-height: 37px; padding: 0 2px 9px; }
    .combat-heading h2 { font-size: 19px; }
    .combat-heading p { margin: 0; color: var(--teal); font-size: 11px; }
    .combat-heading .combat-meta { color: var(--muted); font-size: 10px; letter-spacing: .08em; text-transform: uppercase; }
    .combat-layout { display: grid; grid-template-columns: 176px minmax(0, 1fr) 188px; gap: 12px; align-items: start; }
    .hud-panel { padding: 12px 11px; }
    .hud-title { padding-bottom: 9px; border-bottom: 1px solid rgba(201, 167, 93, .2); }
    .combat-party { display: grid; gap: 8px; margin-top: 10px; }
    .combat-party-row { padding: 7px; border: 1px solid rgba(143, 166, 168, .15); background: rgba(3, 13, 21, .32); }
    .combat-party-row.down { opacity: .45; }
    .combat-party-id { display: flex; align-items: center; gap: 6px; }
    .combat-party-id .portrait { width: 29px; height: 29px; }
    .combat-party-id strong { overflow: hidden; color: var(--parchment-dim); font-family: Georgia, "Times New Roman", serif; font-size: 11px; font-weight: 400; text-overflow: ellipsis; white-space: nowrap; }
    .hp-line { display: flex; justify-content: space-between; gap: 4px; margin-top: 6px; color: var(--muted); font-size: 9px; }
    .meter { height: 5px; margin-top: 4px; overflow: hidden; background: #030b12; border: 1px solid rgba(143, 166, 168, .12); }
    .meter > span { display: block; width: 0; height: 100%; background: linear-gradient(90deg, #2d8e88, var(--teal)); }
    .meter.hp > span { background: linear-gradient(90deg, #8e4747, #d86c62); }
    .meter.xp > span { background: linear-gradient(90deg, #8b6d39, var(--gold-bright)); }
    .meter.cooldown > span { background: linear-gradient(90deg, #245f64, var(--teal)); }
    .meter.boss > span { background: linear-gradient(90deg, #6e353b, #e17b65); }
    .low .meter.hp > span, .meter.hp > span.low { background: var(--danger); }
    .control-list { display: grid; gap: 7px; margin-top: 13px; padding-top: 10px; border-top: 1px solid rgba(201, 167, 93, .18); }
    .control-list div { display: flex; align-items: center; justify-content: space-between; gap: 5px; color: var(--muted); font-size: 9px; }
    .control-list kbd { font-size: 8px; }
    .canvas-column { min-width: 0; }
    .canvas-frame {
      position: relative;
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 5px;
      border: 1px solid var(--gold-dark);
      background: #030b12;
      box-shadow: 0 0 0 1px rgba(201, 167, 93, .12), 0 12px 30px rgba(0, 0, 0, .35), inset 0 0 20px #000;
      line-height: 0;
    }
    .canvas-frame::before, .canvas-frame::after { content: ""; position: absolute; z-index: 1; pointer-events: none; }
    .canvas-frame::before { inset: 9px; border: 1px solid rgba(240, 213, 138, .16); }
    .canvas-frame::after { top: -4px; left: 28px; width: 54px; height: 7px; border-top: 2px solid var(--gold); border-bottom: 1px solid var(--gold-dark); }
    canvas { display: block; width: 100%; height: auto; aspect-ratio: 1120 / 630; background: var(--ink-1); }
    .under-canvas { display: flex; justify-content: space-between; gap: 10px; padding: 8px 3px 0; color: var(--muted); font-size: 9px; letter-spacing: .04em; }
    .under-canvas span:last-child { color: var(--gold); }
    .status-block { margin-top: 12px; }
    .status-block:first-of-type { margin-top: 10px; }
    .status-label { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; color: var(--muted); font-size: 9px; letter-spacing: .08em; text-transform: uppercase; }
    .status-label strong { color: var(--parchment-dim); font-size: 11px; font-weight: 500; letter-spacing: 0; text-transform: none; }
    .objective-text { min-height: 30px; margin: 6px 0 0; color: var(--parchment); font-family: Georgia, "Times New Roman", serif; font-size: 13px; line-height: 1.35; }
    .big-stat { color: var(--gold-bright); font-family: Georgia, "Times New Roman", serif; font-size: 23px; }
    .cooldown-row { margin-top: 10px; }
    .cooldown-row .status-label strong.ready { color: var(--teal); }
    .boss-panel { margin-top: 13px; padding: 9px; border: 1px solid rgba(216, 108, 98, .42); background: rgba(110, 53, 59, .12); }
    .boss-panel .status-label strong { color: #e49a85; font-family: Georgia, "Times New Roman", serif; font-size: 13px; }
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: auto;
      padding: 10px 2px 0;
      border-top: 1px solid rgba(201, 167, 93, .14);
      color: #6f888d;
      font-size: 9px;
      letter-spacing: .06em;
    }
    .footer span:last-child { color: var(--gold-dark); text-align: right; }
    .end-view { display: grid; place-items: center; padding: 22px 0; }
    .end-card { width: min(680px, 100%); padding: 25px 28px 23px; text-align: center; }
    .end-card.victory { border-color: rgba(84, 198, 189, .55); box-shadow: inset 0 0 45px rgba(36, 95, 100, .15), 0 12px 35px rgba(0, 0, 0, .3); }
    .end-card.defeat { border-color: rgba(216, 108, 98, .5); }
    .end-portrait { width: 92px; height: 92px; margin: 0 auto 10px; }
    .end-portrait .portrait { width: 100%; height: 100%; }
    .end-card h2 { margin: 4px 0 7px; font-family: Georgia, "Times New Roman", serif; font-size: 31px; font-weight: 400; }
    .end-card .end-subtitle { margin: 0 auto 18px; max-width: 470px; color: var(--muted); font-family: Georgia, "Times New Roman", serif; font-size: 14px; line-height: 1.5; }
    .recap-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 15px 0; }
    .recap-cell { padding: 10px 5px; border-top: 1px solid var(--gold-dark); border-bottom: 1px solid rgba(201, 167, 93, .18); background: rgba(3, 13, 21, .25); }
    .recap-cell strong { display: block; color: var(--gold-bright); font-family: Georgia, "Times New Roman", serif; font-size: 22px; font-weight: 400; }
    .recap-cell span { display: block; margin-top: 4px; color: var(--muted); font-size: 8px; letter-spacing: .12em; text-transform: uppercase; }
    .end-party { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 13px 0 18px; }
    .end-party span { padding: 5px 8px; border: 1px solid rgba(143, 166, 168, .2); color: var(--parchment-dim); font-size: 10px; }
    .end-party span.fallen { color: #b77b74; text-decoration: line-through; }
    .end-actions { display: flex; align-items: center; justify-content: center; gap: 13px; }
    .end-actions small { color: var(--muted); font-size: 10px; }
    .pause-overlay { position: fixed; z-index: 20; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(2, 8, 14, .8); backdrop-filter: blur(5px); }
    .pause-card { width: min(390px, 100%); padding: 28px; text-align: center; }
    .pause-card .brand-sigil { margin: 0 auto 12px; }
    .pause-card h2 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 28px; font-weight: 400; }
    .pause-card p { color: var(--muted); font-size: 12px; line-height: 1.5; }
    .pause-card .primary-button { margin-top: 8px; }
    .fatal { max-width: 600px; margin: 15vh auto; padding: 25px; border: 1px solid var(--danger); color: var(--parchment); line-height: 1.6; }
    .camp-status-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px;padding:10px 16px;border:1px solid rgba(201,167,93,.3);background:linear-gradient(90deg,rgba(18,46,58,.9),rgba(7,21,32,.95))}
    .camp-status-bar .status-item{display:flex;align-items:baseline;gap:8px}
    .camp-status-bar .label{color:var(--muted);font-size:9px;letter-spacing:.14em;text-transform:uppercase}
    .camp-status-bar .value{color:var(--gold-bright);font-family:Georgia,serif;font-size:18px}
    .camp-status-bar .objective-banner{flex:1;text-align:center;color:var(--parchment);font-family:Georgia,serif;font-size:14px}
    .camp-status-bar .objective-banner strong{color:var(--teal);font-weight:400}
    .camp-tabs{display:flex;border-bottom:1px solid rgba(201,167,93,.3)}
    .camp-tab{flex:1;padding:10px 8px;border:1px solid transparent;border-bottom:none;background:rgba(8,21,34,.5);color:var(--muted);cursor:pointer;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
    .camp-tab:hover{color:var(--parchment);background:rgba(15,39,50,.7)}
    .camp-tab.active{border-color:rgba(201,167,93,.3);background:linear-gradient(145deg,rgba(18,46,58,.96),rgba(7,21,32,.97));color:var(--gold-bright);font-weight:600}
    .tab-badge{display:inline-block;min-width:16px;margin-left:5px;padding:1px 4px;border-radius:8px;background:var(--teal-dark);color:var(--parchment);font-size:9px;text-align:center}
    .tab-badge.ready{background:var(--gold-dark);color:var(--gold-bright)}
    .tab-content{min-height:340px;max-height:440px;overflow-y:auto;padding:14px;border:1px solid rgba(201,167,93,.3);border-top:none;background:linear-gradient(145deg,rgba(18,46,58,.96),rgba(7,21,32,.97));scrollbar-color:var(--gold-dark) var(--ink-1);scrollbar-width:thin}
    .job-list{display:grid;gap:12px}
    .job-card{display:block;width:100%;padding:14px 16px;border:1px solid rgba(143,166,168,.25);background:rgba(4,15,24,.4);color:var(--parchment-dim);cursor:pointer;text-align:left}
    .job-card:hover{border-color:var(--teal);background:rgba(36,95,100,.12)}
    .job-card.selected{border-color:var(--gold);background:linear-gradient(110deg,rgba(111,90,53,.25),rgba(4,15,24,.5))}
    .job-card.preselected{border-color:rgba(216,108,98,.5);background:rgba(110,53,59,.15);cursor:default}
    .job-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .job-card h4{margin:0;color:var(--parchment);font-family:Georgia,serif;font-size:17px;font-weight:400}
    .job-card.selected h4{color:var(--gold-bright)}
    .job-selected-tag{flex:0 0 auto;padding:3px 8px;border:1px solid var(--gold);color:var(--gold-bright);font-size:9px;letter-spacing:.1em;text-transform:uppercase}
    .job-desc{margin:8px 0 0;color:var(--muted);font-size:12px;line-height:1.5}
    .job-reward{display:inline-block;margin-top:10px;padding:5px 10px;border:1px solid rgba(201,167,93,.35);background:rgba(111,90,53,.15);color:var(--gold-bright);font-size:11px;font-weight:600}
    .job-reward .bonus{color:var(--teal);font-weight:400}
    .shop-list{display:grid;gap:8px}
    .shop-item{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 14px;border:1px solid rgba(143,166,168,.2);background:rgba(4,15,24,.38);color:var(--parchment-dim);cursor:pointer;text-align:left}
    .shop-item:hover:not(:disabled){border-color:var(--teal);background:rgba(36,95,100,.15)}
    .shop-item:disabled{opacity:.45;cursor:not-allowed}
    .shop-item-info{flex:1;min-width:0}
    .shop-item-info strong{display:block;color:var(--parchment);font-family:Georgia,serif;font-size:14px;font-weight:400}
    .shop-item-info small{display:block;margin-top:3px;color:var(--muted);font-size:10px;line-height:1.35}
    .shop-item-info .shop-role{color:var(--teal);font-size:9px}
    .shop-item-info .shop-role.incompatible{color:#c58b7e}
    .price-tag{flex:0 0 auto;padding:5px 10px;border:1px solid var(--gold-dark);color:var(--gold-bright);font-family:Georgia,serif;font-size:15px;white-space:nowrap}
    .price-tag.cant-afford{border-color:var(--danger-dark);color:var(--danger)}
    .party-strip{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding:10px 14px;border:1px solid rgba(201,167,93,.18);background:rgba(8,21,34,.45)}
    .party-strip .strip-label{align-self:center;color:var(--muted);font-size:9px;letter-spacing:.12em;text-transform:uppercase}
    .party-strip .strip-member{display:flex;align-items:center;gap:5px;padding:3px 8px;border:1px solid rgba(143,166,168,.2);color:var(--parchment-dim);font-size:11px}
    .party-strip .strip-member .portrait{width:24px;height:24px}
    .party-strip .gear-dot{color:var(--teal);font-size:9px}
    .requirement-hint{margin:10px 0 0;padding:8px 12px;border-left:2px solid var(--gold-dark);background:rgba(111,90,53,.1);color:var(--muted);font-size:11px;line-height:1.5}
    .requirement-hint strong{color:var(--parchment-dim)}
    .requirement-hint .met{color:var(--teal)}
    .requirement-hint .unmet{color:var(--danger)}
    @media (max-width: 1050px) {
      #app { padding: 11px 14px 9px; }
      .bag-list { grid-template-columns: repeat(2, minmax(0, 1fr)); max-height: 170px; }
      .combat-layout { grid-template-columns: 154px minmax(0, 1fr); }
      .status-hud { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
      .status-hud .hud-title { grid-column: 1 / -1; }
      .status-hud .status-block { margin-top: 0; }
      .status-hud .boss-panel { margin-top: 0; }
    }
    @media (max-width: 720px) {
      #app { padding: 8px; }
      .topbar { min-height: 54px; }
      .brand h1 { font-size: 16px; }
      .brand p { font-size: 7px; }
      .brand-sigil { width: 34px; height: 34px; }
      .stage-chip { display: none; }
      .section-heading { align-items: flex-start; padding-top: 13px; }
      .section-heading h2 { font-size: 22px; }
      .stage-seal { min-width: 82px; padding: 7px; }
      .combat-layout { grid-template-columns: 1fr; }
      .recruit-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .bag-list { grid-template-columns: 1fr; max-height: 220px; }
      .camp-actions { align-items: stretch; flex-direction: column; }
      .primary-button { width: 100%; }
      .canvas-column { grid-row: 1; }
      .party-hud { grid-row: 2; }
      .status-hud { grid-row: 3; grid-column: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .combat-party { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .control-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .combat-heading { align-items: flex-start; flex-direction: column; gap: 4px; }
      .recap-grid { grid-template-columns: repeat(2, 1fr); }
      .footer { align-items: flex-start; flex-direction: column; }
      .footer span:last-child { text-align: left; }
    }
  `;
  document.head.appendChild(style);

  root.innerHTML = `
    <div class="game-shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-sigil">${sigil()}</div>
          <div><h1>KILTAKOE</h1><p>The Ember Oath</p></div>
        </div>
        <div class="top-actions">
          <div class="stage-chip" id="headerStage">Camp &middot; I</div>
          <button class="icon-button" id="pauseButton" type="button" data-action="pause" hidden><span id="pauseLabel">Pause</span><kbd>P</kbd></button>
        </div>
      </header>

      <section id="campView" class="view camp-view" aria-label="Guild camp"></section>

      <section id="combatView" class="view combat-view" aria-label="Combat" hidden>
        <div class="combat-heading">
          <div><p class="eyebrow">The oath is tested</p><h2 id="combatStage">Battle</h2></div>
          <p id="combatObjectiveTop">Objective</p>
          <span class="combat-meta" id="combatMeta">Stage I</span>
        </div>
        <div class="combat-layout">
          <aside class="hud-panel party-hud">
            <h3 class="hud-title">The Guild</h3>
            <div class="combat-party" id="combatParty"></div>
            <div class="control-list" aria-label="Controls">
              <div><span>Move</span><span><kbd>WASD</kbd> <kbd>Arrows</kbd></span></div>
              <div><span>Dash</span><kbd>Space</kbd></div>
              <div><span>Ember nova</span><kbd>E</kbd></div>
              <div><span>Sword</span><span>Automatic</span></div>
              <div><span>Pause</span><kbd>P</kbd></div>
            </div>
          </aside>
          <div class="canvas-column">
            <div class="canvas-frame"><canvas id="gameCanvas" width="1120" height="630" aria-label="Kiltakoe combat world"></canvas></div>
            <div class="under-canvas"><span>Auto sword equipped &middot; Space dash &middot; E nova</span><span id="combatClock">00:00</span></div>
          </div>
          <aside class="hud-panel status-hud">
            <h3 class="hud-title">Oath Record</h3>
            <div class="status-block"><div class="status-label"><span>Objective</span><strong id="combatKills">0 kills</strong></div><p class="objective-text" id="combatObjective">—</p></div>
            <div class="status-block"><div class="status-label"><span>Level <b id="combatLevel">1</b></span><strong id="combatXp">0 / 0 XP</strong></div><div class="meter xp"><span id="xpFill"></span></div></div>
            <div class="status-block"><div class="status-label"><span>Dash</span><strong id="dashValue" class="ready">Ready</strong></div><div class="meter cooldown"><span id="dashFill"></span></div></div>
            <div class="status-block cooldown-row"><div class="status-label"><span>Nova</span><strong id="skillValue" class="ready">Ready</strong></div><div class="meter cooldown"><span id="skillFill"></span></div></div>
            <div class="boss-panel" id="bossPanel" hidden><div class="status-label"><span>Final foe</span><strong id="bossName">Ash Wyrm</strong></div><div class="status-label"><span id="bossHp">0 / 0</span><span>HP</span></div><div class="meter boss"><span id="bossFill"></span></div></div>
          </aside>
        </div>
      </section>

      <section id="endView" class="view end-view" aria-label="Run recap" hidden></section>

      <div id="pauseOverlay" class="pause-overlay" role="dialog" aria-modal="true" aria-labelledby="pauseTitle" hidden>
        <div class="pause-card">
          <div class="brand-sigil">${sigil()}</div>
          <p class="eyebrow">The ember waits</p>
          <h2 id="pauseTitle">Paused</h2>
          <p id="pauseReason">The guild holds its breath. Your run is safe.</p>
          <button class="primary-button" type="button" data-action="resume">Resume the oath <kbd>P</kbd></button>
        </div>
      </div>

      <footer class="footer"><span id="footerHint">Choose one recruit to swear the first oath.</span><span>Offline guild survival &middot; No permanent progression</span></footer>
    </div>
  `;

  var campView = document.getElementById('campView');
  var combatView = document.getElementById('combatView');
  var endView = document.getElementById('endView');
  var headerStage = document.getElementById('headerStage');
  var pauseButton = document.getElementById('pauseButton');
  var pauseLabel = document.getElementById('pauseLabel');
  var pauseOverlay = document.getElementById('pauseOverlay');
  var pauseReason = document.getElementById('pauseReason');
  var footerHint = document.getElementById('footerHint');

  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  combat = {
    stage: document.getElementById('combatStage'),
    objectiveTop: document.getElementById('combatObjectiveTop'),
    meta: document.getElementById('combatMeta'),
    party: document.getElementById('combatParty'),
    partyRows: [],
    clock: document.getElementById('combatClock'),
    kills: document.getElementById('combatKills'),
    objective: document.getElementById('combatObjective'),
    level: document.getElementById('combatLevel'),
    xp: document.getElementById('combatXp'),
    xpFill: document.getElementById('xpFill'),
    dashValue: document.getElementById('dashValue'),
    dashFill: document.getElementById('dashFill'),
    skillValue: document.getElementById('skillValue'),
    skillFill: document.getElementById('skillFill'),
    bossPanel: document.getElementById('bossPanel'),
    bossName: document.getElementById('bossName'),
    bossHp: document.getElementById('bossHp'),
    bossFill: document.getElementById('bossFill')
  };

  function party() {
    return state && Array.isArray(state.party) ? state.party : [];
  }

  function bag() {
    return state && Array.isArray(state.bag) ? state.bag : [];
  }

  function offers() {
    return state && Array.isArray(state.offers) ? state.offers : [];
  }

  function gold() { return state ? (Number(state.gold) || 0) : 0; }
  function jobs() { return state && Array.isArray(state.jobs) ? state.jobs : []; }
  function shop() { return state && Array.isArray(state.shop) ? state.shop : []; }
  function selectedJob() { return state && state.job ? jobById(state.job) : null; }
  function jobById(id) {
    var list = jobs();
    for (var i = 0; i < list.length; i += 1) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function compatible(item) {
    if (!item || !party().length) return false;
    var required = item.role;
    if (Array.isArray(required)) {
      return required.some(function (role) {
        return party().some(function (actor) { return actor && actor.role === role; });
      });
    }
    required = String(required || '').toLowerCase();
    if (!required || required === 'any' || required === 'all') return true;
    return party().some(function (actor) { return actor && actor.role === required; });
  }

  function requirementText(item) {
    if (!item || !item.role) return 'Any recruit';
    if (Array.isArray(item.role)) return item.role.map(roleName).join(' or ');
    var role = String(item.role).toLowerCase();
    return role === 'any' || role === 'all' ? 'Any recruit' : roleName(role) + ' only';
  }

  function renderCampTabs() {
    var job = selectedJob(); var picked = Boolean(state.picked);
    var tabs = [['contracts','Contracts',job?'✓':'',Boolean(job)],['inn','Inn',picked?'✓':'',picked],['merchant','Merchant',String(shop().length),false],['backpack','Backpack',String(bag().length),false]];
    return '<div class="camp-tabs">' + tabs.map(function(t) {
      return '<button class="camp-tab '+(campTab===t[0]?'active':'')+'" type="button" data-action="tab" data-tab="'+t[0]+'">'+esc(t[1])+(t[2]?'<span class="tab-badge '+(t[3]?'ready':'')+'">'+esc(t[2])+'</span>':'')+'</button>';
    }).join('') + '</div>';
  }

  function renderStatusBar() {
    var job = selectedJob(); var stage = state.stage || 1;
    var obj = job ? '<strong>'+esc(job.title)+'</strong> — '+esc(job.desc) : stage===3 ? '<strong>Final Gate</strong> — The Ash Wyrm awaits' : 'Select a contract below';
    return '<div class="camp-status-bar"><div class="status-item"><span class="label">Gold</span><span class="value gold">'+gold()+'</span></div><div class="objective-banner">'+obj+'</div><div class="status-item"><span class="label">Camp</span><span class="value">'+roman(stage)+'</span></div></div>';
  }

  function renderContractsTab() {
    var list = jobs(); var stage = state.stage || 1;
    if (!list.length) return '<div class="empty-note">No contracts posted.</div>';
    var html = '<div class="job-list">' + list.map(function(job) {
      var sel = state.job === job.id; var pre = stage === 3 && job.id === 'boss';
      var cls = 'job-card' + (sel ? ' selected' : '') + (pre ? ' preselected' : '');
      var tag = sel ? '<span class="job-selected-tag">' + (pre ? 'Final' : 'Selected') + '</span>' : '';
      var rw = esc(job.reward || '').replace(/(staff|Staff)/g, '<span class="bonus">$1</span>');
      return '<button class="'+cls+'" type="button" data-action="job" data-job="'+esc(job.id)+'" '+(pre?'disabled':'')+'>'+'<span class="job-card-top"><h4>'+esc(job.title)+'</h4>'+tag+'</span>'+'<p class="job-desc">'+esc(job.desc)+'</p>'+'<span class="job-reward">Reward: '+rw+'</span></button>';
    }).join('') + '</div>';
    var job = selectedJob(); var hint;
    if (stage === 3) hint = '<p class="requirement-hint">Final contract <strong>preselected</strong>. Recruit at Inn, then break camp.</p>';
    else if (job) hint = '<p class="requirement-hint"><strong class="met">✓ '+esc(job.title)+'</strong> selected. '+(state.picked?'<strong class="met">✓ Recruit sworn.</strong> Ready.':'<strong class="unmet">✗ Recruit at Inn</strong> first.')+'</p>';
    else hint = '<p class="requirement-hint"><strong class="unmet">✗ Select a contract</strong>, then <strong class="unmet">recruit at Inn</strong>. Both required.</p>';
    return html + hint;
  }

  function renderMerchantTab() {
    var list = shop(); var g = gold();
    if (!list.length) return '<div class="empty-note">Merchant sold out. New wares next camp.</div>';
    var html = '<div class="shop-list">' + list.map(function(item, index) {
      var price = Number(item.price) || 0; var ok = g >= price; var compat = compatible(item);
      return '<button class="shop-item" type="button" data-action="buy" data-index="'+index+'" '+(ok?'':'disabled')+'>'+'<span class="shop-item-info"><strong>'+esc(item.name)+'</strong>'+'<small>'+esc(item.desc||'')+'</small>'+'<small class="shop-role '+(compat?'':'incompatible')+'">'+esc(requirementText(item))+(compat?'':' — no eligible recruit')+'</small></span>'+'<span class="price-tag '+(ok?'':'cant-afford')+'">'+price+'g</span></button>';
    }).join('') + '</div>';
    return html + '<p class="requirement-hint">You have <strong>'+g+' gold</strong>. Purchases go to backpack. Stock refreshes each camp.</p>';
  }

  function renderOffers() {
    var list = offers();
    if (!list.length) return '<div class="empty-note">No new oaths are offered here.<br>Check your gear and advance when ready.</div>';
    var tactics = {
      knight: 'Intercepts blows meant for the nearby leader or healer and holds the front line in melee.',
      healer: 'Restores an injured ally every 1.35s, keeping the party standing through long fights.',
      archer: 'Marks an enemy so follow-up hits from the whole party land harder.',
      wizard: 'Blasts groups at range. The INT staff increases damage and blast radius.'
    };
    var html = '<div class="recruit-list">';
    html += '<p class="recruit-warning">One free recruit per camp. Your choice is final.</p>';
    html += list.map(function (role) {
      var inParty = party().some(function (actor) { return actor && actor.role === role; });
      var disabled = Boolean(state.picked) || inParty;
      var selected = inParty && state.picked;
      var label = selected ? 'Oath sworn' : inParty ? 'In party' : state.picked ? 'Camp chosen' : 'Recruit ' + roleName(role);
      var tactic = tactics[role] || '';
      return '<article class="recruit-card ' + (selected ? 'selected' : '') + '">' +
        portrait(role) + '<h4>' + esc(roleName(role)) + '</h4>' +
        (tactic ? '<p class="recruit-tactic">' + esc(tactic) + '</p>' : '') +
        '<button class="recruit-button ' + (selected ? 'sworn' : '') + '" type="button" data-action="recruit" data-role="' + esc(role) + '" ' + (disabled ? 'disabled' : '') + '>' + esc(label) + '</button>' +
        '</article>';
    }).join('');
    html += '</div>';
    return html;
  }

  function renderBag() {
    var list = bag();
    if (!list.length) return '<div class="empty-note">The pack is empty.<br>Loot from cleared camps will appear here.</div>';
    return '<div class="bag-list">' + list.map(function (item, index) {
      var ok = compatible(item);
      var rare = Boolean(item.rare);
      return '<button class="bag-item ' + (rare ? 'rare ' : '') + (ok ? 'compatible' : 'incompatible') + '" type="button" data-action="equip" data-index="' + index + '" aria-disabled="' + (!ok) + '" title="' + (ok ? 'Equip ' : 'Incompatible: ') + esc(item.name) + '">' +
        '<span class="bag-item-top"><strong>' + esc(item.name) + '</strong>' + (rare ? '<span class="rare-tag">Rare</span>' : '') + '</span>' +
        '<span class="bag-role">' + esc(requirementText(item)) + ' | ' + (ok ? 'Click to equip' : 'No eligible recruit') + '</span>' +
        '<span class="bag-desc">' + esc(item.desc) + '</span></button>';
    }).join('') + '</div>';
  }

  function renderCamp() {
    if (!state || state.phase !== 'camp') return;
    var stage = state.stage || 1;
    var job = selectedJob();
    var picked = Boolean(state.picked);
    var canGo = Boolean(state.job) && picked;
    var noticeClass = campNotice && /only|incompatible|no eligible|cannot|afford/i.test(campNotice) ? ' warning' : '';
    var tabContent = '';
    if (campTab === 'contracts') tabContent = renderContractsTab();
    else if (campTab === 'merchant') tabContent = renderMerchantTab();
    else if (campTab === 'inn') tabContent = renderOffers();
    else tabContent = '<div class="party-strip"><span class="strip-label">Party</span>' + party().map(function(a) { return '<span class="strip-member">' + portrait(a.role) + esc(roleName(a.role)) + (a.item ? ' <span class="gear-dot">◆ ' + esc(a.item.name) + '</span>' : '') + '</span>'; }).join('') + '</div>' + renderBag() + '<p class="requirement-hint">Click compatible item to equip. <strong>Wizard-only staff</strong> needs a Wizard.</p>';
    var goLabel = stage === 3 ? 'Face the Ash Wyrm' : 'Break Camp & Advance';
    var requirementText = '';
    if (!state.job) requirementText = 'Select a contract';
    else if (!picked) requirementText = 'Recruit at the Inn';
    else requirementText = 'Ready to advance';
    campView.innerHTML =
      '<div class="section-heading">' +
        '<div><p class="eyebrow">A fire between battles</p><h2>' + esc(stageName(stage)) + '</h2></div>' +
        '<div class="stage-seal"><strong>Camp ' + roman(stage) + '</strong><small>Stage ' + stage + ' of 3</small></div>' +
      '</div>' +
      renderStatusBar() +
      renderCampTabs() +
      '<div class="tab-content">' + tabContent + '</div>' +
      '<div class="camp-notice' + noticeClass + '" role="status" aria-live="polite">' + esc(campNotice) + '</div>' +
      '<div class="camp-actions"><p><strong>' + esc(requirementText) + '</strong><br>' +
        (canGo ? 'Contract and recruit confirmed. Break camp when ready.' : 'Both a contract and a recruit are required to advance.') +
      '</p><button class="primary-button" type="button" data-action="go" ' + (canGo ? '' : 'disabled') + '>' + goLabel + '</button></div>';
    setText(headerStage, 'Camp · ' + roman(stage) + ' · ' + gold() + 'g');
    footerHint.textContent = canGo ? 'Ready to break camp.' : !state.job ? 'Select a contract to continue.' : 'Recruit at the Inn to continue.';
  }

  function prepareCombat() {
    var members = party();
    combat.party.innerHTML = members.map(function (actor, index) {
      return '<div class="combat-party-row" data-party-row="' + index + '">' +
        '<div class="combat-party-id">' + portrait(actor.role) + '<strong>' + esc(roleName(actor.role)) + '</strong></div>' +
        '<div class="hp-line"><span class="hp-text">0 / 0</span><span>HP</span></div>' +
        '<div class="meter hp"><span class="hp-fill"></span></div></div>';
    }).join('');
    combat.partyRows = Array.prototype.map.call(combat.party.children, function (row) {
      return { row: row, hp: row.querySelector('.hp-text'), fill: row.querySelector('.hp-fill') };
    });
    setText(combat.stage, stageName(state.stage) + ' - Battle');
    setText(combat.meta, 'Stage ' + roman(state.stage));
    footerHint.textContent = 'P pauses the run. R starts a new run after victory or defeat.';
    updateCombatHUD();
  }

  function updateCombatHUD() {
    if (!state || state.phase !== 'fight') return;
    var members = party();
    var enemies = Array.isArray(state.enemies) ? state.enemies : [];
    var objective = state.objective || 'Survive';
    setText(combat.objective, objective);
    setText(combat.objectiveTop, objective);
    setText(combat.kills, (Number(state.kills) || 0) + ' kills');
    setText(combat.clock, formatTime(state.time) + ' | ' + formatTime(state.total) + ' total');
    setText(combat.level, Number(state.level) || 1);
    var next = Number(state.next) || 0;
    var xp = Number(state.xp) || 0;
    setText(combat.xp, xp + ' / ' + next + ' XP');
    setWidth(combat.xpFill, next > 0 ? xp / next * 100 : 0);

    members.forEach(function (actor, index) {
      var row = combat.partyRows[index];
      if (!row) return;
      var max = Math.max(1, Number(actor.max) || 1);
      var hp = Math.max(0, Number(actor.hp) || 0);
      var percent = clamp(hp / max * 100, 0, 100);
      setText(row.hp, Math.ceil(hp) + ' / ' + Math.ceil(Number(actor.max) || 0));
      setWidth(row.fill, percent);
      row.row.classList.toggle('down', hp <= 0);
      row.fill.classList.toggle('low', percent <= 30);
    });

    updateCooldown(combat.dashValue, combat.dashFill, state.dash, 2);
    updateCooldown(combat.skillValue, combat.skillFill, state.skill, 6);

    var boss = null;
    for (var i = 0; i < enemies.length; i += 1) {
      if (enemies[i] && enemies[i].role === 'boss') { boss = enemies[i]; break; }
    }
    combat.bossPanel.hidden = !boss;
    if (boss) {
      var bossMax = Math.max(1, Number(boss.max) || 1);
      var bossHp = Math.max(0, Number(boss.hp) || 0);
      setText(combat.bossName, roleName(boss.role));
      setText(combat.bossHp, Math.ceil(bossHp) + ' / ' + Math.ceil(Number(boss.max) || 0));
      setWidth(combat.bossFill, bossHp / bossMax * 100);
    }
  }

  function updateCooldown(label, fill, value, maximum) {
    var remaining = Math.max(0, Number(value) || 0);
    var ready = remaining <= 0;
    setText(label, ready ? 'Ready' : remaining.toFixed(1) + 's');
    label.classList.toggle('ready', ready);
    setWidth(fill, ready ? 100 : (1 - remaining / maximum) * 100);
  }

  function renderEnd() {
    if (!state) return;
    var won = state.phase === 'win';
    var members = party();
    endView.innerHTML = `
      <div class="end-card ${won ? 'victory' : 'defeat'}">
        <div class="end-portrait">${portrait(won ? 'leader' : 'boss')}</div>
        <p class="eyebrow">${won ? 'The third gate is silent' : 'The ember is scattered'}</p>
        <h2>${won ? 'The Oath Endures' : 'The Oath Is Broken'}</h2>
        <p class="end-subtitle">${won ? 'The Ash Wyrm falls. The guild carries its warm fire into the dawn.' : 'The guild falls back into the dark. Another oath may yet be sworn.'}</p>
        <div class="recap-grid">
          <div class="recap-cell"><strong>${Number(state.kills) || 0}</strong><span>Foes felled</span></div>
          <div class="recap-cell"><strong>${Number(state.level) || 1}</strong><span>Guild level</span></div>
          <div class="recap-cell"><strong>${(Number(state.total) || 0).toFixed(1)}s</strong><span>Combat time</span></div>
          <div class="recap-cell"><strong>${roman(state.stage)}</strong><span>Final stage</span></div>
        </div>
        <div class="end-party">${members.map(function (actor) {
          return '<span class="' + ((Number(actor.hp) || 0) <= 0 ? 'fallen' : '') + '">' + esc(roleName(actor.role)) + ' | ' + Math.max(0, Math.ceil(Number(actor.hp) || 0)) + ' HP</span>';
        }).join('')}</div>
        <div class="end-actions"><button class="primary-button" type="button" data-action="restart">Swear a New Oath</button><small>or press <kbd>R</kbd></small></div>
      </div>
    `;
    setText(headerStage, won ? 'Oath fulfilled' : 'Oath broken');
    footerHint.textContent = 'Press R or choose Swear a New Oath to return to the first camp.';
  }

  function isPaused() {
    return Boolean(state && state.phase === 'fight' && (manualPaused || focusPaused || document.hidden));
  }

  function updatePause() {
    var inFight = Boolean(state && state.phase === 'fight');
    var paused = isPaused();
    pauseButton.hidden = !inFight;
    pauseOverlay.hidden = !paused;
    setText(pauseLabel, paused ? 'Resume' : 'Pause');
    pauseButton.dataset.action = paused ? 'resume' : 'pause';
    if (paused) {
      setText(pauseReason, focusPaused ? 'The window lost focus. Your run is safe; resume when you are ready.' : 'The guild holds its breath. Your run is safe.');
    }
  }

  function syncPhase(force) {
    if (!state) return;
    var phase = state.phase;
    var stage = state.stage;
    if (!force && phase === lastPhase && !(phase === 'camp' && stage !== lastCampStage)) {
      updatePause();
      return;
    }
    lastPhase = phase;
    lastCampStage = stage;
    keys.clear();
    if (phase === 'camp') {
      manualPaused = false;
      focusPaused = false;
      campView.hidden = false;
      combatView.hidden = true;
      endView.hidden = true;
      renderCamp();
    } else if (phase === 'fight') {
      manualPaused = false;
      focusPaused = false;
      campView.hidden = true;
      combatView.hidden = false;
      endView.hidden = true;
      prepareCombat();
    } else {
      manualPaused = false;
      focusPaused = false;
      campView.hidden = true;
      combatView.hidden = true;
      endView.hidden = false;
      renderEnd();
    }
    updatePause();
  }

  function restart() {
    if (typeof window.newRun !== 'function') return;
    state = window.newRun();
    keys.clear();
    manualPaused = false;
    focusPaused = false;
    campNotice = '';
    visualTime = 0;
    lastFrame = performance.now();
    lastPhase = null;
    lastCampStage = null;
    syncPhase(true);
  }

  function campAction(action, element) {
    if (!state || state.phase !== 'camp' || typeof window.act !== 'function') return;
    var arg;
    var item = null;
    var eligible = true;
    if (action === 'recruit' || action === 'unequip') arg = element.dataset.role;
    if (action === 'job') arg = element.dataset.job;
    if (action === 'equip' || action === 'buy') {
      var index = Number(element.dataset.index);
      arg = index;
      item = action === 'equip' ? bag()[index] : shop()[index];
      if (action === 'equip') eligible = compatible(item);
    }
    try {
      window.act(state, action, arg);
      if (action === 'equip') {
        campNotice = eligible ? esc(item && item.name) + ' equipped.' : (item ? esc(item.name) + ' is ' + esc(requirementText(item).toLowerCase()) + '; no eligible recruit is in the party.' : 'That item is no longer in the pack.');
        if (!eligible) campNotice = item ? item.name + ' is ' + requirementText(item).toLowerCase() + '; no eligible recruit is in the party.' : 'That item is no longer in the pack.';
      } else if (action === 'recruit') {
        campNotice = state.picked ? roleName(arg) + ' has sworn the oath.' : 'That recruit cannot join this camp.';
      } else if (action === 'unequip') {
        campNotice = roleName(arg) + ' returned gear to the backpack.';
      } else if (action === 'job') {
        var j = jobById(arg); campNotice = j ? j.title + ' selected.' : '';
      } else if (action === 'buy') {
        campNotice = item ? item.name + ' purchased.' : '';
      } else { campNotice = ''; }
    } catch (error) {
      campNotice = 'The guild could not complete that action.';
      if (window.console && console.error) console.error(error);
    }
    syncPhase();
    if (state.phase === 'camp') renderCamp();
  }

  root.addEventListener('click', function (event) {
    var target = event.target;
    var element = target && target.closest ? target.closest('[data-action]') : null;
    if (!element || !root.contains(element) || element.disabled) return;
    var action = element.dataset.action;
    if (action === 'restart') { restart(); return; }
    if (action === 'pause') { manualPaused = true; keys.clear(); updatePause(); return; }
    if (action === 'resume') { manualPaused = false; focusPaused = false; keys.clear(); lastFrame = performance.now(); updatePause(); return; }
    if (action === 'tab') { campTab = element.dataset.tab; campNotice = ''; if (state && state.phase === 'camp') renderCamp(); return; }
    campAction(action, element);
  });

  document.addEventListener('keydown', function (event) {
    if (!state) return;
    var code = event.code;
    if (code === 'KeyP' && state.phase === 'fight') {
      event.preventDefault();
      if (!event.repeat) {
        if (isPaused()) { manualPaused = false; focusPaused = false; lastFrame = performance.now(); }
        else { manualPaused = true; keys.clear(); }
        updatePause();
      }
      return;
    }
    if (code === 'KeyR' && (state.phase === 'win' || state.phase === 'lose')) {
      event.preventDefault();
      if (!event.repeat) restart();
      return;
    }
    if (state.phase === 'fight' && !isPaused() && CONTROL_CODES[code]) {
      event.preventDefault();
      keys.add(code);
    }
  });

  document.addEventListener('keyup', function (event) {
    keys.delete(event.code);
  });

  function loseFocus() {
    keys.clear();
    if (state && state.phase === 'fight') {
      focusPaused = true;
      updatePause();
    }
  }

  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) loseFocus();
    else updatePause();
  });
  window.addEventListener('focus', updatePause);

  function frame(now) {
    var dt = clamp((now - lastFrame) / 1000, 0, 0.05);
    lastFrame = now;
    if (!state) return;
    if (state.phase === 'fight' && !isPaused()) {
      visualTime += dt;
      if (typeof window.tick === 'function') window.tick(state, dt, keys);
    }
    syncPhase();
    if (state.phase === 'fight') {
      if (ctx && typeof window.paint === 'function') window.paint(ctx, state, visualTime);
      updateCombatHUD();
    }
    requestAnimationFrame(frame);
  }

  if (typeof window.newRun !== 'function' || typeof window.act !== 'function' || typeof window.tick !== 'function' || typeof window.paint !== 'function') {
    campView.innerHTML = '<div class="fatal"><h1>The guild scripts are unavailable</h1><p>Load guard.js, game.js, art.js, and ui.js in that order, then reload this page.</p></div>';
    return;
  }

  state = window.newRun();
  syncPhase(true);
  requestAnimationFrame(frame);
}());
