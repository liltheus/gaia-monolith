// ============================================================================
// GAIA MONOLITH v2.0 — Controlador Principal, Modo Orbital 2D + Modo 3D Walk
// ============================================================================

window.GM = window.GM || {};

GM.App = class App {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.world = new GM.World();
    this.sim = new GM.Simulation(this.world);
    this.renderer = new GM.Renderer(this.canvas, this.world, this.sim);
    this.walk3d = new GM.Walk3D(this.canvas, this.world, this.sim);
    this.ui = new GM.UI(this);

    this.simSpeed = 1;
    this._savedOrbitalSpeed = 1;
    this.simAccum = 0;
    this.hudAccum = 0;
    this.lastTime = performance.now();
    this.followingEntity = null;

    this.isDrawing = false;
    this.isPanning = false;
    this.panStart = { x: 0, y: 0, camX: 0, camY: 0 };
    this.lastPaintTime = 0;
    this.panKeys = {};

    this.bindInputs();
    this.newWorld('earth', true);
    requestAnimationFrame((t) => this.loop(t));
  }

  newWorld(preset = 'earth', opts = null) {
    this.exitAvatarMode();
    this.ui.clearInspection();
    this.ui.pinnedNationId = null;
    this.ui.muralRenderedSeq = 0;
    this.ui.lastFeedSignature = '';
    const tBox = document.getElementById('eventToasts');
    if (tBox) tBox.innerHTML = '';
    const mPill = document.getElementById('muralNewPill');
    if (mPill) mPill.classList.add('hidden');
    this.sim.reset();
    const o = typeof opts === 'boolean' ? { civCount: opts ? 10 : 0, monolithCount: opts ? 1 : 0 } : (opts || { civCount: 10, monolithCount: 1 });
    this.world.generate(preset, o);
    this.world.terrainImmediate = true;
    if ((o.civCount ?? 10) > 0 || (o.monolithCount ?? 1) > 0) {
      this.sim.seedLivingWorld(o.civCount ?? 10, o.monolithCount ?? 1);
    }
    this.renderer.fitWorld();
    this.ui.syncClimateSliders();
    this.ui.updateHUD();
  }

  enterAvatarMode(entityOrNull, tx, ty) {
    // Salva velocidade orbital e muda automaticamente para Velocidade Terráquea (1:1 humano!)
    if (!this.walk3d.active) {
      this._savedOrbitalSpeed = this.simSpeed > 0 ? this.simSpeed : 1;
    }
    this.followingEntity = null;
    this.walk3d.enter(entityOrNull, tx, ty);
    document.body.classList.add('avatar-active');
    document.getElementById('powerDock').classList.add('hidden');
    document.getElementById('overlayBar').classList.add('hidden');
    document.getElementById('avatarHud').classList.remove('hidden');
    const fb = document.getElementById('followBar');
    if (fb) fb.classList.add('hidden');
    this.ui.clearInspection();
    this.ui.updateHUD();
  }

  exitAvatarMode() {
    if (!this.walk3d.active) return;
    this.walk3d.exit();
    // Restaura a velocidade orbital anterior ao voltar para a visão planetária!
    if (this._savedOrbitalSpeed !== undefined) {
      this.ui.setSpeedUI(this._savedOrbitalSpeed);
    }
    document.body.classList.remove('avatar-active');
    document.getElementById('avatarHud').classList.add('hidden');
    document.getElementById('powerDock').classList.remove('hidden');
    document.getElementById('overlayBar').classList.remove('hidden');
    this.renderer.cam.targetX = this.walk3d.x * this.renderer.tileSize;
    this.renderer.cam.targetY = this.walk3d.y * this.renderer.tileSize;
    this.renderer.cam.targetZoom = 1.05;
  }

  toggleFollowEntity(entity) {
    if (!entity || entity.hp <= 0 || this.followingEntity === entity) {
      this.followingEntity = null;
      const fb = document.getElementById('followBar');
      if (fb) fb.classList.add('hidden');
      return;
    }
    this.followingEntity = entity;
    this.renderer.selectedEntity = entity;
    this.renderer.cam.targetZoom = Math.max(2.35, this.renderer.cam.targetZoom);
    GM.Audio.playClick();
    this.ui.updateFollowBar();
  }

  bindInputs() {
    const cvs = this.canvas;
    cvs.addEventListener('contextmenu', e => e.preventDefault());

    cvs.addEventListener('pointerdown', (e) => {
      GM.Audio.init();
      const rect = cvs.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // No Modo 3D: arrastar olha ao redor; clique rápido atira/ataca!
      if (this.walk3d.active) {
        this.walk3d.draggingLook = true;
        this.walk3d.lastMouse = { x: sx, y: sy, downX: sx, downY: sy };
        return;
      }

      if (e.button === 2 || e.button === 1 || e.shiftKey) {
        this.isPanning = true;
        this.panStart = { x: sx, y: sy, camX: this.renderer.cam.targetX, camY: this.renderer.cam.targetY };
        cvs.style.cursor = 'grabbing';
        return;
      }

      if (e.button === 0) {
        this.isDrawing = true;
        this.handleToolClick(sx, sy, true);
      }
    });

    window.addEventListener('pointermove', (e) => {
      const rect = cvs.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.walk3d.active) {
        if (this.walk3d.draggingLook) {
          const dx = sx - this.walk3d.lastMouse.x;
          const dy = sy - this.walk3d.lastMouse.y;
          this.walk3d.yaw += dx * 0.0065;
          this.walk3d.pitch = Math.max(-0.48, Math.min(0.45, this.walk3d.pitch - dy * 0.0045));
          this.walk3d.lastMouse.x = sx;
          this.walk3d.lastMouse.y = sy;
        }
        return;
      }

      const wpos = this.renderer.screenToWorld(sx, sy);
      this.renderer.hoverTile = { x: wpos.tx, y: wpos.ty };

      if (this.isPanning) {
        const dx = (sx - this.panStart.x) / this.renderer.cam.zoom;
        const dy = (sy - this.panStart.y) / this.renderer.cam.zoom;
        this.renderer.cam.targetX = this.panStart.camX - dx;
        this.renderer.cam.targetY = this.panStart.camY - dy;
        return;
      }

      if (this.isDrawing) {
        const now = performance.now();
        if (now - this.lastPaintTime > 45) {
          this.lastPaintTime = now;
          this.handleToolClick(sx, sy, false);
        }
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.walk3d.active && this.walk3d.draggingLook) {
        const rect = cvs.getBoundingClientRect();
        const moved = Math.hypot((e.clientX - rect.left) - this.walk3d.lastMouse.downX, (e.clientY - rect.top) - this.walk3d.lastMouse.downY);
        if (moved < 5 && e.target === cvs) {
          // Se clicar com botão esquerdo olhando diretamente para alguém perto, abre diálogo; senão ataca!
          if (e.button === 2 || (this.walk3d.focusedNpc && Math.hypot(this.walk3d.focusedNpc.x - this.walk3d.x, this.walk3d.focusedNpc.y - this.walk3d.y) < 7)) {
            this.walk3d.interact();
          } else {
            this.walk3d.attack();
          }
        }
        this.walk3d.draggingLook = false;
      }

      // No Mapa 2D: clique rápido com botão direito (sem arrastar) inspeciona qualquer cidadão/monólito!
      if (!this.walk3d.active && this.isPanning) {
        const rect = cvs.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        if (Math.hypot(sx - this.panStart.x, sy - this.panStart.y) < 5 && e.target === cvs) {
          this.inspectAtScreen(sx, sy);
        }
      }

      this.isDrawing = false;
      this.isPanning = false;
      cvs.style.cursor = 'crosshair';
    });

    cvs.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.walk3d.active) return;
      // Zoom ultra-fluido ancorado exatamente no ponteiro do mouse (estilo Earth Simulator / WorldBox!)
      const rect = cvs.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = this.renderer.screenToWorld(sx, sy);
      const step = Math.exp(-Math.sign(e.deltaY) * 0.18);
      const oldTargetZ = this.renderer.cam.targetZoom;
      const newTargetZ = Math.max(0.24, Math.min(11.0, oldTargetZ * step));
      this.renderer.cam.targetZoom = newTargetZ;

      if (!this.followingEntity) {
        const tiltY = this.renderer.getTiltY();
        const wxTarget = before.px - (sx - this.renderer.viewW / 2) / newTargetZ;
        const wyTarget = before.py - (sy - this.renderer.viewH / 2) / (newTargetZ * tiltY);
        this.renderer.cam.targetX = wxTarget;
        this.renderer.cam.targetY = wyTarget;
      }
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;

      if (this.walk3d.active) {
        this.walk3d.keys[e.code] = true;
        if (e.code === 'Space') { e.preventDefault(); this.walk3d.attack(); }
        if (e.code === 'Digit1') { this.walk3d.selectWeapon(0); }
        if (e.code === 'Digit2') { this.walk3d.selectWeapon(1); }
        if (e.code === 'Digit3') { this.walk3d.selectWeapon(2); }
        if (e.code === 'KeyE')   { this.walk3d.interact(); }
        if (e.code === 'KeyT')   { this.walk3d.workShift(); }
        if (e.code === 'KeyV')   { this.walk3d.toggleVehicle(); }
        if (e.code === 'KeyF')   { this.walk3d.toggleFlight(); }
        if (e.code === 'Escape') {
          if (this.walk3d.talkingTo) {
            this.walk3d.talkingTo = null;
            document.getElementById('dialogueBox').classList.add('hidden');
          } else {
            this.exitAvatarMode();
          }
        }
        return;
      }

      this.panKeys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); this.ui.setSpeedUI(this.simSpeed === 0 ? 1 : 0); }
      else if (e.code === 'Digit1') this.ui.setSpeedUI(0.5);
      else if (e.code === 'Digit2') this.ui.setSpeedUI(1);
      else if (e.code === 'Digit3') this.ui.setSpeedUI(2);
      else if (e.code === 'Digit4') this.ui.setSpeedUI(5);
      else if (e.code === 'Digit5') this.ui.setSpeedUI(10);
      else if (e.code === 'KeyF') {
        if (this.followingEntity) this.toggleFollowEntity(null);
        else if (this.ui.inspectedEntity) this.toggleFollowEntity(this.ui.inspectedEntity);
      }
      else if (e.code === 'KeyR')   { this.toggleFollowEntity(null); this.renderer.fitWorld(); }
      else if (e.code === 'Escape') {
        this.toggleFollowEntity(null);
        this.ui.clearInspection();
        ['worldModal', 'mapModal', 'lawsModal', 'saveModal', 'timeModal', 'climatePanel'].forEach(id => {
          document.getElementById(id).classList.add('hidden');
        });
      }
    });

    window.addEventListener('keyup', (e) => {
      this.panKeys[e.code] = false;
      this.walk3d.keys[e.code] = false;
    });
  }

  inspectAtScreen(sx, sy) {
    const pos = this.renderer.screenToWorld(sx, sy);
    const fx = pos.px / this.renderer.tileSize;
    const fy = pos.py / this.renderer.tileSize;
    const pickRad = Math.max(4.5, 6.5 / Math.max(0.5, this.renderer.cam.zoom));

    const mono = this.world.monoliths.find(m => Math.hypot(m.x + 0.5 - fx, m.y + 0.5 - fy) < Math.min(5, pickRad));
    if (mono) { this.ui.inspectMonolith(mono); GM.Audio.playClick(); return true; }

    const ent = this.sim.findNearestEntity(fx, fy, pickRad);
    if (ent) { this.ui.inspectEntity(ent); GM.Audio.playClick(); return true; }

    // Se clicou numa cidade sem acertar ninguém em cima, seleciona o líder ou um cidadão dela!
    const city = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < 7);
    if (city) {
      const citizen = this.sim.entities.find(e => e.nationId === city.nationId && e.isRuler) ||
                      this.sim.entities.find(e => e.nationId === city.nationId);
      if (citizen) { this.ui.inspectEntity(citizen); GM.Audio.playClick(); return true; }
    }
    this.ui.clearInspection();
    return false;
  }

  handleToolClick(sx, sy, isInitialClick) {
    const pos = this.renderer.screenToWorld(sx, sy);
    const tx = pos.tx, ty = pos.ty;
    if (!this.world.inBounds(tx, ty)) return;

    const tool = this.ui.activeTool;
    const rad = this.renderer.brushRadius;
    const fx = pos.px / this.renderer.tileSize;
    const fy = pos.py / this.renderer.tileSize;

    if (tool === 'inspect') {
      if (!isInitialClick) return;
      this.inspectAtScreen(sx, sy);
      return;
    }

    if (tool === 'avatar') {
      if (!isInitialClick) return;
      const nearEnt = this.sim.findNearestEntity(fx, fy, 3.5);
      this.enterAvatarMode(nearEnt, fx, fy);
      return;
    }

    if (tool === 'monolith') {
      if (!isInitialClick) return;
      const m = this.sim.placeMonolith(tx, ty);
      if (m) this.ui.inspectMonolith(m);
      return;
    }

    if (tool === 'meteor' || tool === 'nuke' || tool === 'antimatter') {
      if (!isInitialClick) return;
      const r = tool === 'nuke' ? 10 : (tool === 'antimatter' ? 9 : 6);
      this.world.detonate(tx, ty, r, tool, this.sim);
      return;
    }

    if (tool === 'meteorshower') {
      if (!isInitialClick) return;
      for (let k = 0; k < 6; k++) {
        const mx = Math.max(4, Math.min(this.world.w - 5, tx + Math.floor((Math.random() - 0.5) * 26)));
        const my = Math.max(4, Math.min(this.world.h - 5, ty + Math.floor((Math.random() - 0.5) * 26)));
        this.world.detonate(mx, my, 4, 'meteor', this.sim);
      }
      this.sim.addChronicle(`🌠 Chuva de Meteoros atingiu (${tx}, ${ty})!`, '#fb923c', { x: tx, y: ty });
      return;
    }

    if (tool === 'blackhole') {
      if (!isInitialClick) return;
      this.world.blackHoles.push({ x: fx, y: fy, life: 130, r: 8 });
      this.sim.addChronicle(`🕳️ Um Buraco Negro se abriu em (${tx}, ${ty})!`, '#a855f7', { x: tx, y: ty });
      GM.Audio.playExplosion(true);
      return;
    }

    if (tool === 'tsunami') {
      if (!isInitialClick) return;
      const vx = tx < this.world.w / 2 ? 0.65 : -0.65;
      this.world.tsunamis.push({ x: fx, y: fy, vx, vy: (Math.random() - 0.5) * 0.2, width: 10, life: 140 });
      this.sim.addChronicle(`🌊 Um Tsunami colossal avançou a partir de (${tx}, ${ty})!`, '#38bdf8', { x: tx, y: ty });
      GM.Audio.playExplosion(false);
      return;
    }

    if (tool === 'time_rift') {
      if (!isInitialClick) return;
      const rf = { id: this.world.nextRiftId++, x: fx, y: fy, life: 420, timer: 45 };
      this.world.timeRifts.push(rf);
      this.sim.triggerTimeRiftPulse(rf);
      this.sim.addChronicle(`⏳ FENDA TEMPORAL aberta em (${tx}, ${ty})! Viajantes de outras Eras emergem!`, '#22d3ee', { x: tx, y: ty });
      GM.Audio.playMonolithPulse();
      return;
    }

    if (tool === 'time_warp') {
      for (const e of this.sim.getEntitiesInRadius(fx, fy, rad + 5)) {
        e.age += 6;
        if (e.sapient) e.qi += 24;
      }
      for (const c of this.sim.cities) {
        if (Math.hypot(c.x - fx, c.y - fy) < rad + 10) {
          c.buildProgress += 15;
          const n = this.sim.getNation(c.nationId);
          if (n) n.science += 40;
        }
      }
      if (isInitialClick) { this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: rad + 6, color: '#22d3ee', alpha: 0.9 }); GM.Audio.playMonolithPulse(); }
      return;
    }

    if (tool === 'qi_rain') {
      for (const e of this.sim.getEntitiesInRadius(fx, fy, rad + 4)) {
        if (!e.sapient) continue;
        if (!e.hasTrait('spirit_root') && Math.random() < 0.55) e.addTrait('spirit_root');
        e.qi += 35;
        const nr = GM.CULTIVATION_REALMS[e.realm + 1];
        if (nr && e.qi >= nr.qiReq) e.attemptBreakthrough(this.world, this.sim);
      }
      for (let k = 0; k < 8; k++) this.sim.spawnParticle(fx + (Math.random() - 0.5) * rad * 2, fy + (Math.random() - 0.5) * rad * 2, '#38bdf8', 0, -0.25, 22, 2.2);
      GM.Audio.playBless();
      return;
    }

    if (tool === 'immortal_pill') {
      if (!isInitialClick) return;
      const target = this.sim.findNearestEntity(fx, fy, 6, e => e.sapient);
      if (target) {
        target.addTrait('heavenly_body');
        target.addTrait('phoenix_soul');
        target.qi += 220;
        target.attemptBreakthrough(this.world, this.sim);
        target.hp = target.maxHp;
        target.say('💊 Pílula da Ascensão!', 65);
        GM.Audio.playEraUp();
      }
      return;
    }

    if (tool === 'tribulation') {
      if (!isInitialClick) return;
      const targets = this.sim.getEntitiesInRadius(fx, fy, rad + 4).filter(e => e.sapient);
      if (targets.length > 0) {
        for (const t of targets.slice(0, 5)) this.sim.triggerTribulationBolt(t, this.world, false);
      } else {
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: 7, color: '#facc15', alpha: 0.95 });
        GM.Audio.playExplosion(false);
      }
      return;
    }

    if (tool === 'volcano') {
      if (!isInitialClick) return;
      this.world.volcanoes.push({ x: tx, y: ty, timer: 25 });
      const i = this.world.idx(tx, ty);
      this.world.elevation[i] = Math.max(0.75, this.world.elevation[i]);
      this.world.biome[i] = GM.BIOMES.LAVA.id;
      this.world.terrainDirty = true;
      GM.Audio.playExplosion(false);
      this.sim.addChronicle(`🌋 Um Vulcão Vivo irrompeu em (${tx}, ${ty})!`, '#f97316');
      return;
    }

    if (tool === 'tornado') {
      if (!isInitialClick) return;
      this.world.tornadoes.push({ x: fx, y: fy, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5, life: 260 });
      this.sim.addChronicle('🌪️ Um Tornado gigante foi invocado!', '#93c5fd');
      GM.Audio.playExplosion(false);
      return;
    }

    if (tool === 'dragon') {
      if (!isInitialClick) return;
      const dsub = GM.Genetics.getOrCreateBase('dragon', GM.BIOMES.INFERNAL.id);
      const dr = this.sim.spawnEntity('dragon', fx, fy, dsub, -1);
      if (dr) {
        dr.name = 'Dragão ' + GM.randName(false);
        this.sim.addChronicle(`🐉 O Dragão Ancestral ${dr.name} desceu dos céus!`, '#ef4444');
        GM.Audio.playExplosion(true);
      }
      return;
    }

    if (tool === 'eraser') {
      this.sim.entities = this.sim.entities.filter(e => Math.hypot(e.x - fx, e.y - fy) > rad + 2);
      this.world.applyTerrainBrush(tx, ty, rad, 'eraser', this.sim);
      GM.Audio.playBrush();
      return;
    }

    if (tool === 'magnet') {
      for (const e of this.sim.entities) {
        const d = Math.hypot(e.x - fx, e.y - fy);
        if (d < rad * 3.4 && d > 0.6) { e.x += (fx - e.x) * 0.16; e.y += (fy - e.y) * 0.16; }
      }
      return;
    }

    if (GM.SPECIES[tool] && tool !== 'zombie' && tool !== 'dragon') {
      const count = isInitialClick ? 2 : 1;
      for (let k = 0; k < count; k++) {
        this.sim.spawnEntity(tool, fx + (Math.random() - 0.5) * Math.min(3, rad), fy + (Math.random() - 0.5) * Math.min(3, rad));
      }
      GM.Audio.playBrush();
      return;
    }

    // === 10 BÊNÇÃOS DIVINAS ===
    if (GM.BLESSINGS && GM.BLESSINGS[tool]) {
      const bl = GM.BLESSINGS[tool];
      const targets = this.sim.getEntitiesInRadius(fx, fy, rad + 3);
      for (const e of targets) e.addBlessing(tool, this.world, this.sim);
      if (isInitialClick) {
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 3.5, color: bl.color, alpha: 0.92 });
        GM.Audio.playBless();
      }
      return;
    }

    // === +25 NOVOS PODERES DIVINOS v5.0 ===
    if (tool === 'transmigrate') {
      if (!isInitialClick) return;
      const near = this.sim.findNearestEntity(fx, fy, rad + 5, e => e.sapient && !e.isTransmigrator);
      let hero = near;
      if (!hero) {
        const spList = ['human', 'elf', 'kitsune', 'angel', 'dragonkin'];
        const sp = spList[Math.floor(Math.random() * spList.length)];
        const nearCity = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < 22);
        hero = this.sim.spawnEntity(sp, fx, fy, null, nearCity ? nearCity.nationId : -1);
        if (hero && nearCity) hero.cityId = nearCity.id;
      }
      if (hero) {
        const n = hero.nationId >= 0 ? this.sim.getNation(hero.nationId) : null;
        hero.makeTransmigrator(this.sim, n, false);
        GM.Audio.playEraUp();
      }
      return;
    }

    if (tool === 'spawn_genius') {
      if (!isInitialClick) return;
      const target = this.sim.findNearestEntity(fx, fy, rad + 5, e => e.sapient && !e.isProdigy);
      if (target) {
        const n = target.nationId >= 0 ? this.sim.getNation(target.nationId) : null;
        target.makeProdigy(this.sim, n, false);
        GM.Audio.playBless();
      }
      return;
    }

    if (tool === 'spawn_hybrid') {
      if (!isInitialClick) return;
      const sapients = ['human','elf','orc','dwarf','demon','angel','vampire','dragonkin','automaton','kitsune','lupino','avian'];
      const pA = this.sim.findNearestEntity(fx, fy, rad + 6, e => e.sapient);
      const spA = pA ? pA.speciesId : sapients[Math.floor(Math.random() * sapients.length)];
      const others = sapients.filter(s => s !== spA);
      const spB = others[Math.floor(Math.random() * others.length)];
      const dummyA = pA || { speciesId: spA, color: GM.SPECIES[spA].accent, skinColor: GM.SPECIES[spA].color, generation: 1, traits: GM.SPECIES[spA].defaultTraits };
      const dummyB = { speciesId: spB, color: GM.SPECIES[spB].accent, skinColor: GM.SPECIES[spB].color, generation: 1, traits: GM.SPECIES[spB].defaultTraits };
      const { sub, isNew } = GM.Genetics.getOrCreateHybrid(dummyA, dummyB, this.world.biome[this.world.idx(tx, ty)]);
      const child = this.sim.spawnEntity(spA, fx, fy, sub, pA ? pA.nationId : -1, pA || null);
      if (child) {
        child.say(`🧬 ${sub.shortHybridName}!`, 55);
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: 6, color: sub.color, alpha: 0.9 });
        if (isNew) this.sim.addChronicle(`🧬 RAÇA MISTA! Forjada a linhagem híbrida ${sub.shortHybridName} (${sub.hybridLabel})!`, sub.color, { x: fx, y: fy });
        GM.Audio.playBless();
      }
      return;
    }

    if (tool === 'spawn_village') {
      if (!isInitialClick) return;
      const b = GM.BIOME_BY_ID[this.world.biome[this.world.idx(tx, ty)]];
      if (!b || !b.walkable) return;
      const spPool = ['human','elf','orc','dwarf','kitsune','angel','demon','vampire','dragonkin','automaton'];
      const sp = spPool[Math.floor(Math.random() * spPool.length)];
      const nearCity = this.sim.cities.find(c => Math.hypot(c.x - tx, c.y - ty) < 42);
      if (nearCity) {
        const n = this.sim.getNation(nearCity.nationId);
        if (n) {
          this.sim.foundColony(n, tx, ty);
          for (let k = 0; k < 5; k++) this.sim.spawnEntity(n.speciesId, fx + (Math.random() - 0.5) * 3, fy + (Math.random() - 0.5) * 3, null, n.id);
        }
      } else {
        const founder = this.sim.spawnEntity(sp, fx, fy);
        if (founder) {
          const n = this.sim.foundNationAndCity(founder, tx, ty);
          for (let k = 0; k < 6; k++) this.sim.spawnEntity(sp, fx + (Math.random() - 0.5) * 3, fy + (Math.random() - 0.5) * 3, null, n.id);
        }
      }
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: 8, color: '#facc15', alpha: 0.9 });
      GM.Audio.playEraUp();
      return;
    }

    if (tool === 'build_castle') {
      if (!isInitialClick) return;
      const city = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < rad + 12);
      if (city) {
        city.level = Math.min(12, city.level + 2);
        this.sim.claimTerritory(city, this.world);
        const kinds = ['mansion', 'temple', 'barracks', 'market', 'library', 'tower', 'tavern', 'monument'];
        for (let k = 0; k < 5 && city.buildings.length < 38; k++) {
          const dx = Math.floor((Math.random() - 0.5) * 14);
          const dy = Math.floor((Math.random() - 0.5) * 14);
          const bx = city.x + dx, by = city.y + dy;
          if (this.world.inBounds(bx, by) && this.world.elevation[this.world.idx(bx, by)] >= this.world.seaLevel && !city.buildings.some(b => b.dx === dx && b.dy === dy)) {
            city.buildings.push({ dx, dy, kind: kinds[Math.floor(Math.random() * kinds.length)], hVar: 0.9 + Math.random() * 0.5 });
          }
        }
        this.sim.shockwaves.push({ x: city.x, y: city.y, r: 0.5, maxR: 10, color: '#f59e0b', alpha: 0.9 });
        GM.Audio.playEraUp();
      }
      return;
    }

    if (tool === 'divine_road') {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          if (dx * dx + dy * dy > rad * rad) continue;
          const x = tx + dx, y = ty + dy;
          if (this.world.inBounds(x, y) && this.world.elevation[this.world.idx(x, y)] >= this.world.seaLevel) {
            this.world.roads[this.world.idx(x, y)] = 2;
          }
        }
      }
      this.world.markDirtyRect(tx - rad, ty - rad, tx + rad, ty + rad);
      GM.Audio.playBrush();
      return;
    }

    if (tool === 'golden_age') {
      if (!isInitialClick) return;
      const city = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < rad + 14);
      const n = city ? this.sim.getNation(city.nationId) : this.sim.nations[0];
      if (n) {
        n.gdp += 350; n.science += 140; n.stability = 100;
        for (const e of this.sim.entities) if (e.nationId === n.id) { e.mood = 100; e.hp = e.maxHp; }
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: 14, color: '#facc15', alpha: 0.95 });
        this.sim.addChronicle(`🌟 ERA DE OURO! ${n.name} vive um apogeu de riqueza, paz e sabedoria!`, '#facc15', { x: fx, y: fy });
        GM.Audio.playEraUp();
      }
      return;
    }

    if (tool === 'aurora_heal') {
      for (const e of this.sim.getEntitiesInRadius(fx, fy, rad + 5)) {
        e.hp = e.maxHp; e.infected = false; e.zombieVirus = false; e.mad = false; e.mood = 100;
      }
      for (let dy = -rad - 2; dy <= rad + 2; dy++) {
        for (let dx = -rad - 2; dx <= rad + 2; dx++) {
          const x = tx + dx, y = ty + dy;
          if (this.world.inBounds(x, y)) {
            const idx = this.world.idx(x, y);
            this.world.radiation[idx] = 0; this.world.pollution[idx] = 0; this.world.fire[idx] = 0;
          }
        }
      }
      if (isInitialClick) { this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 5, color: '#34d399', alpha: 0.9 }); GM.Audio.playBless(); }
      return;
    }

    if (tool === 'world_tree' || tool === 'mana_geyser' || tool === 'frost_nova' || tool === 'acid_rain' || tool === 'black_obelisk') {
      const targetBiome = tool === 'world_tree' ? GM.BIOMES.ENCHANTED.id
        : (tool === 'mana_geyser' ? GM.BIOMES.CRYSTAL.id
        : (tool === 'frost_nova' ? GM.BIOMES.SNOW.id
        : (tool === 'acid_rain' ? GM.BIOMES.WASTELAND.id : GM.BIOMES.CORRUPTED.id)));
      for (let dy = -rad - 1; dy <= rad + 1; dy++) {
        for (let dx = -rad - 1; dx <= rad + 1; dx++) {
          if (dx * dx + dy * dy > (rad + 1) * (rad + 1)) continue;
          const x = tx + dx, y = ty + dy;
          if (!this.world.inBounds(x, y)) continue;
          const idx = this.world.idx(x, y);
          if (this.world.elevation[idx] >= this.world.seaLevel) {
            this.world.biome[idx] = targetBiome; this.world.biomeLock[idx] = 1;
            if (tool === 'mana_geyser' && Math.random() < 0.25) this.world.ores[idx] = GM.ORES.MYTHRIL;
            if (tool === 'acid_rain') this.world.radiation[idx] = Math.min(1, this.world.radiation[idx] + 0.5);
          }
        }
      }
      this.world.markDirtyRect(tx - rad - 2, ty - rad - 2, tx + rad + 2, ty + rad + 2);
      if (tool === 'black_obelisk' && isInitialClick) {
        for (const e of this.sim.getEntitiesInRadius(fx, fy, rad + 4)) {
          const mt = GM.Genetics.pickWeightedTrait(e.traits, 'mythic');
          if (mt) e.addTrait(mt);
        }
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 5, color: '#a855f7', alpha: 0.95 });
        GM.Audio.playMonolithPulse();
      } else if (isInitialClick) {
        const col = tool === 'frost_nova' ? '#bae6fd' : (tool === 'mana_geyser' ? '#38bdf8' : (tool === 'world_tree' ? '#2dd4bf' : '#84cc16'));
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 4, color: col, alpha: 0.9 });
        GM.Audio.playBless();
      }
      return;
    }

    if (tool === 'blood_moon') {
      if (!isInitialClick) return;
      for (const e of this.sim.getEntitiesInRadius(fx, fy, rad + 6)) {
        e.addTrait('vampiric'); e.addTrait('berserker'); e.atk = Math.round(e.atk * 1.2);
      }
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: rad + 7, color: '#e11d48', alpha: 0.95 });
      GM.Audio.playExplosion(false);
      return;
    }

    if (tool === 'lightning_storm') {
      if (!isInitialClick) return;
      for (let k = 0; k < 5; k++) {
        const lx = fx + (Math.random() - 0.5) * (rad * 2.4);
        const ly = fy + (Math.random() - 0.5) * (rad * 2.4);
        this.sim.shockwaves.push({ x: lx, y: ly, r: 0.3, maxR: 4.5, color: '#60a5fa', alpha: 0.95 });
        for (const e of this.sim.getEntitiesInRadius(lx, ly, 3.5)) {
          e.hp -= 28;
          if (e.hp > 0 && Math.random() < 0.55) e.addTrait('stormborn');
        }
      }
      GM.Audio.playExplosion(false);
      return;
    }

    if (tool === 'solar_flare') {
      if (!isInitialClick) return;
      this.world.sunIntensity = Math.min(1.45, this.world.sunIntensity + 0.08);
      for (let dy = -rad - 2; dy <= rad + 2; dy++) {
        for (let dx = -rad - 2; dx <= rad + 2; dx++) {
          const x = tx + dx, y = ty + dy;
          if (this.world.inBounds(x, y) && this.world.elevation[this.world.idx(x, y)] >= this.world.seaLevel) {
            this.world.fire[this.world.idx(x, y)] = 0.9;
          }
        }
      }
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: rad + 6, color: '#f97316', alpha: 0.95 });
      this.ui.syncClimateSliders();
      GM.Audio.playExplosion(true);
      return;
    }

    if (tool === 'meteor_ice' || tool === 'gravity_crush') {
      if (!isInitialClick) return;
      for (let dy = -rad - 1; dy <= rad + 1; dy++) {
        for (let dx = -rad - 1; dx <= rad + 1; dx++) {
          if (dx * dx + dy * dy > (rad + 1) * (rad + 1)) continue;
          const x = tx + dx, y = ty + dy;
          if (!this.world.inBounds(x, y)) continue;
          const idx = this.world.idx(x, y);
          this.world.elevation[idx] = Math.max(0.05, this.world.elevation[idx] - 0.16);
          if (tool === 'meteor_ice') { this.world.biome[idx] = this.world.elevation[idx] < this.world.seaLevel ? GM.BIOMES.SHALLOW_WATER.id : GM.BIOMES.SNOW.id; }
        }
      }
      for (const e of this.sim.getEntitiesInRadius(fx, fy, rad + 3)) e.hp -= 65;
      this.world.markDirtyRect(tx - rad - 2, ty - rad - 2, tx + rad + 2, ty + rad + 2);
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 5, color: tool === 'meteor_ice' ? '#7dd3fc' : '#a855f7', alpha: 0.95 });
      GM.Audio.playExplosion(true);
      return;
    }

    if (tool === 'clone_army') {
      if (!isInitialClick) return;
      const nearby = this.sim.getEntitiesInRadius(fx, fy, rad + 4).slice(0, 4);
      for (const orig of nearby) {
        const sub = GM.Genetics.subspeciesList.find(s => s.id === orig.subspeciesId);
        const cl = this.sim.spawnEntity(orig.speciesId, orig.x + (Math.random() - 0.5) * 2.5, orig.y + (Math.random() - 0.5) * 2.5, sub, orig.nationId, orig);
        if (cl) {
          cl.traits = [...orig.traits]; cl.realm = orig.realm; cl.qi = orig.qi; cl.cityId = orig.cityId;
          cl.recalcStats(orig.lastEra || 0); cl.hp = cl.maxHp; cl.say('👥 Clone!', 45);
        }
      }
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 4, color: '#38bdf8', alpha: 0.9 });
      GM.Audio.playBless();
      return;
    }

    if (tool === 'summon_titan' || tool === 'summon_hero') {
      if (!isInitialClick) return;
      const nearCity = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < 25);
      const sp = tool === 'summon_titan' ? 'ursoide' : ['angel', 'dragonkin', 'human', 'elf', 'kitsune'][Math.floor(Math.random() * 5)];
      const unit = this.sim.spawnEntity(sp, fx, fy, null, nearCity ? nearCity.nationId : -1);
      if (unit) {
        if (tool === 'summon_titan') {
          unit.addTrait('giant'); unit.addTrait('titan_blood'); unit.addTrait('stone_skin');
          unit.name = 'Titã ' + unit.name; unit.say('🗿 TITÃ!', 60);
        } else {
          unit.addTrait('chosen_one'); unit.addTrait('swordmaster'); unit.realm = 4; unit.qi = 320;
          unit.name = 'Herói ' + unit.name; unit.say('🦸 ESCOLHIDO!', 60);
        }
        unit.recalcStats(nearCity ? (this.sim.getNation(nearCity.nationId)?.era || 0) : 0);
        unit.hp = unit.maxHp;
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: 8, color: '#facc15', alpha: 0.95 });
        GM.Audio.playEraUp();
      }
      return;
    }

    if (tool === 'peace_treaty') {
      if (!isInitialClick) return;
      for (const n of this.sim.nations) n.wars.clear();
      this.sim.addChronicle('🌍 PAZ MUNDIAL! Todas as guerras do planeta foram encerradas!', '#38bdf8');
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: 22, color: '#38bdf8', alpha: 0.9 });
      GM.Audio.playBless();
      return;
    }

    if (tool === 'global_war') {
      if (!isInitialClick) return;
      for (let i = 0; i < this.sim.nations.length - 1; i += 2) {
        this.sim.declareWar(this.sim.nations[i], this.sim.nations[i + 1]);
      }
      this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: 22, color: '#ef4444', alpha: 0.95 });
      GM.Audio.playExplosion(true);
      return;
    }

    if (tool === 'era_regress') {
      if (!isInitialClick) return;
      const city = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < rad + 10);
      if (city) {
        const n = this.sim.getNation(city.nationId);
        if (n && n.era > 0) {
          n.era--; n.science = Math.max(0, GM.ERAS[n.era].techReq);
          this.sim.addChronicle(`⏪ ${n.name} regrediu para a Era ${GM.ERAS[n.era].name}!`, '#f59e0b', { x: city.x, y: city.y });
          this.sim.shockwaves.push({ x: city.x, y: city.y, r: 0.5, maxR: 9, color: '#f59e0b', alpha: 0.9 });
          GM.Audio.playMonolithPulse();
        }
      }
      return;
    }

    if (tool === 'bless') {
      for (const e of this.sim.entities) {
        if (Math.hypot(e.x - fx, e.y - fy) <= rad + 2.5) {
          e.blessed = true; e.infected = false; e.zombieVirus = false; e.mad = false; e.mood = 100;
          e.recalcStats(e.lastEra || 0); e.hp = e.maxHp;
        }
      }
      if (isInitialClick) { this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 2.5, color: '#facc15', alpha: 0.85 }); GM.Audio.playBless(); }
      return;
    }

    if (tool === 'madness') {
      for (const e of this.sim.entities) {
        if (Math.hypot(e.x - fx, e.y - fy) <= rad + 3) { e.mad = true; e.say('🌀 LOUCURA!', 45); }
      }
      if (isInitialClick) { this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 3, color: '#f43f5e', alpha: 0.9 }); GM.Audio.playExplosion(false); }
      return;
    }

    if (tool === 'rebel') {
      if (!isInitialClick) return;
      const city = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < rad + 9);
      if (city) {
        this.sim.triggerRebellion(city);
        this.sim.shockwaves.push({ x: city.x, y: city.y, r: 0.5, maxR: 9, color: '#f97316', alpha: 0.9 });
        GM.Audio.playEraUp();
      }
      return;
    }

    if (tool === 'evolve') {
      if (!isInitialClick) return;
      const city = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < rad + 8);
      if (city) {
        const n = this.sim.getNation(city.nationId);
        if (n && n.era < GM.ERAS.length - 1) {
          const nextEra = GM.ERAS[n.era + 1];
          n.era++;
          n.science = Math.max(n.science, nextEra.techReq + 5);
          n.stability = Math.max(70, n.stability || 70);
          for (const ct of GM.CULTURE_TECHS) if (ct.minEra <= n.era) n.techs.add(ct.id);
          for (const e of this.sim.entities) if (e.nationId === n.id) e.recalcStats(n.era);
          this.sim.addChronicle(`${nextEra.icon} ${n.name} avançou (Intervenção Divina) para a Era ${nextEra.name}!`, nextEra.color, { x: city.x, y: city.y });
          this.sim.shockwaves.push({ x: city.x, y: city.y, r: 0.5, maxR: 8, color: nextEra.color, alpha: 0.9 });
          GM.Audio.playEraUp();
        }
      }
      return;
    }

    if (tool === 'spite' || tool === 'peace') {
      if (!isInitialClick) return;
      const nearCity = this.sim.cities.find(c => Math.hypot(c.x - fx, c.y - fy) < rad + 10);
      if (nearCity) {
        const nA = this.sim.getNation(nearCity.nationId);
        const other = this.sim.nations.find(n => n.id !== nA.id);
        if (nA && other) {
          if (tool === 'spite') {
            this.sim.declareWar(nA, other);
            this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: 8, color: '#ef4444', alpha: 0.9 });
          } else {
            nA.wars.clear(); for (const o of this.sim.nations) o.wars.delete(nA.id);
            this.sim.addChronicle(`🕊️ Paz divina restaurada para ${nA.name}!`, '#38bdf8');
            this.sim.shockwaves.push({ x: fx, y: fy, r: 0.5, maxR: 8, color: '#38bdf8', alpha: 0.9 });
            GM.Audio.playBless();
          }
        }
      }
      return;
    }

    if (tool === 'mutate') {
      for (const e of this.sim.entities) {
        if (Math.hypot(e.x - fx, e.y - fy) <= rad + 2.5) {
          const parentSub = GM.Genetics.subspeciesList.find(s => s.id === e.subspeciesId);
          if (parentSub) {
            const { sub, addedTrait } = GM.Genetics.mutateSubspecies(parentSub);
            e.subspeciesId = sub.id; e.subspeciesName = sub.name; e.traits = [...sub.traits]; e.color = sub.color;
            e.recalcStats(e.lastEra || 0);
            if (addedTrait) e.say(`🧪 +${GM.TRAITS[addedTrait].name}!`, 40);
          }
        }
      }
      if (isInitialClick) { this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 3, color: '#a855f7', alpha: 0.9 }); GM.Audio.playMonolithPulse(); }
      return;
    }

    if (tool === 'plague' || tool === 'zombie') {
      for (const e of this.sim.entities) {
        if (Math.hypot(e.x - fx, e.y - fy) <= rad + 3.5 && !e.hasTrait('toxic')) {
          if (tool === 'plague') e.infected = true;
          else e.zombieVirus = true;
        }
      }
      if (isInitialClick) {
        const col = tool === 'zombie' ? '#65a30d' : '#84cc16';
        this.sim.shockwaves.push({ x: fx, y: fy, r: 0.4, maxR: rad + 3.5, color: col, alpha: 0.85 });
        this.sim.addChronicle(tool === 'zombie' ? '🧟 Surto de Vírus Zumbi liberado!' : '☣️ Praga Biológica espalhada!', col);
      }
      return;
    }

    this.world.applyTerrainBrush(tx, ty, rad, tool, this.sim);
    this.world.terrainImmediate = true;
    GM.Audio.playBrush();
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    const inMenu = document.body.classList.contains('in-menu');
    if (inMenu) {
      // Pan suave cinematográfico do planeta no fundo do Menu Principal!
      const t = now * 0.0002;
      this.renderer.cam.targetX = this.renderer.worldPxW * 0.5 + Math.cos(t) * 160;
      this.renderer.cam.targetY = this.renderer.worldPxH * 0.5 + Math.sin(t * 0.7) * 80;
    } else if (this.walk3d.active) {
      this.walk3d.update(dt);
    } else {
      const panSpd = (400 / Math.max(0.45, this.renderer.cam.zoom)) * dt;
      let manualPan = false;
      if (this.panKeys['KeyW'] || this.panKeys['ArrowUp'])    { this.renderer.cam.targetY -= panSpd; manualPan = true; }
      if (this.panKeys['KeyS'] || this.panKeys['ArrowDown'])  { this.renderer.cam.targetY += panSpd; manualPan = true; }
      if (this.panKeys['KeyA'] || this.panKeys['ArrowLeft'])  { this.renderer.cam.targetX -= panSpd; manualPan = true; }
      if (this.panKeys['KeyD'] || this.panKeys['ArrowRight']) { this.renderer.cam.targetX += panSpd; manualPan = true; }
      if (manualPan && this.followingEntity) this.toggleFollowEntity(null);
    }

    // MODO 3D = TEMPO EM VELOCIDADE TERRÁQUEA (1:1 humano)!
    // No 3D o calendário mundial NÃO dispara anos por segundo; os cidadãos caminham calmamente em tempo real!
    if (!inMenu && this.walk3d.active) {
      this.simAccum += dt * 0.45; // ritmo humano suave no chão (sem avançar anos!)
      if (this.simAccum >= 1) {
        this.simAccum -= 1;
        this.sim.stepEarthRealTime();
      }
    } else if (!inMenu && this.simSpeed > 0) {
      this.simAccum += dt * GM.CONFIG.SIM_TPS * this.simSpeed;
      let steps = 0;
      while (this.simAccum >= 1 && steps < 12) {
        this.world.step(this.sim);
        this.sim.step();
        this.simAccum -= 1;
        steps++;
      }
      if (this.simAccum > 12) this.simAccum = 0;
    }

    // Alpha de interpolação sub-frame (0..1) para animação 60-144 FPS ultra-lisa no zoom!
    const interpAlpha = (this.simSpeed === 0 && !this.walk3d.active) ? 1 : Math.max(0, Math.min(1, this.simAccum));

    // Trava câmera suave na unidade seguida (modo "Seguir no mapa [F]"!)
    if (!inMenu && !this.walk3d.active && this.followingEntity) {
      const fe = this.followingEntity;
      if (fe.hp <= 0) {
        this.toggleFollowEntity(null);
      } else {
        const fx = (fe.prevX !== undefined ? (fe.prevX + (fe.x - fe.prevX) * interpAlpha) : fe.x) * this.renderer.tileSize;
        const fy = (fe.prevY !== undefined ? (fe.prevY + (fe.y - fe.prevY) * interpAlpha) : fe.y) * this.renderer.tileSize;
        this.renderer.cam.targetX = fx;
        this.renderer.cam.targetY = fy;
      }
    }

    if (inMenu) this.renderer.renderMenuPlanet();
    else if (this.walk3d.active) this.walk3d.render(interpAlpha);
    else this.renderer.render(this.ui.activeTool, interpAlpha, dt);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.25) {
      this.hudAccum = 0;
      this.ui.updateHUD();
    }

    requestAnimationFrame((t) => this.loop(t));
  }
};

window.addEventListener('DOMContentLoaded', () => {
  window.game = new GM.App();
});
