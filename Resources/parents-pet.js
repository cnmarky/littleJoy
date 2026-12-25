// LittleJoy Custom Pixel Companions: 爸爸 (Dad) & 妈妈 (Mom)
// 100% mathematically symmetrical 16-col chibi pixel art (PX=3, no outline),
// slightly taller than 小柒 with distinct outfits, expressions & click interactions.
(function (root) {
  'use strict';

  const PX = 3;
  const CANVAS_W = 96;
  const CANVAS_H = 96;
  const OX = 8; // centered inside 32-col logical canvas
  const OY = 12; // 18 rows * 3 = 54px tall -> bottom at 36 + 54 = 90px (6px bottom pad!)

  const DAD_PAL = {
    h: '#3e2d24', // dark chestnut short hair
    H: '#5c4335', // hair highlight
    s: '#f7d5be', // warm skin
    S: '#e9be9f', // chin shade
    c: '#f2a49b', // subtle cheek blush
    e: '#1f1a18', // eyes
    g: '#334155', // glasses frame
    w: '#ffffff', // collar / glasses glint / sparkle
    d: '#4a90d9', // sky-blue cozy sweater
    D: '#2f6cae', // sweater shade
    p: '#8ec5fc', // sweater accent / heart
    m: '#c46a5a', // warm smile
    k: '#334155', // dark casual pants
    f: '#475569', // sneakers
    y: '#ffd166', // gold star
  };

  const MOM_PAL = {
    h: '#593728', // warm chestnut long hair
    H: '#7b4f3a', // hair highlight
    b: '#f4a2c0', // soft pearl/pink hair clip band
    B: '#ffd4e4', // clip highlight
    s: '#ffe4d4', // fair warm skin
    S: '#f4cab2', // chin shade
    c: '#ff9fb8', // soft rosy cheek
    e: '#231917', // eyes
    w: '#ffffff', // cream collar / sparkle
    d: '#c98bd1', // soft lavender maternity dress
    D: '#a668b0', // dress shade
    p: '#ffd6e8', // sweet belly-bump highlight / heart
    m: '#d95d79', // gentle smile
    f: '#6b4232', // comfy flats
    y: '#ffd166', // gold star
  };

  // ==================== 爸爸 (DAD) 16x18 — Short neat crop (Elon Musk style!) & warm friendly face ====================
  const DAD_HEAD_BASE = [
    '....hhHHHHhh....',
    '...hhHHHHHHhh...',
    '...hHhhhhhhHh...',
    '..shsssssssshs..',
    '..hssessssessh..',
    '..SssessssessS..',
    '...sccsmmsccs...',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
  ];

  const DAD_HEAD_BLINK = [
    '....hhHHHHhh....',
    '...hhHHHHHHhh...',
    '...hHhhhhhhHh...',
    '..shsssssssshs..',
    '..hssssssssssh..',
    '..SssessssessS..',
    '...sccsmmsccs...',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
  ];

  const DAD_HEAD_GLINT = [
    '....hhHHHHhh....',
    '...hhHHHHHHhh...',
    '...hHhhhhhhHh...',
    '..shsssssssshs..',
    '..hssessssessh..',
    '..SssccssccssS..',
    '...sccsmmsccs...',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
  ];

  const DAD_HEAD_HAPPY = [
    '....hhHHHHhh....',
    '...hhHHHHHHhh...',
    '...hHhhhhhhHh...',
    '..shsssssssshs..',
    '..hssessssessh..',
    '..SssccssccssS..',
    '...sccsmmsccs...',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
  ];

  // Connected shoulder sleeves (ZERO floating gaps between arms and torso!)
  const DAD_BODY_IDLE = [
    '...ddddwwdddd...',
    '...sdddddddds...',
    '...sddpddpdds...',
    '...sdddddddds...',
    '....DDDDDDDD....',
    '....kkkkkkkk....',
    '....kkk..kkk....',
    '....kkk..kkk....',
    '....fff..fff....',
  ];

  const DAD_BODY_FLEX = [
    '..sddddwwdddds..',
    '..ssddddddddss..',
    '...sddpddpdds...',
    '....dddddddd....',
    '....DDDDDDDD....',
    '....kkkkkkkk....',
    '....kkk..kkk....',
    '....kkk..kkk....',
    '....fff..fff....',
  ];

  // Natural alternating gait WITH connected swinging arms!
  const DAD_BODY_STEP_L = [
    '..sddddwwdddd...',
    '...sdddddddds...',
    '...sddpddpdds...',
    '....dddddddds...',
    '....DDDDDDDD....',
    '....kkkkkkkk....',
    '...kkk...kkk....',
    '..kkk....kkk....',
    '..fff....fff....',
  ];

  const DAD_BODY_STEP_R = [
    '...ddddwwdddds..',
    '...sdddddddds...',
    '...sddpddpdds...',
    '...sdddddddd....',
    '....DDDDDDDD....',
    '....kkkkkkkk....',
    '....kkk...kkk...',
    '....kkk....kkk..',
    '....fff....fff..',
  ];

  // ==================== 妈妈 (MOM) 16x18 (100% symmetric) ====================
  const MOM_HEAD_BASE = [
    '....hHHhhHHh....',
    '...hHhhhhhhHh...',
    '..bbhHhhhhHhbb..',
    '..hhHsshhssHhh..',
    '..hhsesssseshh..',
    '..hhsesssseshh..',
    '..hhcssmmsschh..',
    '..hhSSSSSSSShh..',
    '..hh..SSSS..hh..',
  ];

  const MOM_HEAD_BLINK = [
    '....hHHhhHHh....',
    '...hHhhhhhhHh...',
    '..bbhHhhhhHhbb..',
    '..hhHsshhssHhh..',
    '..hhsssssssshh..',
    '..hhsesssseshh..',
    '..hhcssmmsschh..',
    '..hhSSSSSSSShh..',
    '..hh..SSSS..hh..',
  ];

  const MOM_HEAD_HAPPY = [
    '....hHHhhHHh....',
    '...hHhhhhhhHh...',
    '..bbhHhhhhHhbb..',
    '..hhHsshhssHhh..',
    '..hhsesssseshh..',
    '..hhcsssssschh..',
    '..hhcssmmsschh..',
    '..hhSSSSSSSShh..',
    '..hh..SSSS..hh..',
  ];

  const MOM_HEAD_SHY = [
    '....hHHhhHHh....',
    '...hHhhhhhhHh...',
    '..bbhHhhhhHhbb..',
    '..hhHsshhssHhh..',
    '..hhsesssseshh..',
    '..hhcsssssschh..',
    '..hhccsmmscchh..',
    '..hhSSSSSSSShh..',
    '..hh..SSSS..hh..',
  ];

  // Connected shoulder sleeves for Mom (ZERO floating gaps!)
  const MOM_BODY_IDLE = [
    '...ddddwwdddd...',
    '...sdddddddds...',
    '...sddppppdds...',
    '...sddpwwpdds...',
    '....ddppppdd....',
    '....DDDDDDDD....',
    '....DDDDDDDD....',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  const MOM_BODY_CRADLE = [
    '...ddddwwdddd...',
    '...sdddddddds...',
    '...sddppppdds...',
    '....ssppppss....',
    '....ddppppdd....',
    '....DDDDDDDD....',
    '....DDDDDDDD....',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  const MOM_BODY_WAVE = [
    '..sddddwwdddds..',
    '..ssddddddddss..',
    '...sddppppdds...',
    '....ddpwwpdd....',
    '....ddppppdd....',
    '....DDDDDDDD....',
    '....DDDDDDDD....',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  // Natural alternating gait for Mom WITH connected swinging arms!
  const MOM_BODY_STEP_L = [
    '..sddddwwdddd...',
    '...sdddddddds...',
    '...sddppppdds...',
    '....ddpwwpdds...',
    '....ddppppdd....',
    '....DDDDDDDD....',
    '....DDDDDDDD....',
    '...DD....DD.....',
    '...ff....ff.....',
  ];

  const MOM_BODY_STEP_R = [
    '...ddddwwdddds..',
    '...sdddddddds...',
    '...sddppppdds...',
    '...sddpwwpdd....',
    '....ddppppdd....',
    '....DDDDDDDD....',
    '....DDDDDDDD....',
    '.....DD....DD...',
    '.....ff....ff...',
  ];

  const ICON_HEART = [
    '.p.p.',
    'ppppp',
    'ppppp',
    '.ccc.',
    '..c..',
  ];

  const ICON_STAR = [
    '..y..',
    '.yyy.',
    'yyyyy',
    '.yyy.',
    '..y..',
  ];

  const ICON_NOTE = [
    '..dd.',
    '..d.d',
    '..d..',
    '.dd..',
    '.dd..',
  ];

  const ICON_PETAL = [
    '.BB.',
    'BBbB',
    '.bB.',
  ];

  function drawGrid(ctx, pal, rows, ox, oy, pxSize) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect((ox + c) * pxSize, (oy + r) * pxSize, pxSize, pxSize);
      }
    }
  }

  function mountParentPet(hostEl, cfg, hooks = {}) {
    if (!hostEl) return null;

    const el = document.createElement('div');
    el.className = `ag-v2-mascot-actor lj-girl-actor lj-${cfg.id}-actor`;
    el.setAttribute('data-lj-pet', cfg.id);
    el.setAttribute('title', `${cfg.name}（点我有惊喜，拖动可以拎起来）`);
    el.style.width = CANVAS_W + 'px';
    el.style.height = CANVAS_H + 'px';
    el.style.zIndex = String(cfg.zBase);

    const canvas = document.createElement('canvas');
    canvas.className = `ag-v2-mascot-canvas lj-parent-canvas lj-${cfg.id}-canvas`;
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    canvas.style.width = CANVAS_W + 'px';
    canvas.style.height = CANVAS_H + 'px';
    el.appendChild(canvas);
    hostEl.appendChild(el);

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    let enabled = true;
    let paused = false;
    let tick = 0;

    const stageWidth = () => Math.max(300, hostEl.clientWidth || window.innerWidth);
    const stageHeight = () => Math.max(240, hostEl.clientHeight || window.innerHeight);
    const minActorY = () => Math.min(0, -(stageHeight() - CANVAS_H + OY * PX));
    const rightReserve = () => Math.max(12, Number(hooks.getRightReserve ? hooks.getRightReserve() : 12) || 12);
    const maxActorX = () => Math.max(20, stageWidth() - CANVAS_W - rightReserve() + 20);

    const initialRightGap = Number(cfg.initialRightGap);
    let x = Math.max(12, Math.round(Number.isFinite(initialRightGap) ? (maxActorX() - initialRightGap) : (stageWidth() * cfg.initialRatio)));
    let y = 0;
    let vx = 0;
    let vy = 0;
    let dir = cfg.initialDir;
    let walkSpeed = cfg.walkSpeed;
    let mode = cfg.defaultMode;
    let modeUntil = performance.now() + 2400 + Math.random() * 1400;
    let reactKind = '';
    let reactUntil = 0;
    let reactCycle = 0;
    let blinkUntil = 0;
    let nextBlink = performance.now() + 1900 + Math.random() * 2800;
    let floaters = [];
    let perchTarget = null;
    let discoUntil = 0;

    // Drag tracking
    let dragging = false;
    let dragPointerId = null;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let downX = 0;
    let downY = 0;
    let downAt = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastDragT = 0;
    let dragVx = 0;
    let dragVy = 0;
    let longPressTimer = 0;
    let longPressFired = false;

    function getScale() {
      return Math.max(0.75, Math.min(1.5, Number(hooks.getScale ? hooks.getScale() : 1.25) || 1.25));
    }

    function spawnFloater(grid, count, spreadX, speedY) {
      for (let i = 0; i < count; i++) {
        floaters.push({
          grid,
          x: OX + 5 + (Math.random() - 0.5) * spreadX,
          y: OY + 1 - Math.random() * 2,
          vx: (Math.random() - 0.5) * 0.30,
          vy: -(speedY + Math.random() * 0.24),
          life: 0,
          maxLife: 24 + Math.floor(Math.random() * 14),
        });
      }
    }

    function triggerReaction(forced) {
      const kind = forced || cfg.reactions[reactCycle % cfg.reactions.length];
      reactCycle++;
      const now = performance.now();
      reactKind = kind;
      reactUntil = now + 1500;
      mode = 'react';
      modeUntil = reactUntil;

      if (kind === 'heart') {
        spawnFloater(ICON_HEART, 3, 12, 0.42);
        hooks.onSfx && hooks.onSfx('heart');
      } else if (kind === 'glasses') {
        spawnFloater(ICON_STAR, 2, 10, 0.30);
        hooks.onSfx && hooks.onSfx('sparkle');
      } else if (kind === 'flex' || kind === 'jump') {
        vy = -10.4;
        spawnFloater(ICON_STAR, 3, 12, 0.44);
        hooks.onSfx && hooks.onSfx('jump');
      } else if (kind === 'spin' || kind === 'shy') {
        spawnFloater(cfg.isMom ? ICON_PETAL : ICON_STAR, 4, 14, 0.28);
        hooks.onSfx && hooks.onSfx('shy');
      } else if (kind === 'wave') {
        spawnFloater(ICON_NOTE, 3, 12, 0.36);
        hooks.onSfx && hooks.onSfx('wave');
      } else if (kind === 'sparkle') {
        vy = -5.0;
        spawnFloater(ICON_STAR, 5, 16, 0.5);
        if (hooks.onBurst) {
          const r = el.getBoundingClientRect();
          hooks.onBurst(r.left + r.width / 2, r.top + 12, cfg.burstColor);
        }
        hooks.onSfx && hooks.onSfx('sparkle');
      }
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    }

    function applyTransform(extraRot = 0) {
      el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)` +
        (extraRot ? ` rotate(${extraRot.toFixed(1)}deg)` : '');
    }

    function drawFrame(now) {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      const { head, body, bobY } = cfg.pickFrame({
        tick, now, mode, dir, dragging, reactKind, reactUntil, blinkUntil, y,
      });

      const drawY = OY + bobY;
      drawGrid(ctx, cfg.pal, head, OX, drawY, PX);
      drawGrid(ctx, cfg.pal, body, OX, drawY + 9, PX);

      // Waving neon glow sticks during 蹦迪模式!
      if (now < discoUntil) {
        const wavePhase = Math.floor(tick / 2) % 2;
        const cLeft = cfg.sticks[Math.floor(tick / 3) % cfg.sticks.length];
        const cRight = cfg.sticks[(Math.floor(tick / 3) + 1) % cfg.sticks.length];
        const lx = (OX + 1) * PX;
        const rx = (OX + 14) * PX;
        const ly = (drawY + (wavePhase ? 6 : 8)) * PX;
        const ry = (drawY + (wavePhase ? 8 : 6)) * PX;

        ctx.save();
        ctx.shadowColor = cLeft;
        ctx.shadowBlur = 10;
        ctx.fillStyle = cLeft;
        ctx.fillRect(lx, ly, PX, PX * 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx + 1, ly + 1, 1, PX * 3);

        ctx.shadowColor = cRight;
        ctx.shadowBlur = 10;
        ctx.fillStyle = cRight;
        ctx.fillRect(rx, ry, PX, PX * 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx + 1, ry + 1, 1, PX * 3);
        ctx.restore();
      }

      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.life++;
        if (f.life >= f.maxLife) {
          floaters.splice(i, 1);
          continue;
        }
        f.x += f.vx;
        f.y += f.vy;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - f.life / f.maxLife);
        drawGrid(ctx, cfg.pal, f.grid, f.x, f.y, 2);
        ctx.restore();
      }
    }

    function onPointerDown(e) {
      if (!enabled || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      perchTarget = null;
      dragging = true;
      dragPointerId = e.pointerId;
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
      el.setAttribute('data-dragging', '1');
      el.setAttribute('data-direct', '1');
      const s = getScale();
      const rect = hostEl.getBoundingClientRect();
      const px = (e.clientX - rect.left) / s;
      const py = (e.clientY - rect.bottom) / s;
      dragOffsetX = px - x;
      dragOffsetY = py - y;
      downX = e.clientX;
      downY = e.clientY;
      downAt = performance.now();
      lastDragX = px;
      lastDragY = py;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      lastDragT = downAt;
      dragVx = 0;
      dragVy = 0;
      mode = 'drag';
      vx = 0;
      vy = 0;
      longPressFired = false;
      clearTimeout(longPressTimer);
      if (cfg.isMom) {
        const startClientX = e.clientX;
        const startClientY = e.clientY;
        longPressTimer = setTimeout(() => {
          if (dragging && Math.hypot(lastClientX - startClientX, lastClientY - startClientY) < 12) {
            longPressFired = true;
            hooks.onLongPress && hooks.onLongPress(cfg.id);
          }
        }, 420);
      }
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    }

    function onPointerMove(e) {
      if (!dragging || e.pointerId !== dragPointerId) return;
      const s = getScale();
      const rect = hostEl.getBoundingClientRect();
      const px = (e.clientX - rect.left) / s;
      const py = (e.clientY - rect.bottom) / s;
      const now = performance.now();
      const dt = Math.max(8, now - lastDragT);
      dragVx = ((px - lastDragX) / dt) * 16;
      dragVy = ((py - lastDragY) / dt) * 16;
      lastDragX = px;
      lastDragY = py;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      lastDragT = now;

      const maxX = maxActorX();
      x = Math.max(8, Math.min(maxX, px - dragOffsetX));
      y = Math.min(0, Math.max(minActorY(), py - dragOffsetY));
      applyTransform(Math.max(-10, Math.min(10, dragVx * 1.1)));
      if (cfg.isMom && hooks.onMove) hooks.onMove();
    }

    function onPointerUp(e) {
      if (!dragging || e.pointerId !== dragPointerId) return;
      dragging = false;
      el.removeAttribute('data-dragging');
      el.removeAttribute('data-direct');
      try { el.releasePointerCapture && el.releasePointerCapture(e.pointerId); } catch {}
      dragPointerId = null;

      const dt = performance.now() - downAt;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      clearTimeout(longPressTimer);
      if (longPressFired) {
        longPressFired = false;
        mode = cfg.defaultMode;
        modeUntil = performance.now() + 1200;
      } else if (dt < 260 && dist < 10) {
        triggerReaction();
        hooks.onTap && hooks.onTap(cfg.id);
      } else {
        // Drop onto another pet to perch!
        const gRect = el.getBoundingClientRect();
        const gCx = gRect.left + gRect.width / 2;
        const gBottom = gRect.bottom;
        const candidates = Array.from(
          hostEl.querySelectorAll('.ag-v2-mascot-actor, .ag-v2-mini-crab-canvas')
        ).filter((cand) => cand !== el);
        let bestTarget = null;
        let minTop = Infinity;
        for (const cand of candidates) {
          const cs = window.getComputedStyle(cand);
          if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
          const r = cand.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          const cCx = r.left + r.width / 2;
          const isMini = cand.classList.contains('ag-v2-mini-crab-canvas');
          if (Math.abs(gCx - cCx) <= (isMini ? 36 : 48) && gBottom <= r.bottom + 18 && gBottom >= r.top - 90) {
            if (r.top < minTop) {
              minTop = r.top;
              bestTarget = cand;
            }
          }
        }

        if (bestTarget) {
          perchTarget = bestTarget;
          el.style.zIndex = String(cfg.zBase + 22);
          mode = 'react';
          reactKind = 'heart';
          reactUntil = performance.now() + 1600;
          spawnFloater(ICON_HEART, 2, 12, 0.4);
          hooks.onSfx && hooks.onSfx('heart');
        } else if (y < -4 || Math.abs(dragVx) > 2.2 || dragVy < -2) {
          vx = Math.max(-10, Math.min(10, dragVx * 0.8));
          vy = Math.max(-13, Math.min(4, dragVy * 0.72));
          mode = 'ballistic';
        } else {
          mode = cfg.defaultMode;
          modeUntil = performance.now() + 1600;
        }
      }
      applyTransform(0);
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    }

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);

    function step() {
      if (!enabled || paused) return;
      const now = performance.now();
      tick++;

      if (now >= nextBlink) {
        blinkUntil = now + 150;
        nextBlink = now + 2200 + Math.random() * 3000;
      }

      if (!dragging) {
        if (perchTarget === el) perchTarget = null;
        if (perchTarget && perchTarget.isConnected) {
          const s = getScale();
          const hostRect = hostEl.getBoundingClientRect();
          const tRect = perchTarget.getBoundingClientRect();
          const cx = (tRect.left + tRect.width / 2 - hostRect.left) / s;
          const botY = (tRect.bottom - hostRect.bottom) / s;
          const isMini = perchTarget.classList.contains('ag-v2-mini-crab-canvas');
          const isGirl = perchTarget.classList.contains('lj-girl-actor') &&
            !perchTarget.classList.contains('lj-dad-actor') &&
            !perchTarget.classList.contains('lj-mom-actor');
          const isParent = perchTarget.classList.contains('lj-dad-actor') || perchTarget.classList.contains('lj-mom-actor');
          x = Math.max(8, Math.min(maxActorX(), Math.round(cx - CANVAS_W / 2)));
          const headH = isMini ? 26 : (isParent ? 58 : (isGirl ? 50 : 34));
          y = Math.min(0, Math.max(minActorY(), Math.round(botY - headH + 6)));
          el.style.zIndex = String((parseInt(perchTarget.style.zIndex, 10) || 16) + 2);
          applyTransform(Math.sin(tick * 0.2) * 2.5);
          drawFrame(now);
          return;
        }
        if (perchTarget && !perchTarget.isConnected) perchTarget = null;

        if (y < 0 || vy < 0 || mode === 'ballistic') {
          vy += 0.85;
          x += vx;
          y += vy;
          const maxX = maxActorX();
          const minY = minActorY();
          if (y < minY) { y = minY; vy = Math.abs(vy) * 0.45; }
          if (x < 8) { x = 8; vx = Math.abs(vx) * 0.6; dir = 1; }
          if (x > maxX) { x = maxX; vx = -Math.abs(vx) * 0.6; dir = -1; }
          if (y >= 0) {
            y = 0;
            if (Math.abs(vy) > 3.2) {
              vy = -vy * 0.34;
              vx *= 0.65;
            } else {
              vy = 0;
              vx = 0;
              if (mode === 'ballistic') {
                mode = cfg.defaultMode;
                modeUntil = now + 1500;
                if (!perchTarget) el.style.zIndex = String(cfg.zBase);
              }
            }
          }
          applyTransform(0);
        } else if (now >= reactUntil) {
          if (now >= modeUntil) {
            const roll = Math.random();
            if (roll < 0.56) {
              mode = cfg.defaultMode;
              modeUntil = now + 2200 + Math.random() * 2800;
              if (cfg.isMom && Math.random() < 0.35) spawnFloater(ICON_HEART, 1, 8, 0.30);
            } else if (roll < 0.86) {
              mode = 'walk';
              dir = Math.random() < 0.5 ? -1 : 1;
              walkSpeed = cfg.walkSpeed * (0.85 + Math.random() * 0.4);
              modeUntil = now + 1600 + Math.random() * 2600;
            } else {
              mode = 'idle';
              modeUntil = now + 1400 + Math.random() * 1800;
            }
          }
          if (mode === 'walk') {
            const maxX = maxActorX();
            x += dir * walkSpeed;
            if (x < 12) { x = 12; dir = 1; }
            if (x > maxX) { x = maxX; dir = -1; }
          }
          const sway = (cfg.isMom && mode === 'cradle') ? Math.sin(tick * 0.05) * 1.4 : 0;
          applyTransform(sway);
        } else if (reactKind === 'spin') {
          applyTransform(Math.sin(tick * 0.9) * 10);
        } else if (reactKind === 'shy') {
          applyTransform(Math.sin(tick * 0.7) * 4.5);
        }
      }

      drawFrame(now);
    }

    const timer = setInterval(step, 58);
    applyTransform(0);
    drawFrame(performance.now());

    return {
      el,
      setEnabled(on) {
        enabled = !!on;
        el.style.display = enabled ? '' : 'none';
        if (enabled) {
          const maxX = maxActorX();
          if (x > maxX || x < 8) x = Math.round(stageWidth() * cfg.initialRatio);
          applyTransform(0);
          drawFrame(performance.now());
        } else {
          perchTarget = null;
        }
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      setPaused(on) { paused = !!on; },
      react(kind) { if (enabled) triggerReaction(kind); },
      disco() {
        if (!enabled) return;
        discoUntil = performance.now() + 5000;
        reactKind = 'wave';
        reactUntil = discoUntil;
        spawnFloater(ICON_NOTE, 4, 14, 0.4);
        el.classList.remove('mini-disco');
        void el.offsetWidth;
        el.classList.add('mini-disco');
        setTimeout(() => el.classList.remove('mini-disco'), 4900);
      },
      hop() {
        if (!enabled) return;
        reactKind = 'heart';
        reactUntil = performance.now() + 1400;
        spawnFloater(ICON_HEART, 2, 10, 0.36);
        vy = Math.min(vy, -6.4);
      },
      perchOn(targetEl) {
        if (!enabled || !targetEl || targetEl === el) return;
        perchTarget = targetEl;
        el.style.zIndex = String(cfg.zBase + 22);
        mode = 'react';
        reactKind = 'heart';
        reactUntil = performance.now() + 2400;
        spawnFloater(ICON_HEART, 2, 12, 0.4);
      },
      dismount() {
        if (!perchTarget) return;
        perchTarget = null;
        el.style.zIndex = String(cfg.zBase);
        vy = -5.6;
        vx = (Math.random() < 0.5 ? -1 : 1) * 3.2;
        mode = 'ballistic';
      },
      scatterTo(ratio) {
        if (!enabled) return;
        perchTarget = null;
        el.style.zIndex = String(cfg.zBase);
        const maxX = maxActorX();
        x = Math.max(12, Math.min(maxX, Math.round(stageWidth() * ratio - CANVAS_W / 2)));
        y = 0;
        vx = 0;
        vy = -5.2;
        mode = 'ballistic';
        reactKind = 'wave';
        reactUntil = performance.now() + 900;
        applyTransform(0);
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      dispose() {
        clearInterval(timer);
        el.remove();
      },
    };
  }

  function mountDadPet(hostEl, hooks) {
    return mountParentPet(hostEl, {
      id: 'dad',
      name: '爸爸',
      isMom: false,
      pal: DAD_PAL,
      zBase: 16,
      initialRatio: 0.78,
      initialRightGap: 184,
      initialDir: 1,
      walkSpeed: 0.9,
      defaultMode: 'idle',
      reactions: ['flex', 'glasses', 'heart', 'wave', 'jump', 'sparkle'],
      sticks: ['#5ce1e6', '#ffd166', '#4a90d9'],
      burstColor: '#60a5fa',
      pickFrame({ tick, now, mode, dir, dragging, reactKind, reactUntil, blinkUntil, y }) {
        const walking = mode === 'walk' && y === 0;
        const phase = Math.floor(tick / 3) % 4;
        // Bob slightly on passing frames for a natural human walk rhythm
        const bobY = walking ? (phase === 1 || phase === 3 ? -0.8 : 0) : (Math.floor(tick / 11) % 2 ? -0.35 : 0);
        let head = DAD_HEAD_BASE;
        let body = DAD_BODY_IDLE;
        if (dragging) {
          head = DAD_HEAD_GLINT;
          body = DAD_BODY_FLEX;
        } else if (now < reactUntil) {
          if (reactKind === 'glasses') {
            head = (Math.floor(tick / 2) % 2) ? DAD_HEAD_GLINT : DAD_HEAD_HAPPY;
            body = DAD_BODY_IDLE;
          } else if (reactKind === 'flex' || reactKind === 'wave' || reactKind === 'jump' || reactKind === 'sparkle') {
            head = DAD_HEAD_HAPPY;
            body = (Math.floor(tick / 2) % 2) ? DAD_BODY_FLEX : DAD_BODY_IDLE;
          } else {
            head = DAD_HEAD_HAPPY;
          }
        } else if (walking) {
          // Lead with the leg matching travel direction: right -> STEP_R first, left -> STEP_L first!
          const first = dir >= 0 ? DAD_BODY_STEP_R : DAD_BODY_STEP_L;
          const second = dir >= 0 ? DAD_BODY_STEP_L : DAD_BODY_STEP_R;
          body = phase === 0 ? first : (phase === 2 ? second : DAD_BODY_IDLE);
        } else if (Math.floor(tick / 32) % 6 === 0) {
          head = DAD_HEAD_HAPPY;
        }
        if (!dragging && now >= reactUntil && now < blinkUntil) {
          head = DAD_HEAD_BLINK;
        }
        return { head, body, bobY };
      },
    }, hooks);
  }

  function mountMomPet(hostEl, hooks) {
    return mountParentPet(hostEl, {
      id: 'mom',
      name: '妈妈',
      isMom: true,
      pal: MOM_PAL,
      zBase: 17,
      initialRatio: 0.84,
      initialRightGap: 122,
      initialDir: -1,
      walkSpeed: 0.72,
      defaultMode: 'cradle',
      reactions: ['heart', 'spin', 'wave', 'shy', 'jump', 'sparkle'],
      sticks: ['#ff5fa2', '#c98bd1', '#ffd166'],
      burstColor: '#f4a2c0',
      pickFrame({ tick, now, mode, dir, dragging, reactKind, reactUntil, blinkUntil, y }) {
        const walking = mode === 'walk' && y === 0;
        const phase = Math.floor(tick / 3) % 4;
        const bobY = walking ? (phase === 1 || phase === 3 ? -0.75 : 0) : (Math.floor(tick / 10) % 2 ? -0.35 : 0);
        let head = MOM_HEAD_BASE;
        let body = MOM_BODY_IDLE;
        if (dragging) {
          head = MOM_HEAD_HAPPY;
          body = MOM_BODY_WAVE;
        } else if (now < reactUntil) {
          if (reactKind === 'heart') {
            head = MOM_HEAD_HAPPY;
            body = MOM_BODY_CRADLE;
          } else if (reactKind === 'shy') {
            head = MOM_HEAD_SHY;
            body = MOM_BODY_CRADLE;
          } else if (reactKind === 'wave' || reactKind === 'jump' || reactKind === 'spin' || reactKind === 'sparkle') {
            head = MOM_HEAD_HAPPY;
            body = (Math.floor(tick / 2) % 2) ? MOM_BODY_WAVE : MOM_BODY_CRADLE;
          }
        } else if (mode === 'cradle') {
          head = (Math.floor(tick / 16) % 3 === 0) ? MOM_HEAD_HAPPY : MOM_HEAD_BASE;
          body = MOM_BODY_CRADLE;
        } else if (walking) {
          // Lead with the leg matching travel direction: right -> STEP_R first, left -> STEP_L first!
          const first = dir >= 0 ? MOM_BODY_STEP_R : MOM_BODY_STEP_L;
          const second = dir >= 0 ? MOM_BODY_STEP_L : MOM_BODY_STEP_R;
          body = phase === 0 ? first : (phase === 2 ? second : MOM_BODY_IDLE);
        }
        if (!dragging && now >= reactUntil && now < blinkUntil) {
          head = MOM_HEAD_BLINK;
        }
        return { head, body, bobY };
      },
    }, hooks);
  }

  root.__ljParentsPet = { mountDadPet, mountMomPet };
})(typeof globalThis !== 'undefined' ? globalThis : window);
