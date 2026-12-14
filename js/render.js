// ============================================================================
// GAIA MONOLITH v2.0 — Renderizador Pixel-Art Orbital (WorldBox × Earth Sim)
// Terreno 220x132, Rios, Minérios, Fazendas, Muralhas, Portos, Navios,
// Vulcões, Tornados, Dragões, 8 Eras 2.5D, 5 Overlays e Gráficos Históricos
// ============================================================================

window.GM = window.GM || {};

GM.Renderer = class Renderer {
  constructor(canvas, world, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = world;
    this.sim = sim;

    this.tileSize = GM.CONFIG.TILE_SIZE;
    this.worldPxW = world.w * this.tileSize;
    this.worldPxH = world.h * this.tileSize;

    this.terrainCanvas = document.createElement('canvas');
    this.terrainCanvas.width = this.worldPxW;
    this.terrainCanvas.height = this.worldPxH;
    this.tctx = this.terrainCanvas.getContext('2d');

    // Cache das bordas políticas (evita varrer 230.640 tiles todo frame!)
    this.borderCanvas = document.createElement('canvas');
    this.borderCanvas.width = this.worldPxW;
    this.borderCanvas.height = this.worldPxH;
    this.bctx = this.borderCanvas.getContext('2d');
    this.lastBorderBakeFrame = -999;
    this.lastBorderMode = '';
    this.bakeScanRow = 0;

    this.cam = {
      x: this.worldPxW / 2, y: this.worldPxH / 2,
      zoom: 0.78, targetZoom: 0.78,
      targetX: this.worldPxW / 2, targetY: this.worldPxH / 2,
    };

    this.overlay = 'terrain';
    this.tiltMode = true; // Visão 3D inclinada estilo Earth Simulator (alternável 3D / 2D!)
    this.showBorders = true;
    this.showLabels = true;
    this.hoverTile = { x: -1, y: -1 };
    this.brushRadius = 3;
    this.selectedEntity = null;
    this.frame = 0;

    // Estrelas para o Menu Principal Orbital
    this.stars = [];
    for (let i = 0; i < 160; i++) {
      this.stars.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.4, a: 0.3 + Math.random() * 0.7 });
    }

    this.weatherDrops = [];
    for (let i = 0; i < 95; i++) {
      this.weatherDrops.push({ x: Math.random(), y: Math.random(), spd: 0.4 + Math.random() * 0.9, s: 1.5 + Math.random() * 2 });
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.dpr = dpr;
    this.viewW = w;
    this.viewH = h;
  }

  getTiltY() {
    return this.tiltMode ? 0.66 : 1.0;
  }

  fitWorld() {
    this.resize();
    const zx = (this.viewW - 40) / this.worldPxW;
    const zy = (this.viewH - 150) / (this.worldPxH * this.getTiltY());
    const z = Math.max(0.24, Math.min(1.2, Math.min(zx, zy)));
    this.cam.x = this.cam.targetX = this.worldPxW / 2;
    this.cam.y = this.cam.targetY = this.worldPxH / 2;
    this.cam.zoom = this.cam.targetZoom = z;
  }

  screenToWorld(sx, sy) {
    const tiltY = this.getTiltY();
    const wx = (sx - this.viewW / 2) / this.cam.zoom + this.cam.x;
    const wy = (sy - this.viewH / 2) / (this.cam.zoom * tiltY) + this.cam.y;
    return { px: wx, py: wy, tx: Math.floor(wx / this.tileSize), ty: Math.floor(wy / this.tileSize) };
  }

  bakeTerrain(rect = null) {
    const w = this.world;
    const ctx = this.tctx;
    const ts = this.tileSize;
    ctx.imageSmoothingEnabled = false;

    const x0 = rect ? Math.max(0, rect.x0) : 0;
    const y0 = rect ? Math.max(0, rect.y0) : 0;
    const x1 = rect ? Math.min(w.w - 1, rect.x1) : w.w - 1;
    const y1 = rect ? Math.min(w.h - 1, rect.y1) : w.h - 1;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = w.idx(x, y);
        const bid = w.biome[i];
        const b = GM.BIOME_BY_ID[bid];
        const px = x * ts, py = y * ts;
        const h1 = ((x * 73 + y * 151) ^ (x * 19)) & 255;
        const h2 = ((x * 37 + y * 97) ^ (y * 29)) & 255;

        // Base color com micro-variação orgânica
        ctx.fillStyle = (h1 & 3) === 0 ? b.altColor : b.color;
        ctx.fillRect(px, py, ts, ts);

        // ===== TEXTURAS PROCEDURAIS POR BIOMA =====
        if (b.water) {
          // Batimetria suave (água mais profunda = mais escura) + ondas sutis
          const depthDark = Math.max(0, (w.seaLevel - w.elevation[i]) * 1.1);
          if (depthDark > 0.04) {
            ctx.fillStyle = `rgba(3, 14, 28, ${Math.min(0.42, depthDark)})`;
            ctx.fillRect(px, py, ts, ts);
          }
          if ((h1 & 7) === 0) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
            ctx.fillRect(px + (h2 % 4), py + 3, 5, 1.5);
          }
          // Sombra de costa + espuma orgânica onde encosta na terra
          const nUp   = y > 0 && w.elevation[i - w.w] >= w.seaLevel;
          const nDown = y < w.h - 1 && w.elevation[i + w.w] >= w.seaLevel;
          const nLeft = x > 0 && w.elevation[i - 1] >= w.seaLevel;
          const nRight= x < w.w - 1 && w.elevation[i + 1] >= w.seaLevel;
          if (nUp || nDown || nLeft || nRight) {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.48)';
            if (nUp)    ctx.fillRect(px, py, ts, 2);
            if (nDown)  ctx.fillRect(px, py + ts - 2, ts, 2);
            if (nLeft)  ctx.fillRect(px, py, 2, ts);
            if (nRight) ctx.fillRect(px + ts - 2, py, 2, ts);
            // Reflexo turquesa raso
            ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
            ctx.fillRect(px, py, ts, ts);
          }
        } else {
          // Micro-grão de solo em sub-pixels (2x2) para tirar o aspecto chapado!
          ctx.fillStyle = (h1 & 1) ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
          ctx.fillRect(px + (h1 % 6), py + (h2 % 6), 3, 2);
          ctx.fillStyle = (h2 & 1) ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)';
          ctx.fillRect(px + ((h1 + 4) % 7), py + ((h2 + 5) % 7), 2, 2);

          // Textura específica de cada bioma terrestre
          if (bid === GM.BIOMES.GRASS.id) {
            // Tufos de grama e florzinhas sutis
            if ((h1 & 3) === 1) {
              ctx.fillStyle = '#488a32';
              ctx.fillRect(px + (h2 % 6) + 1, py + 5, 1.5, 3);
              ctx.fillRect(px + (h2 % 6) + 3, py + 4, 1.5, 4);
            }
            if ((h1 % 19) === 0) {
              ctx.fillStyle = (h2 & 1) ? '#fef08a' : '#f8fafc';
              ctx.fillRect(px + 4, py + 4, 1.6, 1.6);
            }
          } else if (bid === GM.BIOMES.DESERT.id || bid === GM.BIOMES.SAND.id) {
            // Dunas onduladas pelo vento
            ctx.fillStyle = 'rgba(255, 243, 196, 0.25)';
            ctx.fillRect(px + 1, py + 2 + (h1 % 3), ts - 2, 1.5);
            ctx.fillStyle = 'rgba(146, 92, 34, 0.16)';
            ctx.fillRect(px + 2, py + 4 + (h1 % 3), ts - 3, 1.2);
          } else if (bid === GM.BIOMES.SAVANNA.id) {
            // Capim dourado seco
            ctx.fillStyle = '#927f2a';
            ctx.fillRect(px + (h1 % 6) + 1, py + 4, 1.5, 4);
            ctx.fillRect(px + (h2 % 6) + 2, py + 5, 1.5, 3);
          } else if (bid === GM.BIOMES.HILLS.id || bid === GM.BIOMES.MOUNTAIN.id || bid === GM.BIOMES.PEAK.id) {
            // Estrias rochosas e cristas iluminadas estilo satélite
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(px + 1, py + 1, ts - 3, 2);
            ctx.fillStyle = 'rgba(15,23,42,0.22)';
            ctx.fillRect(px + 2, py + ts - 3, ts - 2, 2);
            if (bid === GM.BIOMES.MOUNTAIN.id && (h1 & 3) === 0) {
              ctx.fillStyle = 'rgba(226,232,240,0.45)'; // neve nas fendas
              ctx.fillRect(px + 3, py + 2, 4, 2);
            }
          } else if (bid === GM.BIOMES.SNOW.id || bid === GM.BIOMES.TUNDRA.id) {
            // Brilho cristalino no gelo
            if ((h1 & 3) === 0) {
              ctx.fillStyle = 'rgba(255,255,255,0.55)';
              ctx.fillRect(px + (h2 % 6) + 1, py + (h1 % 6) + 1, 2, 1.5);
            }
          } else if (bid === GM.BIOMES.SWAMP.id) {
            if ((h1 & 3) === 0) {
              ctx.fillStyle = 'rgba(30, 64, 55, 0.65)';
              ctx.fillRect(px + 1.5, py + 3, 4.5, 2.5);
            }
          } else if (bid === GM.BIOMES.BADLANDS.id) {
            // Faixas estratificadas de cânions terracota / ocre
            ctx.fillStyle = (y & 1) ? '#d98a4e' : '#9c4a24';
            ctx.fillRect(px, py + 1.5, ts, 2);
            ctx.fillStyle = '#e6b87d';
            ctx.fillRect(px + 1, py + 5, ts - 2, 1.4);
          } else if (bid === GM.BIOMES.VOLCANIC_ASH.id) {
            if ((h1 % 11) === 0) {
              ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
              ctx.fillRect(px + 3, py + 3, 1.6, 1.6);
            }
          } else if (bid === GM.BIOMES.SAKURA.id && (h1 % 5) === 0) {
            // Pétalas rosadas caídas no gramado
            ctx.fillStyle = '#fbcfe8';
            ctx.fillRect(px + (h2 % 5) + 1, py + (h1 % 5) + 1, 1.5, 1.5);
          }

          // Hillshade 3D suave baseado no gradiente direcional completo (dhx/dhy)
          if (x > 0 && y > 0 && x < w.w - 1 && y < w.h - 1) {
            const dhx = w.elevation[i + 1] - w.elevation[i - 1];
            const dhy = w.elevation[i + w.w] - w.elevation[i - w.w];
            const slope = -(dhx * 0.65 + dhy * 0.75);
            if (slope > 0.008) {
              ctx.fillStyle = `rgba(255,252,240,${Math.min(0.26, slope * 4.2)})`;
              ctx.fillRect(px, py, ts, ts);
            } else if (slope < -0.008) {
              ctx.fillStyle = `rgba(6,12,24,${Math.min(0.32, -slope * 4.8)})`;
              ctx.fillRect(px, py, ts, ts);
            }
          }
          // Textura extra de costa & pedra nas praias
          if ((bid === GM.BIOMES.SAND.id || bid === GM.BIOMES.DESERT.id) && (h1 % 13) === 0) {
            ctx.fillStyle = 'rgba(180, 130, 70, 0.30)';
            ctx.fillRect(px + (h2 % 5) + 1, py + (h1 % 5) + 1, 2, 1.5);
          }
          // Bevel de margem costeira (eleva visualmente os continentes!)
          if (y < w.h - 1 && w.elevation[i + w.w] < w.seaLevel) {
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(px, py + ts - 2, ts, 2);
          }
        }

        // Fazendas detalhadas (sulcos de arado + trigo dourado)
        const farm = w.farms[i];
        if (farm > 0 && !b.water) {
          ctx.fillStyle = '#6b4226';
          ctx.fillRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
          ctx.fillStyle = '#4a2c18';
          ctx.fillRect(px + 1, py + 3, ts - 2, 1);
          ctx.fillRect(px + 1, py + 7, ts - 2, 1);
          ctx.fillStyle = farm === 3 ? '#facc15' : (farm === 2 ? '#a3e635' : '#65a30d');
          ctx.fillRect(px + 1.5, py + 1.5, ts - 3, 1.5);
          ctx.fillRect(px + 1.5, py + 5, ts - 3, 1.5);
        }

        // Árvores / Florestas multi-camadas + sombra no chão!
        if (farm === 0 && w.roads[i] === 0 && w.walls[i] === 0) {
          if ((bid === GM.BIOMES.FOREST.id || bid === GM.BIOMES.JUNGLE.id) && ((h1 % 3) !== 0)) {
            const ox = (h2 % 3) - 1, oy = (h1 % 3) - 1;
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(px + 3 + ox, py + 6 + oy, 5, 2.5);
            ctx.fillStyle = '#4a3222';
            ctx.fillRect(px + 4.5 + ox, py + 5.5 + oy, 1.6, 2.5);
            ctx.fillStyle = bid === GM.BIOMES.JUNGLE.id ? '#0d3b1b' : '#184724';
            ctx.fillRect(px + 2 + ox, py + 1.5 + oy, 6, 4.5);
            ctx.fillStyle = bid === GM.BIOMES.JUNGLE.id ? '#1f7a3f' : '#2e7d3f';
            ctx.fillRect(px + 2.5 + ox, py + 1 + oy, 4.2, 2.5);
          } else if (bid === GM.BIOMES.ENCHANTED.id && ((h1 & 3) === 0)) {
            ctx.fillStyle = '#14b8a6'; ctx.fillRect(px + 2.5, py + 2.5, 5, 4);
            ctx.fillStyle = '#5eead4'; ctx.fillRect(px + 3, py + 1.5, 3.5, 2.5);
            ctx.fillStyle = '#f0abfc'; ctx.fillRect(px + 4.5, py + 1, 1.6, 1.6);
          } else if (bid === GM.BIOMES.CANDY.id && ((h1 & 3) === 0)) {
            ctx.fillStyle = '#fdf2f8'; ctx.fillRect(px + 4.2, py + 5, 1.8, 4);
            ctx.fillStyle = (h2 & 1) ? '#f43f5e' : '#38bdf8'; ctx.fillRect(px + 2, py + 1.5, 6, 4);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 3, py + 2, 2, 1.5);
          } else if (bid === GM.BIOMES.CRYSTAL.id && ((h1 & 3) === 0)) {
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(px + 2.5, py + 1.5, 3, 5.5);
            ctx.fillStyle = '#e0f2fe'; ctx.fillRect(px + 3, py + 1, 1.6, 3.5);
          } else if (bid === GM.BIOMES.TAIGA.id && ((h1 % 3) !== 0)) {
            // Pinheiros coníferos escuros da Taiga
            ctx.fillStyle = '#143832';
            ctx.beginPath(); ctx.moveTo(px + 4, py + 0.5); ctx.lineTo(px + 7, py + 6); ctx.lineTo(px + 1, py + 6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#245950'; ctx.fillRect(px + 3, py + 2, 2, 3);
          } else if (bid === GM.BIOMES.SAKURA.id && ((h1 % 3) === 0)) {
            // Cerejeiras rosadas!
            ctx.fillStyle = '#5c3d2e'; ctx.fillRect(px + 3.4, py + 5, 1.4, 2.5);
            ctx.fillStyle = '#f472b6'; ctx.fillRect(px + 1.5, py + 1.5, 5, 4);
            ctx.fillStyle = '#fbcfe8'; ctx.fillRect(px + 2, py + 1, 3.5, 2.2);
          } else if (bid === GM.BIOMES.REDWOOD.id && ((h1 % 3) !== 0)) {
            // Sequoias gigantes de tronco avermelhado!
            ctx.fillStyle = '#7c2d12'; ctx.fillRect(px + 3, py + 4.5, 2, 3.2);
            ctx.fillStyle = '#1e4020'; ctx.fillRect(px + 1, py + 0.5, 6, 4.5);
            ctx.fillStyle = '#386634'; ctx.fillRect(px + 2, py + 0.5, 3.5, 2.5);
          } else if (bid === GM.BIOMES.MUSHROOM.id && ((h1 & 3) === 0)) {
            // Cogumelos gigantes com pintinhas brancas!
            ctx.fillStyle = '#f5f5f4'; ctx.fillRect(px + 3.2, py + 4.5, 1.8, 3);
            ctx.fillStyle = (h2 & 1) ? '#dc2626' : '#a855f7'; ctx.fillRect(px + 1.2, py + 1.5, 5.6, 3.4);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 2.2, py + 2.2, 1.2, 1.2); ctx.fillRect(px + 4.6, py + 2.4, 1.2, 1.2);
          } else if (bid === GM.BIOMES.BAMBOO.id && ((h1 & 1) === 0)) {
            // Colmos altos de bambu verde-jade
            ctx.fillStyle = '#15803d'; ctx.fillRect(px + 2, py + 1, 1.4, 6.5);
            ctx.fillStyle = '#4ade80'; ctx.fillRect(px + 4.8, py + 1.5, 1.4, 6);
          }
        }

        // Depósitos Minerais com brilho metálico
        const ore = w.ores[i];
        if (ore > 0 && !b.water) {
          ctx.fillStyle = '#334155'; ctx.fillRect(px + 2, py + 4, 6, 4);
          ctx.fillStyle = ore === 4 ? '#38bdf8' : (ore === 3 ? '#facc15' : (ore === 2 ? '#e2e8f0' : '#94a3b8'));
          ctx.fillRect(px + 2.5, py + 3, 5, 4);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 3.5, py + 3.5, 1.5, 1.2);
        }

        // Estradas detalhadas (terra batida / asfalto com faixa amarela / maglev neon)
        const road = w.roads[i];
        if (road > 0 && !b.water) {
          if (road === 1) {
            ctx.fillStyle = '#8f6b47'; ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
            ctx.fillStyle = '#b08962'; ctx.fillRect(px + 3, py + 3, ts - 6, 2);
          } else if (road === 2) {
            ctx.fillStyle = '#334155'; ctx.fillRect(px + 1.5, py + 1.5, ts - 3, ts - 3);
            ctx.fillStyle = '#facc15'; ctx.fillRect(px + 4, py + 4.5, 2.5, 1);
          } else {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(px + 1.5, py + 1.5, ts - 3, ts - 3);
            ctx.fillStyle = '#22d3ee'; ctx.fillRect(px + 2.5, py + 4.2, ts - 5, 1.6);
          }
        }

        // Muralhas com fiadas de blocos
        const wall = w.walls[i];
        if (wall > 0 && !b.water) {
          ctx.fillStyle = wall === 1 ? '#6b3410' : (wall === 2 ? '#64748b' : '#0891b2');
          ctx.fillRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
          ctx.fillStyle = wall === 1 ? '#92400e' : (wall === 2 ? '#cbd5e1' : '#67e8f9');
          ctx.fillRect(px + 1.5, py + 1.5, 3.5, 3);
          ctx.fillRect(px + 5.5, py + 5, 3, 3);
        }
      }
    }

    if (!rect) {
      w.terrainDirty = false;
      w.terrainFullDirty = false;
      w.dirtyRect = null;
    }
  }

  render(activeTool, interpAlpha = 1, dt = 0.016) {
    this.frame++;
    this.interpAlpha = interpAlpha;
    this.realTime = performance.now() * 0.001;
    this.resize();
    // Bake parcial instantâneo (<1ms) ou bake progressivo em faixas (16 linhas/frame = ZERO engasgos nos 230k tiles!)
    if (this.world.terrainDirty) {
      if (this.world.terrainImmediate) {
        this.bakeTerrain(null);
        this.bakeScanRow = 0;
        this.world.terrainImmediate = false;
        this.lastBorderBakeFrame = -999;
      } else {
        if (this.world.dirtyRect) {
          this.bakeTerrain(this.world.dirtyRect);
          this.world.dirtyRect = null;
          if (!this.world.terrainFullDirty) this.world.terrainDirty = false;
        }
        if (this.world.terrainFullDirty) {
          const rowsPerFrame = 16;
          const y0 = this.bakeScanRow;
          const y1 = Math.min(this.world.h - 1, y0 + rowsPerFrame - 1);
          this.bakeTerrain({ x0: 0, y0, x1: this.world.w - 1, y1 });
          this.bakeScanRow = y1 + 1;
          if (this.bakeScanRow >= this.world.h) {
            this.bakeScanRow = 0;
            this.world.terrainFullDirty = false;
            if (!this.world.dirtyRect) this.world.terrainDirty = false;
          }
        }
      }
    }

    // Suavização exponencial independente de FPS (lisa em 60Hz e 144Hz!)
    const camK = 1 - Math.exp(-13 * Math.min(0.05, dt || 0.016));
    const zoomK = 1 - Math.exp(-11 * Math.min(0.05, dt || 0.016));
    this.cam.x += (this.cam.targetX - this.cam.x) * camK;
    this.cam.y += (this.cam.targetY - this.cam.y) * camK;
    this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * zoomK;

    // Calcula retângulo visível da câmera (Frustum Culling!) para renderizar 620x372 em 144 FPS
    const tiltY = this.getTiltY();
    const halfW = (this.viewW / 2) / Math.max(0.24, this.cam.zoom);
    const halfH = (this.viewH / 2) / Math.max(0.24, this.cam.zoom * tiltY);
    this.vis = {
      x0: Math.max(0, Math.floor((this.cam.x - halfW) / this.tileSize) - 4),
      x1: Math.min(this.world.w - 1, Math.ceil((this.cam.x + halfW) / this.tileSize) + 4),
      y0: Math.max(0, Math.floor((this.cam.y - halfH) / this.tileSize) - 4),
      y1: Math.min(this.world.h - 1, Math.ceil((this.cam.y + halfH) / this.tileSize) + 4),
    };

    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Fundo espacial sutil com horizonte azulado no modo 3D inclinado!
    if (this.tiltMode) {
      const bg = ctx.createLinearGradient(0, 0, 0, this.viewH);
      bg.addColorStop(0, '#040b16');
      bg.addColorStop(0.28, '#0b223d');
      bg.addColorStop(1, '#061220');
      ctx.fillStyle = bg;
    } else {
      ctx.fillStyle = '#061220';
    }
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(this.viewW / 2, this.viewH / 2);
    ctx.scale(this.cam.zoom, this.cam.zoom * tiltY);
    ctx.translate(-this.cam.x, -this.cam.y);
    ctx.imageSmoothingEnabled = this.cam.zoom < 1.05;

    // Desenha apenas o recorte visível do terreno (evita rasterizar fora da tela no zoom!)
    const sx = this.vis.x0 * this.tileSize;
    const sy = this.vis.y0 * this.tileSize;
    const sw = (this.vis.x1 - this.vis.x0 + 1) * this.tileSize;
    const sh = (this.vis.y1 - this.vis.y0 + 1) * this.tileSize;
    if (sw > 0 && sh > 0) ctx.drawImage(this.terrainCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    // Borda inferior 3D da crosta planetária no modo inclinado!
    if (this.tiltMode) {
      ctx.fillStyle = '#091829';
      ctx.fillRect(0, this.worldPxH, this.worldPxW, 24);
      ctx.fillStyle = 'rgba(56,189,248,0.22)';
      ctx.fillRect(0, this.worldPxH, this.worldPxW, 3);
    }
    this.drawDynamicWaterAndHazards(ctx);
    this.drawOverlays(ctx);
    this.drawVolcanoesAndMonoliths(ctx);
    this.drawVillages(ctx);
    this.drawCitiesAndPorts(ctx);
    this.drawShipsAndCaravans(ctx);
    this.drawEntities(ctx);
    this.drawAirTornadoesAndFX(ctx);
    if (this.showLabels) this.drawLabels(ctx);
    if (this.hoverTile.x >= 0 && activeTool !== 'inspect') this.drawBrushCursor(ctx, activeTool);

    ctx.restore();
    this.drawAtmosphere(ctx);
  }

  // Planeta visto do espaço com brilho do nascer do sol (Menu Principal estilo Earth Simulator!)
  renderMenuPlanet() {
    this.frame++;
    this.resize();
    if (this.world.terrainDirty) this.bakeTerrain();

    const ctx = this.ctx;
    const W = this.viewW, H = this.viewH;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Espaço profundo
    const sp = ctx.createLinearGradient(0, 0, W, H);
    sp.addColorStop(0, '#020612');
    sp.addColorStop(1, '#061326');
    ctx.fillStyle = sp;
    ctx.fillRect(0, 0, W, H);

    // Estrelas cintilantes
    for (const s of this.stars) {
      const tw = 0.65 + 0.35 * Math.sin(this.frame * 0.03 + s.x * 40);
      ctx.fillStyle = `rgba(226, 232, 240, ${s.a * tw})`;
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // Esfera do planeta (posicionado à direita/centro-baixo igual ao menu do Earth Simulator!)
    const R = Math.min(W, H) * 0.44;
    const cx = W * 0.62, cy = H * 0.56;

    // Halo atmosférico + brilho dourado-azul do nascer do sol no horizonte!
    const atm = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.32, R * 0.65, cx, cy, R * 1.24);
    atm.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
    atm.addColorStop(0.65, 'rgba(99, 102, 241, 0.25)');
    atm.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atm;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.24, 0, Math.PI * 2); ctx.fill();

    // Superfície girando continuamente usando o terreno real gerado!
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    const scroll = (this.frame * 0.45) % this.worldPxW;
    const scaleH = (R * 2) / this.worldPxH;
    const drawW = this.worldPxW * scaleH;
    const xStart = cx - R - (scroll * scaleH);
    ctx.drawImage(this.terrainCanvas, xStart, cy - R, drawW, R * 2);
    ctx.drawImage(this.terrainCanvas, xStart + drawW, cy - R, drawW, R * 2);

    // Sombra esférica dia/noite (lado esquerdo/inferior noturno, topo-direito iluminado pelo sol!)
    const shade = ctx.createRadialGradient(cx + R * 0.36, cy - R * 0.34, R * 0.12, cx - R * 0.15, cy + R * 0.18, R * 1.28);
    shade.addColorStop(0, 'rgba(255, 250, 220, 0.14)');
    shade.addColorStop(0.55, 'rgba(4, 12, 28, 0.18)');
    shade.addColorStop(0.84, 'rgba(2, 6, 18, 0.82)');
    shade.addColorStop(1, 'rgba(2, 6, 18, 0.96)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    // Arco luminoso fino na borda iluminada (nascer do sol orbital!)
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI * 0.62, Math.PI * 0.08); ctx.stroke();
    ctx.restore();
  }

  drawDynamicWaterAndHazards(ctx) {
    const w = this.world, ts = this.tileSize, v = this.vis;
    const wave = Math.sin(this.frame * 0.06);
    const step = this.cam.zoom < 0.85 ? 2 : 1;
    const closeOcean = GM.BIOMES.CLOSE_OCEAN.id;
    const shallow = GM.BIOMES.SHALLOW_WATER.id;
    const lavaId = GM.BIOMES.LAVA.id;
    const gooId = GM.BIOMES.GREY_GOO.id;
    const fShift4 = this.frame >> 4;
    const fShift3 = this.frame >> 3;
    const fShift2 = this.frame >> 2;

    for (let y = v.y0; y <= v.y1; y += step) {
      const rowOff = y * w.w;
      for (let x = v.x0; x <= v.x1; x += step) {
        const i = rowOff + x;
        const bid = w.biome[i];
        const fireV = w.fire[i];
        const radV = w.radiation[i];
        if (fireV <= 0.12 && radV <= 0.25 && bid !== lavaId && bid !== gooId) {
          if ((bid === closeOcean || bid === shallow) && ((x + y + fShift4) % 19 === 0)) {
            ctx.fillStyle = 'rgba(224,242,254,0.22)';
            ctx.fillRect(x * ts + 2, y * ts + 4, 5, 1.5);
          }
          continue;
        }
        const px = x * ts, py = y * ts;
        if (bid === lavaId) {
          ctx.fillStyle = wave > 0 ? 'rgba(254,240,138,0.35)' : 'rgba(239,68,68,0.25)';
          ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        }
        if (bid === gooId && ((x + y + fShift2) % 3 === 0)) {
          ctx.fillStyle = '#a1a1aa';
          ctx.fillRect(px + 2, py + 2, 3, 3);
        }
        if (fireV > 0.12) {
          const flick = ((this.frame + x * 5 + y * 3) & 3);
          ctx.fillStyle = 'rgba(249,115,22,0.85)';
          ctx.fillRect(px + 2, py + 2 - flick, ts - 4, ts - 2);
          ctx.fillStyle = 'rgba(253,224,71,0.9)';
          ctx.fillRect(px + 3, py + 4 - flick, ts - 6, ts - 5);
        }
        if (radV > 0.25 && ((x + y + fShift3) % 5 === 0)) {
          ctx.fillStyle = `rgba(163,230,53,${radV * 0.45})`;
          ctx.fillRect(px, py, ts, ts);
        }
      }
    }
  }

  bakeBordersCanvas() {
    const w = this.world, ts = this.tileSize;
    const bctx = this.bctx;
    bctx.clearRect(0, 0, this.worldPxW, this.worldPxH);
    const fillAlpha = this.overlay === 'political' ? 0.36 : 0.13;
    const edgeAlpha = this.overlay === 'political' ? 0.92 : 0.52;
    const nationMap = {};
    for (const n of this.sim.nations) nationMap[n.id] = n.color;

    for (let y = 0; y < w.h; y++) {
      const rowOff = y * w.w;
      for (let x = 0; x < w.w; x++) {
        const i = rowOff + x;
        const owner = w.cityOwner[i];
        if (owner < 0) continue;
        const col = nationMap[owner];
        if (!col) continue;
        const px = x * ts, py = y * ts;
        bctx.fillStyle = col;
        bctx.globalAlpha = fillAlpha;
        bctx.fillRect(px, py, ts, ts);
        bctx.globalAlpha = edgeAlpha;
        if (x === 0 || w.cityOwner[i - 1] !== owner) bctx.fillRect(px, py, 2, ts);
        if (x === w.w - 1 || w.cityOwner[i + 1] !== owner) bctx.fillRect(px + ts - 2, py, 2, ts);
        if (y === 0 || w.cityOwner[i - w.w] !== owner) bctx.fillRect(px, py, ts, 2);
        if (y === w.h - 1 || w.cityOwner[i + w.w] !== owner) bctx.fillRect(px, py + ts - 2, ts, 2);
      }
    }
    bctx.globalAlpha = 1;
    this.lastBorderBakeFrame = this.frame;
    this.lastBorderMode = this.overlay === 'political' ? 'political' : 'normal';
  }

  drawOverlays(ctx) {
    const w = this.world, ts = this.tileSize, v = this.vis;

    if (this.showBorders || this.overlay === 'political') {
      const modeKey = this.overlay === 'political' ? 'political' : 'normal';
      if (w.borderDirty || this.lastBorderMode !== modeKey || (this.frame - this.lastBorderBakeFrame) >= 75) {
        w.borderDirty = false;
        this.bakeBordersCanvas();
      }
      const sx = v.x0 * ts, sy = v.y0 * ts;
      const sw = (v.x1 - v.x0 + 1) * ts, sh = (v.y1 - v.y0 + 1) * ts;
      if (sw > 0 && sh > 0) ctx.drawImage(this.borderCanvas, sx, sy, sw, sh, sx, sy, sw, sh);

      if (this.overlay === 'political') {
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = 'rgba(239,68,68,0.82)';
        for (const n of this.sim.nations) {
          const cA = this.sim.getCity(n.capitalId);
          if (!cA) continue;
          for (const enemyId of n.wars) {
            if (enemyId < n.id) continue;
            const en = this.sim.getNation(enemyId);
            const cB = en ? this.sim.getCity(en.capitalId) : null;
            if (!cB) continue;
            ctx.beginPath(); ctx.moveTo(cA.x * ts, cA.y * ts); ctx.lineTo(cB.x * ts, cB.y * ts); ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    if (this.overlay === 'climate') {
      for (let y = 0; y < w.h; y += 2) {
        for (let x = 0; x < w.w; x += 2) {
          const t = w.temp[w.idx(x, y)];
          const norm = Math.max(0, Math.min(1, (t + 18) / 56));
          ctx.fillStyle = `rgba(${Math.round(norm * 255)},${Math.round(Math.sin(norm * Math.PI) * 190)},${Math.round((1 - norm) * 255)},0.46)`;
          ctx.fillRect(x * ts, y * ts, ts * 2, ts * 2);
        }
      }
    }

    if (this.overlay === 'pollution') {
      for (let y = 0; y < w.h; y++) {
        for (let x = 0; x < w.w; x++) {
          const i = w.idx(x, y);
          if (w.radiation[i] > 0.05) {
            ctx.fillStyle = `rgba(132,204,22,${Math.min(0.75, w.radiation[i])})`;
            ctx.fillRect(x * ts, y * ts, ts, ts);
          } else if (w.pollution[i] > 0.05) {
            ctx.fillStyle = `rgba(120,113,108,${Math.min(0.75, w.pollution[i] + 0.15)})`;
            ctx.fillRect(x * ts, y * ts, ts, ts);
          }
        }
      }
    }

    if (this.overlay === 'ecology') {
      for (let y = 0; y < w.h; y += 2) {
        for (let x = 0; x < w.w; x += 2) {
          const i = w.idx(x, y);
          const b = GM.BIOME_BY_ID[w.biome[i]];
          if (b.water) continue;
          const eco = Math.max(0, Math.min(1, b.fertility - w.pollution[i] * 0.8 - w.radiation[i]));
          ctx.fillStyle = `rgba(${Math.round((1 - eco) * 235)},${Math.round(eco * 215)},60,0.48)`;
          ctx.fillRect(x * ts, y * ts, ts * 2, ts * 2);
        }
      }
    }

    if (this.overlay === 'resources') {
      for (let y = 0; y < w.h; y++) {
        for (let x = 0; x < w.w; x++) {
          const ore = w.ores[w.idx(x, y)];
          if (ore === 0) continue;
          ctx.fillStyle = ore === 4 ? '#38bdf8' : (ore === 3 ? '#facc15' : (ore === 2 ? '#e2e8f0' : '#94a3b8'));
          ctx.beginPath(); ctx.arc((x + 0.5) * ts, (y + 0.5) * ts, 4.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    if (this.overlay === 'genetics') {
      for (const m of w.monoliths) {
        const grad = ctx.createRadialGradient(m.x * ts, m.y * ts, 4, m.x * ts, m.y * ts, 18 * ts);
        grad.addColorStop(0, 'rgba(192,132,252,0.55)');
        grad.addColorStop(1, 'rgba(192,132,252,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(m.x * ts, m.y * ts, 18 * ts, 0, Math.PI * 2); ctx.fill();
      }
      for (const e of this.sim.entities) {
        ctx.fillStyle = e.color; ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(e.x * ts, e.y * ts, e.traits.length * 3.5 + 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawVolcanoesAndMonoliths(ctx) {
    const ts = this.tileSize;
    const bob = Math.sin(this.frame * 0.08) * 3;

    // Vulcões Vivos
    for (const v of this.world.volcanoes) {
      const px = (v.x + 0.5) * ts, py = (v.y + 0.5) * ts;
      ctx.fillStyle = '#3f2e2b';
      ctx.beginPath(); ctx.moveTo(px, py - 15); ctx.lineTo(px + 13, py + 7); ctx.lineTo(px - 13, py + 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(px, py - 13, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(px, py - 13, 2, 0, Math.PI * 2); ctx.fill();
    }

    // Monólitos Pulsantes
    for (const m of this.world.monoliths) {
      const px = (m.x + 0.5) * ts, py = (m.y + 0.5) * ts;
      const pulse = 0.5 + 0.5 * Math.sin(this.frame * 0.1);
      const grad = ctx.createRadialGradient(px, py, 2, px, py, 24 + pulse * 10);
      grad.addColorStop(0, 'rgba(192,132,252,0.68)');
      grad.addColorStop(0.5, 'rgba(56,189,248,0.22)');
      grad.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py, 24 + pulse * 10, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(px, py + 5, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#1e1035'; ctx.fillRect(px - 4.5, py - 22 + bob, 9, 24);
      ctx.fillStyle = '#3b1f66'; ctx.fillRect(px - 4.5, py - 22 + bob, 3.5, 24);
      ctx.fillStyle = pulse > 0.5 ? '#e879f9' : '#38bdf8';
      ctx.fillRect(px - 1.5, py - 18 + bob, 3, 3);
      ctx.fillRect(px - 1, py - 12 + bob, 2, 6);
      ctx.fillRect(px - 1.5, py - 4 + bob, 3, 2);

      const pct = Math.min(1, m.pulseTimer / GM.CONFIG.MONOLITH_PULSE_REQ);
      ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.fillRect(px - 9, py + 8, 18, 2.5);
      ctx.fillStyle = '#c084fc'; ctx.fillRect(px - 9, py + 8, 18 * pct, 2.5);
    }

    // Fendas Temporais (Vórtice Ciano-Dourado!)
    for (const rf of this.world.timeRifts) {
      const px = rf.x * ts, py = rf.y * ts;
      const spin = this.frame * 0.12;
      ctx.save();
      ctx.translate(px, py);
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, spin, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 14, -spin * 1.3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Buracos Negros (Singularidade + Disco de Acreção!)
    for (const bh of this.world.blackHoles) {
      const px = bh.x * ts, py = bh.y * ts;
      const grad = ctx.createRadialGradient(px, py, 5, px, py, 26);
      grad.addColorStop(0, '#000000');
      grad.addColorStop(0.45, 'rgba(168,85,247,0.85)');
      grad.addColorStop(0.7, 'rgba(249,115,22,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.beginPath(); ctx.arc(px, py, 8.5, 0, Math.PI * 2); ctx.fill();
    }

    // Tsunamis (Muralha de onda turquesa + espuma!)
    for (const tsu of this.world.tsunamis) {
      const px = tsu.x * ts, py = tsu.y * ts;
      const ang = Math.atan2(tsu.vy, tsu.vx);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
      ctx.fillRect(-6, -tsu.width * ts, 12, tsu.width * 2 * ts);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
      ctx.fillRect(2, -tsu.width * ts, 5, tsu.width * 2 * ts);
      ctx.restore();
    }
  }

  drawVillages(ctx) {
    if (!this.sim.villages || this.sim.villages.length === 0) return;
    GM.Textures.init(ctx);
    const pats = GM.Textures.patterns;
    const ts = this.tileSize;
    const v = this.vis;

    for (const vil of this.sim.villages) {
      if (vil.x < v.x0 - 8 || vil.x > v.x1 + 8 || vil.y < v.y0 - 8 || vil.y > v.y1 + 8) continue;
      const vx = vil.x * ts + ts / 2, vy = vil.y * ts + ts / 2;
      const parentC = this.sim.getCity(vil.parentCityId);
      if (parentC) {
        ctx.strokeStyle = vil.era >= 5 ? 'rgba(100,116,139,0.38)' : 'rgba(161,120,76,0.42)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(parentC.x * ts + ts / 2, parentC.y * ts + ts / 2); ctx.lineTo(vx, vy); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Chão de terra batida / praça do vilarejo
      ctx.fillStyle = 'rgba(138, 104, 68, 0.34)';
      ctx.beginPath(); ctx.arc(vx, vy, 12, 0, Math.PI * 2); ctx.fill();

      const offsets = [[-6, -3], [5, -4], [-5, 5], [6, 4], [0, -7]];
      const count = Math.min(offsets.length, vil.houses || 3);
      for (let h = 0; h < count; h++) {
        const hx = vx + offsets[h][0], hy = vy + offsets[h][1];
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.fillRect(hx - 2.5, hy + 1, 6, 2);
        if (vil.era <= 1) {
          ctx.fillStyle = pats.thatch || '#9a6b3e';
          ctx.beginPath(); ctx.moveTo(hx, hy - 5); ctx.lineTo(hx + 3.5, hy + 1.5); ctx.lineTo(hx - 3.5, hy + 1.5); ctx.closePath(); ctx.fill();
        } else if (vil.era <= 5) {
          ctx.fillStyle = vil.era >= 4 ? (pats.brick || '#f5ecd7') : (pats.wood || '#d6c4a8');
          ctx.fillRect(hx - 2.6, hy - 3.5, 5.2, 4.5);
          ctx.fillStyle = pats.roofTile || '#b91c1c';
          ctx.beginPath(); ctx.moveTo(hx - 3.2, hy - 3.5); ctx.lineTo(hx, hy - 6.2); ctx.lineTo(hx + 3.2, hy - 3.5); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = vil.era >= 8 ? '#0f172a' : '#e2e8f0';
          ctx.fillRect(hx - 2.6, hy - 4.2, 5.2, 5.2);
          ctx.fillStyle = vil.era >= 8 ? '#22d3ee' : (vil.color || '#38bdf8');
          ctx.fillRect(hx - 2.6, hy - 4.2, 5.2, 1.4);
        }
      }

      // Bandeira / Fogueira central
      ctx.fillStyle = vil.color || '#facc15';
      ctx.fillRect(vx - 0.5, vy - 7, 1, 7);
      ctx.fillRect(vx + 0.5, vy - 7, 3.5, 2.2);

      if (this.cam.zoom >= 1.15) {
        ctx.font = '600 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15,23,42,0.72)';
        const tw = ctx.measureText(vil.name).width + 6;
        ctx.fillRect(vx - tw / 2, vy + 8, tw, 11);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(vil.name, vx, vy + 16);
      }
    }
  }

  drawCitiesAndPorts(ctx) {
    GM.Textures.init(ctx);
    const pats = GM.Textures.patterns;
    const ts = this.tileSize;
    const hBoost = this.tiltMode ? 1.55 : 1.0;

    // Pavimentação urbana e praça central sob cada cidade (textura por Era)
    for (const c of this.sim.cities) {
      const nation = this.sim.getNation(c.nationId);
      if (!nation) continue;
      const cx = c.x * ts + ts / 2, cy = c.y * ts + ts / 2;
      const rad = (2.4 + Math.min(2.6, (c.buildings.length || 3) * 0.14)) * ts;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      if (nation.era >= 8) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      } else if (nation.era >= 5) {
        ctx.fillStyle = pats.asphalt || 'rgba(51, 65, 85, 0.62)';
      } else if (nation.era >= 2) {
        ctx.fillStyle = pats.cobble || 'rgba(120, 113, 108, 0.52)';
      } else {
        ctx.fillStyle = 'rgba(146, 108, 68, 0.45)';
      }
      ctx.globalAlpha = nation.era >= 2 ? 0.58 : 0.42;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = nation.era >= 8 ? 'rgba(34,211,238,0.45)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Desenha portos primeiro
    for (const c of this.sim.cities) {
      const nation = this.sim.getNation(c.nationId);
      if (!nation) continue;
      if (c.port && nation.techs.has('navigation')) {
        const px = c.port.x * ts, py = c.port.y * ts;
        ctx.fillStyle = pats.wood || '#78350f'; ctx.fillRect(px - 3, py + 1, 14, 5);
        ctx.fillStyle = '#451a03'; ctx.fillRect(px - 3, py + 5, 14, 1.5);
        ctx.fillStyle = nation.color; ctx.fillRect(px + 2, py - 3, 4, 3.5);
      }
    }

    // Coleta e ordena todos os prédios por Y (Painter's Order!) para megacidades 3D impecáveis!
    const allB = [];
    for (const c of this.sim.cities) {
      const nation = this.sim.getNation(c.nationId);
      if (!nation) continue;
      for (const b of c.buildings) {
        allB.push({ c, b, nation, sy: c.y + b.dy });
      }
      // Foguete Espacial na plataforma em capitais da Era Espacial (Era 9+!)
      if (c.isCapital && nation.era >= 9) {
        allB.push({ c, b: { dx: 2.2, dy: -1.8, kind: 'rocket' }, nation, sy: c.y - 1.8 });
      }
    }
    allB.sort((a, b) => a.sy - b.sy);

    for (const item of allB) {
      const { c, b, nation } = item;
      const era = nation.era;
      const bx = (c.x + b.dx) * ts + ts / 2;
      const by = (c.y + b.dy) * ts + ts / 2;

      // Foguete Espacial branco e vermelho na torre de lançamento!
      if (b.kind === 'rocket') {
        const rh = 26 * hBoost;
        ctx.fillStyle = '#475569'; ctx.fillRect(bx - 6, by - 2, 12, 5); // base
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(bx + 3, by - rh * 0.9, 2, rh * 0.9); // torre
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx - 2.2, by - rh, 4.4, rh); // fuselagem
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(bx, by - rh - 5); ctx.lineTo(bx + 2.5, by - rh); ctx.lineTo(bx - 2.5, by - rh); ctx.closePath(); ctx.fill();
        ctx.fillRect(bx - 3.5, by - 4, 7, 3);
        continue;
      }

      const isHall = b.kind === 'hall';
      const isLandmark = b.kind === 'landmark';
      const hv = b.hVar || 1.0;
      const h = ((isHall ? 11.5 : (isLandmark ? 13 : (b.kind === 'tower' ? 12.5 : (b.kind === 'cottage' ? 4.8 : 6.4)))) + era * 2.5) * hv * hBoost;
      const w = isHall ? 12.5 : (b.kind === 'mansion' || b.kind === 'market' ? 10.5 : (b.kind === 'cottage' ? 6.2 : 8.0));

      // Sombra direcional
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.moveTo(bx - w / 2, by + 2);
      ctx.lineTo(bx + w / 2 + 4, by + 2);
      ctx.lineTo(bx + w / 2 + 6, by - 2.5);
      ctx.lineTo(bx - w / 2 + 2, by - 2.5);
      ctx.closePath();
      ctx.fill();

      // === MODELOS ESPECIAIS DE CONSTRUÇÃO (inspirados no vídeo do Earth Simulator!) ===
      if (b.kind === 'monument') {
        // Anel Monumental Luminoso estilo Earth Simulator (vídeo 00:08!)
        const pulse = Math.sin((this.realTime || 0) * 4 + c.id) * 1.2;
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(bx - 5.5, by - 2.5, 11, 5);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(bx, by - 5.5, 7 + pulse * 0.4, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(186,230,253,0.75)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(bx, by - 5.5, 9.5 + pulse * 0.5, 4.8, 0, 0, Math.PI * 2); ctx.stroke();
        continue;
      }
      if (b.kind === 'barracks') {
        // Acampamento Militar com tendas e bandeira da nação (vídeo 00:18!)
        ctx.fillStyle = '#785a3c';
        ctx.beginPath(); ctx.moveTo(bx - 5, by + 2); ctx.lineTo(bx, by - 7.5 * hBoost); ctx.lineTo(bx + 5, by + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4e3924';
        ctx.beginPath(); ctx.moveTo(bx, by - 7.5 * hBoost); ctx.lineTo(bx + 5, by + 2); ctx.lineTo(bx + 1, by + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(bx + 4.5, by - 12 * hBoost, 1.1, 13 * hBoost);
        ctx.fillStyle = nation.color; ctx.fillRect(bx + 5.5, by - 12 * hBoost, 5, 3);
        continue;
      }
      if (b.kind === 'market') {
        // Mercado com toldo listrado vermelho/creme
        ctx.fillStyle = '#d6c4a8'; ctx.fillRect(bx - w / 2, by - 6.5 * hBoost, w, 8.5 * hBoost);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(bx - w / 2 - 1, by - 7.8 * hBoost, w + 2, 2.8);
        ctx.fillStyle = '#fef3c7';
        for (let sx = -w / 2; sx < w / 2; sx += 3.2) ctx.fillRect(bx + sx, by - 7.8 * hBoost, 1.5, 2.8);
        continue;
      }
      if (b.kind === 'temple') {
        // Templo / Catedral com Cúpula Brilhante
        ctx.fillStyle = '#f1f5f9'; ctx.fillRect(bx - w / 2, by - h * 0.85, w, h * 0.85 + 2);
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(bx + 0.5, by - h * 0.85, w / 2 - 0.5, h * 0.85 + 2);
        ctx.fillStyle = era >= 6 ? '#22d3ee' : '#f59e0b';
        ctx.beginPath(); ctx.arc(bx, by - h * 0.85, w * 0.48, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.fillRect(bx - 0.6, by - h * 0.85 - w * 0.5 - 3, 1.2, 3.5);
        continue;
      }
      if (b.kind === 'library') {
        // Biblioteca / Academia de telhado azul-safira
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(bx - w / 2, by - h * 0.88, w, h * 0.88 + 2);
        ctx.fillStyle = '#2563eb';
        ctx.beginPath(); ctx.moveTo(bx - w / 2 - 1.2, by - h * 0.88); ctx.lineTo(bx, by - h * 0.88 - 4.8); ctx.lineTo(bx + w / 2 + 1.2, by - h * 0.88); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#93c5fd'; ctx.fillRect(bx - 2, by - h * 0.55, 4, 2.2);
        continue;
      }
      if (b.kind === 'mansion' || b.kind === 'tavern') {
        // Casa Enxaimel / Mansão Nobre (estilo vídeo 00:19: paredes claras, vigas marrons, telhado terracota!)
        const mh = (b.kind === 'mansion' ? 10.5 : 7.8) * hBoost;
        ctx.fillStyle = '#f5ecd7'; ctx.fillRect(bx - w / 2, by - mh, w, mh + 2);
        ctx.fillStyle = '#5c3317';
        ctx.fillRect(bx - w / 2, by - mh * 0.5, w, 1.1);
        ctx.fillRect(bx - 0.5, by - mh, 1.1, mh + 2);
        ctx.fillStyle = b.kind === 'tavern' ? '#9a3412' : '#b91c1c';
        ctx.beginPath(); ctx.moveTo(bx - w / 2 - 1.6, by - mh); ctx.lineTo(bx, by - mh - 4.8); ctx.lineTo(bx + w / 2 + 1.6, by - mh); ctx.closePath(); ctx.fill();
        if (b.kind === 'tavern') { ctx.fillStyle = '#facc15'; ctx.fillRect(bx - 1.8, by - 3.2, 2.2, 2); }
        continue;
      }

      if (era === 0) {
        // Era 0 — TRIBAL: Ocas de palha texturizadas + fogueira brilhando no centro!
        ctx.fillStyle = pats.thatch || '#9a6b3e';
        ctx.beginPath(); ctx.moveTo(bx, by - h); ctx.lineTo(bx + w / 2 + 0.8, by + 2); ctx.lineTo(bx - w / 2 - 0.8, by + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(42,24,10,0.42)';
        ctx.beginPath(); ctx.moveTo(bx, by - h); ctx.lineTo(bx + w / 2 + 0.8, by + 2); ctx.lineTo(bx + 1, by + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = nation.color; ctx.fillRect(bx - 1.8, by - h + 2.2, 3.6, 2);
        if (isHall) {
          const flick = Math.sin((this.realTime || 0) * 14 + c.id) * 0.9;
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.arc(bx, by + 4.5, 2.3 + flick * 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(bx, by + 4.1, 1.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (era === 1) {
        // Era 1 — BRONZE: Zigurate / Pirâmide escalonada texturizada!
        if (isHall) {
          ctx.fillStyle = '#d4a36a'; ctx.fillRect(bx - w * 0.56, by - h * 0.48, w * 1.12, h * 0.48 + 2);
          ctx.fillStyle = '#b48248'; ctx.fillRect(bx - w * 0.38, by - h * 0.82, w * 0.76, h * 0.36);
          ctx.fillStyle = '#eab308'; ctx.fillRect(bx - w * 0.22, by - h - 1, w * 0.44, h * 0.22);
          ctx.fillStyle = nation.color; ctx.fillRect(bx - w * 0.22, by - h - 2.2, w * 0.44, 1.5);
        } else {
          ctx.fillStyle = pats.wood || '#d4b483'; ctx.fillRect(bx - w / 2, by - h * 0.85, w, h * 0.85 + 2);
          ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(bx + 0.5, by - h * 0.85, w / 2 - 0.5, h * 0.85 + 2);
          ctx.fillStyle = pats.thatch || '#a16207'; ctx.fillRect(bx - w / 2 - 0.8, by - h * 0.85 - 1.5, w + 1.6, 2.2);
        }
      } else if (era === 2) {
        // Era 2 — CLÁSSICA: Templo de Mármore texturizado com colunas brancas e telhado!
        ctx.fillStyle = pats.marble || '#f1f5f9'; ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(bx + 0.8, by - h, w / 2 - 0.8, h + 2);
        ctx.fillStyle = '#cbd5e1';
        for (let k = -1; k <= 1; k++) ctx.fillRect(bx + k * (w * 0.28) - 0.6, by - h + 1.5, 1.2, h);
        ctx.fillStyle = isHall ? nation.color : (pats.roofTile || '#b91c1c');
        ctx.beginPath(); ctx.moveTo(bx - w / 2 - 1.8, by - h); ctx.lineTo(bx, by - h - 5.2); ctx.lineTo(bx + w / 2 + 1.8, by - h); ctx.closePath(); ctx.fill();
      } else if (era === 3) {
        // Era 3 — MEDIEVAL: Castelo de pedra texturizada com ameias e estandarte!
        ctx.fillStyle = pats.stone || '#64748b'; ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = 'rgba(15,23,42,0.26)'; ctx.fillRect(bx + 0.5, by - h, w / 2 - 0.5, h + 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx - w / 2, by - h - 2.2, 2.2, 2.2);
        ctx.fillRect(bx - 1.1, by - h - 2.2, 2.2, 2.2);
        ctx.fillRect(bx + w / 2 - 2.2, by - h - 2.2, 2.2, 2.2);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(bx - 1.8, by - h * 0.55, 1.8, 2.2);
        if (isHall) {
          ctx.fillStyle = pats.roofTile || '#7f1d1d';
          ctx.beginPath(); ctx.moveTo(bx - w * 0.34, by - h - 2); ctx.lineTo(bx, by - h - 9.5); ctx.lineTo(bx + w * 0.34, by - h - 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(bx - 0.6, by - h - 14, 1.2, 5);
          ctx.fillStyle = nation.color; ctx.fillRect(bx + 0.5, by - h - 14, 5.5, 3);
        }
      } else if (era === 4) {
        // Era 4 — RENASCENÇA: Palácios clássicos texturizados com cúpula dourada/terracota!
        ctx.fillStyle = pats.marble || '#f5ecd7'; ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = 'rgba(120,60,20,0.18)'; ctx.fillRect(bx + 0.5, by - h, w / 2 - 0.5, h + 2);
        ctx.fillStyle = isHall ? '#eab308' : (pats.roofTile || '#b45309');
        ctx.beginPath(); ctx.arc(bx, by - h, w * 0.46, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.fillRect(bx - 0.6, by - h - w * 0.5 - 2.5, 1.2, 3);
      } else if (era === 5) {
        // Era 5 — INDUSTRIAL: Fábricas de tijolo texturizado com chaminé!
        ctx.fillStyle = pats.brick || '#85402b'; ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(bx + 0.5, by - h, w / 2 - 0.5, h + 2);
        ctx.fillStyle = '#334155'; ctx.fillRect(bx + w / 2 - 2.8, by - h - 7, 2.4, 7);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(bx + w / 2 - 2.8, by - h - 6, 2.4, 1.4);
        ctx.fillStyle = '#fef08a';
        for (let wy = by - h + 3; wy < by - 1; wy += 3.6) ctx.fillRect(bx - w / 2 + 1.5, wy, 2.2, 1.6);
        if ((this.frame + c.id) % 34 === 0 && Math.random() < 0.25) {
          this.sim.spawnParticle(c.x + b.dx + 0.3, c.y + b.dy - 0.8, 'rgba(148,163,184,0.6)', 0.05, -0.08, 24, 2.2);
        }
      } else if (era === 6 || era === 7) {
        // Era 6/7 — ATÔMICA & MODERNA: Arranha-céus texturizados em vidro reflexivo!
        ctx.fillStyle = isLandmark ? '#991b1b' : (pats.glass || (era === 6 ? '#64748b' : '#475569'));
        ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = isLandmark ? 'rgba(0,0,0,0.3)' : 'rgba(15,23,42,0.34)';
        ctx.fillRect(bx + 0.5, by - h, w / 2 - 0.5, h + 2);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(bx - w / 2, by - h, w, 1.6);
        ctx.fillStyle = era === 6 ? '#fef08a' : '#bae6fd';
        for (let wy = by - h + 3; wy < by - 1; wy += 3.1) {
          ctx.fillRect(bx - w / 2 + 1.2, wy, 1.9, 1.4);
          ctx.fillRect(bx + 0.6, wy, 1.9, 1.4);
        }
        if (isHall || isLandmark) {
          ctx.fillStyle = isLandmark ? '#b91c1c' : '#334155';
          ctx.fillRect(bx - w * 0.3, by - h - 3.5, w * 0.6, 3.5);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(bx - 0.5, by - h - 10, 1, 6.5);
          if ((Math.floor((this.realTime || 0) * 2.5)) & 1) { ctx.fillStyle = '#ef4444'; ctx.fillRect(bx - 1, by - h - 11, 2, 2); }
        }
      } else if (era === 8) {
        // Era 8 — CIBERNÉTICA: Torres Neo-Cyber com textura circuito + neon!
        ctx.fillStyle = pats.cyber || '#0f172a'; ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = 'rgba(15,23,42,0.38)'; ctx.fillRect(bx, by - h, w * 0.5, h + 2);
        ctx.fillStyle = '#22d3ee'; ctx.fillRect(bx - w / 2, by - h, 1.5, h);
        ctx.fillStyle = nation.color; ctx.fillRect(bx + w / 2 - 1.5, by - h + 2, 1.5, h - 2);
        if (isHall) {
          ctx.fillStyle = 'rgba(34,211,238,0.38)';
          ctx.beginPath(); ctx.arc(bx, by - h, w * 0.45, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#f472b6'; ctx.fillRect(bx - 1.0, by - h - 7, 2.0, 4.5);
        }
      } else {
        // Era 9/10/11 — ESPACIAL, INTERESTELAR & TRANSCENDENTE: Arcologias texturizadas!
        const isTrans = era >= 11;
        ctx.fillStyle = isTrans ? '#fef3c7' : (isLandmark ? '#dc2626' : (pats.space || '#e2e8f0'));
        ctx.fillRect(bx - w / 2, by - h, w, h + 2);
        ctx.fillStyle = isTrans ? '#f59e0b' : (isLandmark ? '#991b1b' : 'rgba(15,23,42,0.22)');
        ctx.fillRect(bx + 0.5, by - h, w / 2 - 0.5, h + 2);
        ctx.fillStyle = isTrans ? '#fde047' : (era >= 10 ? '#c084fc' : '#38bdf8');
        for (let wy = by - h + 3; wy < by - 1; wy += 3.5) ctx.fillRect(bx - w / 2 + 1.2, wy, w - 2.4, 1.2);
        if (isHall) {
          const rot = Math.sin((this.realTime || 0) * 2.4 + c.id) * 0.3;
          ctx.fillStyle = isTrans ? '#fde047' : '#a855f7'; ctx.beginPath(); ctx.arc(bx, by - h, w * 0.48, Math.PI, 0); ctx.fill();
          ctx.save();
          ctx.translate(bx, by - h - 4.5);
          ctx.rotate(rot);
          ctx.strokeStyle = isTrans ? '#fef08a' : '#38bdf8'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.ellipse(0, 0, w * 0.82, 2.9, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  drawShipsAndCaravans(ctx) {
    const ts = this.tileSize;
    const tReal = this.realTime || 0;

    // 1. Embarcações (Pesca, Comércio, Migrantes & Navios de Guerra por Era!)
    for (const sh of this.sim.ships) {
      const px = sh.x * ts, py = sh.y * ts;
      const ang = sh.angle || 0;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);

      // Esteira branca em V na água
      const wake = 4 + Math.sin(tReal * 8 + px) * 1.4;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(-11 - wake * 0.4, -3.2);
      ctx.moveTo(-6, 0); ctx.lineTo(-11 - wake * 0.4, 3.2);
      ctx.stroke();

      if (sh.era <= 1 && sh.kind === 'fishing') {
        // Canoa / jangada de madeira com remo
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d97706'; ctx.fillRect(-2, -1, 4, 2);
        ctx.fillStyle = sh.color || '#fef08a'; ctx.fillRect(0.5, -4, 1.5, 4);
      } else if (sh.era <= 4) {
        // Caravela / Galeão à vela
        ctx.fillStyle = '#713f12';
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(3, 3.4); ctx.lineTo(-7, 3.0); ctx.lineTo(-7, -3.0); ctx.lineTo(3, -3.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = sh.kind === 'war' ? '#ef4444' : (sh.kind === 'migrant' ? '#38bdf8' : '#fef9c3');
        ctx.fillRect(-1.5, -5.2, 3.2, 10.4);
        ctx.fillStyle = sh.color || '#facc15';
        ctx.fillRect(1.5, -2.5, 3.8, 5);
      } else if (sh.era <= 7) {
        // Navio metálico / Cargueiro com chaminé
        ctx.fillStyle = sh.kind === 'war' ? '#334155' : '#475569';
        ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(4, 3.5); ctx.lineTo(-8, 3.5); ctx.lineTo(-8, -3.5); ctx.lineTo(4, -3.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-5, -2.2, 6, 4.4);
        ctx.fillStyle = sh.kind === 'war' ? '#ef4444' : (sh.color || '#f59e0b');
        ctx.fillRect(-3, -1.2, 2.6, 2.4);
      } else {
        // Navio Hidrofoil / Iate Futurista Neon
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, 3.4); ctx.lineTo(-8, 2.6); ctx.lineTo(-8, -2.6); ctx.lineTo(2, -3.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = sh.color || '#38bdf8'; ctx.fillRect(-2, -1.2, 5, 2.4);
      }
      ctx.restore();
    }

    // 2. Veículos Terrestres por Era (Carroças -> Carruagens -> Carros/Caminhões -> Hovercars!)
    for (const vh of (this.sim.vehicles || [])) {
      const px = vh.x * ts, py = vh.y * ts;
      const ang = vh.angle || 0;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-4, -2, 8, 5.5);

      if (vh.kind === 'cart' || vh.kind === 'carriage') {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(-3, -3.2, 2, 6.4); ctx.fillRect(1, -3.2, 2, 6.4);
        ctx.fillStyle = vh.kind === 'carriage' ? (vh.color || '#991b1b') : '#92400e';
        ctx.fillRect(-3.8, -2.2, 7.6, 4.4);
        ctx.fillStyle = '#fef3c7'; ctx.fillRect(-2, -1.6, 4, 3.2);
      } else if (vh.kind === 'car' || vh.kind === 'truck') {
        const len = vh.kind === 'truck' ? 9.5 : 7.0;
        ctx.fillStyle = vh.kind === 'truck' ? '#e2e8f0' : (vh.color || '#38bdf8');
        ctx.fillRect(-len / 2, -2.3, len, 4.6);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(len * 0.1, -1.8, 2.2, 3.6);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(len / 2 - 0.5, -2.0, 1.4, 1.2); ctx.fillRect(len / 2 - 0.5, 0.8, 1.4, 1.2);
      } else {
        // Hovercar futurista com brilho neon
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-4.5, -2.2, 9, 4.4);
        ctx.fillStyle = '#22d3ee'; ctx.fillRect(-5.5, -1.2, 2, 2.4);
        ctx.fillStyle = vh.color || '#a855f7'; ctx.fillRect(-1.5, -1.4, 4.5, 2.8);
      }
      ctx.restore();
    }

    // 3. Caravanas Comerciais terrestres
    for (const tr of this.sim.tradeCaravans) {
      const px = tr.x * ts, py = tr.y * ts;
      if (this.overlay === 'political') {
        ctx.strokeStyle = 'rgba(250,204,21,0.22)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tr.fromCity.x * ts, tr.fromCity.y * ts); ctx.lineTo(tr.toCity.x * ts, tr.toCity.y * ts); ctx.stroke();
      }
      ctx.fillStyle = '#78350f'; ctx.fillRect(px - 2.6, py - 2, 5.2, 4);
      ctx.fillStyle = '#facc15'; ctx.fillRect(px - 1.6, py - 1.5, 3.2, 2.6);
    }
  }

  drawEntities(ctx) {
    const ts = this.tileSize, v = this.vis;
    const zoomed = this.cam.zoom >= 1.35;
    const alpha = this.interpAlpha !== undefined ? this.interpAlpha : 1;
    const tReal = this.realTime || (performance.now() * 0.001);

    for (const e of this.sim.entities) {
      // Interpolação sub-frame (prevX/prevY -> x/y) para movimento 100% liso a 60-144 FPS no zoom!
      const rx = e.prevX !== undefined ? (e.prevX + (e.x - e.prevX) * alpha) : e.x;
      const ry = e.prevY !== undefined ? (e.prevY + (e.y - e.prevY) * alpha) : e.y;
      if (rx < v.x0 - 2 || rx > v.x1 + 2 || ry < v.y0 - 2 || ry > v.y1 + 2) continue;
      const px = rx * ts, py = ry * ts;

      if (e.speciesId === 'dragon') {
        const wing = Math.sin(tReal * 10) * 9;
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath(); ctx.ellipse(px, py + 12, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath(); ctx.moveTo(px, py - 9); ctx.lineTo(px - 14, py - 13 + wing); ctx.lineTo(px - 5, py - 3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px, py - 9); ctx.lineTo(px + 14, py - 13 + wing); ctx.lineTo(px + 5, py - 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.fillRect(px - 4.5, py - 12, 9, 8);
        ctx.fillStyle = '#facc15'; ctx.fillRect(px + (e.facing > 0 ? 2.5 : -4.5), py - 10, 2, 2);
        continue;
      }

      const ageScale = (e.sapient && e.age < 13) ? 0.76 : 1.0;
      const traitScale = (e.hasTrait('giant') ? 1.32 : (e.hasTrait('tiny') ? 0.78 : 1.0)) * 0.68 * ageScale;
      const isMoving = Math.abs(e.x - (e.prevX ?? e.x)) + Math.abs(e.y - (e.prevY ?? e.y)) > 0.015;
      const stepOsc = isMoving ? Math.sin(tReal * 11 + e.id * 1.7) : Math.sin(tReal * 2.6 + e.id) * 0.2;
      const bob = isMoving ? (Math.abs(stepOsc) * 0.85) : (Math.sin(tReal * 3 + e.id) * 0.16 + 0.16);
      const nation = e.nationId >= 0 ? this.sim.getNation(e.nationId) : null;
      const realmObj = e.getRealm();
      const s = traitScale;
      const f = e.facing >= 0 ? 1 : -1;

      if (e.inWater) {
        const rip = 2.8 + Math.sin(tReal * 6 + e.id) * 0.8;
        ctx.strokeStyle = 'rgba(224,242,254,0.72)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.ellipse(px, py + 0.5, rip, rip * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(px - 2.1 * s, py - 3.2 * s, 4.2 * s, 3.2 * s);
        ctx.fillStyle = e.infected || e.zombieVirus ? '#84cc16' : e.skinColor;
        ctx.fillRect(px - 1.6 * s, py - 2.7 * s, 3.2 * s, 2.3 * s);
        continue;
      }

      // Sombra no solo
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(px, py + 1.1 * s, 2.9 * s, 1.2 * s, 0, 0, Math.PI * 2); ctx.fill();

      // Aura de Cultivo de Qi (Reino 1..8) + Espada Espiritual
      if (realmObj.aura) {
        const pulse = 4.2 + e.realm * 0.45 + Math.sin(tReal * 5 + e.id) * 0.65;
        ctx.strokeStyle = realmObj.aura;
        ctx.lineWidth = e.realm >= 5 ? 1.4 : 0.9;
        ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.arc(px, py - 3.2 * s, pulse * s, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
        if (e.realm >= 4) {
          const sa = tReal * 4.5 + e.id;
          const sx = px + Math.cos(sa) * 5.6 * s;
          const sy = py - 4.6 * s + Math.sin(sa) * 2.2 * s;
          ctx.fillStyle = '#0b1120'; ctx.fillRect(sx - 0.9, sy - 2.8, 1.8, 4.8);
          ctx.fillStyle = '#e0f2fe'; ctx.fillRect(sx - 0.5, sy - 2.4, 1.0, 4.0);
          ctx.fillStyle = realmObj.aura; ctx.fillRect(sx - 1.3, sy, 2.6, 0.9);
        }
      }

      // Anéis de Seleção / Transmigrado / Prodígio / Híbrido
      if (e === this.selectedEntity) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(px, py - 3.0 * s, 5.8 * s, 0, Math.PI * 2); ctx.stroke();
      } else if (e.isTransmigrator) {
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(px, py - 3.0 * s, 5.2 * s, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(px, py - 3.0 * s, 3.9 * s, 0, Math.PI * 2); ctx.stroke();
      } else if (e.isProdigy) {
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.arc(px, py - 3.0 * s, 4.6 * s, 0, Math.PI * 2); ctx.stroke();
      } else if (e.mad) {
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(px, py - 3.0 * s, 4.4 * s, 0, Math.PI * 2); ctx.stroke();
      }

      // === FAUNA SELVAGEM ÚNICA POR ESPÉCIE (8 animais distintos com contorno escuro!) ===
      if (!e.sapient && e.speciesId !== 'zombie') {
        const bY = py - (2.8 + bob * 0.6) * s;
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(px - 3.3 * s, bY - 0.5 * s, 6.6 * s, 3.6 * s);
        ctx.fillStyle = e.skinColor;
        ctx.fillRect(px - 2.8 * s, bY, 5.6 * s, 2.6 * s);

        if (e.speciesId === 'crab') {
          ctx.fillStyle = '#0b1120';
          ctx.fillRect(px - 4.4 * s, bY - 1.4 * s, 1.8 * s, 1.8 * s);
          ctx.fillRect(px + 2.6 * s, bY - 1.4 * s, 1.8 * s, 1.8 * s);
          ctx.fillStyle = '#f87171';
          ctx.fillRect(px - 4.1 * s, bY - 1.1 * s, 1.2 * s, 1.2 * s);
          ctx.fillRect(px + 2.9 * s, bY - 1.1 * s, 1.2 * s, 1.2 * s);
          ctx.fillStyle = '#0b1120';
          ctx.fillRect(px - 1.4 * s, bY - 1.3 * s, 0.8 * s, 0.9 * s);
          ctx.fillRect(px + 0.6 * s, bY - 1.3 * s, 0.8 * s, 0.9 * s);
        } else if (e.speciesId === 'eagle') {
          const wf = Math.sin(tReal * 12 + e.id) * 1.4;
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px - 5.2 * s, bY - (1.4 + wf) * s, 2.6 * s, 1.8 * s);
          ctx.fillRect(px + 2.6 * s, bY - (1.4 + wf) * s, 2.6 * s, 1.8 * s);
          const hx = px + (f > 0 ? 1.6 : -3.8) * s;
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(hx, bY - 1.5 * s, 2.2 * s, 2.0 * s);
          ctx.fillStyle = '#facc15'; ctx.fillRect(hx + (f > 0 ? 2.1 : -1.0) * s, bY - 0.8 * s, 1.1 * s, 0.9 * s);
        } else if (e.speciesId === 'frog') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(px - 2.2 * s, bY - 1.8 * s, 1.6 * s, 1.4 * s);
          ctx.fillRect(px + 0.6 * s, bY - 1.8 * s, 1.6 * s, 1.4 * s);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(px - 1.9 * s, bY - 1.5 * s, 1.0 * s, 0.9 * s);
          ctx.fillRect(px + 0.9 * s, bY - 1.5 * s, 1.0 * s, 0.9 * s);
        } else {
          const hx = px + (f > 0 ? 1.5 : -3.7) * s;
          ctx.fillStyle = '#0b1120'; ctx.fillRect(hx - 0.4 * s, bY - 1.8 * s, 3.0 * s, 2.8 * s);
          ctx.fillStyle = e.skinColor; ctx.fillRect(hx, bY - 1.4 * s, 2.2 * s, 2.0 * s);
          ctx.fillStyle = '#0b1120'; ctx.fillRect(hx + (f > 0 ? 1.3 : 0.3) * s, bY - 0.8 * s, 0.7 * s, 0.7 * s);
          if (e.speciesId === 'wolf' || e.speciesId === 'cat' || e.speciesId === 'bear') {
            ctx.fillStyle = e.skinColor;
            ctx.fillRect(hx + 0.1 * s, bY - 2.2 * s, 0.8 * s, 0.9 * s);
            ctx.fillRect(hx + 1.3 * s, bY - 2.2 * s, 0.8 * s, 0.9 * s);
          } else if (e.speciesId === 'rat') {
            ctx.fillStyle = '#f9a8d4';
            ctx.fillRect(hx + 0.8 * s, bY - 2.2 * s, 1.1 * s, 1.1 * s);
            ctx.fillRect(px + (f > 0 ? -4.8 : 2.8) * s, bY + 0.8 * s, 2.4 * s, 0.6 * s);
          } else if (e.speciesId === 'croc') {
            ctx.fillStyle = '#15803d';
            ctx.fillRect(hx + (f > 0 ? 1.8 : -1.4) * s, bY - 0.8 * s, 1.8 * s, 1.1 * s);
          }
        }
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(px - 2.2 * s, py - (0.6 - stepOsc * 0.4) * s, 1.1 * s, 1.4 * s);
        ctx.fillRect(px + 1.1 * s, py - (0.6 + stepOsc * 0.4) * s, 1.1 * s, 1.4 * s);
        continue;
      }

      const yBase = py - bob * s;
      this.drawSapientSprite(ctx, e, px, py, yBase, stepOsc, s, f, tReal, nation, realmObj);

      // Estrela dourada de unidade Favoritada!
      if (e.favorite) {
        ctx.fillStyle = '#fde047';
        ctx.font = `bold ${Math.max(7, Math.round(7.5 * s))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('★', px, yBase - 12.2 * s);
      }

      if (e.speechTimer > 0 && e.speechText && (zoomed || e.speechTimer > 38)) {
        const bs = 1 / Math.max(1, this.cam.zoom / 2.4);
        ctx.save();
        ctx.translate(px, yBase - 12.8 * s);
        ctx.scale(bs, bs);
        ctx.font = 'bold 7.5px system-ui, sans-serif';
        const tw = ctx.measureText(e.speechText).width + 9;
        ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = realmObj.aura || '#c084fc'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.roundRect(-tw / 2, -11, tw, 12, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
        ctx.fillText(e.speechText, 0, -2.5);
        ctx.restore();
      }
    }
  }

  drawPortraitCanvas(canvas, e) {
    if (!canvas || !e) return;
    const pctx = canvas.getContext('2d');
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, canvas.width, canvas.height);
    const nation = e.nationId >= 0 ? this.sim.getNation(e.nationId) : null;
    const realmObj = e.getRealm();
    const px = canvas.width * 0.5;
    const py = canvas.height * 0.86;
    if (!e.sapient && e.speciesId !== 'zombie') {
      pctx.fillStyle = '#0b1120'; pctx.fillRect(px - 14, py - 24, 28, 16);
      pctx.fillStyle = e.skinColor || '#9ca3af'; pctx.fillRect(px - 12, py - 22, 24, 12);
      return;
    }
    this.drawSapientSprite(pctx, e, px, py, py, 0, 3.6, 1, this.realTime || 0, nation, realmObj);
  }

  drawSapientSprite(ctx, e, px, py, yBase, stepOsc, s, f, tReal, nation, realmObj) {
    const sp = e.speciesId;
    const sr = e.subraceName || '';
    const bodyCol = sp === 'zombie' ? '#4d7c0f' : (nation ? nation.color : e.color);
    let skinCol = (e.infected || e.zombieVirus) ? '#84cc16' : (e.skinColor || '#f2c9a0');
    let armorOverride = null;
    let hairCol = null;
    let eyeCol = sp === 'vampire' ? '#ef4444' : (sp === 'automaton' ? '#22d3ee' : '#0f172a');

    if (sp === 'elf') {
      if (sr === 'Silvestre') { armorOverride = '#15803d'; hairCol = '#78350f'; eyeCol = '#22c55e'; }
      else if (sr === 'Elfo Negro') { skinCol = '#3b3355'; armorOverride = '#1e1b4b'; hairCol = '#f8fafc'; eyeCol = '#f43f5e'; }
      else { armorOverride = '#e2e8f0'; hairCol = '#fde047'; eyeCol = '#38bdf8'; }
    } else if (sp === 'human') {
      if (sr === 'Nômade') { skinCol = '#d4a373'; armorOverride = '#eab308'; }
      else if (sr === 'Arcano') { armorOverride = '#1d4ed8'; eyeCol = '#38bdf8'; }
    } else if (sp === 'orc') {
      if (sr === 'Xamã') { skinCol = '#3f6e38'; armorOverride = '#5c3d2e'; }
      else if (sr === 'Colosso') { skinCol = '#9a3412'; armorOverride = '#451a03'; s *= 1.14; }
    } else if (sp === 'dwarf') {
      s *= 0.90;
      if (sr === 'da Forja') { armorOverride = '#451a03'; hairCol = '#ea580c'; }
      else if (sr === 'Rúnico') { armorOverride = '#1e3a8a'; hairCol = '#facc15'; eyeCol = '#22d3ee'; }
      else { armorOverride = '#64748b'; hairCol = '#78350f'; }
    } else if (sp === 'demon') {
      if (sr === 'Abissal') { skinCol = '#4c1d95'; armorOverride = '#1e1b4b'; eyeCol = '#e879f9'; }
      else if (sr === 'Ígneo') { skinCol = '#dc2626'; armorOverride = '#7c2d12'; eyeCol = '#fde047'; }
      else { skinCol = '#9f1239'; armorOverride = '#27101f'; eyeCol = '#fb7185'; }
    } else if (sp === 'angel') {
      if (sr === 'Valquíria') { armorOverride = '#cbd5e1'; eyeCol = '#22d3ee'; }
      else if (sr === 'Solar') { armorOverride = '#f59e0b'; eyeCol = '#fef08a'; }
      else { armorOverride = '#f8fafc'; eyeCol = '#38bdf8'; }
    } else if (sp === 'vampire') {
      skinCol = '#f1f5f9';
      if (sr === 'Noturno') { armorOverride = '#0f172a'; }
      else if (sr === 'Ancestral') { armorOverride = '#4c1d95'; hairCol = '#f8fafc'; }
      else { armorOverride = '#1c1917'; }
    } else if (sp === 'dragonkin') {
      if (sr === 'Vulcânico') { skinCol = '#292524'; armorOverride = '#ea580c'; eyeCol = '#facc15'; }
      else if (sr === 'Tempestuoso') { skinCol = '#1d4ed8'; armorOverride = '#38bdf8'; eyeCol = '#67e8f9'; }
      else { skinCol = '#d97706'; armorOverride = '#fde047'; eyeCol = '#ef4444'; }
    } else if (sp === 'automaton') {
      if (sr === 'Quântico') { skinCol = '#f8fafc'; armorOverride = '#0f172a'; eyeCol = '#22d3ee'; }
      else if (sr === 'Aegis') { skinCol = '#64748b'; armorOverride = '#1d4ed8'; eyeCol = '#60a5fa'; }
      else { skinCol = '#b45309'; armorOverride = '#78350f'; eyeCol = '#fbbf24'; }
    } else if (sp === 'kitsune') {
      if (sr === 'Ilusionista') { skinCol = '#f0abfc'; armorOverride = '#581c87'; eyeCol = '#f472b6'; }
      else if (sr === 'Celeste') { skinCol = '#f8fafc'; armorOverride = '#e2e8f0'; eyeCol = '#22d3ee'; }
      else { skinCol = '#fb923c'; armorOverride = '#f8fafc'; eyeCol = '#facc15'; }
    } else if (sp === 'lupino') {
      if (sr === 'Lunar') { skinCol = '#312e81'; eyeCol = '#22d3ee'; }
      else if (sr === 'Boreal') { skinCol = '#f1f5f9'; eyeCol = '#38bdf8'; }
      else { skinCol = '#64748b'; eyeCol = '#facc15'; }
    } else if (sp === 'anfibio') {
      if (sr === 'Abissal') { skinCol = '#0d9488'; eyeCol = '#67e8f9'; }
      else if (sr === 'Tóxico') { skinCol = '#84cc16'; eyeCol = '#c084fc'; }
      else { skinCol = '#22c55e'; eyeCol = '#facc15'; }
    } else if (sp === 'crustax') {
      if (sr === 'Mercador') { skinCol = '#ea580c'; armorOverride = '#facc15'; }
      else if (sr === 'Cristalino') { skinCol = '#0284c7'; armorOverride = '#67e8f9'; eyeCol = '#ffffff'; }
      else { skinCol = '#dc2626'; armorOverride = '#475569'; }
    } else if (sp === 'ursoide') {
      s *= 1.12;
      if (sr === 'Glacial') { skinCol = '#f8fafc'; armorOverride = '#38bdf8'; }
      else if (sr === 'Guardião') { skinCol = '#44403c'; armorOverride = '#94a3b8'; }
      else { skinCol = '#78350f'; armorOverride = '#451a03'; }
    } else if (sp === 'avian') {
      if (sr === 'Solar') { skinCol = '#d97706'; armorOverride = '#fde047'; }
      else if (sr === 'Sábio') { skinCol = '#f8fafc'; armorOverride = '#1e3a8a'; }
      else { skinCol = '#2563eb'; armorOverride = '#38bdf8'; }
    } else if (sp === 'ratto') {
      s *= 0.88;
      if (sr === 'Engenheiro') { skinCol = '#92400e'; armorOverride = '#78350f'; }
      else if (sr === 'Alquímico') { skinCol = '#e2e8f0'; armorOverride = '#166534'; eyeCol = '#4ade80'; }
      else { skinCol = '#334155'; armorOverride = '#0f172a'; eyeCol = '#ef4444'; }
    } else if (sp === 'felideo') {
      if (sr === 'Real') { skinCol = '#f59e0b'; armorOverride = '#b91c1c'; }
      else if (sr === 'Caçador') { skinCol = '#1e293b'; armorOverride = '#334155'; eyeCol = '#4ade80'; }
      else { skinCol = '#fb923c'; armorOverride = '#0d9488'; eyeCol = '#22c55e'; }
    } else if (sp === 'saurian') {
      if (sr === 'Pântano') { skinCol = '#4d7c0f'; armorOverride = '#365314'; }
      else if (sr === 'Ancestral') { skinCol = '#0d9488'; armorOverride = '#facc15'; }
      else { skinCol = '#16a34a'; armorOverride = '#eab308'; }
    }

    const torsoMain = armorOverride || bodyCol;

    // 1. Capa esvoaçante atrás
    if (e.isRuler || e.realm >= 3 || sp === 'vampire' || e.isTransmigrator || (sp === 'human' && sr === 'Imperial') || (sp === 'felideo' && sr === 'Real')) {
      const capeCol = e.isRuler ? '#b91c1c' : (sp === 'vampire' ? (sr === 'Noturno' ? '#312e81' : '#881337') : (realmObj.aura || '#dc2626'));
      const cx = px + (f > 0 ? -3.4 : 0.6) * s;
      ctx.fillStyle = '#0b1120'; ctx.fillRect(cx - 0.4 * s, yBase - 5.4 * s, 3.4 * s, 5.0 * s);
      ctx.fillStyle = capeCol;   ctx.fillRect(cx, yBase - 5.0 * s, 2.6 * s, 4.2 * s);
    }

    // 2. Asas / Caudas / Carapaça
    if (e.hasTrait('winged') || e.hasTrait('celestial_wings') || sp === 'angel' || sp === 'avian' || sp === 'demon') {
      const wf = Math.sin(tReal * 10 + e.id) * 1.1;
      const wCol = sp === 'demon' ? (sr === 'Ígneo' ? '#9a3412' : '#4c1d95') : (sp === 'avian' ? skinCol : (sr === 'Solar' ? '#fde047' : '#f8fafc'));
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 5.6 * s, yBase - (6.0 + wf) * s, 3.3 * s, 2.7 * s);
      ctx.fillRect(px + 2.3 * s, yBase - (6.0 + wf) * s, 3.3 * s, 2.7 * s);
      ctx.fillStyle = wCol;
      ctx.fillRect(px - 5.1 * s, yBase - (5.6 + wf) * s, 2.4 * s, 1.8 * s);
      ctx.fillRect(px + 2.7 * s, yBase - (5.6 + wf) * s, 2.4 * s, 1.8 * s);
      if (sp === 'angel' && sr === 'Serafim') {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(px - 4.4 * s, yBase - (7.6 + wf) * s, 1.8 * s, 1.4 * s);
        ctx.fillRect(px + 2.6 * s, yBase - (7.6 + wf) * s, 1.8 * s, 1.4 * s);
      }
    } else if (sp === 'kitsune') {
      const tw = Math.sin(tReal * 7 + e.id) * 0.8;
      const tipCol = sr === 'Celeste' ? '#22d3ee' : (sr === 'Ilusionista' ? '#f472b6' : '#fff7ed');
      for (let ti = -1; ti <= 1; ti++) {
        const tx = px + (f > 0 ? -4.8 : 2.0) * s;
        const ty = yBase - (4.2 + tw + ti * 1.4) * s;
        ctx.fillStyle = '#0b1120'; ctx.fillRect(tx - 0.3 * s, ty - 0.3 * s, 2.9 * s, 1.8 * s);
        ctx.fillStyle = skinCol;   ctx.fillRect(tx, ty, 2.3 * s, 1.2 * s);
        ctx.fillStyle = tipCol;    ctx.fillRect(tx + (f > 0 ? 0 : 1.4 * s), ty, 0.9 * s, 1.2 * s);
      }
    } else if (sp === 'dragonkin' || sp === 'saurian' || sp === 'lupino' || sp === 'felideo' || sp === 'ratto') {
      const tx = px + (f > 0 ? -4.4 : 1.8) * s;
      ctx.fillStyle = '#0b1120'; ctx.fillRect(tx, yBase - 3.0 * s, 2.6 * s, 1.4 * s);
      ctx.fillStyle = sp === 'ratto' ? '#f9a8d4' : skinCol; ctx.fillRect(tx + 0.3 * s, yBase - 2.7 * s, 2.0 * s, 0.9 * s);
    } else if (sp === 'crustax') {
      ctx.fillStyle = '#0b1120'; ctx.fillRect(px - 3.6 * s, yBase - 5.9 * s, 7.2 * s, 4.4 * s);
      ctx.fillStyle = armorOverride || '#475569'; ctx.fillRect(px - 3.1 * s, yBase - 5.4 * s, 6.2 * s, 3.4 * s);
      ctx.fillStyle = skinCol;
      ctx.fillRect(px - 4.7 * s, yBase - 4.6 * s, 1.6 * s, 2.1 * s);
      ctx.fillRect(px + 3.1 * s, yBase - 4.6 * s, 1.6 * s, 2.1 * s);
    }

    // 3. Perninhas chibi
    const lFootY = py - (1.6 - stepOsc * 0.45) * s;
    const rFootY = py - (1.6 + stepOsc * 0.45) * s;
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(px - 2.1 * s, lFootY - 0.3 * s, 1.8 * s, 2.1 * s);
    ctx.fillRect(px + 0.3 * s, rFootY - 0.3 * s, 1.8 * s, 2.1 * s);
    ctx.fillStyle = '#334155';
    ctx.fillRect(px - 1.7 * s, lFootY, 1.0 * s, 1.3 * s);
    ctx.fillRect(px + 0.7 * s, rFootY, 1.0 * s, 1.3 * s);

    // 4. Torso chibi com faixa da nação
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(px - 2.8 * s, yBase - 5.4 * s, 5.6 * s, 4.1 * s);
    ctx.fillStyle = torsoMain;
    ctx.fillRect(px - 2.3 * s, yBase - 4.9 * s, 4.6 * s, 3.2 * s);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(px - 1.0 * s, yBase - 4.8 * s, 2.0 * s, 2.2 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(px - 2.3 * s, yBase - 4.9 * s, 1.6 * s, 2.2 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(px + 0.8 * s, yBase - 4.9 * s, 1.5 * s, 3.2 * s);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(px - 2.3 * s, yBase - 2.4 * s, 4.6 * s, 0.7 * s);
    ctx.fillStyle = '#facc15'; ctx.fillRect(px - 0.5 * s, yBase - 2.4 * s, 1.0 * s, 0.7 * s);
    if (sp === 'automaton') {
      ctx.fillStyle = eyeCol;
      ctx.fillRect(px - 0.7 * s, yBase - 4.2 * s, 1.4 * s, 1.3 * s);
    }

    // 5. Cabeça + Olhos + Traços de todas as 18 Raças & 54 Sub-Raças
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(px - 2.7 * s, yBase - 9.6 * s, 5.4 * s, 4.7 * s);
    ctx.fillStyle = skinCol;
    ctx.fillRect(px - 2.2 * s, yBase - 9.1 * s, 4.4 * s, 3.8 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px - 2.2 * s, yBase - 9.1 * s, 1.6 * s, 2.2 * s);

    const eyeOff = f * 0.45 * s;
    if (sp === 'automaton') {
      ctx.fillStyle = '#0b1120'; ctx.fillRect(px - 1.7 * s + eyeOff * 0.4, yBase - 7.7 * s, 3.4 * s, 1.3 * s);
      ctx.fillStyle = eyeCol;    ctx.fillRect(px - 1.4 * s + eyeOff * 0.4, yBase - 7.5 * s, 2.8 * s, 0.9 * s);
    } else if (sp === 'anfibio') {
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 2.3 * s, yBase - 10.6 * s, 1.7 * s, 1.5 * s);
      ctx.fillRect(px + 0.6 * s, yBase - 10.6 * s, 1.7 * s, 1.5 * s);
      ctx.fillStyle = eyeCol;
      ctx.fillRect(px - 2.0 * s, yBase - 10.3 * s, 1.1 * s, 1.0 * s);
      ctx.fillRect(px + 0.9 * s, yBase - 10.3 * s, 1.1 * s, 1.0 * s);
      if (sr === 'Tóxico') {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(px - 1.2 * s, yBase - 8.8 * s, 1.0 * s, 0.8 * s);
        ctx.fillRect(px + 0.5 * s, yBase - 6.6 * s, 1.0 * s, 0.8 * s);
      }
    } else {
      ctx.fillStyle = eyeCol;
      ctx.fillRect(px - 1.3 * s + eyeOff, yBase - 7.6 * s, 0.85 * s, 1.05 * s);
      ctx.fillRect(px + 0.45 * s + eyeOff, yBase - 7.6 * s, 0.85 * s, 1.05 * s);
      if (s >= 1.2 || this.cam.zoom >= 2.2) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1.2 * s + eyeOff, yBase - 7.6 * s, 0.35 * s, 0.35 * s);
        ctx.fillRect(px + 0.55 * s + eyeOff, yBase - 7.6 * s, 0.35 * s, 0.35 * s);
      }
    }

    if (sp === 'orc') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px - 1.3 * s, yBase - 6.1 * s, 0.65 * s, 0.9 * s);
      ctx.fillRect(px + 0.65 * s, yBase - 6.1 * s, 0.65 * s, 0.9 * s);
      if (sr === 'Xamã') {
        ctx.fillStyle = '#f5f5f4'; ctx.fillRect(px - 2.2 * s, yBase - 9.4 * s, 4.4 * s, 1.8 * s);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(px - 0.5 * s, yBase - 10.5 * s, 1.0 * s, 1.2 * s);
      } else if (sr === 'Guerreiro Ferro') {
        ctx.fillStyle = '#475569'; ctx.fillRect(px - 2.4 * s, yBase - 9.8 * s, 4.8 * s, 1.5 * s);
      }
    } else if (sp === 'dwarf') {
      ctx.fillStyle = '#0b1120'; ctx.fillRect(px - 2.1 * s, yBase - 6.4 * s, 4.2 * s, 2.5 * s);
      ctx.fillStyle = hairCol || '#b45309'; ctx.fillRect(px - 1.7 * s, yBase - 6.1 * s, 3.4 * s, 1.9 * s);
      if (sr === 'Rúnico') {
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(px - 2.4 * s, yBase - 9.8 * s, 4.8 * s, 1.6 * s);
        ctx.fillStyle = '#22d3ee'; ctx.fillRect(px - 0.5 * s, yBase - 9.5 * s, 1.0 * s, 1.0 * s);
      } else if (sr === 'da Forja') {
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(px - 1.8 * s, yBase - 9.3 * s, 1.3 * s, 0.9 * s);
        ctx.fillRect(px + 0.5 * s, yBase - 9.3 * s, 1.3 * s, 0.9 * s);
      } else {
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(px - 2.4 * s, yBase - 9.7 * s, 4.8 * s, 1.4 * s);
      }
    } else if (sp === 'elf') {
      ctx.fillStyle = skinCol;
      ctx.fillRect(px - 3.3 * s, yBase - 7.9 * s, 1.1 * s, 1.0 * s);
      ctx.fillRect(px + 2.2 * s, yBase - 7.9 * s, 1.1 * s, 1.0 * s);
      ctx.fillStyle = hairCol || '#fde047';
      ctx.fillRect(px - 2.4 * s, yBase - 9.7 * s, 4.8 * s, 1.5 * s);
      if (sr === 'Silvestre') {
        ctx.fillStyle = '#15803d'; ctx.fillRect(px - 2.5 * s, yBase - 9.8 * s, 5.0 * s, 1.4 * s);
      }
    } else if (sp === 'demon') {
      const hCol = sr === 'Ígneo' ? '#f97316' : (sr === 'Cintilante' ? '#facc15' : '#a855f7');
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 2.7 * s, yBase - 11.4 * s, 1.3 * s, 2.2 * s);
      ctx.fillRect(px + 1.4 * s, yBase - 11.4 * s, 1.3 * s, 2.2 * s);
      ctx.fillStyle = hCol;
      ctx.fillRect(px - 2.4 * s, yBase - 11.1 * s, 0.8 * s, 1.7 * s);
      ctx.fillRect(px + 1.6 * s, yBase - 11.1 * s, 0.8 * s, 1.7 * s);
    } else if (sp === 'angel') {
      ctx.strokeStyle = sr === 'Valquíria' ? '#38bdf8' : '#fde047';
      ctx.lineWidth = Math.max(0.9, 0.75 * s);
      ctx.beginPath(); ctx.ellipse(px, yBase - 10.9 * s, 2.6 * s, 0.9 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.fillRect(px - 2.2 * s, yBase - 9.4 * s, 4.4 * s, 1.2 * s);
    } else if (sp === 'kitsune') {
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 2.6 * s, yBase - 11.3 * s, 1.6 * s, 2.1 * s);
      ctx.fillRect(px + 1.0 * s, yBase - 11.3 * s, 1.6 * s, 2.1 * s);
      ctx.fillStyle = skinCol;
      ctx.fillRect(px - 2.3 * s, yBase - 10.9 * s, 1.0 * s, 1.4 * s);
      ctx.fillRect(px + 1.3 * s, yBase - 10.9 * s, 1.0 * s, 1.4 * s);
    } else if (sp === 'dragonkin') {
      const hornCol = sr === 'Vulcânico' ? '#f97316' : (sr === 'Tempestuoso' ? '#22d3ee' : '#fde047');
      ctx.fillStyle = hornCol;
      ctx.fillRect(px - 2.4 * s, yBase - 10.7 * s, 1.2 * s, 1.6 * s);
      ctx.fillRect(px + 1.2 * s, yBase - 10.7 * s, 1.2 * s, 1.6 * s);
      ctx.fillRect(px - 2.2 * s, yBase - 9.8 * s, 4.4 * s, 0.9 * s);
    } else if (sp === 'lupino' || sp === 'felideo') {
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 2.5 * s, yBase - 11.0 * s, 1.5 * s, 1.8 * s);
      ctx.fillRect(px + 1.0 * s, yBase - 11.0 * s, 1.5 * s, 1.8 * s);
      ctx.fillStyle = skinCol;
      ctx.fillRect(px - 2.2 * s, yBase - 10.6 * s, 0.9 * s, 1.2 * s);
      ctx.fillRect(px + 1.3 * s, yBase - 10.6 * s, 0.9 * s, 1.2 * s);
      if (sp === 'felideo' && sr === 'Real') {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(px - 3.0 * s, yBase - 9.4 * s, 0.8 * s, 3.6 * s);
        ctx.fillRect(px + 2.2 * s, yBase - 9.4 * s, 0.8 * s, 3.6 * s);
      }
    } else if (sp === 'ratto') {
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 3.4 * s, yBase - 10.6 * s, 1.8 * s, 1.8 * s);
      ctx.fillRect(px + 1.6 * s, yBase - 10.6 * s, 1.8 * s, 1.8 * s);
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(px - 3.0 * s, yBase - 10.2 * s, 1.0 * s, 1.0 * s);
      ctx.fillRect(px + 2.0 * s, yBase - 10.2 * s, 1.0 * s, 1.0 * s);
      if (sr === 'Engenheiro') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(px - 1.6 * s, yBase - 8.9 * s, 1.2 * s, 0.8 * s);
        ctx.fillRect(px + 0.4 * s, yBase - 8.9 * s, 1.2 * s, 0.8 * s);
      }
    } else if (sp === 'avian') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + (f > 0 ? 1.5 : -2.8) * s, yBase - 7.1 * s, 1.5 * s, 1.0 * s);
      ctx.fillStyle = armorOverride || '#38bdf8';
      ctx.fillRect(px - 0.8 * s, yBase - 10.6 * s, 1.6 * s, 1.5 * s);
    } else if (sp === 'ursoide') {
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(px - 2.8 * s, yBase - 10.4 * s, 1.4 * s, 1.4 * s);
      ctx.fillRect(px + 1.4 * s, yBase - 10.4 * s, 1.4 * s, 1.4 * s);
      ctx.fillStyle = skinCol;
      ctx.fillRect(px - 2.5 * s, yBase - 10.1 * s, 0.9 * s, 0.9 * s);
      ctx.fillRect(px + 1.6 * s, yBase - 10.1 * s, 0.9 * s, 0.9 * s);
      ctx.fillStyle = '#d6c7b2'; ctx.fillRect(px - 1.0 * s, yBase - 6.6 * s, 2.0 * s, 1.1 * s);
    } else if (sp === 'saurian') {
      ctx.fillStyle = skinCol;
      ctx.fillRect(px + (f > 0 ? 1.6 : -3.4) * s, yBase - 7.2 * s, 1.9 * s, 1.4 * s);
      if (sr === 'Ancestral') {
        ctx.fillStyle = '#facc15'; ctx.fillRect(px - 2.8 * s, yBase - 10.6 * s, 5.6 * s, 1.5 * s);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(px - 0.6 * s, yBase - 11.4 * s, 1.2 * s, 1.0 * s);
      } else {
        ctx.fillStyle = '#eab308'; ctx.fillRect(px - 0.7 * s, yBase - 10.2 * s, 1.4 * s, 1.1 * s);
      }
    } else if (sp === 'vampire') {
      ctx.fillStyle = hairCol || '#0f172a';
      ctx.fillRect(px - 2.4 * s, yBase - 9.7 * s, 4.8 * s, 1.5 * s);
    } else if (sp === 'human') {
      if (sr === 'Nômade') {
        ctx.fillStyle = '#fef3c7'; ctx.fillRect(px - 2.6 * s, yBase - 10.2 * s, 5.2 * s, 1.9 * s);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(px - 0.5 * s, yBase - 9.6 * s, 1.0 * s, 0.9 * s);
      } else if (sr === 'Arcano') {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(px - 3.2 * s, yBase - 9.4 * s, 6.4 * s, 0.9 * s);
        ctx.fillRect(px - 2.0 * s, yBase - 11.2 * s, 4.0 * s, 1.8 * s);
        ctx.fillRect(px - 0.9 * s, yBase - 12.4 * s, 1.8 * s, 1.2 * s);
      } else {
        const hairs = ['#451a03', '#1e293b', '#92400e', '#d97706', '#334155', '#78350f'];
        ctx.fillStyle = hairs[e.id % hairs.length];
        ctx.fillRect(px - 2.4 * s, yBase - 9.6 * s, 4.8 * s, 1.4 * s);
      }
    }

    // 6. Elmo / Coroa Real
    if (e.isRuler || (sp === 'human' && sr === 'Imperial' && e.age >= 18)) {
      ctx.fillStyle = '#0b1120'; ctx.fillRect(px - 2.5 * s, yBase - 11.6 * s, 5.0 * s, 2.3 * s);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px - 2.1 * s, yBase - 10.5 * s, 4.2 * s, 1.0 * s);
      ctx.fillRect(px - 2.1 * s, yBase - 11.3 * s, 1.0 * s, 1.0 * s);
      ctx.fillRect(px - 0.5 * s, yBase - 11.5 * s, 1.0 * s, 1.2 * s);
      ctx.fillRect(px + 1.1 * s, yBase - 11.3 * s, 1.0 * s, 1.0 * s);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(px - 0.4 * s, yBase - 10.3 * s, 0.8 * s, 0.6 * s);
    } else if (e.role === 'soldado' && e.age >= 13 && nation && nation.era >= 2 && sp !== 'dwarf' && sp !== 'orc') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(px - 2.5 * s, yBase - 9.8 * s, 5.0 * s, 1.8 * s);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(px - 1.8 * s, yBase - 9.5 * s, 1.6 * s, 0.8 * s);
    }

    // 7. Armas & Escudos Chunky
    if (e.age >= 13) {
      const eraIdx = nation ? nation.era : 0;
      const wx = px + (f > 0 ? 2.5 : -3.8) * s;
      if (e.role === 'soldado' || e.realm >= 2) {
        const bladeCol = eraIdx >= 8 ? '#22d3ee' : (eraIdx >= 5 ? '#475569' : (eraIdx === 1 ? '#d97706' : '#e2e8f0'));
        ctx.fillStyle = '#0b1120'; ctx.fillRect(wx - 0.3 * s, yBase - 8.4 * s, 1.8 * s, 5.6 * s);
        ctx.fillStyle = bladeCol;  ctx.fillRect(wx, yBase - 8.0 * s, 1.2 * s, 4.6 * s);
        ctx.fillStyle = '#facc15'; ctx.fillRect(wx - 0.5 * s, yBase - 4.0 * s, 2.2 * s, 0.7 * s);
        if (e.role === 'soldado') {
          const shx = px + (f > 0 ? -3.4 : 1.4) * s;
          ctx.fillStyle = '#0b1120'; ctx.fillRect(shx - 0.3 * s, yBase - 5.1 * s, 2.6 * s, 3.0 * s);
          ctx.fillStyle = bodyCol;   ctx.fillRect(shx, yBase - 4.8 * s, 2.0 * s, 2.4 * s);
          ctx.fillStyle = '#facc15'; ctx.fillRect(shx + 0.6 * s, yBase - 3.9 * s, 0.8 * s, 0.8 * s);
        }
      } else if (e.role === 'cientista' || e.isProdigy || e.isTransmigrator || (sp === 'human' && sr === 'Arcano') || (sp === 'orc' && sr === 'Xamã')) {
        ctx.fillStyle = '#78350f'; ctx.fillRect(wx + 0.2 * s, yBase - 7.5 * s, 0.9 * s, 5.0 * s);
        ctx.fillStyle = e.isTransmigrator ? '#fb7185' : (sp === 'orc' ? '#22c55e' : '#38bdf8');
        ctx.fillRect(wx - 0.2 * s, yBase - 8.6 * s, 1.7 * s, 1.5 * s);
      } else if (e.role === 'construtor') {
        ctx.fillStyle = '#78350f'; ctx.fillRect(wx + 0.2 * s, yBase - 6.6 * s, 0.8 * s, 4.0 * s);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(wx - 0.5 * s, yBase - 7.1 * s, 2.2 * s, 1.0 * s);
      }
    }
  }

  drawAirTornadoesAndFX(ctx) {
    const ts = this.tileSize;

    // Tornados giratórios!
    for (const t of this.world.tornadoes) {
      const px = t.x * ts, py = t.y * ts;
      ctx.save();
      for (let k = 0; k < 5; k++) {
        const r = 4 + k * 4.5;
        const ox = Math.sin(this.frame * 0.25 + k) * 3;
        ctx.strokeStyle = `rgba(203,213,225,${0.7 - k * 0.1})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(px + ox, py - k * 5, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.sim.projectiles) {
      ctx.strokeStyle = p.color; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x1 * ts, p.y1 * ts); ctx.lineTo(p.x2 * ts, p.y2 * ts); ctx.stroke();
    }

    for (const a of this.sim.aircraft) {
      ctx.save();
      ctx.translate(a.x * ts, a.y * ts - 14);
      ctx.rotate(a.angle || 0);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-4, 12, 8, 3.5);
      ctx.fillStyle = a.color;
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -4.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-5, 4.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    for (const m of this.sim.missiles) {
      const p = m.progress;
      const mx = (m.x1 + (m.x2 - m.x1) * p) * ts;
      const my = (m.y1 + (m.y2 - m.y1) * p) * ts - Math.sin(p * Math.PI) * 105;
      ctx.save();
      ctx.strokeStyle = 'rgba(239,68,68,0.58)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(m.x1 * ts, m.y1 * ts);
      ctx.quadraticCurveTo(((m.x1 + m.x2) / 2) * ts, ((m.y1 + m.y2) / 2) * ts - 175, m.x2 * ts, m.y2 * ts);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(m.x2 * ts, m.y2 * ts, 8 + Math.sin(this.frame * 0.3) * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(mx, my, 3.8, 0, Math.PI * 2); ctx.fill();
    }

    for (const s of this.sim.shockwaves) {
      ctx.save(); ctx.globalAlpha = s.alpha; ctx.strokeStyle = s.color; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(s.x * ts, s.y * ts, s.r * ts, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Animações de Guerra & Batalha (Cortes de Espada, Explosões, Espadas Cruzadas!)
    for (const b of (this.sim.battleEffects || [])) {
      const prog = 1 - b.life / b.maxLife;
      const bx = b.x * ts, by = b.y * ts;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      if (b.kind === 'slash') {
        ctx.translate(bx, by - 4);
        ctx.rotate(b.angle || 0);
        ctx.strokeStyle = b.color || '#fef08a';
        ctx.lineWidth = 2.4 * (1 - prog * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, 5 + prog * 4, -0.9, 0.9);
        ctx.stroke();
      } else if (b.kind === 'boom') {
        const r = (0.6 + prog * 2.4) * ts;
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(bx, by - 2, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(bx, by - 2, r * 0.52, 0, Math.PI * 2); ctx.fill();
      } else if (b.kind === 'clash') {
        const pulse = 1 + Math.sin((this.realTime || 0) * 14) * 0.18;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(bx, by - 4, 8 * pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚔️', bx, by - 10 - Math.sin((this.realTime || 0) * 10) * 2);
      }
      ctx.restore();
    }

    // Arcas Estelares / Foguetes de Êxodo saindo do planeta rumo ao espaço!
    for (const st of (this.sim.starships || [])) {
      const sx = st.x * ts, sy = st.y * ts - st.altitude;
      ctx.save();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(sx - 3, sy + 5); ctx.lineTo(sx, sy + 18 + Math.random() * 6); ctx.lineTo(sx + 3, sy + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx - 3.2, sy - 14, 6.4, 19);
      ctx.fillStyle = st.color || '#38bdf8';
      ctx.beginPath(); ctx.moveTo(sx, sy - 22); ctx.lineTo(sx + 3.8, sy - 14); ctx.lineTo(sx - 3.8, sy - 14); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    for (const p of this.sim.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x * ts - p.size / 2, p.y * ts - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawLabels(ctx) {
    const ts = this.tileSize;
    const ls = 1 / Math.max(1, this.cam.zoom / 1.9);
    ctx.save();
    ctx.textAlign = 'center';

    // Etiquetas dos Vilarejos, Vilas e Cidades secundárias ao aproximar (igual Earth Simulator!)
    if (this.cam.zoom >= 0.95) {
      ctx.font = '600 8.5px system-ui, sans-serif';
      for (const c of this.sim.cities) {
        if (c.isCapital) continue;
        const n = this.sim.getNation(c.nationId);
        if (!n) continue;
        const tier = GM.getSettlementTier(c.level, false);
        const px = c.x * ts, py = c.y * ts - 15;
        const txt = `${tier.icon} ${c.name} (${tier.name})`;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(ls, ls);
        const w = ctx.measureText(txt).width + 8;
        ctx.fillStyle = 'rgba(10,15,28,0.74)'; ctx.strokeStyle = n.color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(-w / 2, -8, w, 13, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.fillText(txt, 0, 1.5);
        ctx.restore();
      }
    }

    // Etiquetas principais dos Reinos / Capitais
    for (const n of this.sim.nations) {
      const cap = this.sim.getCity(n.capitalId) || this.sim.cities.find(c => c.nationId === n.id);
      if (!cap) continue;
      const tier = GM.getSettlementTier(cap.level, true);
      const px = cap.x * ts, py = cap.y * ts - 22;
      const era = GM.ERAS[n.era];
      const atWar = n.wars && n.wars.size > 0;
      const text = `${n.icon} ${n.name} · ${tier.icon}${cap.name} • ${era.icon}${era.name} (${n.pop || 0})${atWar ? ' ⚔️' : ''}`;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(ls, ls);
      ctx.font = '700 10px system-ui, sans-serif';
      const w = ctx.measureText(text).width + 12;
      ctx.fillStyle = 'rgba(10,15,28,0.84)';
      ctx.strokeStyle = atWar && (Math.floor((this.realTime || 0) * 5) & 1) ? '#ef4444' : n.color;
      ctx.lineWidth = atWar ? 2.0 : 1.4;
      ctx.beginPath(); ctx.roundRect(-w / 2, -11, w, 17, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.fillText(text, 0, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  drawBrushCursor(ctx, activeTool) {
    const ts = this.tileSize;
    const singlePoint = ['monolith', 'avatar', 'meteor', 'nuke', 'antimatter', 'volcano', 'tornado', 'dragon', 'rebel'].includes(activeTool);
    const r = singlePoint ? 1.2 : this.brushRadius;
    const px = (this.hoverTile.x + 0.5) * ts, py = (this.hoverTile.y + 0.5) * ts;
    ctx.save();
    ctx.strokeStyle = ['nuke','meteor','antimatter','dragon'].includes(activeTool) ? '#ef4444' : (activeTool === 'monolith' ? '#c084fc' : '#f8fafc');
    ctx.lineWidth = 2 / Math.max(0.6, this.cam.zoom);
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(px, py, r * ts, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  drawAtmosphere(ctx) {
    const age = this.world.getAge();
    if (age.tint && age.tint !== 'rgba(0,0,0,0)') {
      ctx.fillStyle = age.tint;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
    if (this.world.ash > 10) {
      ctx.fillStyle = `rgba(30,35,32,${Math.min(0.45, this.world.ash / 180)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
    const ws = this.world.weatherState || 'Limpo';
    if (ws === 'Onda de Calor') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    } else if (ws === 'Tempestade') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
    if (age.id === 'ice' || age.id === 'ash' || age.id === 'moon' || this.world.ash > 15 || ws === 'Chuva' || ws === 'Tempestade' || ws === 'Nevasca') {
      const isRain = (ws === 'Chuva' || ws === 'Tempestade') && age.id !== 'ice';
      const col = isRain ? 'rgba(147, 197, 253, 0.55)' : (age.id === 'ice' || ws === 'Nevasca' ? 'rgba(241,245,249,0.78)' : (age.id === 'moon' ? 'rgba(216,180,254,0.65)' : 'rgba(148,163,184,0.6)'));
      ctx.fillStyle = col;
      for (const d of this.weatherDrops) {
        d.y = (d.y + (isRain ? 0.008 : 0.0022) * d.spd) % 1;
        d.x = (d.x + (isRain ? 0.0022 : 0.0007) * d.spd) % 1;
        ctx.fillRect(d.x * this.viewW, d.y * this.viewH, isRain ? 1.2 : d.s, isRain ? 9 : d.s);
      }
    }
  }
};
