// ============================================================================
// GAIA MONOLITH v2.0 — Motor 3D em Primeira Pessoa ("Descer à Terra")
// Inspirado no walk3d/city3d do Earth Simulator + Posse do WorldBox v0.50!
// 100% Offline, Projeção 3D Perspectiva Real, Terreno 3D, Prédios das 8 Eras,
// Monólitos Gigantes 3D, Veículos da Era, Trabalho/Dinheiro, Combate e Radar!
// ============================================================================

window.GM = window.GM || {};

GM.Walk3D = class Walk3D {
  constructor(canvas, world, sim) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.world = world;
    this.sim = sim;

    this.active = false;
    this.x = 110;
    this.y = 66;
    this.z = 2.0;        // altura da câmera acima do nível do mar
    this.yaw = 0;        // radianos
    this.pitch = -0.06;  // radianos (-0.55 .. +0.55)
    this.bobPhase = 0;

    this.entity = null;  // criatura possuída (ou Avatar Divino)
    this.money = 150;
    this.inVehicle = false;
    this.flying = false;
    this.stamina = 100;
    this.currentKmh = 0;
    this.weaponSlot = 2; // 0 = Punhos, 1 = Secundária, 2 = Principal da Era
    this.wantedTimer = 0;
    this.wantedCity = '';
    this.dayClock = 10.5; // horas 0..24
    this.attackSwing = 0;
    this.statusToast = '';
    this.statusTimer = 0;
    this.bolts = [];     // projéteis 3D { x, y, z, vx, vy, vz, color, life }
    this.focusedNpc = null;
    this.talkingTo = null;
    this.rainLines = [];
    for (let i = 0; i < 65; i++) this.rainLines.push({ x: Math.random(), y: Math.random(), l: 12 + Math.random() * 14 });

    this.keys = {};
    this.draggingLook = false;
    this.lastMouse = { x: 0, y: 0 };
  }

  enter(entityOrNull, tx, ty) {
    if (this.entity) this.entity.isAvatar = false;
    let ent = entityOrNull;
    if (!ent) {
      const sub = GM.Genetics.getOrCreateBase('human', 4, ['immortal', 'fast', 'fireproof', 'amphibious']);
      ent = this.sim.spawnEntity('human', tx, ty, sub, -1) || new GM.Entity('human', tx, ty, sub, -1);
      if (!this.sim.entities.includes(ent)) this.sim.entities.push(ent);
      ent.name = 'Avatar Terrestre';
      ent.blessed = true;
      ent.recalcStats(this.getLocalEra(tx, ty));
      ent.hp = ent.maxHp;
    }
    ent.isAvatar = true;
    this.entity = ent;
    this.x = ent.x;
    this.y = ent.y;
    this.z = this.sampleGroundZ(this.x, this.y) + 1.15;
    this.yaw = 0;
    this.pitch = -0.05;
    this.flying = false;
    this.inVehicle = false;
    this.currentKmh = 0;
    this.wantedTimer = 0;
    this.wantedCity = '';
    this.weaponSlot = 2;
    this.active = true;
    this.bolts = [];

    this.sim.avatar.active = true;
    this.sim.avatar.entity = ent;
    this.showToast('🌍 Você desceu à superfície em 3D! Arraste o mouse para olhar, WASD para andar.');
    GM.Audio.playBless();
  }

  exit() {
    if (!this.active) return;
    if (this.entity) this.entity.isAvatar = false;
    this.active = false;
    this.talkingTo = null;
    this.focusedNpc = null;
    this.sim.avatar.active = false;
    this.sim.avatar.entity = null;
    this.keys = {};
    this.draggingLook = false;
    const dlg = document.getElementById('dialogueBox');
    if (dlg) dlg.classList.add('hidden');
  }

  showToast(msg) {
    this.statusToast = msg;
    this.statusTimer = 170;
  }

  getLocalCity(x = this.x, y = this.y) {
    let best = null, bestD = 18;
    for (const c of this.sim.cities) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  getLocalEra(x = this.x, y = this.y) {
    if (this.entity && this.entity.nationId >= 0) {
      const n = this.sim.getNation(this.entity.nationId);
      if (n) return n.era;
    }
    const c = this.getLocalCity(x, y);
    if (c) {
      const n = this.sim.getNation(c.nationId);
      if (n) return n.era;
    }
    return 0;
  }

  sampleGroundZ(fx, fy) {
    const tx = Math.max(0, Math.min(this.world.w - 1, Math.floor(fx)));
    const ty = Math.max(0, Math.min(this.world.h - 1, Math.floor(fy)));
    const el = this.world.elevation[this.world.idx(tx, ty)];
    return Math.max(0, (el - this.world.seaLevel) * 14);
  }

  toggleVehicle() {
    const era = GM.ERAS[this.getLocalEra()];
    if (era.id === 0) {
      this.showToast('🏕️ Era Tribal ainda não possui veículos! Evolua a cidade ou use Voar (F).');
      return;
    }
    this.inVehicle = !this.inVehicle;
    GM.Audio.playClick();
    this.showToast(this.inVehicle ? `🚗 Montado em: ${era.vehicle} (${era.vehSpd}x vel.)` : '🚶 Desceu do veículo.');
  }

  toggleFlight() {
    this.flying = !this.flying;
    GM.Audio.playClick();
    this.showToast(this.flying ? '🪽 Modo Voo ativado (Q desce / E sobe ou Espaço)' : '🦶 Pousando no solo.');
  }

  // Trabalho / Economia na cidade local (Earth Simulator Survival/Career!)
  workShift() {
    const city = this.getLocalCity();
    if (!city) {
      this.showToast('📍 Aproxime-se de uma cidade para trabalhar e ganhar dinheiro!');
      return;
    }
    const nation = this.sim.getNation(city.nationId);
    const era = nation ? GM.ERAS[nation.era] : GM.ERAS[0];
    const jobs = [
      'Caçador Tribal', 'Artesão de Bronze', 'Construtor Imperial', 'Ferreiro Real',
      'Artista Renascentista', 'Operário Industrial', 'Técnico Atômico', 'Engenheiro Urbano',
      'Hacker Cibernético', 'Piloto Orbital', 'Navegador Interestelar', 'Guardião Transcendente'
    ];
    const pay = 25 + era.id * 22;
    this.money += pay;
    if (nation) { nation.gdp += 12; nation.science += 10; }
    GM.Audio.playCoin();
    this.showToast(`💼 Trabalhou como ${jobs[era.id] || 'Cidadão'} em ${city.name}! +$${pay} (+10 Ciência p/ cidade)`);
  }

  // Encontra o cidadão/criatura mais próximo na mira ou perto do jogador (alcance generoso!)
  findTargetNpc(maxDist = 11) {
    let best = null, bestScore = 999;
    const cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw);
    for (const e of this.sim.entities) {
      if (e === this.entity || e.hp <= 0) continue;
      const dx = e.x - this.x, dy = e.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d > maxDist) continue;
      const dot = (dx * cosY + dy * sinY) / Math.max(0.01, d);
      // Prioriza quem está à frente da câmera, mas aceita qualquer um bem perto (<= 5.5)
      if (dot < 0.15 && d > 5.5) continue;
      const score = d - dot * 3.5;
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  buildNpcLine(npc) {
    const n = npc.nationId >= 0 ? this.sim.getNation(npc.nationId) : null;
    const era = n ? GM.ERAS[n.era] : GM.ERAS[0];
    if (npc.speciesId === 'zombie') return '"Grrr... cérebros..." (Cuidado, ele está infectado!)';
    if (npc.mad) return '"TUDO VAI QUEIMAR! HAHAHA!" (Está sob efeito de Loucura!)';
    if (!npc.sapient) {
      return `*${npc.name} (${GM.SPECIES[npc.speciesId].name}) observa você com curiosidade. Coloque um Monólito por perto para despertar a consciência desta espécie!*`;
    }
    const pool = n ? [
      `"Saudações! Sou ${npc.name}, ${npc.role} de ${n.name}. Vivemos na Era ${era.name} sob ${n.gov.name}!"`,
      `"Nossa dinastia ${n.clanName} segue a fé ${n.religion.icon} ${n.religion.name}. Já descobrimos ${n.techs.size} tecnologias culturais."`,
      n.wars.size > 0
        ? `"Os tempos são tensos! ${n.name} está em guerra neste momento — precisamos de reforços!"`
        : `"Estamos em paz! Nossos cofres somam $${Math.round(n.gdp)}B e a temperatura hoje está em ${this.world.globalTemp.toFixed(1)}°C."`,
      `"Meu humor está em ${Math.round(npc.mood)}% e pertenço à subespécie ${npc.subspeciesName}. ${npc.thought}"`,
    ] : [
      `"Sou ${npc.name}, um viajante livre dos ${npc.subspeciesName}, procurando terras férteis para fundar um assentamento!"`
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  interact() {
    const near = this.findTargetNpc(12);
    if (near) {
      this.talkingTo = near;
      near.say('Olá!', 60);
      GM.Audio.playClick();
      if (window.game && window.game.ui) {
        window.game.ui.openDialogue(near, this.buildNpcLine(near));
      }
      return;
    }
    // Se não há ninguém por perto, tenta trabalhar na cidade mais próxima ou avisa!
    const city = this.getLocalCity();
    if (city) {
      this.workShift();
    } else {
      this.showToast('👀 Ninguém por perto! Caminhe até um cidadão (veja no mini-radar) e aperte E.');
    }
  }

  getEraWeapons(eraIdx = this.getLocalEra()) {
    if (eraIdx === 0) return ['Punhos', 'Clava', 'Lança'];
    if (eraIdx <= 3)  return ['Punhos', 'Espada', 'Arco / Magia'];
    if (eraIdx <= 5)  return ['Punhos', 'Pistola', 'Fuzil Tático'];
    return ['Punhos', 'Lâmina Neon', 'Canhão Graviton'];
  }

  selectWeapon(slot) {
    this.weaponSlot = Math.max(0, Math.min(2, slot));
    const names = this.getEraWeapons();
    GM.Audio.playClick();
    this.showToast(`🗡️ Equipado: [${this.weaponSlot + 1}] ${names[this.weaponSlot]}`);
  }

  attack() {
    this.attackSwing = 14;
    GM.Audio.playAvatarStrike();
    const eraIdx = this.getLocalEra();
    const isMelee = this.weaponSlot <= 1;
    const col = eraIdx >= 7 ? '#c084fc' : (eraIdx >= 6 ? '#22d3ee' : '#fb923c');
    const dirX = Math.cos(this.yaw), dirY = Math.sin(this.yaw);
    this.bolts.push({
      x: this.x + dirX * 0.6,
      y: this.y + dirY * 0.6,
      z: this.z - 0.12,
      vx: dirX * (isMelee ? 0.55 : 0.95),
      vy: dirY * (isMelee ? 0.55 : 0.95),
      vz: Math.sin(this.pitch) * 0.45,
      color: col,
      dmgMult: this.weaponSlot === 0 ? 0.6 : (this.weaponSlot === 1 ? 1.1 : 1.65),
      life: isMelee ? 10 : 34
    });
  }

  update(dt) {
    if (!this.active || !this.entity) return;
    if (this.statusTimer > 0) this.statusTimer--;
    if (this.attackSwing > 0) this.attackSwing--;
    if (this.wantedTimer > 0) this.wantedTimer = Math.max(0, this.wantedTimer - dt);
    // VELOCIDADE TERRÁQUEA NO 3D: ~1 minuto de relógio a cada 1 segundo real (24 min = 1 dia terráqueo completo!)
    this.dayClock = (this.dayClock + dt * (1 / 60)) % 24;

    // Rotação via teclado opcional (Setas esquerda/direita ou Q/R)
    const rotSpd = 2.1 * dt;
    if (this.keys['ArrowLeft'] || this.keys['KeyQ'])  this.yaw -= rotSpd;
    if (this.keys['ArrowRight'] || this.keys['KeyR']) this.yaw += rotSpd;

    let fwd = 0, strafe = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp'])   fwd += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) fwd -= 1;
    if (this.keys['KeyD']) strafe += 1;
    if (this.keys['KeyA']) strafe -= 1;

    const era = GM.ERAS[this.getLocalEra()];
    const spdMult = (this.inVehicle ? era.vehSpd : 1.0) * (this.flying ? 1.8 : 1.0);
    const moveSpd = 6.2 * spdMult * dt;

    let moving = false;
    if (fwd !== 0 || strafe !== 0) {
      const len = Math.hypot(fwd, strafe);
      const nf = fwd / len, ns = strafe / len;
      const dx = (Math.cos(this.yaw) * nf - Math.sin(this.yaw) * ns) * moveSpd;
      const dy = (Math.sin(this.yaw) * nf + Math.cos(this.yaw) * ns) * moveSpd;
      const nx = Math.max(2, Math.min(this.world.w - 3, this.x + dx));
      const ny = Math.max(2, Math.min(this.world.h - 3, this.y + dy));
      const nb = GM.BIOME_BY_ID[this.world.biome[this.world.idx(Math.floor(nx), Math.floor(ny))]];
      const canCross = this.flying || (this.inVehicle && era.id >= 6) || !nb.water || nb.id === GM.BIOMES.SHALLOW_WATER.id;
      if (canCross) {
        this.x = nx;
        this.y = ny;
        this.bobPhase += dt * (this.inVehicle ? 16 : 11);
        moving = true;
      }
    }

    // Velocímetro realista em km/h (estilo Earth Simulator: Hover car até 150 km/h!)
    const maxKmh = this.inVehicle ? Math.round(era.vehSpd * 42) : (this.flying ? 120 : 12);
    const targetKmh = moving ? maxKmh : 0;
    this.currentKmh += (targetKmh - this.currentKmh) * Math.min(1, dt * 5.5);

    const groundZ = this.sampleGroundZ(this.x, this.y);
    const curB = GM.BIOME_BY_ID[this.world.biome[this.world.idx(Math.floor(this.x), Math.floor(this.y))]];
    const eyeH = curB.water && !this.flying ? 0.42 : (this.inVehicle ? 1.05 : 0.72);
    const targetZ = this.flying ? Math.max(groundZ + 5.5, 6.5) : (groundZ + eyeH);
    this.z += (targetZ - this.z) * Math.min(1, dt * 8);

    // Sincroniza posição da entidade no mundo real e detecta NPC interagível!
    this.entity.x = this.x;
    this.entity.y = this.y;
    this.sim.avatar.x = this.x;
    this.sim.avatar.y = this.y;
    this.focusedNpc = this.findTargetNpc(11);
    if (this.talkingTo && (this.talkingTo.hp <= 0 || Math.hypot(this.talkingTo.x - this.x, this.talkingTo.y - this.y) > 16)) {
      this.talkingTo = null;
      const dlg = document.getElementById('dialogueBox');
      if (dlg) dlg.classList.add('hidden');
    }

    // Guardas perseguem você se estiver Procurado!
    if (this.wantedTimer > 0) {
      for (const e of this.sim.entities) {
        if (e !== this.entity && e.role === 'soldado' && Math.hypot(e.x - this.x, e.y - this.y) < 16) {
          e.targetX = this.x; e.targetY = this.y;
          if (Math.hypot(e.x - this.x, e.y - this.y) < 2.2 && !this.flying && Math.random() < 0.08) {
            this.entity.hp = Math.max(10, this.entity.hp - 4);
          }
        }
      }
    }

    // Atualiza projéteis 3D e acerta criaturas/zumbis/dragões!
    this.bolts = this.bolts.filter(b => {
      b.x += b.vx; b.y += b.vy; b.z += b.vz; b.life--;
      const hit = this.sim.findNearestEntity(b.x, b.y, 1.5, e => e.id !== this.entity.id);
      if (hit) {
        hit.hp -= (this.entity.atk * (b.dmgMult || 1.4));
        this.sim.spawnParticle(hit.x, hit.y, b.color, 0, -0.2, 16, 3);
        // Atacar cidadão inocente dentro de uma cidade ativa alerta de GUARDAS (estilo Earth Simulator!)
        if (hit.sapient && !hit.hostile && !hit.mad) {
          const nearC = this.getLocalCity();
          if (nearC) {
            this.wantedTimer = 20;
            this.wantedCity = nearC.name;
          }
        }
        if (hit.hp <= 0) {
          this.entity.kills++;
          this.money += 15;
          this.showToast(`⚔️ Eliminou ${hit.name}! +$15`);
        }
        return false;
      }
      return b.life > 0;
    });
  }

  // Projeta ponto 3D do mundo (wx, wy, wz) para tela 2D (sx, sy, depth)
  project(wx, wy, wz, W, H, fov, cosY, sinY, cosP, sinP) {
    const dx = wx - this.x;
    const dy = wy - this.y;
    const dz = wz - this.z;

    // Rotação Yaw (mundo X/Y -> câmera direita/frente)
    const camF = dx * cosY + dy * sinY;  // profundidade para frente
    const camR = -dx * sinY + dy * cosY; // direita
    // Rotação Pitch
    const depth = camF * cosP + dz * sinP;
    const camU  = -camF * sinP + dz * cosP;

    if (depth <= 0.25) return null;
    const scale = fov / depth;
    return {
      x: W * 0.5 + camR * scale,
      y: H * 0.5 - camU * scale,
      depth,
      scale
    };
  }

  render(interpAlpha = 1) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = this.canvas.clientWidth || window.innerWidth;
    const H = this.canvas.clientHeight || window.innerHeight;
    if (this.canvas.width !== Math.floor(W * dpr) || this.canvas.height !== Math.floor(H * dpr)) {
      this.canvas.width = Math.floor(W * dpr);
      this.canvas.height = Math.floor(H * dpr);
    }

    const ctx = this.ctx;
    GM.Textures.init(ctx);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const age = this.world.getAge();
    const horizonY = H * 0.5 + Math.tan(this.pitch) * (H * 0.78);
    const hr = this.dayClock;
    const isNight = hr < 5.5 || hr >= 19.5;
    const isDusk  = (hr >= 5.5 && hr < 7.5) || (hr >= 17.5 && hr < 19.5);

    // 1. CÉU DINÂMICO TERRÁQUEO (Amanhecer / Dia / Pôr do Sol / Noite Estrelada!)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(80, horizonY + 40));
    if (this.world.ash > 20) {
      skyGrad.addColorStop(0, '#27272a'); skyGrad.addColorStop(1, '#71717a');
    } else if (isNight) {
      skyGrad.addColorStop(0, '#020617'); skyGrad.addColorStop(1, '#1e1b4b');
    } else if (isDusk) {
      skyGrad.addColorStop(0, '#1e3a8a'); skyGrad.addColorStop(0.55, '#c2410c'); skyGrad.addColorStop(1, '#fdba74');
    } else {
      skyGrad.addColorStop(0, age.skyTop); skyGrad.addColorStop(1, age.skyBot);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Estrelas à noite no tempo terráqueo!
    if (isNight || age.id === 'moon') {
      ctx.fillStyle = 'rgba(226,232,240,0.75)';
      for (let s = 0; s < 48; s++) {
        const sx = (((s * 97.3 - this.yaw * 180) % W) + W) % W;
        const sy = (s * 41.7) % Math.max(40, horizonY - 12);
        ctx.fillRect(sx, sy, (s % 3 === 0) ? 2 : 1.2, (s % 3 === 0) ? 2 : 1.2);
      }
    }

    // Nuvens em paralaxe conforme a direção do olhar!
    ctx.fillStyle = isNight ? 'rgba(148,163,184,0.12)' : (isDusk ? 'rgba(254,215,170,0.34)' : (age.id === 'moon' ? 'rgba(196,181,253,0.16)' : 'rgba(255,255,255,0.28)'));
    for (let c = 0; c < 7; c++) {
      const cAng = (((c * 0.92 + performance.now() * 0.000012 - this.yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      if (Math.abs(cAng) < 1.35) {
        const cx = W * 0.5 + cAng * (W * 0.55);
        const cy = horizonY - H * (0.14 + (c % 3) * 0.08);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58 + (c % 3) * 18, 14, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 26, cy - 6, 36, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sol / Lua acompanhando a hora terráquea!
    const sunElev = Math.sin(((hr - 6) / 12) * Math.PI);
    const sunAng = (((0.8 + (hr - 12) * 0.12 - this.yaw) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (Math.abs(sunAng) < 1.3) {
      const sunX = W * 0.5 + sunAng * (W * 0.55);
      const sunY = horizonY - H * (isNight ? 0.26 : Math.max(0.06, sunElev * 0.34));
      const sunCol = isNight ? '#e2e8f0' : (isDusk ? '#fb923c' : (age.id === 'chaos' ? '#ef4444' : '#fef08a'));
      const g = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, isNight ? 46 : 68);
      g.addColorStop(0, sunCol);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sunX, sunY, isNight ? 46 : 68, 0, Math.PI * 2); ctx.fill();
    }

    // Chão distante / Oceano de horizonte
    ctx.fillStyle = '#0f385c';
    ctx.fillRect(0, Math.max(0, horizonY), W, H);

    const fov = Math.min(W, H) * 0.82;
    const cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch), sinP = Math.sin(this.pitch);

    // 2. MALHA DE TERRENO 3D (raio 18 tiles ao redor da câmera)
    const R = 17;
    const cx = Math.floor(this.x), cy = Math.floor(this.y);
    const quads = [];

    for (let ty = cy - R; ty <= cy + R; ty++) {
      for (let tx = cx - R; tx <= cx + R; tx++) {
        if (!this.world.inBounds(tx, ty)) continue;
        // Culling rápido atrás da câmera
        const dx = (tx + 0.5) - this.x, dy = (ty + 0.5) - this.y;
        const fwd = dx * cosY + dy * sinY;
        if (fwd < -0.5 || fwd > R + 1) continue;

        const i = this.world.idx(tx, ty);
        const gz = this.sampleGroundZ(tx, ty);
        const p1 = this.project(tx,     ty,     gz, W, H, fov, cosY, sinY, cosP, sinP);
        const p2 = this.project(tx + 1, ty,     gz, W, H, fov, cosY, sinY, cosP, sinP);
        const p3 = this.project(tx + 1, ty + 1, gz, W, H, fov, cosY, sinY, cosP, sinP);
        const p4 = this.project(tx,     ty + 1, gz, W, H, fov, cosY, sinY, cosP, sinP);
        if (!p1 || !p2 || !p3 || !p4) continue;

        const b = GM.BIOME_BY_ID[this.world.biome[i]];
        let col = ((tx + ty) & 1) ? b.color : b.altColor;
        if (this.world.roads[i] > 0) col = this.world.roads[i] === 3 ? '#0891b2' : (this.world.roads[i] === 2 ? '#334155' : '#855f3c');
        else if (this.world.farms[i] > 0) col = '#ca8a04';

        quads.push({
          depth: (p1.depth + p2.depth + p3.depth + p4.depth) * 0.25,
          pts: [p1, p2, p3, p4],
          color: col,
          isWall: this.world.walls[i] > 0,
          wallLv: this.world.walls[i],
          tx, ty, gz, bid: b.id, fire: this.world.fire[i]
        });
      }
    }

    // Ordena do mais distante para o mais próximo (Painter's Algorithm)
    quads.sort((a, b) => b.depth - a.depth);
    for (const q of quads) {
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fill();

      // Névoa atmosférica de profundidade
      const fog = Math.min(0.65, Math.max(0, (q.depth - 7) / 14));
      if (fog > 0.05) {
        ctx.fillStyle = `rgba(148, 197, 255, ${fog * 0.35})`;
        ctx.fill();
      }
    }

    // 3. OBJETOS 3D (Prédios das 8 Eras, Monólitos, Árvores, Vulcões, Entidades, Projéteis)
    const drawables = [];

    // Árvores, Cristais e Muralhas próximas
    for (const q of quads) {
      if (q.depth > 16) continue;
      if (q.isWall) {
        drawables.push({ type: 'wall', x: q.tx + 0.5, y: q.ty + 0.5, z: q.gz, depth: q.depth, lv: q.wallLv });
      } else if ([
        GM.BIOMES.FOREST.id, GM.BIOMES.JUNGLE.id, GM.BIOMES.ENCHANTED.id, GM.BIOMES.CANDY.id,
        GM.BIOMES.CRYSTAL.id, GM.BIOMES.TAIGA.id, GM.BIOMES.SAKURA.id, GM.BIOMES.REDWOOD.id,
        GM.BIOMES.MUSHROOM.id, GM.BIOMES.BAMBOO.id
      ].includes(q.bid) && ((q.tx * 17 + q.ty * 31) % 3 === 0)) {
        drawables.push({ type: 'tree', x: q.tx + 0.5, y: q.ty + 0.5, z: q.gz, depth: q.depth, bid: q.bid });
      }
    }

    // Prédios 3D das cidades (adaptados à Era!)
    for (const c of this.sim.cities) {
      if (Math.hypot(c.x - this.x, c.y - this.y) > 26) continue;
      const nation = this.sim.getNation(c.nationId);
      if (!nation) continue;
      for (const b of c.buildings) {
        const bx = c.x + b.dx + 0.5, by = c.y + b.dy + 0.5;
        const p = this.project(bx, by, this.sampleGroundZ(bx, by), W, H, fov, cosY, sinY, cosP, sinP);
        if (!p || p.depth > 25) continue;
        drawables.push({ type: 'building', x: bx, y: by, z: this.sampleGroundZ(bx, by), depth: p.depth, era: nation.era, color: nation.color, kind: b.kind, cityName: c.name });
      }
    }

    // Monólitos Gigantes 3D!
    for (const m of this.world.monoliths) {
      const p = this.project(m.x + 0.5, m.y + 0.5, this.sampleGroundZ(m.x, m.y), W, H, fov, cosY, sinY, cosP, sinP);
      if (p && p.depth < 38) {
        drawables.push({ type: 'monolith', x: m.x + 0.5, y: m.y + 0.5, z: this.sampleGroundZ(m.x, m.y), depth: p.depth, m });
      }
    }

    // Entidades 3D com interpolação sub-frame suave!
    for (const e of this.sim.entities) {
      if (e === this.entity) continue;
      const ex = e.prevX !== undefined ? (e.prevX + (e.x - e.prevX) * interpAlpha) : e.x;
      const ey = e.prevY !== undefined ? (e.prevY + (e.y - e.prevY) * interpAlpha) : e.y;
      const d = Math.hypot(ex - this.x, ey - this.y);
      if (d > 22) continue;
      const gz = this.sampleGroundZ(ex, ey) + (e.speciesId === 'dragon' ? 4.2 : 0);
      const p = this.project(ex, ey, gz, W, H, fov, cosY, sinY, cosP, sinP);
      if (p) drawables.push({ type: 'entity', e, x: ex, y: ey, z: gz, depth: p.depth, p });
    }

    // Projéteis 3D
    for (const b of this.bolts) {
      const p = this.project(b.x, b.y, b.z, W, H, fov, cosY, sinY, cosP, sinP);
      if (p) drawables.push({ type: 'bolt', b, depth: p.depth, p });
    }

    drawables.sort((a, b) => b.depth - a.depth);
    for (const d of drawables) {
      if (d.type === 'tree') this.drawTree3D(ctx, d, W, H, fov, cosY, sinY, cosP, sinP);
      else if (d.type === 'wall') this.drawBox3D(ctx, d.x, d.y, d.z, 0.9, 0.9, 1.35, d.lv === 3 ? '#06b6d4' : (d.lv === 2 ? '#64748b' : '#78350f'), '#94a3b8', W, H, fov, cosY, sinY, cosP, sinP);
      else if (d.type === 'building') this.drawBuilding3D(ctx, d, W, H, fov, cosY, sinY, cosP, sinP);
      else if (d.type === 'monolith') this.drawMonolith3D(ctx, d, W, H, fov, cosY, sinY, cosP, sinP);
      else if (d.type === 'entity') this.drawEntity3D(ctx, d);
      else if (d.type === 'bolt') {
        const r = Math.max(3, d.p.scale * 0.25);
        ctx.fillStyle = d.b.color;
        ctx.beginPath(); ctx.arc(d.p.x, d.p.y, r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 4. VIEWMODEL EM PRIMEIRA PESSOA (Arma ou Volante/Veículo da Era!)
    this.drawFirstPersonViewmodel(ctx, W, H);

    // 5. MIRA CENTRAL + MINI-RADAR 3D + TOAST DE INTERAÇÃO
    this.drawCrosshairAndRadar(ctx, W, H);
  }

  drawBox3D(ctx, cx, cy, baseZ, w, l, h, sideCol, topCol, W, H, fov, cosY, sinY, cosP, sinP, windowCol = null, patternKey = null) {
    const pBot = this.project(cx, cy, baseZ, W, H, fov, cosY, sinY, cosP, sinP);
    const pTop = this.project(cx, cy, baseZ + h, W, H, fov, cosY, sinY, cosP, sinP);
    if (!pBot || !pTop) return null;

    const screenW = w * pBot.scale * 0.95;
    const screenH = Math.max(4, pBot.y - pTop.y);
    const x0 = pBot.x - screenW * 0.5;
    const y0 = pTop.y;

    // Textura procedural (pedra, tijolo, mármore, vidro, cyber, espaço) + sombra lateral 3D!
    const pat = patternKey && GM.Textures.patterns[patternKey];
    if (pat) {
      ctx.save();
      ctx.translate(x0, y0);
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, screenW, screenH);
      ctx.restore();
    } else {
      ctx.fillStyle = sideCol;
      ctx.fillRect(x0, y0, screenW, screenH);
    }

    // Oclusão ambiental (base mais escura, topo iluminado) + face lateral sombreada
    const ao = ctx.createLinearGradient(x0, y0, x0, y0 + screenH);
    ao.addColorStop(0, 'rgba(255,255,255,0.08)');
    ao.addColorStop(0.7, 'rgba(0,0,0,0.04)');
    ao.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = ao;
    ctx.fillRect(x0, y0, screenW, screenH);

    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(x0 + screenW * 0.68, y0, screenW * 0.32, screenH);

    // Teto / Moldura superior
    ctx.fillStyle = topCol;
    ctx.fillRect(x0 - 1, y0 - Math.max(2, screenW * 0.08), screenW + 2, Math.max(2.5, screenW * 0.14));

    // Janelas extras se sem padrão de vidro próprio
    if (windowCol && !patternKey && screenW > 14) {
      ctx.fillStyle = windowCol;
      const cols = Math.min(5, Math.max(2, Math.floor(screenW / 9)));
      const rows = Math.min(10, Math.max(2, Math.floor(screenH / 10)));
      const cw = (screenW * 0.6) / cols;
      const rh = (screenH * 0.8) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillRect(x0 + 3 + c * (cw + 2), y0 + 5 + r * (rh + 2), Math.max(2, cw * 0.65), Math.max(2, rh * 0.5));
        }
      }
    }
    return { x0, y0, screenW, screenH, pTop, pBot };
  }

  drawBuilding3D(ctx, d, W, H, fov, cosY, sinY, cosP, sinP) {
    const isHall = d.kind === 'hall';
    const isLandmark = d.kind === 'landmark';
    const era = d.era;
    const w = isHall ? 1.65 : (d.kind === 'mansion' || d.kind === 'market' ? 1.42 : (isLandmark ? 1.25 : 1.05));
    const h = (isHall ? 2.3 : (isLandmark ? 2.5 : (d.kind === 'cottage' ? 1.0 : 1.45))) + era * (era >= 5 ? 1.25 : 0.52);

    // === MODELOS 3D ESPECIAIS INSPIRADOS DIRETO NO VÍDEO (Enxaimel, Tenda Militar, Mercado, Templo, Monumento!) ===
    if (d.kind === 'mansion' || d.kind === 'tavern' || (d.kind === 'house' && era >= 1 && era <= 4)) {
      // Casa Enxaimel 3D (vídeo 00:19: fachada creme, vigas de madeira escura, telhado marrom-avermelhado!)
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.15, w, h * 0.82, '#f5ecd7', '#7c2d12', W, H, fov, cosY, sinY, cosP, sinP);
      if (box) {
        // Vigas de madeira em grade (estilo enxaimel/oriental do vídeo!)
        ctx.fillStyle = '#451a03';
        const bw = Math.max(1.5, box.screenW * 0.045);
        ctx.fillRect(box.x0, box.y0 + box.screenH * 0.48, box.screenW, bw);
        ctx.fillRect(box.x0 + box.screenW * 0.33, box.y0, bw, box.screenH);
        ctx.fillRect(box.x0 + box.screenW * 0.66, box.y0, bw, box.screenH);
        // Janelas em grade
        ctx.fillStyle = '#bae6fd';
        for (let k = 0; k < 3; k++) {
          ctx.fillRect(box.x0 + box.screenW * (0.1 + k * 0.31), box.y0 + box.screenH * 0.14, box.screenW * 0.16, box.screenH * 0.24);
        }
        // Telhado inclinado marrom-avermelhado
        ctx.fillStyle = d.kind === 'tavern' ? '#9a3412' : '#7f1d1d';
        ctx.beginPath();
        ctx.moveTo(box.x0 - 6, box.y0);
        ctx.lineTo(box.x0 + box.screenW * 0.5, box.y0 - box.screenW * 0.36);
        ctx.lineTo(box.x0 + box.screenW + 6, box.y0);
        ctx.closePath(); ctx.fill();
      }
      return;
    }
    if (d.kind === 'barracks') {
      // Tenda Militar + Estandarte da Nação (vídeo 00:18–00:28!)
      const pb = this.project(d.x, d.y, d.z, W, H, fov, cosY, sinY, cosP, sinP);
      const pt = this.project(d.x, d.y, d.z + 1.9, W, H, fov, cosY, sinY, cosP, sinP);
      if (!pb || !pt) return;
      const sw = 1.6 * pb.scale;
      ctx.fillStyle = '#785a3c';
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pb.x + sw * 0.65, pb.y); ctx.lineTo(pb.x - sw * 0.65, pb.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(pb.x - sw * 0.16, pb.y - (pb.y - pt.y) * 0.42, sw * 0.32, (pb.y - pt.y) * 0.42);
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(pb.x + sw * 0.48, pt.y - (pb.y - pt.y) * 0.55, 2.5, (pb.y - pt.y) * 1.55);
      ctx.fillStyle = d.color; ctx.fillRect(pb.x + sw * 0.50, pt.y - (pb.y - pt.y) * 0.55, sw * 0.38, (pb.y - pt.y) * 0.28);
      return;
    }
    if (d.kind === 'temple') {
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.15, w * 1.15, h * 0.95, '#f1f5f9', '#cbd5e1', W, H, fov, cosY, sinY, cosP, sinP, null, 'marble');
      if (box) {
        ctx.fillStyle = era >= 6 ? '#22d3ee' : '#f59e0b';
        ctx.beginPath(); ctx.arc(box.pTop.x, box.y0, box.screenW * 0.48, Math.PI, 0); ctx.fill();
      }
      return;
    }
    if (d.kind === 'monument') {
      const pb = this.project(d.x, d.y, d.z, W, H, fov, cosY, sinY, cosP, sinP);
      const pt = this.project(d.x, d.y, d.z + 3.2, W, H, fov, cosY, sinY, cosP, sinP);
      if (!pb || !pt) return;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = Math.max(2, pb.scale * 0.12);
      ctx.beginPath(); ctx.ellipse(pt.x, pt.y, pb.scale * 0.9, pb.scale * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
      return;
    }

    if (era === 0) {
      // Era 0 — TRIBAL: Tenda cônica de palha/couro + fogueira/totem na cabana chefe!
      const pb = this.project(d.x, d.y, d.z, W, H, fov, cosY, sinY, cosP, sinP);
      const pt = this.project(d.x, d.y, d.z + h, W, H, fov, cosY, sinY, cosP, sinP);
      if (!pb || !pt) return;
      const sw = w * pb.scale;
      const sh = pb.y - pt.y;
      ctx.fillStyle = '#9a6b3e';
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pb.x + sw * 0.62, pb.y); ctx.lineTo(pb.x - sw * 0.62, pb.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c3a1e';
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pb.x + sw * 0.62, pb.y); ctx.lineTo(pb.x + sw * 0.08, pb.y); ctx.closePath(); ctx.fill();
      // Hastes de madeira cruzadas no topo
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = Math.max(1.5, sw * 0.04);
      ctx.beginPath(); ctx.moveTo(pt.x - sw * 0.08, pt.y - sh * 0.14); ctx.lineTo(pt.x + sw * 0.08, pt.y + sh * 0.08);
      ctx.moveTo(pt.x + sw * 0.08, pt.y - sh * 0.14); ctx.lineTo(pt.x - sw * 0.08, pt.y + sh * 0.08); ctx.stroke();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(pb.x - sw * 0.14, pb.y - sh * 0.36, sw * 0.28, sh * 0.36);
      ctx.fillStyle = d.color; ctx.fillRect(pt.x - sw * 0.2, pt.y + sh * 0.28, sw * 0.4, sh * 0.10);
    } else if (era === 1) {
      // Era 1 — BRONZE / ANTIGUIDADE: Zigurate/Pirâmide escalonada no centro + casas de adobe!
      if (isHall) {
        const b1 = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.15, w * 1.15, h * 0.48, '#d4a36a', '#eab308', W, H, fov, cosY, sinY, cosP, sinP, null, 'wood');
        const b2 = this.drawBox3D(ctx, d.x, d.y, d.z + h * 0.48, w * 0.78, w * 0.78, h * 0.36, '#c29055', d.color, W, H, fov, cosY, sinY, cosP, sinP, null, 'wood');
        this.drawBox3D(ctx, d.x, d.y, d.z + h * 0.84, w * 0.44, w * 0.44, h * 0.26, '#f59e0b', '#fef08a', W, H, fov, cosY, sinY, cosP, sinP);
        if (b1 && b2) {
          ctx.fillStyle = '#451a03';
          ctx.fillRect(b1.x0 + b1.screenW * 0.38, b1.y0 + b1.screenH * 0.45, b1.screenW * 0.24, b1.screenH * 0.55);
        }
      } else {
        const box = this.drawBox3D(ctx, d.x, d.y, d.z, w, w, h * 0.85, '#d4b483', '#b45309', W, H, fov, cosY, sinY, cosP, sinP, null, 'wood');
        if (box) {
          ctx.fillStyle = '#451a03';
          ctx.fillRect(box.x0 + box.screenW * 0.28, box.y0 + box.screenH * 0.62, box.screenW * 0.24, box.screenH * 0.38);
        }
      }
    } else if (era === 2) {
      // Era 2 — CLÁSSICA: Templo de Mármore Branco com Colunas + Frontão Triangular!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.08, w * 1.08, h * 0.92, '#f1f5f9', '#cbd5e1', W, H, fov, cosY, sinY, cosP, sinP, null, 'marble');
      if (box) {
        // Colunas greco-romanas
        ctx.fillStyle = '#ffffff';
        const colW = Math.max(2, box.screenW * 0.1);
        for (let k = 0; k < 4; k++) {
          ctx.fillRect(box.x0 + box.screenW * (0.08 + k * 0.26), box.y0 + box.screenH * 0.12, colW, box.screenH * 0.88);
        }
        // Frontão triangular clássico
        ctx.fillStyle = isHall ? d.color : '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(box.x0 - 5, box.y0);
        ctx.lineTo(box.x0 + box.screenW * 0.5, box.y0 - box.screenW * 0.34);
        ctx.lineTo(box.x0 + box.screenW + 5, box.y0);
        ctx.closePath(); ctx.fill();
      }
    } else if (era === 3) {
      // Era 3 — MEDIEVAL: Castelo de pedra com torreões, ameias, telhados góticos e bandeira!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w, w, h, '#64748b', '#94a3b8', W, H, fov, cosY, sinY, cosP, sinP, '#fde68a', 'stone');
      if (box) {
        ctx.fillStyle = '#94a3b8';
        const merlonW = Math.max(3, box.screenW * 0.16);
        for (let k = 0; k < 4; k++) ctx.fillRect(box.x0 + k * (box.screenW * 0.28), box.y0 - merlonW, merlonW, merlonW);
        // Portão de madeira em arco
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(box.x0 + box.screenW * 0.24, box.y0 + box.screenH * 0.68, box.screenW * 0.28, box.screenH * 0.32);
        if (isHall) {
          // Torreão gótico + bandeira real
          ctx.fillStyle = '#7f1d1d';
          ctx.beginPath();
          ctx.moveTo(box.x0 + box.screenW * 0.2, box.y0 - merlonW);
          ctx.lineTo(box.x0 + box.screenW * 0.5, box.y0 - box.screenW * 0.72);
          ctx.lineTo(box.x0 + box.screenW * 0.8, box.y0 - merlonW);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = d.color;
          ctx.fillRect(box.pTop.x, box.y0 - box.screenW * 0.92, box.screenW * 0.36, box.screenW * 0.18);
        }
      }
    } else if (era === 4) {
      // Era 4 — RENASCENÇA: Palácio creme de mármore com cúpula dourada!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.1, w * 1.1, h * 0.95, '#f5ecd7', '#eab308', W, H, fov, cosY, sinY, cosP, sinP, null, 'marble');
      if (box) {
        ctx.fillStyle = isHall ? '#eab308' : '#b45309';
        ctx.beginPath(); ctx.arc(box.pTop.x, box.y0, box.screenW * 0.45, Math.PI, 0); ctx.fill();
      }
    } else if (era === 5) {
      // Era 5 — INDUSTRIAL: Fábricas de tijolo vermelho, telhado dente-de-serra e chaminés com fumaça!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.1, w, h, '#85402b', '#334155', W, H, fov, cosY, sinY, cosP, sinP, '#fef08a', 'brick');
      if (box) {
        ctx.fillStyle = '#334155';
        const chW = Math.max(4, box.screenW * 0.16);
        ctx.fillRect(box.x0 + box.screenW * 0.72, box.y0 - box.screenH * 0.48, chW, box.screenH * 0.48);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(box.x0 + box.screenW * 0.72, box.y0 - box.screenH * 0.44, chW, Math.max(2, chW * 0.35));
        const smOff = (performance.now() * 0.02 + d.x * 13) % 18;
        ctx.fillStyle = 'rgba(203,213,225,0.38)';
        ctx.beginPath(); ctx.arc(box.x0 + box.screenW * 0.78 + smOff * 0.3, box.y0 - box.screenH * 0.52 - smOff, Math.max(3, chW * 0.7), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(box.x0 + box.screenW * 0.22, box.y0 + box.screenH * 0.72, box.screenW * 0.26, box.screenH * 0.28);
      }
    } else if (era === 6 || era === 7) {
      // Era 6/7 — ATÔMICA & MODERNA (Earth Simulator!): Arranha-céus de vidro espelhado + antenas!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w, w, h * 1.15, isLandmark ? '#7f1d1d' : '#1e293b', isLandmark ? '#ef4444' : '#94a3b8', W, H, fov, cosY, sinY, cosP, sinP, '#bae6fd', 'glass');
      if (box) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(box.x0 + box.screenW * 0.18, box.y0 + box.screenH * 0.86, box.screenW * 0.36, box.screenH * 0.14);
        if (isHall || isLandmark) {
          ctx.fillStyle = isLandmark ? '#991b1b' : '#334155';
          ctx.fillRect(box.x0 + box.screenW * 0.22, box.y0 - box.screenW * 0.28, box.screenW * 0.56, box.screenW * 0.28);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(box.pTop.x - 1, box.y0 - box.screenW * 0.92, 2, box.screenW * 0.66);
          if (((performance.now() >> 9) & 1) === 0) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(box.pTop.x, box.y0 - box.screenW * 0.92, 3.2, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    } else if (era === 8) {
      // Era 8 — CIBERNÉTICA: Torres Neo-Cyber com faixas de neon ciano/magenta e cúpulas!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w, w, h * 1.22, '#090d1a', '#22d3ee', W, H, fov, cosY, sinY, cosP, sinP, '#22d3ee', 'cyber');
      if (box) {
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(box.x0, box.y0, Math.max(2, box.screenW * 0.08), box.screenH);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(box.x0 + box.screenW * 0.92, box.y0, Math.max(2, box.screenW * 0.08), box.screenH);
        if (isHall) {
          ctx.fillStyle = 'rgba(34,211,238,0.28)';
          ctx.beginPath(); ctx.arc(box.pTop.x, box.y0, box.screenW * 0.45, Math.PI, 0); ctx.fill();
        }
      }
    } else {
      // Era 9/10/11 — ESPACIAL, INTERESTELAR & TRANSCENDENTE!
      const box = this.drawBox3D(ctx, d.x, d.y, d.z, w * 1.05, w * 1.05, h * 1.28, era >= 11 ? '#fef3c7' : '#e2e8f0', era >= 11 ? '#fde047' : '#a855f7', W, H, fov, cosY, sinY, cosP, sinP, '#38bdf8', 'space');
      if (box && isHall) {
        const rot = Math.sin(performance.now() * 0.002) * 0.25;
        ctx.save();
        ctx.translate(box.pTop.x, box.y0 - 14);
        ctx.rotate(rot);
        ctx.strokeStyle = era >= 11 ? '#fde047' : '#38bdf8'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, box.screenW * 0.82, Math.max(4, box.screenW * 0.20), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(0, -6, box.screenW * 0.56, Math.max(3, box.screenW * 0.14), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawTree3D(ctx, d, W, H, fov, cosY, sinY, cosP, sinP) {
    const hWorld = d.bid === GM.BIOMES.REDWOOD.id ? 2.8 : (d.bid === GM.BIOMES.BAMBOO.id ? 2.1 : 1.55);
    const pb = this.project(d.x, d.y, d.z, W, H, fov, cosY, sinY, cosP, sinP);
    const pt = this.project(d.x, d.y, d.z + hWorld, W, H, fov, cosY, sinY, cosP, sinP);
    if (!pb || !pt) return;
    const h = pb.y - pt.y;
    const w = Math.max(4, h * 0.52);

    if (d.bid === GM.BIOMES.CRYSTAL.id) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pb.x + w * 0.35, pb.y); ctx.lineTo(pb.x - w * 0.35, pb.y); ctx.closePath(); ctx.fill();
      return;
    }
    if (d.bid === GM.BIOMES.BAMBOO.id) {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(pb.x - w * 0.18, pt.y, w * 0.12, h);
      ctx.fillRect(pb.x + w * 0.08, pt.y + h * 0.1, w * 0.12, h * 0.9);
      return;
    }
    if (d.bid === GM.BIOMES.MUSHROOM.id) {
      ctx.fillStyle = '#f5f5f4'; ctx.fillRect(pb.x - w * 0.16, pb.y - h * 0.62, w * 0.32, h * 0.62);
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(pt.x, pt.y + h * 0.36, w * 0.55, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(pt.x - w * 0.22, pt.y + h * 0.15, w * 0.12, w * 0.12);
      return;
    }
    if (d.bid === GM.BIOMES.TAIGA.id) {
      ctx.fillStyle = '#4a3222'; ctx.fillRect(pb.x - w * 0.12, pb.y - h * 0.3, w * 0.24, h * 0.3);
      ctx.fillStyle = '#1b4d44';
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pb.x + w * 0.52, pb.y - h * 0.22); ctx.lineTo(pb.x - w * 0.52, pb.y - h * 0.22); ctx.closePath(); ctx.fill();
      return;
    }
    ctx.fillStyle = d.bid === GM.BIOMES.CANDY.id ? '#fdf2f8' : (d.bid === GM.BIOMES.REDWOOD.id ? '#7c2d12' : '#5c4033');
    ctx.fillRect(pb.x - w * 0.14, pb.y - h * 0.5, w * 0.28, h * 0.5);
    ctx.fillStyle = d.bid === GM.BIOMES.SAKURA.id ? '#f472b6'
      : (d.bid === GM.BIOMES.ENCHANTED.id ? '#2dd4bf'
      : (d.bid === GM.BIOMES.CANDY.id ? '#fb7185'
      : (d.bid === GM.BIOMES.REDWOOD.id ? '#1e4620' : '#166534')));
    ctx.beginPath(); ctx.arc(pt.x, pt.y + h * 0.28, w * 0.52, 0, Math.PI * 2); ctx.fill();
  }

  drawMonolith3D(ctx, d, W, H, fov, cosY, sinY, cosP, sinP) {
    const floatZ = Math.sin(performance.now() * 0.003) * 0.35;
    const box = this.drawBox3D(ctx, d.x, d.y, d.z + 0.5 + floatZ, 1.2, 1.2, 7.5, '#1e1035', '#c084fc', W, H, fov, cosY, sinY, cosP, sinP, '#e879f9');
    if (box) {
      const grad = ctx.createRadialGradient(box.pTop.x, box.y0 + box.screenH * 0.5, 4, box.pTop.x, box.y0 + box.screenH * 0.5, box.screenW * 2.2);
      grad.addColorStop(0, 'rgba(192,132,252,0.4)');
      grad.addColorStop(1, 'rgba(192,132,252,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(box.pTop.x, box.y0 + box.screenH * 0.5, box.screenW * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ==================== MODELO 3D ARTICULADO ESTILO EARTH SIMULATOR ====================
  drawEntity3D(ctx, d) {
    const e = d.e, p = d.p;
    const isChild = e.sapient && e.age < 13;
    const baseH = e.speciesId === 'dragon' ? 2.2 : ((e.hasTrait('giant') ? 0.96 : (e.hasTrait('tiny') ? 0.46 : 0.72)) * (isChild ? 0.72 : 1.0));
    const h = Math.max(10, p.scale * baseH);
    const w = h * 0.40;
    const nation = e.nationId >= 0 ? this.sim.getNation(e.nationId) : null;
    const realmObj = e.getRealm();
    const t = performance.now() * 0.007;
    const walkSwing = Math.sin(t + e.id) * (h * 0.055);
    const bodyCol = e.speciesId === 'zombie' ? '#4d7c0f' : (nation ? nation.color : e.color);
    const skinCol = (e.infected || e.zombieVirus) ? '#84cc16' : e.skinColor;
    const eraIdx = nation ? nation.era : 0;

    // Bloco 3D utilitário (face frontal + face lateral sombreada para volume real estilo Earth Simulator!)
    const box3 = (x, y, bw, bh, fillCol, outline = true) => {
      ctx.fillStyle = fillCol;
      ctx.fillRect(x, y, bw, bh);
      // Volume 3D: brilho na borda esquerda, sombra na lateral direita
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, y, bw * 0.24, bh);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + bw * 0.74, y, bw * 0.26, bh);
      if (outline && h > 16) {
        ctx.strokeStyle = 'rgba(8,14,26,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, bw, bh);
      }
    };

    // 1. Sombra oval + Aura de Cultivo / Transmigrado
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.62, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    if (realmObj.aura || e.isTransmigrator) {
      ctx.strokeStyle = e.isTransmigrator ? '#fb7185' : realmObj.aura; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 0.04, w * 0.88, w * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
      if (e.realm >= 4) {
        const sy = p.y - h * 0.72 + Math.sin(performance.now() * 0.005 + e.id) * (h * 0.08);
        ctx.fillStyle = '#e0f2fe'; ctx.fillRect(p.x + w * 0.85, sy - h * 0.34, Math.max(2, w * 0.14), h * 0.50);
        ctx.fillStyle = realmObj.aura || '#facc15'; ctx.fillRect(p.x + w * 0.74, sy + h * 0.06, Math.max(4, w * 0.34), Math.max(2, h * 0.05));
      }
    }

    // 2. Capa traseira (Reis / Cultivadores 3+ / Vampiros)
    if (e.isRuler || e.realm >= 3 || e.speciesId === 'vampire') {
      box3(p.x - w * 0.50, p.y - h * 0.74, w * 1.00, h * 0.58, e.isRuler ? '#b91c1c' : (e.speciesId === 'vampire' ? '#881337' : (realmObj.aura || '#6366f1')), false);
    }

    // 3. Pernas compridas bem separadas estilo Earth Simulator (vídeo 182402 00:28!)
    const legCol = e.role === 'soldado' ? '#3b2a1e' : '#292524';
    box3(p.x - w * 0.34, p.y - h * 0.40 + walkSwing * 0.4, w * 0.24, h * 0.34, legCol);
    box3(p.x + w * 0.10, p.y - h * 0.40 - walkSwing * 0.4, w * 0.24, h * 0.34, legCol);
    // Botas
    box3(p.x - w * 0.36, p.y - h * 0.08 + walkSwing * 0.4, w * 0.28, h * 0.08, '#111827', false);
    box3(p.x + w * 0.08, p.y - h * 0.08 - walkSwing * 0.4, w * 0.28, h * 0.08, '#111827', false);

    // 4. Torso 3D volumoso com uniforme da nação + faixa de insígnia + cinto
    box3(p.x - w * 0.42, p.y - h * 0.76, w * 0.84, h * 0.38, bodyCol);
    // Faixa horizontal no peito (estilo regimento do vídeo!)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(p.x - w * 0.42, p.y - h * 0.52, w * 0.84, h * 0.045);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(p.x - w * 0.08, p.y - h * 0.52, w * 0.16, h * 0.045);

    // 5. Braços articulados destacados lateralmente (com espaço real entre tronco e braço!)
    box3(p.x - w * 0.70, p.y - h * 0.75 - walkSwing * 0.35, w * 0.22, h * 0.30, bodyCol);
    box3(p.x + w * 0.48, p.y - h * 0.75 + walkSwing * 0.35, w * 0.22, h * 0.30, bodyCol);
    box3(p.x - w * 0.68, p.y - h * 0.45 - walkSwing * 0.35, w * 0.18, h * 0.08, skinCol, false);
    box3(p.x + w * 0.50, p.y - h * 0.45 + walkSwing * 0.35, w * 0.18, h * 0.08, skinCol, false);

    // 6. Arma 3D na mão direita + Bandeira/Estandarte acima de soldados (igual vídeo 00:28!)
    if (!isChild && (e.role === 'soldado' || e.realm >= 2)) {
      const wepCol = eraIdx >= 8 ? '#22d3ee' : (eraIdx >= 5 ? '#475569' : '#e2e8f0');
      ctx.fillStyle = '#78350f';
      ctx.fillRect(p.x + w * 0.56, p.y - h * 0.46, Math.max(2, w * 0.09), h * 0.16);
      ctx.fillStyle = wepCol;
      ctx.fillRect(p.x + w * 0.56, p.y - h * 0.96, Math.max(2.2, w * 0.10), h * 0.52);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(p.x + w * 0.44, p.y - h * 0.47, w * 0.32, Math.max(2, h * 0.035));
      if (e.role === 'soldado' && (e.id % 3 === 0) && nation) {
        // Estandarte de regimento flutuando acima do guarda!
        const fx = p.x - w * 0.58, fy = p.y - h * 1.48;
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(fx, fy, Math.max(1.5, w * 0.06), h * 1.02);
        ctx.fillStyle = nation.color; ctx.fillRect(fx + 2, fy, w * 0.65, h * 0.22);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(fx + 2, fy + h * 0.09, w * 0.65, h * 0.05);
      }
    }

    // 7. Pescoço + Cabeça 3D com volume, rosto limpo e chapéu/elmo/coroa/espécie!
    ctx.fillStyle = skinCol;
    ctx.fillRect(p.x - w * 0.12, p.y - h * 0.80, w * 0.24, h * 0.06);
    box3(p.x - w * 0.27, p.y - h * 1.04, w * 0.54, h * 0.25, skinCol);

    // Espécie & Capacete / Chapéu / Coroa
    if (e.speciesId === 'dwarf') {
      box3(p.x - w * 0.26, p.y - h * 0.86, w * 0.52, h * 0.14, '#92400e', false);
    } else if (e.speciesId === 'demon') {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(p.x - w * 0.32, p.y - h * 1.18, w * 0.12, h * 0.16);
      ctx.fillRect(p.x + w * 0.20, p.y - h * 1.18, w * 0.12, h * 0.16);
    } else if (e.speciesId === 'angel') {
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 1.14, w * 0.32, h * 0.04, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (e.speciesId === 'kitsune' || e.speciesId === 'lupino' || e.speciesId === 'felideo') {
      ctx.fillStyle = e.speciesId === 'kitsune' ? '#fb923c' : skinCol;
      ctx.fillRect(p.x - w * 0.28, p.y - h * 1.16, w * 0.16, h * 0.13);
      ctx.fillRect(p.x + w * 0.12, p.y - h * 1.16, w * 0.16, h * 0.13);
    }

    if (e.isRuler) {
      box3(p.x - w * 0.30, p.y - h * 1.15, w * 0.60, h * 0.11, '#facc15', false);
    } else if (e.role === 'soldado' && !isChild) {
      // Capacete militar com aba estilo Earth Simulator (vídeo 00:28!)
      box3(p.x - w * 0.31, p.y - h * 1.11, w * 0.62, h * 0.09, eraIdx >= 2 ? '#64748b' : '#78350f', false);
      ctx.fillStyle = '#334155';
      ctx.fillRect(p.x - w * 0.34, p.y - h * 1.03, w * 0.68, h * 0.03);
    } else {
      ctx.fillStyle = e.speciesId === 'elf' ? '#fde047' : '#334155';
      ctx.fillRect(p.x - w * 0.29, p.y - h * 1.09, w * 0.58, h * 0.07);
    }

    // Rosto expressivo em 3D
    if (h > 18) {
      if (e.speciesId === 'automaton') {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(p.x - w * 0.20, p.y - h * 0.94, w * 0.40, Math.max(2, h * 0.055));
      } else {
        ctx.fillStyle = e.speciesId === 'vampire' ? '#ef4444' : '#0f172a';
        ctx.fillRect(p.x - w * 0.16, p.y - h * 0.94, Math.max(2, w * 0.10), Math.max(2, h * 0.05));
        ctx.fillRect(p.x + w * 0.06, p.y - h * 0.94, Math.max(2, w * 0.10), Math.max(2, h * 0.05));
        ctx.fillStyle = 'rgba(110,45,35,0.5)';
        ctx.fillRect(p.x - w * 0.07, p.y - h * 0.84, w * 0.14, Math.max(1.2, h * 0.02));
      }
    }

    if (d.depth < 12) {
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const lbl = `${e.favorite ? '⭐ ' : ''}${e.icon} ${e.name}${e.realm > 0 ? ' · ' + realmObj.icon + realmObj.name : ''}`;
      const lw = ctx.measureText(lbl).width + 12;
      ctx.fillStyle = 'rgba(10,15,28,0.84)';
      ctx.fillRect(p.x - lw / 2, p.y - h * 1.24 - 16, lw, 16);
      ctx.fillStyle = realmObj.aura || '#f8fafc';
      ctx.fillText(lbl, p.x, p.y - h * 1.24 - 5);
    }
  }

  drawFirstPersonViewmodel(ctx, W, H) {
    const era = GM.ERAS[this.getLocalEra()];
    const bobX = Math.sin(this.bobPhase) * 8;
    const bobY = Math.abs(Math.cos(this.bobPhase)) * 8;
    const swing = this.attackSwing > 0 ? Math.sin((this.attackSwing / 14) * Math.PI) * 45 : 0;

    ctx.save();
    if (this.inVehicle) {
      // Painel / Volante / Cockpit do veículo da Era!
      ctx.fillStyle = era.id >= 6 ? 'rgba(15,23,42,0.92)' : 'rgba(55,40,30,0.9)';
      ctx.strokeStyle = era.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.22, H);
      ctx.lineTo(W * 0.30, H - 88 + bobY * 0.4);
      ctx.lineTo(W * 0.70, H - 88 + bobY * 0.4);
      ctx.lineTo(W * 0.78, H);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = era.color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`⚡ ${era.vehicle.toUpperCase()} • ${Math.round(era.vehSpd * 35)} KM/H`, W * 0.5, H - 56 + bobY * 0.4);
    } else {
      // Arma em primeira pessoa no canto inferior direito!
      const bx = W - 150 + bobX - swing;
      const by = H - 90 + bobY - swing * 0.6;
      ctx.translate(bx, by);
      ctx.rotate(-0.32 - swing * 0.01);
      ctx.fillStyle = era.id >= 6 ? '#0f172a' : '#78350f';
      ctx.fillRect(0, 0, 22, 120);
      ctx.fillStyle = era.color;
      ctx.fillRect(-4, -36, 30, 44);
      if (era.id >= 6) {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(5, -30, 12, 30);
      }
    }
    ctx.restore();
  }

  drawCrosshairAndRadar(ctx, W, H) {
    const ti = this.world.idx(Math.max(0, Math.min(this.world.w - 1, Math.floor(this.x))), Math.max(0, Math.min(this.world.h - 1, Math.floor(this.y))));
    const localTemp = this.world.temp[ti];
    const localMoist = this.world.moisture[ti];
    const age = this.world.getAge();
    const isSnowing = localTemp < 1 || age.id === 'ice';
    const isRaining = !isSnowing && (localMoist > 0.72 || age.id === 'ash');

    // Chuva ou Neve 3D caindo na tela (igual à cena Tribal com tempestade do vídeo!)
    if (isRaining || isSnowing) {
      ctx.save();
      ctx.strokeStyle = isSnowing ? 'rgba(241,245,249,0.75)' : 'rgba(186,230,253,0.45)';
      ctx.lineWidth = isSnowing ? 2.5 : 1.2;
      for (const r of this.rainLines) {
        r.y = (r.y + (isSnowing ? 0.008 : 0.032)) % 1;
        r.x = (r.x + (isSnowing ? 0.002 : -0.004) + 1) % 1;
        const rx = r.x * W, ry = r.y * H;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - (isSnowing ? 1 : 3), ry + (isSnowing ? 3 : r.l));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Altura dinâmica da barra superior para nunca sobrepor em telas estreitas!
    const topEl = document.getElementById('topBar');
    const topSafeY = topEl ? (topEl.getBoundingClientRect().bottom + 10) : 66;
    const hudEl = document.getElementById('avatarHud');
    const botSafeY = (hudEl && !hudEl.classList.contains('hidden')) ? (hudEl.getBoundingClientRect().top - 10) : (H - 96);

    // 1. BÚSSOLA HORIZONTAL NO TOPO-CENTRO (NW · N · NE · E · SE · S · SW · W)
    const compW = Math.min(280, W * 0.44), compX = W * 0.5 - compW * 0.5, compY = topSafeY;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 16, 29, 0.78)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(compX, compY, compW, 24, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(compX + 6, compY, compW - 12, 24); ctx.clip();
    const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      let diff = ((ang - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(diff) < 1.35) {
        const px = W * 0.5 + (diff / 1.35) * (compW * 0.5);
        ctx.fillStyle = dirs[i] === 'N' ? '#f87171' : '#e2e8f0';
        ctx.fillText(dirs[i], px, compY + 16);
      }
    }
    ctx.restore();
    // Marcador central da bússola
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(W * 0.5 - 1, compY + 22, 2, 5);

    // 2. MIRA CENTRAL + AVISO [E] FALAR COM CIDADÃO
    const hasTarget = !!this.focusedNpc;
    ctx.strokeStyle = hasTarget ? '#facc15' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = hasTarget ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 8, H / 2); ctx.lineTo(W / 2 + 8, H / 2);
    ctx.moveTo(W / 2, H / 2 - 8); ctx.lineTo(W / 2, H / 2 + 8);
    ctx.stroke();

    if (hasTarget && !this.talkingTo) {
      const npc = this.focusedNpc;
      const prompt = `[E] Falar com ${npc.icon} ${npc.name}`;
      ctx.save();
      ctx.font = '700 12px system-ui, sans-serif';
      const pw = ctx.measureText(prompt).width + 20;
      ctx.fillStyle = 'rgba(10, 15, 28, 0.88)'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(W / 2 - pw / 2, H / 2 + 16, pw, 26, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center';
      ctx.fillText(prompt, W / 2, H / 2 + 33);
      ctx.restore();
    }

    // 3. MINIMAPA QUADRADO + HORA / ESTAÇÃO / CLIMA (Canto superior direito, igual ao vídeo!)
    const ms = 112, mx = W - ms - 14, my = topSafeY;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 19, 31, 0.9)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(mx, my, ms, ms, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(mx + 2, my + 2, ms - 4, ms - 4, 6); ctx.clip();

    const radTiles = 20;
    for (let dy = -radTiles; dy <= radTiles; dy += 2) {
      for (let dx = -radTiles; dx <= radTiles; dx += 2) {
        const tx = Math.floor(this.x + dx), ty = Math.floor(this.y + dy);
        if (!this.world.inBounds(tx, ty)) continue;
        const i = this.world.idx(tx, ty);
        const b = GM.BIOME_BY_ID[this.world.biome[i]];
        ctx.fillStyle = this.world.roads[i] > 0 ? '#94a3b8' : b.color;
        ctx.fillRect(mx + ms / 2 + (dx / radTiles) * (ms / 2), my + ms / 2 + (dy / radTiles) * (ms / 2), 6, 6);
      }
    }
    for (const c of this.sim.cities) {
      const dx = (c.x - this.x) / radTiles * (ms / 2), dy = (c.y - this.y) / radTiles * (ms / 2);
      if (Math.abs(dx) < ms / 2 && Math.abs(dy) < ms / 2) { ctx.fillStyle = '#facc15'; ctx.fillRect(mx + ms / 2 + dx - 3, my + ms / 2 + dy - 3, 6, 6); }
    }
    for (const m of this.world.monoliths) {
      const dx = (m.x - this.x) / radTiles * (ms / 2), dy = (m.y - this.y) / radTiles * (ms / 2);
      if (Math.abs(dx) < ms / 2 && Math.abs(dy) < ms / 2) { ctx.fillStyle = '#e879f9'; ctx.fillRect(mx + ms / 2 + dx - 3, my + ms / 2 + dy - 3, 6, 6); }
    }
    ctx.fillStyle = 'rgba(56,189,248,0.38)';
    ctx.beginPath(); ctx.moveTo(mx + ms / 2, my + ms / 2);
    ctx.arc(mx + ms / 2, my + ms / 2, 28, this.yaw - 0.55, this.yaw + 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + ms / 2, my + ms / 2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Etiqueta de Hora, Estação, Clima e Temperatura abaixo do minimapa!
    const hh = String(Math.floor(this.dayClock)).padStart(2, '0');
    const mm = String(Math.floor((this.dayClock % 1) * 60)).padStart(2, '0');
    const seasons = ['Verão', 'Verão', 'Outono', 'Outono', 'Outono', 'Inverno', 'Inverno', 'Inverno', 'Primavera', 'Primavera', 'Primavera', 'Verão'];
    const weatherLbl = isSnowing ? 'Neve' : (isRaining ? 'Chuva' : 'Limpo');
    const wInfo = `${hh}:${mm} · ${seasons[this.world.month || 0]} · ${weatherLbl} · ${localTemp >= 0 ? '+' : ''}${Math.round(localTemp)}°C`;
    ctx.save();
    ctx.font = '600 10.5px system-ui, sans-serif';
    const wiw = Math.max(ms, ctx.measureText(wInfo).width + 14);
    ctx.fillStyle = 'rgba(10, 16, 29, 0.84)';
    ctx.beginPath(); ctx.roundRect(W - wiw - 14, my + ms + 5, wiw, 20, 6); ctx.fill();
    ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'right';
    ctx.fillText(wInfo, W - 20, my + ms + 18);
    ctx.restore();

    // 4. ALERTA VERMELHO DE GUARDAS (canto inferior esquerdo, acima da HUD!)
    if (this.wantedTimer > 0) {
      const warn = `🚨 Os guardas de ${this.wantedCity} estão atrás de você! (${Math.ceil(this.wantedTimer)}s)`;
      ctx.save();
      ctx.font = '700 12px system-ui, sans-serif';
      const ww = ctx.measureText(warn).width + 20;
      ctx.fillStyle = 'rgba(153, 27, 27, 0.92)';
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(14, botSafeY - 30, ww, 28, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef2f2'; ctx.textAlign = 'left';
      ctx.fillText(warn, 24, botSafeY - 12);
      ctx.restore();
    }

    // 5. HOTBAR [1][2][3] OU VELOCÍMETRO KM/H (canto inferior direito, sempre acima da HUD!)
    const era = GM.ERAS[this.getLocalEra()];
    ctx.save();
    if (this.inVehicle) {
      const spTxt = `🚗 ${era.vehicle} · ${Math.round(this.currentKmh)} km/h`;
      ctx.font = '800 13px monospace';
      const sw = ctx.measureText(spTxt).width + 22;
      ctx.fillStyle = 'rgba(10, 16, 29, 0.88)'; ctx.strokeStyle = era.color; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(W - sw - 14, botSafeY - 32, sw, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0f2fe'; ctx.textAlign = 'right';
      ctx.fillText(spTxt, W - 24, botSafeY - 12);
    } else {
      const weps = this.getEraWeapons(era.id);
      let bx = W - 14;
      ctx.font = '700 11px system-ui, sans-serif';
      for (let i = 2; i >= 0; i--) {
        const lbl = `[${i + 1}] ${weps[i]}`;
        const bw = ctx.measureText(lbl).width + 14;
        bx -= bw;
        const active = this.weaponSlot === i;
        ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.28)' : 'rgba(10, 16, 29, 0.82)';
        ctx.strokeStyle = active ? '#38bdf8' : 'rgba(148,163,184,0.35)';
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.beginPath(); ctx.roundRect(bx, botSafeY - 28, bw, 26, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = active ? '#fff' : '#cbd5e1'; ctx.textAlign = 'center';
        ctx.fillText(lbl, bx + bw / 2, botSafeY - 11);
        bx -= 6;
      }
    }
    ctx.restore();

    // 6. TOAST DE FEEDBACK 3D (sempre abaixo da bússola!)
    if (this.statusTimer > 0 && this.statusToast) {
      ctx.save();
      ctx.font = '600 13px system-ui, sans-serif';
      const tw = Math.min(W - 40, ctx.measureText(this.statusToast).width + 26);
      ctx.fillStyle = 'rgba(10, 15, 28, 0.92)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, topSafeY + 34, tw, 32, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
      ctx.fillText(this.statusToast, W / 2, topSafeY + 54);
      ctx.restore();
    }
  }
};
