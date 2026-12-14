// ============================================================================
// GAIA MONOLITH v2.0 — Gerador Procedural de Texturas (2D Satélite + 3D Walk)
// 100% Offline: cria padrões de pedra, tijolo, vidro, madeira, neon e nuvens
// ============================================================================

window.GM = window.GM || {};

GM.Textures = {
  patterns: {},
  initialized: false,

  init(ctx) {
    if (this.initialized) return;
    this.initialized = true;

    this.patterns.stone    = this.makeBrickPattern(ctx, '#7b8798', '#5c6675', '#3e4652', 24, 16);
    this.patterns.brick    = this.makeBrickPattern(ctx, '#994b34', '#7a3724', '#4d2318', 20, 12);
    this.patterns.marble   = this.makeMarblePattern(ctx);
    this.patterns.wood     = this.makeWoodPattern(ctx);
    this.patterns.glass    = this.makeGlassPattern(ctx);
    this.patterns.cyber    = this.makeCyberPattern(ctx);
    this.patterns.space    = this.makeSpacePattern(ctx);
    this.patterns.cobble   = this.makeCobblePattern(ctx);
    this.patterns.roofTile = this.makeBrickPattern(ctx, '#b93829', '#94281b', '#5c1710', 14, 10);
    this.patterns.thatch   = this.makeThatchPattern(ctx);
    this.patterns.asphalt  = this.makeAsphaltPattern(ctx);
  },

  makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  },

  makeBrickPattern(targetCtx, c1, c2, mortar, w, h) {
    const c = this.makeCanvas(w, h);
    const g = c.getContext('2d');
    g.fillStyle = mortar;
    g.fillRect(0, 0, w, h);
    const halfH = h / 2;
    g.fillStyle = c1; g.fillRect(1, 1, w / 2 - 2, halfH - 2);
    g.fillStyle = c2; g.fillRect(w / 2 + 1, 1, w / 2 - 2, halfH - 2);
    g.fillStyle = c2; g.fillRect(1 - w / 4, halfH + 1, w / 2 - 2, halfH - 2);
    g.fillStyle = c1; g.fillRect(w / 4 + 1, halfH + 1, w / 2 - 2, halfH - 2);
    g.fillStyle = c2; g.fillRect(w * 0.75 + 1, halfH + 1, w / 2 - 2, halfH - 2);
    // Micro grão
    for (let i = 0; i < 18; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      g.fillRect((i * 7) % w, (i * 5) % h, 2, 2);
    }
    return targetCtx.createPattern(c, 'repeat');
  },

  makeMarblePattern(targetCtx) {
    const c = this.makeCanvas(24, 24);
    const g = c.getContext('2d');
    g.fillStyle = '#e2e8f0'; g.fillRect(0, 0, 24, 24);
    g.fillStyle = '#cbd5e1';
    g.fillRect(0, 0, 24, 2);
    g.fillRect(0, 12, 24, 1);
    g.fillRect(6, 0, 2, 24);
    g.fillRect(18, 0, 2, 24);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(8, 2, 8, 9);
    return targetCtx.createPattern(c, 'repeat');
  },

  makeWoodPattern(targetCtx) {
    const c = this.makeCanvas(20, 20);
    const g = c.getContext('2d');
    g.fillStyle = '#8f5e34'; g.fillRect(0, 0, 20, 20);
    g.fillStyle = '#754a26';
    for (let y = 0; y < 20; y += 5) g.fillRect(0, y, 20, 1.5);
    g.fillStyle = 'rgba(255,220,170,0.12)';
    g.fillRect(0, 2, 20, 1); g.fillRect(0, 12, 20, 1);
    return targetCtx.createPattern(c, 'repeat');
  },

  makeGlassPattern(targetCtx) {
    const c = this.makeCanvas(24, 28);
    const g = c.getContext('2d');
    g.fillStyle = '#1e293b'; g.fillRect(0, 0, 24, 28);
    // Reflexo diagonal suave do céu
    const grd = g.createLinearGradient(0, 0, 24, 28);
    grd.addColorStop(0, '#38bdf8');
    grd.addColorStop(0.5, '#1d4ed8');
    grd.addColorStop(1, '#0f172a');
    g.fillStyle = grd;
    g.fillRect(2, 3, 8, 10);
    g.fillRect(14, 3, 8, 10);
    g.fillStyle = '#fef08a';
    g.fillRect(2, 16, 8, 9);
    g.fillStyle = '#334155';
    g.fillRect(14, 16, 8, 9);
    return targetCtx.createPattern(c, 'repeat');
  },

  makeCyberPattern(targetCtx) {
    const c = this.makeCanvas(24, 28);
    const g = c.getContext('2d');
    g.fillStyle = '#090e1c'; g.fillRect(0, 0, 24, 28);
    g.fillStyle = '#131d36'; g.fillRect(2, 2, 20, 24);
    g.fillStyle = '#22d3ee'; g.fillRect(4, 5, 16, 2);
    g.fillStyle = '#a855f7'; g.fillRect(4, 13, 10, 2);
    g.fillStyle = '#38bdf8'; g.fillRect(4, 20, 16, 2);
    return targetCtx.createPattern(c, 'repeat');
  },

  makeSpacePattern(targetCtx) {
    const c = this.makeCanvas(24, 24);
    const g = c.getContext('2d');
    g.fillStyle = '#e2e8f0'; g.fillRect(0, 0, 24, 24);
    g.fillStyle = '#cbd5e1'; g.fillRect(0, 11, 24, 2);
    g.fillStyle = '#38bdf8'; g.fillRect(4, 4, 16, 4);
    g.fillStyle = '#818cf8'; g.fillRect(6, 16, 12, 4);
    return targetCtx.createPattern(c, 'repeat');
  },

  makeCobblePattern(targetCtx) {
    const c = this.makeCanvas(16, 16);
    const g = c.getContext('2d');
    g.fillStyle = '#6b675e'; g.fillRect(0, 0, 16, 16);
    const stones = [
      [1, 1, 6, 6, '#9c968a'], [8, 1, 7, 5, '#868075'],
      [1, 8, 5, 7, '#827c70'], [7, 7, 8, 8, '#a6a094']
    ];
    for (const s of stones) {
      g.fillStyle = s[4]; g.fillRect(s[0], s[1], s[2], s[3]);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(s[0], s[1], s[2], 1);
    }
    return targetCtx.createPattern(c, 'repeat');
  },

  makeThatchPattern(targetCtx) {
    const c = this.makeCanvas(16, 16);
    const g = c.getContext('2d');
    g.fillStyle = '#a87c44'; g.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 3) {
      g.fillStyle = y % 6 === 0 ? '#c49658' : '#855f2e';
      g.fillRect(0, y, 16, 1.5);
    }
    g.fillStyle = 'rgba(255,240,190,0.15)';
    g.fillRect(2, 0, 1, 16); g.fillRect(10, 0, 1, 16);
    return targetCtx.createPattern(c, 'repeat');
  },

  makeAsphaltPattern(targetCtx) {
    const c = this.makeCanvas(16, 16);
    const g = c.getContext('2d');
    g.fillStyle = '#334155'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    g.fillRect(2, 3, 2, 2); g.fillRect(11, 12, 2, 2);
    g.fillStyle = 'rgba(15,23,42,0.28)';
    g.fillRect(7, 6, 2, 2); g.fillRect(13, 2, 2, 2);
    return targetCtx.createPattern(c, 'repeat');
  }
};
