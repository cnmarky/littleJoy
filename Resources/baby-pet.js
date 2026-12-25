// LittleJoy Custom Companion: 小不点 (Baby growing quietly in mom's belly!)
// Features real-time gestational age, 5 growth stages, drag & throw physics,
// full-screen rolling with collision stop, perch on top of 叠罗汉, and warm tooltip.
(function (root) {
  'use strict';

  const DEFAULT_DUE = '2027-06-27';

  const STAGE_COLORS = {
    s: '#ffe6d6', // soft warm baby skin
    S: '#f7cdb5', // gentle shade
    c: '#ff9fb8', // rosy cheek / heart
    h: '#ffccd9', // soft pink highlight
    w: '#fff9f2', // warm glow white
    e: '#6b4d44', // sleepy closed eye line
    g: '#ffd89b', // golden aura
  };

  // Stage 1: Tiny sprout (<12w)
  const BABY_STAGE_1 = [
    '....hh....',
    '...hssh...',
    '...sSss...',
    '....ss....',
    '....Ss....',
    '.....S....',
  ];

  // Stage 2: Little lemon (12-16w)
  const BABY_STAGE_2 = [
    '...ssss...',
    '..sswwss..',
    '..sseess..',
    '..ssccss..',
    '...sSSs...',
    '...ssSs...',
    '....ssS...',
    '.....SS...',
  ];

  // Stage 3: Little peach (17-24w)
  const BABY_STAGE_3 = [
    '...hsssh...',
    '..sswwwss..',
    '..sseesss..',
    '..ssccsss..',
    '...SSSSs...',
    '..sssSSss..',
    '...ssSSs...',
    '....sSSs...',
    '....s..s...',
  ];

  // Stage 4: Little papaya (25-32w)
  const BABY_STAGE_4 = [
    '...hhsshh...',
    '..sswwwwss..',
    '..sseessss..',
    '..ssccssss..',
    '..sSSSSSSs..',
    '.sssSSSSsss.',
    '..sssSSsss..',
    '...ssSSss...',
    '...ss..ss...',
  ];

  // Stage 5: Little watermelon (33w+)
  const BABY_STAGE_5 = [
    '...hhsshh...',
    '..swwwwwws..',
    '.sseessssse.',
    '.ssccsssscc.',
    '.sSSSSSSSSs.',
    '.sssSSSSsss.',
    '.ssssSSssss.',
    '..sssSSsss..',
    '..ssS..Sss..',
    '..ss....ss..',
  ];

  // Born celebration!
  const BABY_BORN = [
    '..g.hhsshh.g..',
    '...swwwwwws...',
    '..ssseessess..',
    '..ssccssccss..',
    '..sssSSSSsss..',
    '.ss.sSSSSs.ss.',
    '....ss..ss....',
  ];

  const MINI_HEART = [
    '.c.c.',
    'ccccc',
    'ccccc',
    '.ccc.',
    '..c..',
  ];

  const KICK_MESSAGES = [
    '小不点轻轻踢了你一下',
    '“我在听姐姐说话呢~”',
    '“再长大一点就出来啦！”',
    '“谢谢你轻轻摸摸我~”',
    '扑通扑通 · 平安长大中',
  ];

  function parseDueDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || DEFAULT_DUE).trim());
    if (!m) return new Date(2027, 5, 27);
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function calcProgress(dueStr) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const due = parseDueDate(dueStr);
    const msPerDay = 86400000;
    const daysLeft = Math.round((due.getTime() - today.getTime()) / msPerDay);
    const gestDays = Math.max(0, Math.min(294, 280 - daysLeft));
    const weeks = Math.floor(gestDays / 7);
    const days = gestDays % 7;
    const pct = Math.max(0, Math.min(100, (gestDays / 280) * 100));

    let stage = 2;
    let stageName = '像一颗小柠檬';
    let grid = BABY_STAGE_2;

    if (daysLeft <= 0) {
      stage = 6;
      stageName = '已经来报到啦';
      grid = BABY_BORN;
    } else if (weeks < 12) {
      stage = 1;
      stageName = '像一颗小草莓';
      grid = BABY_STAGE_1;
    } else if (weeks <= 16) {
      stage = 2;
      stageName = '像一颗小柠檬';
      grid = BABY_STAGE_2;
    } else if (weeks <= 24) {
      stage = 3;
      stageName = '像一颗小蜜桃';
      grid = BABY_STAGE_3;
    } else if (weeks <= 32) {
      stage = 4;
      stageName = '像一个小甜瓜';
      grid = BABY_STAGE_4;
    } else {
      stage = 5;
      stageName = '像一个小西瓜';
      grid = BABY_STAGE_5;
    }

    return { daysLeft, gestDays, weeks, days, pct, stage, stageName, grid, dueStr: dueStr || DEFAULT_DUE };
  }

  function drawGrid(ctx, rows, ox, oy, px) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || !STAGE_COLORS[ch]) continue;
        ctx.fillStyle = STAGE_COLORS[ch];
        ctx.fillRect(Math.round(ox + c * px), Math.round(oy + r * px), px, px);
      }
    }
  }

  function mountBabyPet(hostEl, hooks = {}) {
    if (!hostEl) return null;

    if (!document.getElementById('lj-baby-style')) {
      const style = document.createElement('style');
      style.id = 'lj-baby-style';
      style.textContent = `
        .lj-baby-wrap {
          position: fixed;
          right: 16px;
          bottom: 8px;
          width: 54px;
          height: 54px;
          z-index: 12;
          pointer-events: auto;
          cursor: grab;
          touch-action: none;
          display: flex;
          align-items: center;
          justify-content: center;
          transform-origin: center bottom;
        }
        .lj-baby-wrap:active {
          cursor: grabbing;
        }
        .lj-baby-bubble {
          position: relative;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: radial-gradient(62% 62% at 38% 30%, rgba(255, 240, 232, 0.72), rgba(255, 198, 182, 0.46) 58%, rgba(242, 146, 154, 0.28));
          border: 1.5px solid rgba(255, 230, 224, 0.65);
          box-shadow:
            0 0 14px rgba(255, 178, 168, 0.36),
            inset 0 2px 8px rgba(255, 255, 255, 0.52),
            0 4px 10px rgba(15, 23, 42, 0.22);
          display: flex;
          align-items: center;
          justify-content: center;
          animation: ljBabyBreathe 3.4s ease-in-out infinite;
        }
        .lj-baby-bubble.kick {
          animation: ljBabyKick 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lj-baby-canvas {
          width: 40px;
          height: 40px;
          display: block;
          image-rendering: pixelated;
          image-rendering: crisp-edges;
          pointer-events: none;
        }
        .lj-baby-bubble.in-belly {
          animation: none !important;
          background: radial-gradient(60% 60% at 38% 30%, rgba(255, 224, 232, 0.90), rgba(235, 118, 148, 0.76) 60%, rgba(192, 74, 114, 0.68)) !important;
          border: 1.5px solid rgba(255, 242, 246, 0.92) !important;
        }
        .lj-baby-tip {
          position: absolute;
          right: -2px;
          bottom: 58px;
          width: max-content;
          max-width: 268px;
          padding: 11px 14px;
          border-radius: 13px;
          background: rgba(18, 20, 26, 0.90);
          border: 1px solid rgba(255, 205, 205, 0.28);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.40);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          color: #f8f4f2;
          font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
          pointer-events: none;
          opacity: 0;
          transform: translateY(6px);
          transition: opacity 0.18s ease, transform 0.18s ease;
          white-space: nowrap;
        }
        .lj-baby-wrap:hover .lj-baby-tip,
        .lj-baby-wrap.show-tip .lj-baby-tip {
          opacity: 1;
          transform: translateY(0);
        }
        .lj-baby-tip-title {
          font-size: 14.5px;
          font-weight: 700;
          color: #ffd6df;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .lj-baby-tip-sub {
          margin-top: 4px;
          font-size: 13px;
          color: rgba(252, 248, 246, 0.94);
        }
        .lj-baby-tip-size {
          margin-top: 3px;
          font-size: 11.5px;
          color: rgba(255, 208, 218, 0.78);
        }
        .lj-baby-bar {
          margin-top: 7px;
          width: 100%;
          height: 5px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
          overflow: hidden;
        }
        .lj-baby-bar-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #ff9fb8, #ffd1a6);
          transition: width 0.35s ease;
        }
        @keyframes ljBabyBreathe {
          0%, 100% { scale: 1; }
          50% { scale: 1.04; }
        }
        @keyframes ljBabyGlow {
          0%, 100% {
            opacity: 0.24;
            box-shadow:
              0 0 2px rgba(255, 178, 196, 0.15),
              inset 0 0 4px rgba(255, 255, 255, 0.20);
          }
          50% {
            opacity: 1;
            box-shadow:
              0 0 20px rgba(255, 190, 210, 0.98),
              0 0 8px rgba(255, 230, 238, 0.95),
              inset 0 0 10px rgba(255, 255, 255, 0.88);
          }
        }
        @keyframes ljBabyKick {
          0% { scale: 1; }
          25% { scale: 1.12; }
          55% { scale: 0.96; }
          100% { scale: 1; }
        }
      `;
      document.head.appendChild(style);
    }

    const wrap = document.createElement('div');
    wrap.className = 'lj-baby-wrap';
    wrap.setAttribute('data-lj-baby', '1');

    const tip = document.createElement('div');
    tip.className = 'lj-baby-tip';
    const tipTitle = document.createElement('div');
    tipTitle.className = 'lj-baby-tip-title';
    const tipSub = document.createElement('div');
    tipSub.className = 'lj-baby-tip-sub';
    const tipSize = document.createElement('div');
    tipSize.className = 'lj-baby-tip-size';
    const bar = document.createElement('div');
    bar.className = 'lj-baby-bar';
    const barFill = document.createElement('div');
    barFill.className = 'lj-baby-bar-fill';
    bar.appendChild(barFill);
    tip.appendChild(tipTitle);
    tip.appendChild(tipSub);
    tip.appendChild(tipSize);
    tip.appendChild(bar);

    const bubble = document.createElement('div');
    bubble.className = 'lj-baby-bubble';

    const canvas = document.createElement('canvas');
    canvas.className = 'lj-baby-canvas';
    canvas.width = 40;
    canvas.height = 40;
    bubble.appendChild(canvas);

    wrap.appendChild(tip);
    wrap.appendChild(bubble);
    hostEl.appendChild(wrap);

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    let enabled = true;
    let dueDate = DEFAULT_DUE;
    let progress = calcProgress(dueDate);
    let tick = 0;
    let hearts = [];
    let msgIdx = 0;
    let tempMsg = '';
    let tempMsgTimer = 0;
    let hovering = false;

    // Position relative to home bottom-right corner (right:16, bottom:8)
    let rollOffsetX = 0; // <= 0 moves LEFT
    let offsetY = 0;     // <= 0 moves UP
    let rollAngle = 0;
    let rollTargetX = 0;
    let rollSpeed = 0;
    let isRolling = false;
    let nextRollAt = performance.now() + 10000 + Math.random() * 18000;
    let perchTarget = null;
    let currentScale = Number(hooks.getScale ? hooks.getScale() : 1.25) || 1.25;

    function outSizePx() {
      // 1.0x -> 32px, 1.25x -> 40px, 1.5x -> 48px
      return Math.round(32 * currentScale);
    }

    function bellySizePx() {
      return Math.round(22 * currentScale);
    }

    function applyCurrentSize() {
      if (bellyState === 'inBelly') {
        const bs = bellySizePx();
        wrap.style.width = bs + 'px';
        wrap.style.height = bs + 'px';
        bubble.style.width = bs + 'px';
        bubble.style.height = bs + 'px';
        canvas.style.width = Math.max(16, bs - 4) + 'px';
        canvas.style.height = Math.max(16, bs - 4) + 'px';
      } else {
        const os = outSizePx();
        const ws = os + 6;
        wrap.style.width = ws + 'px';
        wrap.style.height = ws + 'px';
        bubble.style.width = os + 'px';
        bubble.style.height = os + 'px';
        canvas.style.width = Math.max(24, os - 8) + 'px';
        canvas.style.height = Math.max(24, os - 8) + 'px';
      }
    }

    // User-controlled Mom's belly state:
    // - Drag 小不点 onto 妈妈 & release -> tucks visibly right on 妈妈's tummy!
    // - Long-press 妈妈 (~0.45s) -> pops 小不点 right back out to roll freely!
    // - NEVER auto-enters 妈妈's belly.
    let bellyState = 'out'; // 'out' | 'inBelly'
    let bellyPressTimer = 0;

    function getMomEl() {
      return hooks.getMomEl ? hooks.getMomEl() : null;
    }

    function enterMomBelly() {
      const momEl = getMomEl();
      if (!momEl || !momEl.isConnected) return false;
      bellyState = 'inBelly';
      isRolling = false;
      ballistic = false;
      perchTarget = null;
      wrap.style.opacity = '1';
      wrap.style.pointerEvents = 'auto';
      wrap.style.zIndex = '48';
      bubble.classList.remove('kick');
      bubble.classList.add('in-belly');
      applyCurrentSize();
      syncBellyPosition();
      hooks.onMomReact && hooks.onMomReact('heart');
      hooks.onHitboxDirty && hooks.onHitboxDirty();
      return true;
    }

    function syncBellyPosition() {
      if (bellyState !== 'inBelly') return false;
      const momEl = getMomEl();
      if (!momEl || !momEl.isConnected) {
        popOutOfMom();
        return false;
      }
      const mr = momEl.getBoundingClientRect();
      // Always use the true scale instead of mr.height/96 (rotated bounding box swells & causes vertical jitter!)
      const momScale = currentScale;
      const momCx = Math.round(mr.left + mr.width / 2);
      const isOnGround = (window.innerHeight - mr.bottom) < 28;
      const bellyCy = isOnGround
        ? Math.round(window.innerHeight - 21 * momScale)
        : Math.round(mr.bottom - 21 * momScale);
      const bs = bellySizePx();
      const vw = Math.max(400, window.innerWidth);
      const homeCx = vw - 16 - bs / 2;
      const homeCy = window.innerHeight - 8 - bs / 2;
      rollOffsetX = Math.round(Math.max(minOffX(), Math.min(0, momCx - homeCx)));
      offsetY = Math.round(Math.min(0, Math.max(minOffY(), bellyCy - homeCy)));
      rollAngle = 0;
      applyPos();
      return true;
    }

    function popOutOfMom() {
      const momEl = getMomEl();
      bellyState = 'out';
      clearTimeout(bellyPressTimer);
      wrap.style.opacity = '1';
      wrap.style.pointerEvents = 'auto';
      wrap.style.zIndex = '12';
      bubble.classList.remove('in-belly');
      bubble.style.animation = '';
      bubble.style.opacity = '';
      bubble.style.boxShadow = '';
      applyCurrentSize();
      if (momEl && momEl.isConnected) {
        const mr = momEl.getBoundingClientRect();
        const vw = Math.max(400, window.innerWidth);
        const homeRight = vw - 16 - 27;
        const momCx = mr.left + mr.width / 2;
        rollOffsetX = Math.max(minOffX(), Math.min(0, momCx - homeRight));
        offsetY = 0;
        const goLeft = (momCx > vw * 0.45);
        rollTargetX = Math.max(minOffX(), Math.min(0, rollOffsetX + (goLeft ? -1 : 1) * vw * (0.18 + Math.random() * 0.22)));
        rollSpeed = 7.5;
        isRolling = true;
      }
      applyPos();
      triggerKick(true);
      hooks.onMomReact && hooks.onMomReact('wave');
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    }

    // Drag & ballistic physics
    let dragging = false;
    let dragPointerId = null;
    let downX = 0;
    let downY = 0;
    let downAt = 0;
    let startOffX = 0;
    let startOffY = 0;
    let lastPX = 0;
    let lastPY = 0;
    let lastPT = 0;
    let vx = 0;
    let vy = 0;
    let ballistic = false;
    let launchMode = false;
    let launchRaf = 0;

    function minOffX() {
      return -Math.max(200, window.innerWidth - 84);
    }

    function minOffY() {
      return -Math.max(200, window.innerHeight - 76);
    }

    function applyPos() {
      rollOffsetX = Math.max(minOffX(), Math.min(0, rollOffsetX));
      offsetY = Math.max(minOffY(), Math.min(0, offsetY));
      wrap.style.transform = `translate(${rollOffsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px)`;
      bubble.style.transform = `rotate(${rollAngle.toFixed(1)}deg)`;
    }

    function willCollideAt(nextCenterX, dirSign) {
      // Check ground-level pets & family members so 小不点 stops gently instead of overlapping!
      const actors = document.querySelectorAll('.ag-v2-mascot-actor, .ag-v2-mini-crab-canvas');
      const groundLine = window.innerHeight - 90;
      const babyHalfR = 26;
      for (const el of actors) {
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        if (r.bottom < groundLine) continue; // ignore airborne or high-stacked pets
        const isMini = el.classList.contains('ag-v2-mini-crab-canvas');
        const cCx = r.left + r.width / 2;
        const petHalfR = isMini ? 20 : 28;
        const minGap = babyHalfR + petHalfR;
        const dist = nextCenterX - cCx;
        // Stop right when approaching from the travel direction
        if (dirSign < 0 && cCx < nextCenterX + 12 && dist < minGap && dist > -petHalfR) {
          return true;
        }
        if (dirSign > 0 && cCx > nextCenterX - 12 && -dist < minGap && -dist > -petHalfR) {
          return true;
        }
      }
      return false;
    }

    function refreshTooltip() {
      progress = calcProgress(dueDate);
      if (progress.daysLeft > 0) {
        tipTitle.textContent = `小不点 · ${progress.weeks}周+${progress.days}天`;
        tipSub.textContent = tempMsg || `还有 ${progress.daysLeft} 天就可以见面啦`;
        tipSize.textContent = `现在${progress.stageName}`;
      } else if (progress.daysLeft === 0) {
        tipTitle.textContent = `小不点 · 今天见面啦`;
        tipSub.textContent = tempMsg || `欢迎来到这个温暖的世界！`;
        tipSize.textContent = `小柒要当姐姐啦`;
      } else {
        tipTitle.textContent = `小不点 · 已见面 ${Math.abs(progress.daysLeft)} 天`;
        tipSub.textContent = tempMsg || `平安健康，快乐长大`;
        tipSize.textContent = `爱你的爸爸妈妈和姐姐`;
      }
      barFill.style.width = `${progress.pct.toFixed(1)}%`;
    }

    function spawnHearts(count = 2) {
      for (let i = 0; i < count; i++) {
        hearts.push({
          x: 20 + (Math.random() - 0.5) * 18,
          y: 16 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 0.45,
          vy: -(0.55 + Math.random() * 0.3),
          life: 0,
          maxLife: 28 + Math.floor(Math.random() * 12),
        });
      }
    }

    function triggerKick(withMessage = true) {
      if (bellyState !== 'inBelly') {
        bubble.classList.remove('kick');
        void bubble.offsetWidth;
        bubble.classList.add('kick');
      }
      spawnHearts(withMessage ? 3 : 1);

      if (withMessage) {
        tempMsg = KICK_MESSAGES[msgIdx % KICK_MESSAGES.length];
        msgIdx++;
        refreshTooltip();
        wrap.classList.add('show-tip');
        clearTimeout(tempMsgTimer);
        tempMsgTimer = setTimeout(() => {
          tempMsg = '';
          wrap.classList.remove('show-tip');
          refreshTooltip();
        }, 2800);
        hooks.onSfx && hooks.onSfx('baby');
      }
    }

    function drawFrame() {
      ctx.clearRect(0, 0, 40, 40);
      const grid = progress.grid;
      const px = progress.stage <= 1 ? 3 : 2;
      const w = grid[0].length * px;
      const h = grid.length * px;
      // Steady gentle center when nestled on Mom's tummy (no jitter/bounce!)
      const isInBelly = bellyState === 'inBelly';
      const swayX = isInBelly ? 0 : Math.sin(tick * 0.14) * 1.1;
      const swayY = isInBelly ? 0 : Math.cos(tick * 0.18) * 1.0;
      const ox = (40 - w) / 2 + swayX;
      const oy = (40 - h) / 2 + swayY + 1;
      drawGrid(ctx, grid, ox, oy, px);

      if (!isInBelly && (tick % 24) < 6) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        drawGrid(ctx, MINI_HEART, 27, 5, 2);
        ctx.restore();
      }

      for (let i = hearts.length - 1; i >= 0; i--) {
        const f = hearts[i];
        f.life++;
        if (f.life >= f.maxLife) {
          hearts.splice(i, 1);
          continue;
        }
        f.x += f.vx;
        f.y += f.vy;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - f.life / f.maxLife);
        drawGrid(ctx, MINI_HEART, f.x, f.y, 2);
        ctx.restore();
      }
    }

    // ==================== Drag & Throw Handlers ====================
    wrap.addEventListener('pointerdown', (e) => {
      if (!enabled || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (bellyState === 'inBelly') {
        // Short tap -> gentle message; long-press (~0.42s) -> pop right out to roll freely!
        let released = false;
        clearTimeout(bellyPressTimer);
        bellyPressTimer = setTimeout(() => {
          if (!released && bellyState === 'inBelly') {
            released = true;
            popOutOfMom();
            hooks.onSfx && hooks.onSfx('baby');
          }
        }, 420);
        const onUp = () => {
          clearTimeout(bellyPressTimer);
          if (!released && bellyState === 'inBelly') {
            triggerKick(true);
          }
          window.removeEventListener('pointerup', onUp, true);
          window.removeEventListener('pointercancel', onUp, true);
        };
        window.addEventListener('pointerup', onUp, true);
        window.addEventListener('pointercancel', onUp, true);
        return;
      }
      dragging = true;
      ballistic = false;
      isRolling = false;
      perchTarget = null;
      wrap.style.zIndex = '56';
      dragPointerId = e.pointerId;
      wrap.setPointerCapture && wrap.setPointerCapture(e.pointerId);
      downX = e.clientX;
      downY = e.clientY;
      downAt = performance.now();
      startOffX = rollOffsetX;
      startOffY = offsetY;
      lastPX = e.clientX;
      lastPY = e.clientY;
      lastPT = downAt;
      vx = 0;
      vy = 0;
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    });

    wrap.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== dragPointerId) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastPT);
      vx = ((e.clientX - lastPX) / dt) * 16;
      vy = ((e.clientY - lastPY) / dt) * 16;
      lastPX = e.clientX;
      lastPY = e.clientY;
      lastPT = now;
      rollOffsetX = startOffX + (e.clientX - downX);
      offsetY = startOffY + (e.clientY - downY);
      rollAngle += vx * 1.6;
      applyPos();
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    });

    function onPointerEnd(e) {
      if (!dragging || e.pointerId !== dragPointerId) return;
      dragging = false;
      try { wrap.releasePointerCapture && wrap.releasePointerCapture(e.pointerId); } catch {}
      dragPointerId = null;
      wrap.style.zIndex = '12';

      const dt = performance.now() - downAt;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dt < 260 && dist < 10) {
        triggerKick(true);
      } else {
        // Check if dropped onto Mom's body -> tuck 小不点 visibly RIGHT IN FRONT of Mom's tummy!
        const momEl = getMomEl();
        if (momEl && momEl.isConnected) {
          const mr = momEl.getBoundingClientRect();
          const br = wrap.getBoundingClientRect();
          const bCx = br.left + br.width / 2;
          const bCy = br.top + br.height / 2;
          const mCx = mr.left + mr.width / 2;
          if (Math.abs(bCx - mCx) <= 44 && bCy >= mr.top + 8 && bCy <= mr.bottom + 8) {
            enterMomBelly();
            return;
          }
        }
        if (offsetY < -4 || Math.abs(vx) > 2.2 || vy < -2) {
          vx = Math.max(-12, Math.min(12, vx * 0.85));
          vy = Math.max(-14, Math.min(4, vy * 0.78));
          ballistic = true;
        }
      }
      nextRollAt = performance.now() + 10000 + Math.random() * 18000;
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    }

    wrap.addEventListener('pointerup', onPointerEnd);
    wrap.addEventListener('pointercancel', onPointerEnd);

    wrap.addEventListener('pointerenter', () => {
      hovering = true;
      isRolling = false;
      rollSpeed = 0;
      refreshTooltip();
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    });

    wrap.addEventListener('pointerleave', () => {
      hovering = false;
      nextRollAt = performance.now() + 10000 + Math.random() * 18000;
    });

    function updateBreathingGlow(now, deep) {
      const breath = 0.5 + 0.5 * Math.sin((now / 3800) * Math.PI * 2);
      bubble.style.animation = 'none';
      const minOp = deep ? 0.18 : 0.62;
      bubble.style.opacity = (minOp + (1 - minOp) * breath).toFixed(3);
      const blurOuter = (deep ? (2 + 22 * breath) : (2 + 12 * breath)).toFixed(1);
      const spreadOuter = ((deep ? 6 : 2) * breath).toFixed(1);
      const alphaOuter = (deep ? (0.12 + 0.86 * breath) : (0.08 + 0.42 * breath)).toFixed(2);
      bubble.style.boxShadow =
        `0 0 ${blurOuter}px ${spreadOuter}px rgba(255, 160, 196, ${alphaOuter}), ` +
        `0 0 ${(deep ? (2 + 8 * breath) : (1 + 4 * breath)).toFixed(1)}px rgba(255, 232, 240, ${(deep ? (0.20 + 0.78 * breath) : (0.12 + 0.40 * breath)).toFixed(2)}), ` +
        `inset 0 0 ${(2 + 10 * breath).toFixed(1)}px rgba(255, 255, 255, ${(deep ? (0.18 + 0.72 * breath) : (0.14 + 0.46 * breath)).toFixed(2)})`;
    }

    const animTimer = setInterval(() => {
      if (!enabled) return;
      tick++;
      const now = performance.now();

      // Always keep the gentle breathing glow alive everywhere (in belly or roaming freely!)
      updateBreathingGlow(now, bellyState === 'inBelly');

      if (dragging) {
        drawFrame();
        return;
      }

      // MUST run BEFORE `if (ballistic || offsetY < 0)`!
      // Otherwise negative offsetY (being up on Mom's belly) triggered gravity fall -> ground -> teleport loop!
      if (bellyState === 'inBelly') {
        ballistic = false;
        isRolling = false;
        vx = 0;
        vy = 0;
        syncBellyPosition();
        drawFrame();
        return;
      }

      // Perched at the very top of 叠罗汉!
      if (perchTarget && perchTarget.isConnected) {
        const tRect = perchTarget.getBoundingClientRect();
        const isMini = perchTarget.classList.contains('ag-v2-mini-crab-canvas');
        const isParent = perchTarget.classList.contains('lj-dad-actor') || perchTarget.classList.contains('lj-mom-actor');
        const isGirl = perchTarget.classList.contains('lj-girl-actor') && !isParent;
        const headH = isMini ? 26 : (isParent ? 68 : (isGirl ? 62 : 42));
        const vw = Math.max(400, window.innerWidth);
        const homeRight = vw - 16 - 27;
        const homeBottom = window.innerHeight - 8;
        const targetCx = tRect.left + tRect.width / 2;
        const targetBottom = Math.max(58, tRect.bottom - headH);
        rollOffsetX = Math.max(minOffX(), Math.min(0, targetCx - homeRight));
        offsetY = Math.min(0, Math.max(minOffY(), targetBottom - homeBottom));
        rollAngle = 0;
        wrap.style.zIndex = '55';
        applyPos();
        drawFrame();
        hooks.onHitboxDirty && hooks.onHitboxDirty();
        return;
      }
      if (perchTarget && !perchTarget.isConnected) {
        perchTarget = null;
        wrap.style.zIndex = '12';
      }

      // 60fps launch is driven by its own rAF loop so speed matches everyone else!
      if (launchMode) {
        drawFrame();
        return;
      }

      // Ballistic fall & bounce after drag/throw
      if (ballistic || offsetY < 0) {
        vy += 0.9;
        rollOffsetX += vx;
        offsetY += vy;
        rollAngle += vx * 5.2;
        if (rollOffsetX < minOffX()) { rollOffsetX = minOffX(); vx = Math.abs(vx) * 0.6; }
        if (rollOffsetX > 0) { rollOffsetX = 0; vx = -Math.abs(vx) * 0.6; }
        if (offsetY < minOffY()) {
          offsetY = minOffY();
          vy = Math.abs(vy) * 0.45;
        }
        if (offsetY >= 0) {
          offsetY = 0;
          if (Math.abs(vy) > 3.2) {
            vy = -vy * 0.36;
            vx *= 0.65;
          } else {
            vy = 0;
            vx = 0;
            ballistic = false;
            nextRollAt = now + 10000 + Math.random() * 18000;
          }
        }
        applyPos();
        drawFrame();
        hooks.onHitboxDirty && hooks.onHitboxDirty();
        return;
      }

      // Occasional playful roll across the screen width (6%–40% per burst, random speed!)
      // Automatically brakes & stops gently when meeting any character or pet!
      if (!hovering) {
        const vw = Math.max(400, window.innerWidth);
        const minX = minOffX();
        if (!isRolling && now >= nextRollAt) {
          const dist = vw * (0.06 + Math.random() * 0.34);
          const canLeft = (rollOffsetX - minX) >= Math.max(40, dist * 0.6);
          const canRight = (0 - rollOffsetX) >= Math.max(40, dist * 0.6);
          let dir = Math.random() < 0.5 ? -1 : 1;
          if (dir < 0 && !canLeft) dir = 1;
          if (dir > 0 && !canRight) dir = -1;
          rollTargetX = Math.max(minX, Math.min(0, rollOffsetX + dir * dist));
          rollSpeed = 3.2 + Math.random() * 8.0;
          isRolling = true;
        }
        if (isRolling) {
          const delta = rollTargetX - rollOffsetX;
          const dirSign = Math.sign(delta) || -1;
          const step = dirSign * Math.max(2.0, Math.min(rollSpeed, Math.abs(delta) * 0.16));
          const homeRight = vw - 16 - 27;
          const nextCx = homeRight + rollOffsetX + step;

          if (willCollideAt(nextCx, dirSign)) {
            // Gently stop right next to the character/pet and give a sweet wiggle!
            isRolling = false;
            nextRollAt = now + 10000 + Math.random() * 18000;
            triggerKick(false);
          } else if (Math.abs(delta) <= rollSpeed * 0.6) {
            rollOffsetX = rollTargetX;
            isRolling = false;
            nextRollAt = now + 10000 + Math.random() * 18000;
          } else {
            rollOffsetX = Math.max(minX, Math.min(0, rollOffsetX + step));
            rollAngle += step * 6.8;
          }
          applyPos();
          hooks.onHitboxDirty && hooks.onHitboxDirty();
        }
      }

      if (!isRolling && tick % 160 === 0 && Math.random() < 0.72) {
        triggerKick(false);
      }
      drawFrame();
    }, 40);

    const dateTimer = setInterval(refreshTooltip, 3600000);

    refreshTooltip();
    applyCurrentSize();
    drawFrame();

    return {
      el: wrap,
      setScale(s) {
        currentScale = Math.max(0.75, Math.min(1.5, Number(s) || 1.25));
        applyCurrentSize();
        if (bellyState === 'inBelly') syncBellyPosition();
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      syncBellyPosition() {
        syncBellyPosition();
      },
      setEnabled(on) {
        enabled = !!on;
        wrap.style.display = enabled ? 'flex' : 'none';
        if (enabled) {
          refreshTooltip();
          drawFrame();
        } else {
          perchTarget = null;
        }
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      setDueDate(str) {
        dueDate = str || DEFAULT_DUE;
        refreshTooltip();
        drawFrame();
      },
      nudge() {
        if (!enabled) return;
        if (bellyState === 'inBelly') popOutOfMom();
        else triggerKick(true);
      },
      coaxOut() {
        if (!enabled) return false;
        if (bellyState === 'inBelly') {
          popOutOfMom();
          return true;
        }
        return false;
      },
      isInBelly() {
        return bellyState === 'inBelly';
      },
      perchOn(targetEl) {
        if (!enabled || !targetEl) return;
        if (bellyState === 'inBelly') {
          bellyState = 'out';
          wrap.style.opacity = '1';
          wrap.style.pointerEvents = 'auto';
          bubble.classList.remove('in-belly');
          bubble.style.animation = '';
          bubble.style.opacity = '';
          bubble.style.boxShadow = '';
          applyCurrentSize();
        }
        isRolling = false;
        ballistic = false;
        rollSpeed = 0;
        perchTarget = targetEl;
        wrap.style.zIndex = '55';
        triggerKick(false);
      },
      dismount() {
        if (!perchTarget) return;
        perchTarget = null;
        wrap.style.zIndex = '12';
        ballistic = true;
        launchMode = false;
        vy = -4.2;
        vx = (Math.random() < 0.5 ? -1 : 1) * 3.0;
        nextRollAt = performance.now() + 2600 + Math.random() * 2600;
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      launch() {
        if (!enabled || bellyState === 'inBelly') return;
        if (launchRaf) {
          cancelAnimationFrame(launchRaf);
          launchRaf = 0;
        }
        perchTarget = null;
        isRolling = false;
        ballistic = true;
        launchMode = true;
        wrap.style.zIndex = '58';
        const travel = Math.abs(minOffY());
        vy = -Math.sqrt(2 * 0.68 * travel) * (0.96 + Math.random() * 0.08);
        vx = (Math.random() - 0.5) * 1.8;
        nextRollAt = performance.now() + 3600 + Math.random() * 2800;
        triggerKick(false);
        hooks.onHitboxDirty && hooks.onHitboxDirty();

        const stepLaunch = () => {
          if (!enabled || !launchMode || dragging || bellyState === 'inBelly') {
            launchMode = false;
            launchRaf = 0;
            if (!dragging && bellyState !== 'inBelly') wrap.style.zIndex = '12';
            return;
          }
          vy += 0.68;
          rollOffsetX += vx;
          offsetY += vy;
          rollAngle += vx * 2.8;
          if (rollOffsetX < minOffX()) { rollOffsetX = minOffX(); vx = Math.abs(vx) * 0.5; }
          if (rollOffsetX > 0) { rollOffsetX = 0; vx = -Math.abs(vx) * 0.5; }
          if (offsetY <= minOffY()) {
            offsetY = minOffY();
            vy = Math.abs(vy) * 0.35;
          }
          if (offsetY >= 0 && vy > 0) {
            offsetY = 0;
            if (Math.abs(vy) > 4.2) {
              vy = -vy * 0.36;
              vx *= 0.65;
            } else {
              vy = 0;
              vx = 0;
              ballistic = false;
              launchMode = false;
              launchRaf = 0;
              rollAngle = 0;
              wrap.style.zIndex = '12';
              applyPos();
              hooks.onHitboxDirty && hooks.onHitboxDirty();
              return;
            }
          }
          applyPos();
          hooks.onHitboxDirty && hooks.onHitboxDirty();
          launchRaf = requestAnimationFrame(stepLaunch);
        };
        launchRaf = requestAnimationFrame(stepLaunch);
      },
      scatterTo(ratio) {
        if (!enabled || bellyState === 'inBelly') return;
        perchTarget = null;
        isRolling = false;
        ballistic = false;
        wrap.style.zIndex = '12';
        const vw = Math.max(400, window.innerWidth);
        const homeRight = vw - 16 - 27;
        const targetX = vw * Math.max(0.06, Math.min(0.94, ratio));
        rollOffsetX = Math.round(Math.max(minOffX(), Math.min(0, targetX - homeRight)));
        offsetY = 0;
        rollAngle = 0;
        applyPos();
        nextRollAt = performance.now() + 4500 + Math.random() * 4000;
        hooks.onHitboxDirty && hooks.onHitboxDirty();
      },
      getRect() {
        if (!enabled) return null;
        const r = wrap.getBoundingClientRect();
        return (r.width > 0 && r.height > 0) ? r : null;
      },
      dispose() {
        clearInterval(animTimer);
        clearInterval(dateTimer);
        clearTimeout(tempMsgTimer);
        wrap.remove();
      },
    };
  }

  root.__ljBabyPet = { mountBabyPet };
})(typeof globalThis !== 'undefined' ? globalThis : window);
