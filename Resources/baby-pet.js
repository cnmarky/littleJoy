// LittleJoy Custom Companion: 小不点 (Baby growing quietly in mom's belly!)
// Computes real-time gestational age from dueDate (default 2027-06-27)
// and evolves through 5 gentle pixel stages with heartbeat, kicks & warm tooltip.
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

  // Stage 2: Little lemon (12-16w) - current 13w+3d!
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

    // Inject crisp minimal styles once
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
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transform-origin: center bottom;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lj-baby-wrap:hover {
          transform: scale(1.08);
          z-index: 30;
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
        .lj-baby-tip {
          position: absolute;
          right: -2px;
          bottom: 58px;
          width: max-content;
          max-width: 224px;
          padding: 9px 12px;
          border-radius: 12px;
          background: rgba(18, 20, 26, 0.88);
          border: 1px solid rgba(255, 205, 205, 0.24);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.36);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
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
          font-size: 12px;
          font-weight: 600;
          color: #ffd6df;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .lj-baby-tip-sub {
          margin-top: 3px;
          font-size: 11px;
          color: rgba(248, 244, 242, 0.84);
        }
        .lj-baby-tip-size {
          margin-top: 2px;
          font-size: 10.5px;
          color: rgba(255, 208, 218, 0.72);
        }
        .lj-baby-bar {
          margin-top: 6px;
          width: 100%;
          height: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          overflow: hidden;
        }
        .lj-baby-bar-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #ff9fb8, #ffd1a6);
          transition: width 0.35s ease;
        }
        @keyframes ljBabyBreathe {
          0%, 100% { transform: scale(1) translateY(0px); }
          50% { transform: scale(1.035) translateY(-2px); }
        }
        @keyframes ljBabyKick {
          0% { transform: scale(1) rotate(0deg); }
          25% { transform: scale(1.10) rotate(-5deg) translateY(-4px); }
          50% { transform: scale(1.04) rotate(4deg) translateY(-2px); }
          75% { transform: scale(1.06) rotate(-2deg); }
          100% { transform: scale(1) rotate(0deg); }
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

    function refreshTooltip() {
      progress = calcProgress(dueDate);
      if (progress.daysLeft > 0) {
        tipTitle.textContent = `小不点 · ${progress.weeks}周+${progress.days}天`;
        tipSub.textContent = tempMsg || `还有 ${progress.daysLeft} 天就可以见面啦`;
        tipSize.textContent = `现在${progress.stageName} · 预产期 ${progress.dueStr}`;
      } else if (progress.daysLeft === 0) {
        tipTitle.textContent = `小不点 · 今天见面啦`;
        tipSub.textContent = tempMsg || `预产期到了，欢迎来到世界！`;
        tipSize.textContent = `小柒要当姐姐啦`;
      } else {
        tipTitle.textContent = `小不点 · 已见面 ${Math.abs(progress.daysLeft)} 天`;
        tipSub.textContent = tempMsg || `平安健康，快乐长大`;
        tipSize.textContent = `生日 ${progress.dueStr}`;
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
      bubble.classList.remove('kick');
      void bubble.offsetWidth;
      bubble.classList.add('kick');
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
      const swayX = Math.sin(tick * 0.14) * 1.1;
      const swayY = Math.cos(tick * 0.18) * 1.0;
      const ox = (40 - w) / 2 + swayX;
      const oy = (40 - h) / 2 + swayY + 1;
      drawGrid(ctx, grid, ox, oy, px);

      // Subtle rhythmic heartbeat pixel heart in top-right of bubble
      if ((tick % 24) < 6) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        drawGrid(ctx, MINI_HEART, 27, 5, 2);
        ctx.restore();
      }

      // Floating click hearts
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

    wrap.addEventListener('pointerdown', (e) => {
      if (!enabled) return;
      e.preventDefault();
      e.stopPropagation();
      triggerKick(true);
    });

    wrap.addEventListener('pointerenter', () => {
      refreshTooltip();
      hooks.onHitboxDirty && hooks.onHitboxDirty();
    });

    const animTimer = setInterval(() => {
      if (!enabled) return;
      tick++;
      // Gentle occasional spontaneous wiggle / kick
      if (tick % 160 === 0 && Math.random() < 0.72) {
        triggerKick(false);
      }
      drawFrame();
    }, 80);

    // Refresh gestational age daily / hourly
    const dateTimer = setInterval(refreshTooltip, 3600000);

    refreshTooltip();
    drawFrame();

    return {
      el: wrap,
      setEnabled(on) {
        enabled = !!on;
        wrap.style.display = enabled ? 'flex' : 'none';
        if (enabled) {
          refreshTooltip();
          drawFrame();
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
        triggerKick(true);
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
