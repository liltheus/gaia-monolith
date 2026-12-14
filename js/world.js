// ============================================================================
// GAIA MONOLITH v4.0 — Motor Planetário 440x264 (116.160 tiles!)
// 8 Formatos de Mapa + Gerador Customizável (Seed/Terra/Montanhas/Biomas),
// Monólito Calibrado, Fendas Temporais, Buracos Negros, Tsunamis e Bake Parcial
// ============================================================================

window.GM = window.GM || {};

GM.World = class World {
  constructor(w = GM.CONFIG.GRID_W, h = GM.CONFIG.GRID_H) {
    this.w = w;
    this.h = h;
    this.size = w * h;

    this.elevation  = new Float32Array(this.size);
    this.moisture   = new Float32Array(this.size);
    this.temp       = new Float32Array(this.size);
    this.biome      = new Uint8Array(this.size);
    this.biomeLock  = new Uint8Array(this.size);
    this.ores       = new Uint8Array(this.size);
    this.farms      = new Uint8Array(this.size);
    this.walls      = new Uint8Array(this.size);
    this.roads      = new Uint8Array(this.size);
    this.fire       = new Float32Array(this.size);
    this.radiation  = new Float32Array(this.size);
    this.pollution  = new Float32Array(this.size);
    this.cityOwner  = new Int16Array(this.size);

    this.year = -2500;
    this.month = 0;
    this.tickCount = 0;
    this.co2 = 285;
    this.ash = 0;
    this.sunIntensity = 1.0;
    this.seaOffset = 0.0;
    this.baseSea = 0.28;
    this.seaLevel = 0.28;
    this.globalTemp = 14.5;
    this.worldAgeIdx = 0;
    this.autoAge = true;
    this.ageTimer = 0;
    this.weatherState = 'Limpo'; // 'Limpo' | 'Chuva' | 'Tempestade' | 'Nevasca' | 'Onda de Calor'
    this.weatherTimer = 80;
    this.disasterTimer = 180;
    this.climateCycleTemp = 0;
    this.mapPreset = 'earth';
    this.genOpts = { seed: 0, landAmount: 65, mountains: 50, exoticBiomes: 18 };

    this.laws = { ...GM.DEFAULT_LAWS };

    this.monoliths = [];
    this.volcanoes = [];
    this.tornadoes = [];
    this.timeRifts = [];   // { id, x, y, life, timer }
    this.blackHoles = [];  // { x, y, life, r }
    this.tsunamis = [];    // { x, y, vx, vy, width, life }
    this.nextMonolithId = 1;
    this.nextRiftId = 1;

    this.history = [];
    this.terrainDirty = true;
    this.terrainFullDirty = true;
    this.borderDirty = true;
    this.dirtyRect = null; // { x0, y0, x1, y1 } para repintar só a área do pincel em <1ms!
    this.seed = Math.floor(Math.random() * 999999);
  }

  idx(x, y) { return y * this.w + x; }
  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }

  markDirtyRect(x0, y0, x1, y1) {
    this.terrainDirty = true;
    const rx0 = Math.max(0, Math.floor(x0) - 1);
    const ry0 = Math.max(0, Math.floor(y0) - 1);
    const rx1 = Math.min(this.w - 1, Math.ceil(x1) + 1);
    const ry1 = Math.min(this.h - 1, Math.ceil(y1) + 1);
    if (!this.dirtyRect) {
      this.dirtyRect = { x0: rx0, y0: ry0, x1: rx1, y1: ry1 };
    } else {
      this.dirtyRect.x0 = Math.min(this.dirtyRect.x0, rx0);
      this.dirtyRect.y0 = Math.min(this.dirtyRect.y0, ry0);
      this.dirtyRect.x1 = Math.max(this.dirtyRect.x1, rx1);
      this.dirtyRect.y1 = Math.max(this.dirtyRect.y1, ry1);
    }
  }

  markDirty(cx, cy, rad = 2) {
    this.markDirtyRect(cx - rad, cy - rad, cx + rad, cy + rad);
  }

  markFullDirty() {
    this.terrainDirty = true;
    this.terrainFullDirty = true;
    this.borderDirty = true;
    this.dirtyRect = null;
  }

  hash2(ix, iy) {
    let n = (ix * 374761393 + iy * 668265263 + this.seed * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  smoothNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = this.hash2(ix, iy);
    const b = this.hash2(ix + 1, iy);
    const c = this.hash2(ix, iy + 1);
    const d = this.hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  fbm(x, y, octaves = 4) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += this.smoothNoise(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  generate(preset = 'earth', opts = null) {
    this.mapPreset = preset;
    const o = { ...this.genOpts, ...(opts || {}) };
    this.randomSubStyle = null;
    let activePreset = preset;
    if (preset === 'random') {
      const pool = ['random_organic', 'random_organic', 'archipelago', 'pangea', 'twin_worlds', 'mosaic', 'cultivation', 'ring', 'earth'];
      activePreset = pool[Math.floor(Math.random() * pool.length)];
      this.randomSubStyle = activePreset;
      if (!opts || opts.seed == null) o.seed = 0;
      o.landAmount = 38 + Math.floor(Math.random() * 40);
      o.mountains = 25 + Math.floor(Math.random() * 65);
      o.exoticBiomes = 10 + Math.floor(Math.random() * 26);
    }
    this.genOpts = o;
    this.seed = (o.seed && o.seed > 0) ? (o.seed | 0) : Math.floor(1 + Math.random() * 999999);
    this.year = -2500;
    this.month = 0;
    this.tickCount = 0;
    this.co2 = 285;
    this.ash = 0;
    this.sunIntensity = 1.0;
    this.seaOffset = 0.0;
    // Slider landAmount (25..95): mais terra -> nível do mar mais baixo!
    this.baseSea = activePreset === 'flatland' ? 0.04 : Math.max(0.14, Math.min(0.46, 0.50 - (o.landAmount / 100) * 0.34));
    this.seaLevel = this.baseSea;
    this.worldAgeIdx = 0;
    this.ageTimer = 0;

    this.monoliths = [];
    this.volcanoes = [];
    this.tornadoes = [];
    this.timeRifts = [];
    this.blackHoles = [];
    this.tsunamis = [];
    this.history = [];

    this.fire.fill(0);
    this.radiation.fill(0);
    this.pollution.fill(0);
    this.biomeLock.fill(0);
    this.ores.fill(0);
    this.farms.fill(0);
    this.walls.fill(0);
    this.roads.fill(0);
    this.cityOwner.fill(-1);

    const mtnMult = 0.55 + (o.mountains / 100) * 0.9;
    const randBlobs = [];
    if (activePreset === 'random_organic') {
      const cnt = 5 + Math.floor(Math.random() * 7);
      for (let k = 0; k < cnt; k++) {
        randBlobs.push({
          x: 0.14 + Math.random() * 0.72,
          y: 0.16 + Math.random() * 0.68,
          rx: 0.08 + Math.random() * 0.18,
          ry: 0.08 + Math.random() * 0.18,
          h: 0.42 + Math.random() * 0.24
        });
      }
    }

    const earthBlobs = [
      { x: 0.18, y: 0.26, rx: 0.135, ry: 0.14, h: 0.49 },
      { x: 0.12, y: 0.18, rx: 0.085, ry: 0.075, h: 0.41 },
      { x: 0.22, y: 0.40, rx: 0.048, ry: 0.07, h: 0.35 },
      { x: 0.34, y: 0.14, rx: 0.055, ry: 0.07, h: 0.43 },
      { x: 0.28, y: 0.58, rx: 0.088, ry: 0.135, h: 0.50 },
      { x: 0.29, y: 0.74, rx: 0.048, ry: 0.10, h: 0.41 },
      { x: 0.44, y: 0.23, rx: 0.032, ry: 0.04, h: 0.35 },
      { x: 0.50, y: 0.25, rx: 0.094, ry: 0.088, h: 0.43 },
      { x: 0.50, y: 0.16, rx: 0.052, ry: 0.06, h: 0.39 },
      { x: 0.51, y: 0.48, rx: 0.110, ry: 0.132, h: 0.50 },
      { x: 0.54, y: 0.65, rx: 0.074, ry: 0.112, h: 0.45 },
      { x: 0.61, y: 0.66, rx: 0.026, ry: 0.05, h: 0.36 },
      { x: 0.68, y: 0.28, rx: 0.190, ry: 0.155, h: 0.53 },
      { x: 0.80, y: 0.37, rx: 0.100, ry: 0.108, h: 0.47 },
      { x: 0.69, y: 0.47, rx: 0.068, ry: 0.088, h: 0.43 },
      { x: 0.79, y: 0.53, rx: 0.075, ry: 0.068, h: 0.37 },
      { x: 0.89, y: 0.35, rx: 0.030, ry: 0.062, h: 0.37 },
      { x: 0.83, y: 0.70, rx: 0.095, ry: 0.094, h: 0.45 },
      { x: 0.92, y: 0.78, rx: 0.030, ry: 0.046, h: 0.36 },
      { x: 0.50, y: 0.96, rx: 0.48,  ry: 0.075, h: 0.40 },
    ];

    for (let y = 0; y < this.h; y++) {
      const ny = y / this.h;
      const lat = Math.abs(ny - 0.5) * 2;
      for (let x = 0; x < this.w; x++) {
        const nx = x / this.w;
        const i = this.idx(x, y);
        const n1 = this.fbm(nx * 8.2, ny * 5.8, 5);
        const n2 = this.fbm(nx * 19 + 31, ny * 13 + 17, 3);
        let elev = 0;

        if (activePreset === 'earth') {
          let cont = 0;
          for (let b = 0; b < earthBlobs.length; b++) {
            const bl = earthBlobs[b];
            const d2 = ((nx - bl.x) / bl.rx) ** 2 + ((ny - bl.y) / bl.ry) ** 2;
            if (d2 < 1.85) cont = Math.max(cont, bl.h * Math.exp(-d2 * 1.02));
          }
          const himalaya = Math.exp(-((nx - 0.70) ** 2 / 0.004 + (ny - 0.37) ** 2 / 0.0018)) * 0.36 * mtnMult;
          const andes    = Math.exp(-((nx - 0.245) ** 2 / 0.0005 + (ny - 0.62) ** 2 / 0.018)) * 0.30 * mtnMult;
          elev = cont * 0.92 + n1 * 0.40 + n2 * 0.11 + himalaya + andes - 0.05;
        } else if (activePreset === 'random_organic') {
          let cont = 0;
          for (let b = 0; b < randBlobs.length; b++) {
            const bl = randBlobs[b];
            const warpX = nx + (n2 - 0.5) * 0.08;
            const warpY = ny + (n1 - 0.5) * 0.08;
            const d2 = ((warpX - bl.x) / bl.rx) ** 2 + ((warpY - bl.y) / bl.ry) ** 2;
            if (d2 < 2.0) cont = Math.max(cont, bl.h * Math.exp(-d2 * 0.95));
          }
          const edgeFade = Math.pow(Math.max(Math.abs(nx - 0.5), Math.abs(ny - 0.5)) * 2, 4.5) * 0.30;
          elev = cont * 0.85 + n1 * 0.46 * mtnMult + n2 * 0.14 - 0.06 - edgeFade;
        } else if (activePreset === 'pangea') {
          const dist = Math.hypot((nx - 0.5) * 1.58, (ny - 0.5) * 1.82);
          elev = Math.max(0, 0.92 - dist * 0.52) * 0.76 + n1 * 0.44 * mtnMult + n2 * 0.12 - 0.08;
        } else if (activePreset === 'twin_worlds') {
          const dLeft  = Math.hypot((nx - 0.25) * 2.3, (ny - 0.5) * 1.62);
          const dRight = Math.hypot((nx - 0.75) * 2.3, (ny - 0.5) * 1.62);
          elev = Math.max(0, 0.90 - Math.min(dLeft, dRight) * 0.58) * 0.75 + n1 * 0.44 * mtnMult + n2 * 0.12 - 0.07;
        } else if (activePreset === 'ring') {
          // Grande Atol / Anel Continental com mar interior!
          const d = Math.hypot((nx - 0.5) * 1.9, (ny - 0.5) * 2.2);
          const ring = Math.exp(-Math.pow((d - 0.56) / 0.20, 2)) * 0.62;
          const centerIsle = Math.exp(-Math.pow(d / 0.16, 2)) * 0.58;
          elev = Math.max(ring, centerIsle) + n1 * 0.36 * mtnMult + n2 * 0.10 - 0.08;
        } else if (activePreset === 'cultivation') {
          // Continente Imortal de Cultivo: montanhas espirituais altíssimas e vales de rios!
          const dist = Math.hypot((nx - 0.5) * 1.5, (ny - 0.5) * 1.7);
          const peaks = Math.pow(n1, 1.5) * 0.72 * mtnMult;
          elev = Math.max(0, 0.85 - dist * 0.48) * 0.55 + peaks + n2 * 0.18 - 0.05;
        } else if (activePreset === 'flatland') {
          // Terra plana estilo Earth Simulator Flatland (0% oceano!)
          elev = 0.38 + n1 * 0.24 + n2 * 0.06;
        } else if (activePreset === 'mosaic') {
          const edge = Math.max(Math.abs(nx - 0.5), Math.abs(ny - 0.5)) * 2;
          elev = 0.24 + n1 * 0.66 * mtnMult + n2 * 0.18 - Math.pow(edge, 4) * 0.42;
        } else { // archipelago
          const edge = Math.max(Math.abs(nx - 0.5), Math.abs(ny - 0.5)) * 2;
          elev = 0.10 + n1 * 0.76 * mtnMult + n2 * 0.22 - Math.pow(edge, 3.2) * 0.36;
        }

        this.elevation[i] = Math.max(0.02, Math.min(0.99, elev));
        const moistNoise = this.fbm(nx * 5.8 + 90, ny * 5.8 + 40, 4);
        const latMoist = 0.58 - Math.exp(-Math.pow((lat - 0.36) / 0.16, 2)) * 0.32;
        this.moisture[i] = Math.max(0.05, Math.min(0.99, moistNoise * 0.62 + latMoist * 0.55));
      }
    }

    const riverCnt = activePreset === 'earth' ? 24 : (activePreset === 'random_organic' ? (16 + Math.floor(Math.random() * 14)) : 18);
    if (activePreset !== 'flatland') this.carveRivers(riverCnt);
    this.scatterOres();
    this.updateClimate(true);

    const exoticCnt = activePreset === 'mosaic' ? Math.max(36, o.exoticBiomes * 2) : (activePreset === 'cultivation' ? 30 : o.exoticBiomes);
    this.seedExoticBiomeRegions(exoticCnt, activePreset === 'cultivation');
    this.markFullDirty();
  }

  seedExoticBiomeRegions(count, cultivationBias = false) {
    const pool = cultivationBias
      ? [GM.BIOMES.SAKURA.id, GM.BIOMES.BAMBOO.id, GM.BIOMES.ENCHANTED.id, GM.BIOMES.CRYSTAL.id, GM.BIOMES.REDWOOD.id, GM.BIOMES.MUSHROOM.id]
      : [GM.BIOMES.SAKURA.id, GM.BIOMES.REDWOOD.id, GM.BIOMES.BAMBOO.id, GM.BIOMES.BADLANDS.id, GM.BIOMES.MUSHROOM.id, GM.BIOMES.ENCHANTED.id, GM.BIOMES.CRYSTAL.id, GM.BIOMES.SWAMP.id, GM.BIOMES.VOLCANIC_ASH.id, GM.BIOMES.CANDY.id];

    for (let k = 0; k < count; k++) {
      const bid = pool[k % pool.length];
      for (let tries = 0; tries < 40; tries++) {
        const cx = 12 + Math.floor(Math.random() * (this.w - 24));
        const cy = 16 + Math.floor(Math.random() * (this.h - 32));
        const ci = this.idx(cx, cy);
        if (this.elevation[ci] < this.seaLevel + 0.035 || this.elevation[ci] > 0.74) continue;
        const rad = 10 + Math.floor(Math.random() * 12);
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const x = cx + dx, y = cy + dy;
            if (!this.inBounds(x, y)) continue;
            const d = Math.hypot(dx, dy) + (this.smoothNoise(x * 0.18, y * 0.18) - 0.5) * 5.5;
            if (d > rad) continue;
            const i = this.idx(x, y);
            if (this.elevation[i] >= this.seaLevel + 0.02 && this.elevation[i] <= 0.72) {
              this.biome[i] = bid;
              this.biomeLock[i] = 1;
              if (bid === GM.BIOMES.BADLANDS.id && Math.random() < 0.05) this.ores[i] = Math.random() < 0.5 ? GM.ORES.GOLD : GM.ORES.IRON;
              if (bid === GM.BIOMES.CRYSTAL.id && Math.random() < 0.04) this.ores[i] = GM.ORES.MYTHRIL;
            }
          }
        }
        break;
      }
    }
  }

  carveRivers(count) {
    let created = 0;
    for (let tries = 0; tries < 280 && created < count; tries++) {
      let x = 8 + Math.floor(Math.random() * (this.w - 16));
      let y = 10 + Math.floor(Math.random() * (this.h - 20));
      if (this.elevation[this.idx(x, y)] < 0.60) continue;

      const visited = new Set();
      let steps = 0;
      while (steps < 105) {
        steps++;
        const i = this.idx(x, y);
        visited.add(i);
        this.elevation[i] = Math.min(this.elevation[i], this.seaLevel - 0.015);
        this.moisture[i] = 0.98;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (this.inBounds(x + dx, y + dy)) {
              const ni = this.idx(x + dx, y + dy);
              this.moisture[ni] = Math.min(0.98, this.moisture[ni] + 0.10);
            }
          }
        }
        let bestX = x, bestY = y, bestEl = 999;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx, ny = y + dy;
          if (!this.inBounds(nx, ny)) continue;
          const ni = this.idx(nx, ny);
          if (visited.has(ni)) continue;
          const el = this.elevation[ni] + Math.random() * 0.02;
          if (el < bestEl) { bestEl = el; bestX = nx; bestY = ny; }
        }
        if (bestX === x && bestY === y) break;
        x = bestX; y = bestY;
        if (this.elevation[this.idx(x, y)] < this.seaLevel - 0.04) break;
      }
      created++;
    }
  }

  scatterOres() {
    for (let i = 0; i < this.size; i++) {
      const el = this.elevation[i];
      if (el < this.seaLevel + 0.05 || el > 0.86) continue;
      const r = Math.random();
      if (el > 0.60) {
        if (r < 0.022) this.ores[i] = GM.ORES.GOLD;
        else if (r < 0.062) this.ores[i] = GM.ORES.IRON;
        else if (r < 0.105) this.ores[i] = GM.ORES.STONE;
      } else if (r < 0.006) {
        this.ores[i] = Math.random() < 0.22 ? GM.ORES.MYTHRIL : GM.ORES.STONE;
      }
    }
  }

  getAge() { return GM.WORLD_AGES[this.worldAgeIdx] || GM.WORLD_AGES[0]; }

  getSeasonName() {
    if (this.month < 3) return 'Verão';
    if (this.month < 6) return 'Outono';
    if (this.month < 9) return 'Inverno';
    return 'Primavera';
  }

  updateClimate(forceAllBiomes = false) {
    const age = this.getAge();
    const climateMult = this.laws.climateChange ? 1.0 : 0.15;

    // Ciclos climáticos orgânicos ao longo dos séculos (Pequena Era do Gelo <-> Ótimo Climático!)
    this.climateCycleTemp = this.laws.climateChange
      ? (Math.sin(this.year * 0.022) * 3.6 + Math.cos(this.year * 0.008) * 2.2)
      : 0;

    const co2Factor = (this.co2 - 280) * 0.024 * climateMult;
    const sunFactor = (this.sunIntensity - 1.0) * 24;
    const ashCooling = -this.ash * 0.22;
    const weatherDelta = this.weatherState === 'Onda de Calor' ? 3.5 : (this.weatherState === 'Nevasca' ? -4.5 : (this.weatherState === 'Tempestade' ? -1.5 : 0));
    const targetTemp = 14.2 + co2Factor + sunFactor + ashCooling + age.tempDelta + this.climateCycleTemp + weatherDelta;
    this.globalTemp = forceAllBiomes ? targetTemp : (this.globalTemp * 0.92 + targetTemp * 0.08);

    const tempSeaShift = (this.globalTemp - 14.5) * 0.0038 * climateMult;
    this.seaLevel = Math.max(0.02, Math.min(0.54, this.baseSea + this.seaOffset + tempSeaShift));

    // Oscilação sazonal real entre Hemisfério Norte e Sul!
    const seasonWave = Math.sin((this.month / 12) * Math.PI * 2) * 4.2 * climateMult;

    const step = forceAllBiomes ? 1 : 28;
    const offset = forceAllBiomes ? 0 : (this.tickCount % step);
    let changed = false;

    for (let y = 0; y < this.h; y++) {
      const hemi = (y / this.h - 0.5) * 2; // -1 Norte .. +1 Sul
      const lat = Math.abs(hemi);
      const baseLatTemp = this.globalTemp + (1 - lat * 1.48) * 18 + hemi * seasonWave;
      for (let x = offset; x < this.w; x += step) {
        const i = this.idx(x, y);
        const el = this.elevation[i];
        const altCool = Math.max(0, el - this.seaLevel) * 26;
        const localHeat = this.fire[i] * 25 + (this.biome[i] === GM.BIOMES.LAVA.id ? 45 : 0);
        const t = baseLatTemp - altCool + localHeat;
        this.temp[i] = t;

        const prevBiome = this.biome[i];
        const nextBiome = this.computeBiome(i, el, t, this.moisture[i]);
        if (nextBiome !== prevBiome) {
          this.biome[i] = nextBiome;
          changed = true;
        }
      }
    }
    if (forceAllBiomes) this.markFullDirty();
    else if (changed) { this.terrainDirty = true; this.terrainFullDirty = true; }
  }

  computeBiome(i, el, t, m) {
    const cur = this.biome[i];
    if (cur === GM.BIOMES.GREY_GOO.id) return cur;
    if (cur === GM.BIOMES.LAVA.id) {
      if (el < this.seaLevel - 0.02) return GM.BIOMES.HILLS.id;
      return cur;
    }

    if (el < this.seaLevel - 0.13) return GM.BIOMES.DEEP_OCEAN.id;
    if (el < this.seaLevel - 0.05) return GM.BIOMES.CLOSE_OCEAN.id;
    if (el < this.seaLevel)        return (t < -9) ? GM.BIOMES.SNOW.id : GM.BIOMES.SHALLOW_WATER.id;

    if (this.radiation[i] > 0.25) return GM.BIOMES.WASTELAND.id;

    if (this.biomeLock[i] === 1 && cur >= 14) return cur;

    if (el > 0.83) return GM.BIOMES.PEAK.id;
    if (el > 0.72) return GM.BIOMES.MOUNTAIN.id;
    if (el > 0.63) return GM.BIOMES.HILLS.id;
    if (el < this.seaLevel + 0.022) return (t < -2) ? GM.BIOMES.SNOW.id : GM.BIOMES.SAND.id;

    if (t < -3) return GM.BIOMES.SNOW.id;
    if (t < 3)  return (m >= 0.50) ? GM.BIOMES.TAIGA.id : GM.BIOMES.TUNDRA.id;
    if (t < 8 && m >= 0.62) return GM.BIOMES.TAIGA.id;
    if (t > 24 && m < 0.40) return GM.BIOMES.DESERT.id;
    if (t > 19 && m < 0.54) return GM.BIOMES.SAVANNA.id;
    if (t > 18 && m >= 0.66) return GM.BIOMES.JUNGLE.id;
    if (m >= 0.54) return GM.BIOMES.FOREST.id;
    return GM.BIOMES.GRASS.id;
  }

  step(sim) {
    this.tickCount++;
    if (this.tickCount % 3 === 0) {
      this.month++;
      if (this.month >= 12) {
        this.month = 0;
        this.year += 1;
        if (this.year === 0) this.year = 1;
      }
    }

    if (this.tickCount % 48 === 0) {
      this.history.push({ year: this.year, pop: sim.entities.length, temp: Number(this.globalTemp.toFixed(1)), co2: Math.round(this.co2), nations: sim.nations.length });
      if (this.history.length > 90) this.history.shift();
    }

    // Âncora Temporal Automática a cada ~240 ticks (Viagem Temporal!)
    if (this.tickCount % 240 === 120) {
      sim.captureTimelineAnchor(true);
    }

    if (this.autoAge) {
      this.ageTimer++;
      if (this.ageTimer > 4800) {
        this.ageTimer = 0;
        this.worldAgeIdx = (this.worldAgeIdx + 1) % GM.WORLD_AGES.length;
        const ag = this.getAge();
        sim.addChronicle(`🌌 Nova Era Cósmica: ${ag.icon} ${ag.name}!`, '#c084fc');
      }
    }

    // Varredura otimizada para 230.640 tiles (620x372!)
    let co2Delta = 0;
    const stride = 113;
    const start = this.tickCount % stride;
    let dirty = false;

    for (let i = start; i < this.size; i += stride) {
      const bid = this.biome[i];
      const b = GM.BIOME_BY_ID[bid];
      if (b) co2Delta -= b.co2Sink * 0.08;
      const x = i % this.w, y = (i / this.w) | 0;

      if (bid === GM.BIOMES.GREY_GOO.id && Math.random() < 0.35) {
        const [dx, dy] = [[1,0],[-1,0],[0,1],[0,-1]][Math.floor(Math.random() * 4)];
        if (this.inBounds(x + dx, y + dy)) {
          const ni = this.idx(x + dx, y + dy);
          if (this.elevation[ni] >= this.seaLevel && this.biome[ni] !== GM.BIOMES.GREY_GOO.id) {
            this.biome[ni] = GM.BIOMES.GREY_GOO.id;
            this.biomeLock[ni] = 1;
            this.farms[ni] = 0; this.roads[ni] = 0; this.walls[ni] = 0;
            dirty = true;
          }
        }
      }

      if (this.laws.biomeSpread && (bid === GM.BIOMES.ENCHANTED.id || bid === GM.BIOMES.CORRUPTED.id || bid === GM.BIOMES.CANDY.id || bid === GM.BIOMES.MUSHROOM.id) && Math.random() < 0.015) {
        const nx = x + ((Math.random() * 3) | 0) - 1;
        const ny = y + ((Math.random() * 3) | 0) - 1;
        if (this.inBounds(nx, ny)) {
          const ni = this.idx(nx, ny);
          const nb = this.biome[ni];
          if (nb === GM.BIOMES.GRASS.id || nb === GM.BIOMES.FOREST.id) {
            this.biome[ni] = bid; this.biomeLock[ni] = 1; dirty = true;
          }
        }
      }

      if (this.farms[i] > 0 && this.farms[i] < 3 && Math.random() < 0.08) { this.farms[i]++; dirty = true; }

      if (this.fire[i] > 0) {
        co2Delta += 0.25;
        this.fire[i] = Math.max(0, this.fire[i] - 0.045);
        if (this.fire[i] > 0.35 && Math.random() < 0.22) {
          const nx = x + ((Math.random() * 3) | 0) - 1;
          const ny = y + ((Math.random() * 3) | 0) - 1;
          if (this.inBounds(nx, ny)) {
            const ni = this.idx(nx, ny);
            const nb = this.biome[ni];
            if (nb === GM.BIOMES.FOREST.id || nb === GM.BIOMES.JUNGLE.id || nb === GM.BIOMES.GRASS.id || nb === GM.BIOMES.SAVANNA.id) {
              this.fire[ni] = Math.min(1, this.fire[ni] + 0.65);
            }
          }
        }
        if (this.fire[i] <= 0.05 && (bid === GM.BIOMES.FOREST.id || bid === GM.BIOMES.JUNGLE.id)) {
          this.biome[i] = GM.BIOMES.SAVANNA.id; dirty = true;
        }
      }

      if (this.radiation[i] > 0) this.radiation[i] = Math.max(0, this.radiation[i] - 0.0035);
      if (this.pollution[i] > 0) this.pollution[i] = Math.max(0, this.pollution[i] - 0.007);
    }

    // Vulcões vivos
    for (const v of this.volcanoes) {
      v.timer++;
      if (v.timer >= 42) {
        v.timer = 0;
        const ang = Math.random() * Math.PI * 2, dist = 1 + Math.random() * 3.5;
        const lx = Math.floor(v.x + Math.cos(ang) * dist), ly = Math.floor(v.y + Math.sin(ang) * dist);
        if (this.inBounds(lx, ly)) {
          const li = this.idx(lx, ly);
          this.elevation[li] = Math.max(this.seaLevel + 0.05, this.elevation[li] + 0.04);
          this.biome[li] = GM.BIOMES.LAVA.id; this.fire[li] = 1;
          this.ash = Math.min(100, this.ash + 0.4); this.co2 = Math.min(980, this.co2 + 0.8);
          this.markDirtyRect(lx - 1, ly - 1, lx + 1, ly + 1);
          sim.spawnParticle(v.x + 0.5, v.y + 0.5, '#f97316', Math.cos(ang) * 0.4, Math.sin(ang) * 0.4 - 0.2, 26, 3.5);
        }
      }
    }

    // Tornados
    this.tornadoes = this.tornadoes.filter(t => {
      t.life--;
      t.vx += (Math.random() - 0.5) * 0.14; t.vy += (Math.random() - 0.5) * 0.14;
      const spd = Math.hypot(t.vx, t.vy);
      if (spd > 0.65) { t.vx = (t.vx / spd) * 0.65; t.vy = (t.vy / spd) * 0.65; }
      t.x = Math.max(3, Math.min(this.w - 4, t.x + t.vx));
      t.y = Math.max(3, Math.min(this.h - 4, t.y + t.vy));
      for (const e of sim.getEntitiesInRadius(t.x, t.y, 7)) {
        if (!e.isAvatar) {
          const ang = Math.atan2(e.y - t.y, e.x - t.x) + 1.3;
          e.x = Math.max(1, Math.min(this.w - 2, e.x + Math.cos(ang) * 0.85));
          e.y = Math.max(1, Math.min(this.h - 2, e.y + Math.sin(ang) * 0.85));
          e.hp -= 1.2;
        }
      }
      return t.life > 0;
    });

    // Buracos Negros (sugam tudo e consomem o solo!)
    this.blackHoles = this.blackHoles.filter(bh => {
      bh.life--;
      for (const e of sim.getEntitiesInRadius(bh.x, bh.y, 20)) {
        if (e.isAvatar) continue;
        const dx = bh.x - e.x, dy = bh.y - e.y, d = Math.hypot(dx, dy);
        if (d < 1.8) { e.hp = 0; }
        else if (d < 20) { e.x += (dx / d) * 0.55; e.y += (dy / d) * 0.55; }
      }
      if (bh.life % 6 === 0) {
        const ang = Math.random() * Math.PI * 2, rr = Math.random() * 6;
        const tx = Math.floor(bh.x + Math.cos(ang) * rr), ty = Math.floor(bh.y + Math.sin(ang) * rr);
        if (this.inBounds(tx, ty)) {
          const ti = this.idx(tx, ty);
          this.elevation[ti] = Math.max(0.03, this.elevation[ti] - 0.14);
          this.biome[ti] = this.computeBiome(ti, this.elevation[ti], this.temp[ti], this.moisture[ti]);
          this.markDirtyRect(tx - 1, ty - 1, tx + 1, ty + 1);
        }
      }
      if (bh.life <= 0) {
        sim.shockwaves.push({ x: bh.x, y: bh.y, r: 0.5, maxR: 16, color: '#a855f7', alpha: 0.95 });
        GM.Audio.playExplosion(true);
      }
      return bh.life > 0;
    });

    // Tsunamis (ondas gigantes varrendo a costa!)
    this.tsunamis = this.tsunamis.filter(tsu => {
      tsu.life--;
      tsu.x += tsu.vx; tsu.y += tsu.vy;
      if (!this.inBounds(Math.floor(tsu.x), Math.floor(tsu.y))) return false;
      const px = -tsu.vy, py = tsu.vx;
      for (let s = -tsu.width; s <= tsu.width; s++) {
        const tx = Math.floor(tsu.x + px * s), ty = Math.floor(tsu.y + py * s);
        if (!this.inBounds(tx, ty)) continue;
        const ti = this.idx(tx, ty);
        this.fire[ti] = 0;
        if (this.elevation[ti] < this.seaLevel + 0.14 && this.elevation[ti] >= this.seaLevel) {
          this.elevation[ti] -= 0.04;
          this.farms[ti] = 0;
          this.biome[ti] = this.computeBiome(ti, this.elevation[ti], this.temp[ti], this.moisture[ti]);
          this.markDirtyRect(tx, ty, tx, ty);
        }
      }
      for (const e of sim.getEntitiesInRadius(tsu.x, tsu.y, tsu.width + 2)) {
        if (!e.isAvatar && !e.hasTrait('amphibious') && !e.hasTrait('winged')) {
          e.x = Math.max(1, Math.min(this.w - 2, e.x + tsu.vx * 1.4));
          e.y = Math.max(1, Math.min(this.h - 2, e.y + tsu.vy * 1.4));
          e.hp -= 8;
        }
      }
      return tsu.life > 0;
    });

    // Fendas Temporais (puxam viajantes de outras Eras e dão Sangue Temporal!)
    this.timeRifts = this.timeRifts.filter(rf => {
      rf.life--;
      rf.timer++;
      if (rf.timer >= 65) {
        rf.timer = 0;
        sim.triggerTimeRiftPulse(rf);
      }
      return rf.life > 0;
    });

    // CO2 das cidades
    const carbonZero = sim.activeResolutions.has('carbon_zero') ? 0.45 : 1.0;
    for (const c of sim.cities) {
      const n = sim.getNation(c.nationId);
      if (!n) continue;
      const era = GM.ERAS[n.era];
      let mult = carbonZero;
      if (n.techs.has('clean_fusion')) mult *= 0.3;
      if (n.religion && n.religion.id === 'gaia_way') mult *= 0.55;
      const emit = era.co2PerCity * 0.4 * mult;
      co2Delta += emit;
      if (emit > 0.05) {
        const ci = this.idx(c.x, c.y);
        this.pollution[ci] = Math.min(1, this.pollution[ci] + 0.03);
      }
    }

    const naturalDrift = (285 - this.co2) * 0.0012;
    if (this.laws.climateChange) this.co2 = Math.max(160, Math.min(980, this.co2 + co2Delta * 0.08 + naturalDrift));
    if (this.ash > 0) this.ash = Math.max(0, this.ash - 0.05);

    // Mudança orgânica de clima / tempo (Chuva, Tempestade, Nevasca, Onda de Calor, Limpo)
    if (this.laws.climateChange) {
      this.weatherTimer--;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 95 + Math.floor(Math.random() * 140);
        const prevW = this.weatherState;
        const r = Math.random();
        if (this.globalTemp < 7 || this.getAge().id === 'ice') {
          this.weatherState = r < 0.45 ? 'Nevasca' : (r < 0.72 ? 'Limpo' : 'Chuva');
        } else if (this.globalTemp > 21 || this.getAge().id === 'sun') {
          this.weatherState = r < 0.40 ? 'Onda de Calor' : (r < 0.65 ? 'Tempestade' : 'Limpo');
        } else {
          this.weatherState = r < 0.45 ? 'Limpo' : (r < 0.75 ? 'Chuva' : (r < 0.90 ? 'Tempestade' : 'Onda de Calor'));
        }
        if (this.weatherState !== prevW && (this.weatherState === 'Nevasca' || this.weatherState === 'Onda de Calor' || this.weatherState === 'Tempestade')) {
          const ico = this.weatherState === 'Nevasca' ? '❄️' : (this.weatherState === 'Onda de Calor' ? '🔥' : '⛈️');
          sim.addChronicle(`${ico} Mudança climática: ${this.weatherState} atinge o planeta (${this.globalTemp.toFixed(1)}°C)!`, '#38bdf8');
        }
      }
    }

    // Desastres Naturais Espontâneos (calibrados para dar emoção sem destruir o mapa!)
    if (this.laws.naturalDisasters) {
      this.disasterTimer--;
      if (this.disasterTimer <= 0) {
        this.disasterTimer = 260 + Math.floor(Math.random() * 240);
        this.triggerNaturalDisaster(sim);
      }
    }

    if (dirty) { this.terrainDirty = true; this.terrainFullDirty = true; }
    this.updateClimate(false);

    // Monólitos calibrados (~5x mais calmos!)
    if (this.laws.monolithActive) {
      const ageMult = (this.getAge().id === 'moon') ? 1.6 : 1.0;
      const councilMult = sim.activeResolutions.has('monolith_law') ? 1.35 : 1.0;
      for (const m of this.monoliths) {
        m.pulseTimer += ageMult * councilMult;
        if (m.pulseTimer >= GM.CONFIG.MONOLITH_PULSE_REQ) {
          m.pulseTimer = 0;
          sim.triggerMonolithWave(m);
        }
      }
    }
  }

  triggerNaturalDisaster(sim) {
    const roll = Math.random();
    // Escolhe um ponto terrestre ou costeiro interessante (às vezes perto de uma cidade!)
    let tx = 20 + Math.floor(Math.random() * (this.w - 40));
    let ty = 20 + Math.floor(Math.random() * (this.h - 40));
    if (sim.cities.length > 0 && Math.random() < 0.5) {
      const c = sim.cities[Math.floor(Math.random() * sim.cities.length)];
      tx = Math.max(10, Math.min(this.w - 11, c.x + Math.floor((Math.random() - 0.5) * 32)));
      ty = Math.max(10, Math.min(this.h - 11, c.y + Math.floor((Math.random() - 0.5) * 32)));
    }
    const i = this.idx(tx, ty);
    const isLand = this.elevation[i] >= this.seaLevel;

    if (roll < 0.22 && this.tornadoes.length < 3) {
      // 1. Tornado Natural
      this.tornadoes.push({ x: tx, y: ty, vx: (Math.random() - 0.5) * 0.55, vy: (Math.random() - 0.5) * 0.55, life: 190 });
      sim.addChronicle(`🌪️ Desastre Natural: Um Tornado se formou em (${tx}, ${ty})!`, '#93c5fd', { x: tx, y: ty });
    } else if (roll < 0.38 && !isLand && this.tsunamis.length < 2) {
      // 2. Tsunami Costeiro
      const ang = Math.random() * Math.PI * 2;
      this.tsunamis.push({ x: tx, y: ty, vx: Math.cos(ang) * 0.72, vy: Math.sin(ang) * 0.72, width: 7, life: 85 });
      sim.addChronicle(`🌊 Desastre Natural: Um Tsunami gigante surgiu no oceano em (${tx}, ${ty})!`, '#38bdf8', { x: tx, y: ty });
    } else if (roll < 0.54 && isLand && this.volcanoes.length < 4) {
      // 3. Novo Vulcão / Erupção
      this.volcanoes.push({ x: tx, y: ty, timer: 10 });
      this.elevation[i] = Math.max(0.76, this.elevation[i]);
      this.biome[i] = GM.BIOMES.LAVA.id;
      this.markDirtyRect(tx - 2, ty - 2, tx + 2, ty + 2);
      sim.addChronicle(`🌋 Desastre Natural: Um Vulcão entrou em erupção em (${tx}, ${ty})!`, '#f97316', { x: tx, y: ty });
    } else if (roll < 0.70 && isLand) {
      // 4. Terremoto Tectônico
      for (let k = -8; k <= 8; k++) {
        const qx = tx + k, qy = ty + Math.floor(Math.sin(k * 0.45) * 3);
        if (!this.inBounds(qx, qy)) continue;
        const qi = this.idx(qx, qy);
        this.elevation[qi] = Math.max(0.05, Math.min(0.95, this.elevation[qi] + ((k & 1) ? 0.08 : -0.10)));
        this.biome[qi] = this.computeBiome(qi, this.elevation[qi], this.temp[qi], this.moisture[qi]);
      }
      this.markDirtyRect(tx - 10, ty - 5, tx + 10, ty + 5);
      sim.shockwaves.push({ x: tx, y: ty, r: 0.5, maxR: 12, color: '#f59e0b', alpha: 0.9 });
      sim.addChronicle(`💥 Desastre Natural: Um Terremoto sacudiu a região de (${tx}, ${ty})!`, '#f59e0b', { x: tx, y: ty });
    } else if (roll < 0.85 && isLand) {
      // 5. Incêndio Florestal ou Tempestade Elétrica
      if (this.globalTemp > 16 || this.weatherState === 'Onda de Calor') {
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          if (this.inBounds(tx + dx, ty + dy) && this.elevation[this.idx(tx + dx, ty + dy)] >= this.seaLevel) {
            this.fire[this.idx(tx + dx, ty + dy)] = 0.85;
          }
        }
        sim.addChronicle(`🔥 Desastre Natural: Incêndio florestal eclodiu em (${tx}, ${ty})!`, '#fb923c', { x: tx, y: ty });
      } else {
        for (let k = 0; k < 4; k++) {
          const lx = tx + (Math.random() - 0.5) * 14, ly = ty + (Math.random() - 0.5) * 14;
          sim.shockwaves.push({ x: lx, y: ly, r: 0.3, maxR: 4.5, color: '#60a5fa', alpha: 0.92 });
          for (const e of sim.getEntitiesInRadius(lx, ly, 3.2)) {
            e.hp -= 24;
            if (e.hp > 0 && Math.random() < 0.45) e.addTrait('stormborn');
          }
        }
        sim.addChronicle(`⛈️ Desastre Natural: Tempestade elétrica intensa atingiu (${tx}, ${ty})!`, '#60a5fa', { x: tx, y: ty });
      }
    } else {
      // 6. Queda de Meteoro Natural (raro!)
      this.detonate(tx, ty, 5, 'meteor', sim);
      sim.addChronicle(`☄️ Desastre Natural: Um Meteoro caiu do céu em (${tx}, ${ty})!`, '#f97316', { x: tx, y: ty });
    }
  }

  applyTerrainBrush(cx, cy, radius, tool, sim) {
    const r2 = radius * radius;
    let dirty = false;

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = cx + dx, y = cy + dy;
        if (!this.inBounds(x, y)) continue;
        const i = this.idx(x, y);
        const falloff = 1 - Math.sqrt(dx * dx + dy * dy) / (radius + 0.5);

        switch (tool) {
          case 'raise':
            this.elevation[i] = Math.min(0.98, this.elevation[i] + 0.09 * falloff + 0.02);
            this.biomeLock[i] = 0;
            this.biome[i] = this.computeBiome(i, this.elevation[i], this.temp[i], this.moisture[i]);
            dirty = true; break;
          case 'lower':
            this.elevation[i] = Math.max(0.02, this.elevation[i] - 0.09 * falloff - 0.02);
            this.biomeLock[i] = 0; this.farms[i] = 0; this.walls[i] = 0;
            this.biome[i] = this.computeBiome(i, this.elevation[i], this.temp[i], this.moisture[i]);
            dirty = true; break;
          case 'forest': case 'jungle': case 'sakura': case 'redwood': case 'bamboo':
          case 'taiga': case 'badlands': case 'desert': case 'snow': case 'enchanted':
          case 'mushroom': case 'corrupted': case 'crystal': case 'candy': case 'swamp': case 'volcanic': {
            if (this.elevation[i] >= this.seaLevel) {
              const map = {
                forest:[5,0], jungle:[6,0], sakura:[24,1], redwood:[25,1], bamboo:[28,1],
                taiga:[23,1], badlands:[26,1], desert:[8,0], snow:[10,0], enchanted:[14,1],
                mushroom:[27,1], corrupted:[15,1], crystal:[17,1], candy:[18,1], swamp:[19,1], volcanic:[29,1],
              };
              const [bid, lock] = map[tool];
              this.biome[i] = bid; this.biomeLock[i] = lock;
              if (['forest','jungle','enchanted','sakura','redwood','bamboo'].includes(tool)) {
                this.fire[i] = 0; this.radiation[i] = 0; this.moisture[i] = 0.85;
              }
              dirty = true;
            }
            break;
          }
          case 'ores':
            if (this.elevation[i] >= this.seaLevel && Math.random() < 0.25) {
              const r = Math.random();
              this.ores[i] = r < 0.18 ? 4 : (r < 0.45 ? 3 : (r < 0.78 ? 2 : 1));
              dirty = true;
            }
            break;
          case 'lava':
            this.elevation[i] = Math.max(this.seaLevel + 0.06, this.elevation[i]);
            this.biome[i] = GM.BIOMES.LAVA.id; this.fire[i] = 1; dirty = true; break;
          case 'greygoo':
            if (this.elevation[i] >= this.seaLevel) { this.biome[i] = GM.BIOMES.GREY_GOO.id; this.biomeLock[i] = 1; dirty = true; }
            break;
          case 'eraser':
            if (this.biome[i] === GM.BIOMES.GREY_GOO.id || this.biome[i] === GM.BIOMES.LAVA.id) {
              this.biomeLock[i] = 0;
              this.biome[i] = this.computeBiome(i, this.elevation[i], this.temp[i], this.moisture[i]);
              dirty = true;
            }
            this.fire[i] = 0; this.radiation[i] = 0;
            this.volcanoes = this.volcanoes.filter(v => Math.hypot(v.x - x, v.y - y) > radius + 1);
            this.tornadoes = this.tornadoes.filter(t => Math.hypot(t.x - x, t.y - y) > radius + 2);
            this.blackHoles = this.blackHoles.filter(b => Math.hypot(b.x - x, b.y - y) > radius + 3);
            this.timeRifts = this.timeRifts.filter(r => Math.hypot(r.x - x, r.y - y) > radius + 3);
            break;
          case 'rain':
            this.fire[i] = 0; this.radiation[i] = Math.max(0, this.radiation[i] - 0.28);
            this.pollution[i] = Math.max(0, this.pollution[i] - 0.35);
            this.moisture[i] = Math.min(0.95, this.moisture[i] + 0.18);
            if (this.biome[i] === GM.BIOMES.LAVA.id) { this.biome[i] = GM.BIOMES.HILLS.id; dirty = true; }
            else if (this.biome[i] === GM.BIOMES.DESERT.id || this.biome[i] === GM.BIOMES.SAVANNA.id) { this.biome[i] = GM.BIOMES.GRASS.id; dirty = true; }
            if (Math.random() < 0.2) sim.spawnParticle(x + 0.5, y + 0.5, '#60a5fa', 0, 0.3, 16, 2);
            break;
          case 'quake':
            this.elevation[i] = Math.max(0.05, Math.min(0.95, this.elevation[i] + (Math.random() - 0.42) * 0.22 * falloff));
            this.biomeLock[i] = 0;
            this.biome[i] = this.computeBiome(i, this.elevation[i], this.temp[i], this.moisture[i]);
            dirty = true; break;
        }
      }
    }
    if (dirty) this.markDirtyRect(cx - radius - 1, cy - radius - 1, cx + radius + 1, cy + radius + 1);
  }

  detonate(cx, cy, radius, kind, sim) {
    const isNuke = kind === 'nuke', isAnti = kind === 'antimatter';
    const r2 = radius * radius;
    for (let dy = -radius - 2; dy <= radius + 2; dy++) {
      for (let dx = -radius - 2; dx <= radius + 2; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r2 * 1.45) continue;
        const x = cx + dx, y = cy + dy;
        if (!this.inBounds(x, y)) continue;
        const i = this.idx(x, y);
        const norm = Math.sqrt(d2) / radius;
        if (isAnti && norm < 1.05) {
          this.elevation[i] = 0.06; this.biomeLock[i] = 0; this.biome[i] = GM.BIOMES.DEEP_OCEAN.id;
          this.fire[i] = 0; this.roads[i] = 0; this.farms[i] = 0; this.walls[i] = 0; this.ores[i] = 0; this.cityOwner[i] = -1;
          continue;
        }
        if (norm < 1.0) {
          const crater = (norm < 0.72) ? -(1 - norm / 0.72) * 0.30 : (1 - norm) * 0.14;
          this.elevation[i] = Math.max(0.05, Math.min(0.95, this.elevation[i] + crater));
          this.biomeLock[i] = 0; this.fire[i] = 1; this.roads[i] = 0; this.farms[i] = 0; this.walls[i] = 0;
          if (isNuke) { this.radiation[i] = 1; this.biome[i] = GM.BIOMES.WASTELAND.id; }
          else { this.biome[i] = (norm < 0.35) ? GM.BIOMES.LAVA.id : GM.BIOMES.WASTELAND.id; }
        } else if (isNuke) {
          this.radiation[i] = Math.min(1, this.radiation[i] + 0.65); this.fire[i] = Math.max(this.fire[i], 0.6);
        }
      }
    }

    if (isNuke) { this.ash = Math.min(100, this.ash + 28); this.co2 = Math.min(980, this.co2 + 22); }
    else if (!isAnti) { this.ash = Math.min(100, this.ash + 10); this.co2 = Math.min(980, this.co2 + 8); }

    for (const e of sim.getEntitiesInRadius(cx, cy, radius * 1.45)) {
      if (isAnti) { e.hp = 0; continue; }
      const dmg = isNuke ? 999 : (200 * (1 - Math.hypot(e.x - cx, e.y - cy) / (radius * 1.5)));
      const resist = (isNuke && e.hasTrait('toxic')) ? 0.3 : (e.hasTrait('stone_skin') ? 0.45 : 1.0);
      e.hp -= dmg * resist;
    }

    sim.cities = sim.cities.filter(c => {
      const d = Math.hypot(c.x - cx, c.y - cy);
      if (d < radius * 0.85) { sim.addChronicle(`💥 A cidade de ${c.name} foi obliterada!`, '#f87171', { x: c.x, y: c.y }); return false; }
      if (d < radius * 1.35) { c.level = Math.max(1, c.level - 2); c.buildings = c.buildings.slice(0, Math.max(1, Math.floor(c.buildings.length / 2))); }
      return true;
    });

    const waveCol = isAnti ? '#38bdf8' : (isNuke ? '#a3e635' : '#fb923c');
    sim.shockwaves.push({ x: cx, y: cy, r: 0.5, maxR: radius * 2.8, color: waveCol, alpha: 0.96 });
    for (let k = 0; k < (isNuke || isAnti ? 70 : 38); k++) {
      const ang = Math.random() * Math.PI * 2, spd = 0.14 + Math.random() * (isNuke || isAnti ? 0.9 : 0.55);
      sim.spawnParticle(cx, cy, waveCol, Math.cos(ang) * spd, Math.sin(ang) * spd, 28 + Math.random() * 24, isNuke ? 4 : 3);
    }
    GM.Audio.playExplosion(isNuke || isAnti);
    this.markDirtyRect(cx - radius - 3, cy - radius - 3, cx + radius + 3, cy + radius + 3);
  }
};
