// LittleJoy Custom Pixel Companion: 小柒 (Bun-Hair Girl)
// 100% mathematically symmetrical 16x16 front-facing chibi pixel art (PX=3, no outline).
(function (root) {
  'use strict';

  const PX = 3;
  const CANVAS_W = 96;
  const CANVAS_H = 90;
  const OX = 8; // centered inside 32-col logical canvas
  const OY = 12;

  const PAL = {
    h: '#5b3a29', // warm brown hair
    H: '#7a5038', // hair highlight
    b: '#ff6f9c', // pink hairbow / ribbon
    B: '#ffb3c9', // bow highlight
    s: '#ffe3d1', // fair warm skin
    S: '#f5ccb3', // chin shade
    c: '#ff9fbb', // soft rosy cheek
    e: '#231917', // crisp dark eyes
    w: '#ffffff', // collar / eye sparkle
    d: '#ff709d', // strawberry pink dress
    D: '#e65082', // dress hem shade
    p: '#ffd1e0', // dress highlight / heart
    m: '#d9536f', // tiny smile mouth
    f: '#6b4232', // little brown shoes
    g: '#ffd166', // gold star sparkle
    t: '#5ce1e6', // mint-cyan scooter deck & stem
    T: '#2b9ea8', // scooter shade
    k: '#334155', // wheel tire
  };

  // Every row is strictly 16 chars and mirror-symmetrical around col 7.5!
  // Bun (0-1), Pink bow band (2), Hair & bangs (3-5),
  // 2px-tall symmetrical eyes (6-7), cheeks + tiny mouth (8), chin (9)
  const HEAD_BASE = [
    '......hhhh......',
    '.....hHHHHh.....',
    '....bbhBBhbb....',
    '...hHhhhhhhHh...',
    '..hHhhhhhhhhHh..',
    '..hhHsshhssHhh..',
    '..hhsesssseshh..',
    '..hhsesssseshh..',
    '..hhcssmmsschh..',
    '...hSSSSSSSSh...',
  ];

  const HEAD_BLINK = [
    '......hhhh......',
    '.....hHHHHh.....',
    '....bbhBBhbb....',
    '...hHhhhhhhHh...',
    '..hHhhhhhhhhHh..',
    '..hhHsshhssHhh..',
    '..hhsssssssshh..',
    '..hhsesssseshh..',
    '..hhcssmmsschh..',
    '...hSSSSSSSSh...',
  ];

  const HEAD_HAPPY = [
    '......hhhh......',
    '.....hHHHHh.....',
    '....bbhBBhbb....',
    '...hHhhhhhhHh...',
    '..hHhhhhhhhhHh..',
    '..hhHsshhssHhh..',
    '..hhsesssseshh..',
    '..hhcsssssschh..',
    '..hhcssmmsschh..',
    '...hSSSSSSSSh...',
  ];

  const HEAD_SHY = [
    '......hhhh......',
    '.....hHHHHh.....',
    '....bbhBBhbb....',
    '...hHhhhhhhHh...',
    '..hHhhhhhhhhHh..',
    '..hhHsshhssHhh..',
    '..hhsesssseshh..',
    '..hhcsssssschh..',
    '..hhccsmmscchh..',
    '...hSSSSSSSSh...',
  ];

  const HEAD_SURPRISE = [
    '......hhhh......',
    '.....hHHHHh.....',
    '....bbhBBhbb....',
    '...hHhhhhhhHh...',
    '..hHhhhhhhhhHh..',
    '..hhHsshhssHhh..',
    '..hhswsssswshh..',
    '..hhsesssseshh..',
    '..hhcssmmsschh..',
    '...hSSSSSSSSh...',
  ];

  // Symmetrical 16x6 dress body
  const BODY_IDLE = [
    '.....ddwwdd.....',
    '....sdddddds....',
    '...sddpddpdds...',
    '...sDDDDDDDDs...',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  const BODY_HOP = [
    '..s..ddwwdd..s..',
    '...ssddddddss...',
    '....ddpddpdd....',
    '....DDDDDDDD....',
    '....DD....DD....',
    '....ff....ff....',
  ];

  // Natural alternating gait for 小柒: one leg steps forward while the other stays planted!
  const BODY_STEP_L = [
    '.....ddwwdd.....',
    '....sdddddds....',
    '...sddpddpdds...',
    '...sDDDDDDDDs...',
    '...DD....DD.....',
    '...ff....ff.....',
  ];

  const BODY_STEP_R = [
    '.....ddwwdd.....',
    '....sdddddds....',
    '...sddpddpdds...',
    '...sDDDDDDDDs...',
    '.....DD....DD...',
    '.....ff....ff...',
  ];

  const BODY_WAVE = [
    '..s..ddwwdd..s..',
    '..ssddddddddss..',
    '....ddpddpdd....',
    '....DDDDDDDD....',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  const BODY_HEART = [
    '.....ddwwdd.....',
    '....sddppdds....',
    '...sddpddpdds...',
    '....DDDDDDDD....',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  const BODY_DRAG = [
    '..s..ddwwdd..s..',
    '..ssddddddddss..',
    '....ddpddpdd....',
    '....DDDDDDDD....',
    '....DD....DD....',
    '....ff....ff....',
  ];

  // Wide outstretched arms riding her scooter joyfully!
  const BODY_SCOOTER = [
    's....ddwwdd....s',
    '.ss.sdddddds.ss.',
    '..ssddpddpddss..',
    '....DDDDDDDD....',
    '.....DD..DD.....',
    '.....ff..ff.....',
  ];

  // Pixel scooter drawn right under 小柒's shoes (flipped by travel direction)
  const SCOOTER_RIGHT = [
    '.............TT.',
    '............ggT.',
    '.............t..',
    '.............t..',
    '.............t..',
    '...tttttttttttt.',
    '..kkT.TTTTTT.kk.',
    '..kk..........k.',
  ];

  const SCOOTER_RIGHT_ALT = [
    '.............TT.',
    '............ggT.',
    '.............t..',
    '.............t..',
    '.............t..',
    '...tttttttttttt.',
    '..kT.TTTTTTT.Tk.',
    '..kk..........k.',
  ];

  // Cute pixel floating icons
  const ICON_HEART = [
    '.p.p.',
    'ppppp',
    'ppppp',
    '.ppp.',
    '..p..',
  ];

  const ICON_STAR = [
    '..g..',
    '.ggg.',
    'ggggg',
    '.ggg.',
    '..g..',
  ];

  const ICON_NOTE = [
    '..bb.',
    '..b.b',
    '..b..',
    '.bb..',
    '.bb..',
  ];

  const ICON_PETAL = [
    '.BB.',
    'BBbB',
    '.bB.',
  ];

  function drawGrid(ctx, rows, ox, oy, pxSize, flip) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const len = row.length;
      for (let c = 0; c < len; c++) {
        const ch = row[c];
        if (ch === '.' || !PAL[ch]) continue;
        ctx.fillStyle = PAL[ch];
        const dc = flip ? (len - 1 - c) : c;
        ctx.fillRect((ox + dc) * pxSize, (oy + r) * pxSize, pxSize, pxSize);
      }
    }
  }

  function mountGirlPet(hostEl, hooks = {}) {
    if (!hostEl) return null;

    const el = document.createElement('div');
    el.className = 'ag-v2-mascot-actor lj-girl-actor';
    el.setAttribute('data-lj-pet', 'girl');
    el.setAttribute('title', '小柒（点我有惊喜，拖动可以拎起来）');
    el.style.width = CANVAS_W + 'px';
    el.style.height = CANVAS_H + 'px';
    el.style.zIndex = '18';

    const canvas = document.createElement('canvas');
    canvas.className = 'ag-v2-mascot-canvas lj-girl-canvas';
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
    // Negative y is UP above ground; bun top is at OY*PX = 36px from canvas top, so minY stops bun right at screen top.
    const minActorY = () => Math.min(0, -(stageHeight() - CANVAS_H + OY * PX));
    const rightReserve = () => Math.max(12, Number(hooks.getRightReserve ? hooks.getRightReserve() : 12) || 12);
    // 小柒 canvas has 24px transparent padding on right side (CANVAS_W=96, sprite=48 centered)
    const maxActorX = () => Math.max(20, stageWidth() - CANVAS_W - rightReserve() + 20);
    let x = Math.max(12, Math.round(maxActorX() - 62));
    let y = 0;
    let vx = 0;
    let vy = 0;
    let dir = 1;
    let walkSpeed = 1.0;
    let mode = 'bounce'; // 'bounce' (front-facing joyful hop!) | 'idle' | 'walk' | 'scooter' | 'drag' | 'ballistic' | 'react'
    let modeUntil = performance.now() + 2600;
    let scooterTargetX = 0;
    let scooterSpeed = 4.2;
    let nextScooterAt = performance.now() + 10000 + Math.random() * 20000;
    let reactKind = '';
    let reactUntil = 0;
    let reactCycle = 0;
    let blinkUntil = 0;
    let nextBlink = performance.now() + 1800 + Math.random() * 2400;
    let floaters = [];
    let perchTarget = null; // DOM element to perch on top of during 叠罗汉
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
    let lastDragT = 0;
    let dragVx = 0;
    let dragVy = 0;

    function getScale() {
      return Math.max(0.75, Math.min(1.5, Number(hooks.getScale ? hooks.getScale() : 1.25) || 1.25));
    }

    function spawnFloater(grid, count, spreadX, speedY) {
      for (let i = 0; i < count; i++) {
        floaters.push({
          grid,
          x: OX + 5 + (Math.random() - 0.5) * spreadX,
          y: OY + 1 - Math.random() * 2,
          vx: (Math.random() - 0.5) * 0.32,
          vy: -(speedY + Math.random() * 0.25),
          life: 0,
          maxLife: 24 + Math.floor(Math.random() * 14),
        });
      }
    }

    function triggerReaction(forced) {
      const kinds = ['heart', 'spin', 'jump', 'shy', 'wave', 'sparkle'];
      const kind = forced || kinds[reactCycle % kinds.length];
      reactCycle++;
      const now = performance.now();
      reactKind = kind;
      reactUntil = now + 1500;
      mode = 'react';
      modeUntil = reactUntil;

      if (kind === 'heart') {
        spawnFloater(ICON_HEART, 3, 12, 0.42);
        hooks.onSfx && hooks.onSfx('heart');
      } else if (kind === 'spin') {
        spawnFloater(ICON_STAR, 4, 14, 0.35);
        vy = -6.8;
        hooks.onSfx && hooks.onSfx('spin');
      } else if (kind === 'jump') {
        vy = -11.2;
        spawnFloater(ICON_STAR, 3, 10, 0.45);
        hooks.onSfx && hooks.onSfx('jump');
      } else if (kind === 'shy') {
        spawnFloater(ICON_PETAL, 4, 14, 0.28);
        hooks.onSfx && hooks.onSfx('shy');
      } else if (kind === 'wave') {
        spawnFloater(ICON_NOTE, 3, 12, 0.38);
        hooks.onSfx && hooks.onSfx('wave');
      } else if (kind === 'sparkle') {
        vy = -5.6;
        spawnFloater(ICON_STAR, 5, 16, 0.5);
        if (hooks.onBurst) {
          const r = el.getBoundingClientRect();
          hooks.onBurst(r.left + r.width / 2, r.top + 12, '#ff8fab');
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

      const walking = mode === 'walk' && y === 0;
      const bouncing = mode === 'bounce' && y === 0;
      const scootering = mode === 'scooter' && y === 0;
      const bouncePhase = Math.floor(tick / 3) % 2;
      const walkPhase = Math.floor(tick / 3) % 4;

      let bobY = 0;
      if (scootering) bobY = -2.0 + (Math.floor(tick / 2) % 2 ? -0.45 : 0);
      else if (bouncing) bobY = bouncePhase ? -2.2 : 0;
      else if (walking) bobY = (walkPhase === 1 || walkPhase === 3) ? -0.9 : 0;
      else bobY = Math.floor(tick / 9) % 2 ? -0.4 : 0;

      let head = HEAD_BASE;
      let body = BODY_IDLE;

      if (dragging) {
        head = HEAD_SURPRISE;
        body = BODY_DRAG;
      } else if (now < reactUntil) {
        if (reactKind === 'heart') {
          head = HEAD_HAPPY;
          body = BODY_HEART;
        } else if (reactKind === 'wave') {
          head = HEAD_HAPPY;
          body = (Math.floor(tick / 2) % 2) ? BODY_WAVE : BODY_IDLE;
        } else if (reactKind === 'shy') {
          head = HEAD_SHY;
          body = BODY_IDLE;
        } else if (reactKind === 'jump' || reactKind === 'spin' || reactKind === 'sparkle') {
          head = HEAD_HAPPY;
          body = (Math.floor(tick / 2) % 2) ? BODY_HOP : BODY_WAVE;
        }
      } else if (scootering) {
        head = HEAD_HAPPY;
        body = BODY_SCOOTER;
      } else if (bouncing) {
        head = (Math.floor(tick / 12) % 3 === 0) ? HEAD_HAPPY : HEAD_BASE;
        body = bouncePhase ? BODY_HOP : BODY_IDLE;
      } else if (walking) {
        // Lead with the leg matching travel direction: right -> STEP_R first, left -> STEP_L first!
        const first = dir >= 0 ? BODY_STEP_R : BODY_STEP_L;
        const second = dir >= 0 ? BODY_STEP_L : BODY_STEP_R;
        body = walkPhase === 0 ? first : (walkPhase === 2 ? second : BODY_IDLE);
      }

      if (!dragging && now >= reactUntil && now < blinkUntil) {
        head = HEAD_BLINK;
      }

      // Strictly front-facing (never flipped asymmetrically!)
      const drawY = OY + bobY;
      // Draw cute scooter behind/under her shoes when scootering
      if (scootering) {
        const scooterGrid = (Math.floor(tick / 2) % 2 === 0) ? SCOOTER_RIGHT : SCOOTER_RIGHT_ALT;
        drawGrid(ctx, scooterGrid, OX, drawY + 10, PX, dir < 0);
        // Little breeze lines trailing behind her!
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        const windX = dir >= 0 ? (OX - 4 - (tick % 3)) * PX : (OX + 17 + (tick % 3)) * PX;
        ctx.fillRect(windX, (drawY + 13) * PX, PX * 2, 2);
        ctx.fillRect(windX + (dir >= 0 ? -PX : PX), (drawY + 16) * PX, PX * 3, 2);
        ctx.restore();
      }
      drawGrid(ctx, head, OX, drawY, PX, false);
      drawGrid(ctx, body, OX, drawY + 10, PX, false);

      // Draw waving neon glow sticks during 蹦迪模式!
      if (now < discoUntil) {
        const wavePhase = Math.floor(tick / 2) % 2;
        const stickColors = ['#ff5fa2', '#5ce1e6', '#ffd166'];
        const cLeft = stickColors[Math.floor(tick / 3) % stickColors.length];
        const cRight = stickColors[(Math.floor(tick / 3) + 1) % stickColors.length];
        const lx = (OX + 1) * PX;
        const rx = (OX + 14) * PX;
        const ly = (drawY + (wavePhase ? 6 : 8)) * PX;
        const ry = (drawY + (wavePhase ? 8 : 6)) * PX;

        ctx.save();
        // Left glow stick
        ctx.shadowColor = cLeft;
        ctx.shadowBlur = 10;
        ctx.fillStyle = cLeft;
        ctx.fillRect(lx, ly, PX, PX * 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx + 1, ly + 1, 1, PX * 3);

        // Right glow stick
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
        const alpha = Math.max(0, 1 - f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        drawGrid(ctx, f.grid, f.x, f.y, 2, false);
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
      lastDragT = downAt;
      dragVx = 0;
      dragVy = 0;
      mode = 'drag';
      vx = 0;
      vy = 0;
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
      lastDragT = now;

      const maxX = maxActorX();
      x = Math.max(8, Math.min(maxX, px - dragOffsetX));
      y = Math.min(0, Math.max(minActorY(), py - dragOffsetY));
      applyTransform(Math.max(-12, Math.min(12, dragVx * 1.3)));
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
      if (dt < 260 && dist < 10) {
        triggerReaction();
      } else {
        // Check if dropped onto any other pet (big actor or mini crab) to stack on top!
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
          const horizTol = isMini ? 36 : 48;
          if (Math.abs(gCx - cCx) <= horizTol && gBottom <= r.bottom + 18 && gBottom >= r.top - 90) {
            if (r.top < minTop) {
              minTop = r.top;
              bestTarget = cand;
            }
          }
        }

        if (bestTarget) {
          perchTarget = bestTarget;
          el.style.zIndex = '40';
          mode = 'react';
          reactKind = 'heart';
          reactUntil = performance.now() + 1800;
          spawnFloater(ICON_HEART, 3, 12, 0.42);
          hooks.onSfx && hooks.onSfx('heart');
        } else if (y < -4 || Math.abs(dragVx) > 2.2 || dragVy < -2) {
          vx = Math.max(-11, Math.min(11, dragVx * 0.85));
          vy = Math.max(-14, Math.min(4, dragVy * 0.75));
          mode = 'ballistic';
        } else {
          mode = 'bounce';
          modeUntil = performance.now() + 1800;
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
        nextBlink = now + 1900 + Math.random() * 2800;
      }

      if (!dragging) {
        if (perchTarget === el) perchTarget = null;
        if (perchTarget && perchTarget.isConnected) {
          const s = getScale();
          const hostRect = hostEl.getBoundingClientRect();
          const isHumanTarget = perchTarget.classList && (
            perchTarget.classList.contains('lj-dad-actor') ||
            perchTarget.classList.contains('lj-mom-actor') ||
            perchTarget.classList.contains('lj-girl-actor')
          );
          let topPet = perchTarget;
          // Only re-scan column for late-landing mini crabs when perched on a rig pet (never fight humans!)
          if (!isHumanTarget) {
            const baseRect = perchTarget.getBoundingClientRect();
            const colCx = baseRect.left + baseRect.width / 2;
            let minTop = baseRect.top;
            const rigPets = hostEl.querySelectorAll('.ag-v2-mascot-actor:not(.lj-girl-actor), .ag-v2-mini-crab-canvas');
            for (const cand of rigPets) {
              const cs = window.getComputedStyle(cand);
              if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
              const r = cand.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0) continue;
              if (Math.abs((r.left + r.width / 2) - colCx) <= 28 && r.top < minTop) {
                minTop = r.top;
                topPet = cand;
              }
            }
            perchTarget = topPet;
          }
          const tRect = topPet.getBoundingClientRect();
          const cx = (tRect.left + tRect.width / 2 - hostRect.left) / s;
          const botY = (tRect.bottom - hostRect.bottom) / s;
          const isMini = topPet.classList && topPet.classList.contains('ag-v2-mini-crab-canvas');
          const isParent = topPet.classList && (topPet.classList.contains('lj-dad-actor') || topPet.classList.contains('lj-mom-actor'));
          x = Math.max(8, Math.min(maxActorX(), Math.round(cx - CANVAS_W / 2)));
          // 小柒 shoes are 6px above her canvas bottom.
          const headH = isMini ? 26 : (isParent ? 58 : 34);
          y = Math.min(0, Math.max(minActorY(), Math.round(botY - headH + 6)));
          el.style.zIndex = isHumanTarget ? String((parseInt(topPet.style.zIndex, 10) || 16) + 2) : '40';
          applyTransform(Math.sin(tick * 0.25) * 3.0);
          drawFrame(now);
          return;
        }
        if (perchTarget && !perchTarget.isConnected) {
          perchTarget = null;
        }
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
                mode = 'bounce';
                modeUntil = now + 1600;
                if (!perchTarget) el.style.zIndex = '18';
              }
            }
          }
          applyTransform(0);
        } else if (now >= reactUntil) {
          if (mode === 'scooter') {
            const maxX = maxActorX();
            const delta = scooterTargetX - x;
            const stepDist = Math.max(2.6, Math.min(scooterSpeed, Math.abs(delta) * 0.14));
            if (Math.abs(delta) <= 4) {
              x = scooterTargetX;
              mode = 'bounce';
              modeUntil = now + 1800 + Math.random() * 2000;
              spawnFloater(ICON_STAR, 2, 10, 0.35);
            } else {
              dir = delta >= 0 ? 1 : -1;
              x = Math.max(12, Math.min(maxX, x + dir * stepDist));
            }
            applyTransform(dir * 2.2);
          } else {
            if (now >= modeUntil) {
              const roll = Math.random();
              const canScooter = (now >= nextScooterAt);
              if (canScooter && roll < 0.26) {
                // Joyful scooter glide across 5%–30% of screen width!
                const sw = stageWidth();
                const maxX = maxActorX();
                const dist = sw * (0.05 + Math.random() * 0.25);
                const canRight = (maxX - x) >= Math.max(40, dist * 0.6);
                const canLeft = (x - 12) >= Math.max(40, dist * 0.6);
                let sDir = Math.random() < 0.5 ? -1 : 1;
                if (sDir > 0 && !canRight) sDir = -1;
                if (sDir < 0 && !canLeft) sDir = 1;
                dir = sDir;
                scooterTargetX = Math.max(12, Math.min(maxX, x + dir * dist));
                scooterSpeed = 4.6 + Math.random() * 1.6;
                mode = 'scooter';
                nextScooterAt = now + 10000 + Math.random() * 20000;
                modeUntil = now + 7000;
                spawnFloater(ICON_NOTE, 2, 10, 0.38);
                hooks.onSfx && hooks.onSfx('wave');
              } else if (roll < 0.64) {
                // High-frequency joyful bouncing in place facing front!
                mode = 'bounce';
                modeUntil = now + 1800 + Math.random() * 2600;
                if (Math.random() < 0.35) spawnFloater(ICON_NOTE, 1, 8, 0.35);
              } else if (roll < 0.88) {
                // Short gentle stroll
                mode = 'walk';
                dir = Math.random() < 0.5 ? -1 : 1;
                walkSpeed = 0.8 + Math.random() * 0.6;
                modeUntil = now + 1300 + Math.random() * 2200;
              } else {
                mode = 'idle';
                modeUntil = now + 1000 + Math.random() * 1400;
              }
            }
            if (mode === 'walk') {
              const maxX = maxActorX();
              x += dir * walkSpeed;
              if (x < 12) { x = 12; dir = 1; }
              if (x > maxX) { x = maxX; dir = -1; }
            }
            applyTransform(0);
          }
        } else if (reactKind === 'shy') {
          applyTransform(Math.sin(tick * 0.8) * 5.5);
        } else if (reactKind === 'spin') {
          applyTransform(Math.sin(tick * 1.1) * 14);
        }
      }

      drawFrame(now);
    }

    const timer = setInterval(step, 55);
    applyTransform(0);
    drawFrame(performance.now());

    return {
      el,
      setEnabled(on) {
        enabled = !!on;
        el.style.display = enabled ? '' : 'none';
        if (enabled) {
          const maxX = maxActorX();
          if (x > maxX || x < 8) x = Math.round(stageWidth() * 0.52);
          applyTransform(0);
          drawFrame(performance.now());
        }
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      setPaused(on) {
        paused = !!on;
      },
      react(kind) {
        if (!enabled) return;
        triggerReaction(kind);
      },
      launch() {
        if (!enabled) return;
        perchTarget = null;
        el.style.zIndex = '60';
        // Compute exact upward velocity to reach the top ceiling smoothly on any screen size!
        const travel = Math.abs(minActorY());
        vy = -Math.max(15, Math.sqrt(2 * 0.85 * travel) * (0.94 + Math.random() * 0.14));
        vx = (Math.random() - 0.5) * 4.5;
        mode = 'ballistic';
        reactKind = 'jump';
        reactUntil = performance.now() + 1800;
        spawnFloater(ICON_STAR, 4, 14, 0.5);
      },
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
        spawnFloater(ICON_HEART, 2, 10, 0.4);
        vy = Math.min(vy, -7.6);
      },
      perchOn(targetEl) {
        if (!enabled || !targetEl || targetEl === el) return;
        perchTarget = targetEl;
        el.style.zIndex = '40';
        mode = 'react';
        reactKind = 'heart';
        reactUntil = performance.now() + 4000;
        spawnFloater(ICON_HEART, 3, 12, 0.42);
      },
      dismount() {
        if (!perchTarget) return;
        perchTarget = null;
        el.style.zIndex = '18';
        vy = -6.2;
        vx = (Math.random() < 0.5 ? -1 : 1) * 3.8;
        mode = 'ballistic';
        reactKind = 'jump';
        reactUntil = performance.now() + 1100;
      },
      scatterTo(ratio) {
        if (!enabled) return;
        perchTarget = null;
        el.style.zIndex = '18';
        const maxX = maxActorX();
        x = Math.max(12, Math.min(maxX, Math.round(stageWidth() * ratio - CANVAS_W / 2)));
        y = 0;
        vx = 0;
        vy = -5.8;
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

  root.__ljGirlPet = { mountGirlPet };
})(typeof globalThis !== 'undefined' ? globalThis : window);
