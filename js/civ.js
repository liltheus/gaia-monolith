// ============================================================================
// GAIA MONOLITH v4.0 — Simulador de Civilizações, Spatial Hash O(N),
// Árvore Genealógica, Cultivo & Tribulação, Viagem Temporal & Regressão!
// ============================================================================

window.GM = window.GM || {};

GM.Simulation = class Simulation {
  constructor(world) {
    this.world = world;
    this.entities = [];
    this.nations = [];
    this.cities = [];
    this.villages = [];
    this.ships = [];
    this.vehicles = [];
    this.tradeCaravans = [];
    this.aircraft = [];
    this.missiles = [];
    this.projectiles = [];
    this.particles = [];
    this.shockwaves = [];
    this.battleEffects = [];
    this.starships = [];       // Foguetes / Arcas Estelares saindo do planeta!
    this.departedNations = []; // Hall de Civilizações Ascendidas ou que Saíram do Planeta!
    this.chronicle = [];
    this.chronicleSeq = 1;
    this.firstRealmUnlocked = new Set();

    // Spatial Hash Grid (cell=12) para manter 3.200 criaturas a 60-144 FPS!
    this.cellSize = 12;
    this.spatialGrid = new Map();

    // Registro permanente da Árvore Genealógica (vivos + ancestrais falecidos!)
    this.genealogy = new Map(); // id -> { id, name, icon, parentId, parentName, childrenIds[], clanName, nationId, nationName, generation, birthYear, deathYear, alive, realm, isRuler, kills }

    // Motor de Viagem Temporal (Âncoras Temporais em RAM ultrarrápidas!)
    this.timelineAnchors = []; // [{ id, yearLabel, year, pop, nationsCount, snapshot }]
    this.nextAnchorId = 1;

    this.corporations = [];
    this.activeResolutions = new Set();
    this.councilLog = [];

    this.nextNationId = 1;
    this.nextCityId = 1;
    this.nextVillageId = 1;
    this.nextCorpId = 1;
    this.colorCursor = 0;

    this.avatar = { active: false, entity: null, x: 310, y: 186, money: 150, inVehicle: false, flying: false, attackAnim: 0, keys: {} };
  }

  reset() {
    this.entities = []; this.nations = []; this.cities = []; this.villages = [];
    this.ships = []; this.vehicles = []; this.tradeCaravans = []; this.aircraft = [];
    this.missiles = []; this.projectiles = []; this.particles = [];
    this.shockwaves = []; this.battleEffects = []; this.starships = []; this.departedNations = [];
    this.chronicle = []; this.corporations = [];
    this.chronicleSeq = 1;
    this.firstRealmUnlocked = new Set();
    this.activeResolutions = new Set(); this.councilLog = [];
    this.spatialGrid.clear();
    this.genealogy.clear();
    this.timelineAnchors = [];
    this.nextAnchorId = 1;
    this.nextNationId = 1; this.nextCityId = 1; this.nextVillageId = 1; this.nextCorpId = 1; this.colorCursor = 0;
    this.avatar.active = false; this.avatar.entity = null; this.avatar.inVehicle = false;
    GM.Genetics.reset();
  }

  // ==================== SPATIAL HASH O(N) ====================
  rebuildSpatialGrid() {
    this.spatialGrid.clear();
    const cs = this.cellSize;
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      const key = ((e.x / cs) | 0) + ',' + ((e.y / cs) | 0);
      let bucket = this.spatialGrid.get(key);
      if (!bucket) { bucket = []; this.spatialGrid.set(key, bucket); }
      bucket.push(e);
    }
  }

  getEntitiesInRadius(x, y, rad) {
    const cs = this.cellSize;
    const minX = ((x - rad) / cs) | 0, maxX = ((x + rad) / cs) | 0;
    const minY = ((y - rad) / cs) | 0, maxY = ((y + rad) / cs) | 0;
    const r2 = rad * rad;
    const out = [];
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const bucket = this.spatialGrid.get(cx + ',' + cy);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const e = bucket[i];
          const dx = e.x - x, dy = e.y - y;
          if (dx * dx + dy * dy <= r2) out.push(e);
        }
      }
    }
    return out;
  }

  findNearestEntity(x, y, maxDist, filterFn = null) {
    const list = this.getEntitiesInRadius(x, y, maxDist);
    let best = null, bestD2 = maxDist * maxDist;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (filterFn && !filterFn(e)) continue;
      const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = e; }
    }
    return best;
  }

  countEntitiesNear(x, y, rad, filterFn = null) {
    const list = this.getEntitiesInRadius(x, y, rad);
    if (!filterFn) return list.length;
    let c = 0;
    for (let i = 0; i < list.length; i++) if (filterFn(list[i])) c++;
    return c;
  }

  // ==================== GENEALOGIA ====================
  syncGenealogyNode(e) {
    if (!e.sapient) return;
    const n = e.nationId >= 0 ? this.getNation(e.nationId) : null;
    const existing = this.genealogy.get(e.id);
    if (existing) {
      existing.nationId = e.nationId;
      existing.nationName = n ? n.name : existing.nationName;
      existing.clanName = e.clanName || existing.clanName;
      existing.realm = e.realm;
      existing.isRuler = e.isRuler;
      existing.kills = e.kills;
      existing.isHybrid = !!e.isHybrid;
      existing.hybridLabel = e.hybridLabel || existing.hybridLabel;
      existing.isProdigy = !!e.isProdigy;
      existing.prodigyTitle = e.prodigyTitle || existing.prodigyTitle;
      existing.isTransmigrator = !!e.isTransmigrator;
      existing.transWorld = e.transOrigin ? e.transOrigin.world : (existing.transWorld || '');
      existing.iq = e.iq || existing.iq;
      existing.parent2Id = e.parent2Id || existing.parent2Id;
      existing.parent2Name = e.parent2Name || existing.parent2Name;
      existing.childrenIds = [...e.childrenIds];
      return;
    }
    this.genealogy.set(e.id, {
      id: e.id, name: e.name, icon: e.icon,
      parentId: e.parentId, parentName: e.parentName,
      parent2Id: e.parent2Id || null, parent2Name: e.parent2Name || null,
      childrenIds: [...e.childrenIds],
      clanName: e.clanName,
      nationId: e.nationId, nationName: n ? n.name : 'Livre',
      generation: e.generation,
      birthYear: e.birthYear || this.world.year,
      deathYear: null, alive: true,
      realm: e.realm, isRuler: e.isRuler, kills: e.kills,
      isHybrid: !!e.isHybrid, hybridLabel: e.hybridLabel || null,
      isProdigy: !!e.isProdigy, prodigyTitle: e.prodigyTitle || '',
      isTransmigrator: !!e.isTransmigrator, transWorld: e.transOrigin ? e.transOrigin.world : '',
      iq: e.iq || 100
    });
    // Mantém memória enxuta (máx 450 nós mais importantes/recentes)
    if (this.genealogy.size > 450) {
      for (const [k, v] of this.genealogy) {
        if (!v.alive && !v.isRuler && v.childrenIds.length === 0) { this.genealogy.delete(k); break; }
      }
    }
  }

  markGenealogyDead(e) {
    const node = this.genealogy.get(e.id);
    if (node) { node.alive = false; node.deathYear = this.world.year; node.kills = e.kills; node.realm = e.realm; }
  }

  // ==================== SEMEAR PLANETA (Mais Reinos por padrão: 10!) ====================
  seedLivingWorld(civCount = 10, monolithCount = 1) {
    const w = this.world;
    const findLand = (minX, maxX, minY, maxY) => {
      for (let tries = 0; tries < 360; tries++) {
        const x = Math.floor(minX + Math.random() * (maxX - minX));
        const y = Math.floor(minY + Math.random() * (maxY - minY));
        if (!w.inBounds(x, y)) continue;
        const b = GM.BIOME_BY_ID[w.biome[w.idx(x, y)]];
        if (b && b.walkable && b.fertility >= 0.18 && !this.cities.some(c => Math.hypot(c.x - x, c.y - y) < 23)) {
          return { x, y };
        }
      }
      return null;
    };

    const speciesCycle = ['human', 'elf', 'orc', 'dwarf', 'kitsune', 'angel', 'demon', 'vampire', 'dragonkin', 'automaton', 'lupino', 'avian'];
    for (let idx = 0; idx < civCount; idx++) {
      const sp = speciesCycle[idx % speciesCycle.length];
      const p = findLand(14, w.w - 14, 16, w.h - 18);
      if (!p) continue;
      const sub = GM.Genetics.getOrCreateBase(sp, w.biome[w.idx(p.x, p.y)]);
      let founder = null;
      for (let k = 0; k < 9; k++) {
        const e = this.spawnEntity(sp, p.x + (Math.random() - 0.5) * 4, p.y + (Math.random() - 0.5) * 4, sub);
        if (k === 0) founder = e;
      }
      if (founder) {
        const nation = this.foundNationAndCity(founder, p.x, p.y);
        for (const e of this.entities) {
          if (e.speciesId === sp && e.nationId < 0 && Math.hypot(e.x - p.x, e.y - p.y) < 12) {
            e.nationId = nation.id; e.cityId = nation.capitalId; e.clanName = nation.clanName;
            this.syncGenealogyNode(e);
          }
        }
        // Intercâmbio cosmopolita inicial (favorece Raças Mistas!)
        if (idx % 2 === 0 && this.world.laws.hybrids !== false) {
          const guestSp = speciesCycle[(idx + 1) % speciesCycle.length];
          const guestSub = GM.Genetics.getOrCreateBase(guestSp, w.biome[w.idx(p.x, p.y)]);
          const guest = this.spawnEntity(guestSp, p.x + (Math.random() - 0.5) * 3, p.y + (Math.random() - 0.5) * 3, guestSub, nation.id);
          if (guest) {
            guest.cityId = nation.capitalId;
            guest.clanName = nation.clanName;
            guest.addMemory(`Viajante de outra espécie acolhido em ${nation.name}`);
            this.syncGenealogyNode(guest);
          }
        }
        // Desperta 1 Prodígio/Gênio inicial em até 2 civilizações e 1 Transmigrado inicial no 1º Reino!
        if (idx === 0 && this.world.laws.transmigrators !== false) {
          const candT = this.entities.find(e => e.nationId === nation.id && !e.isRuler);
          if (candT) candT.makeTransmigrator(this, nation, false);
        } else if (idx <= 2 && this.world.laws.prodigies !== false) {
          const cand = this.entities.find(e => e.nationId === nation.id && !e.isRuler && !e.isTransmigrator);
          if (cand) cand.makeProdigy(this, nation, true);
        }
      }
    }

    const fauna = ['wolf', 'frog', 'crab', 'bear', 'eagle', 'rat', 'cat', 'croc'];
    for (const f of fauna) {
      const p = findLand(14, w.w - 14, 16, w.h - 18);
      if (!p) continue;
      const sub = GM.Genetics.getOrCreateBase(f, w.biome[w.idx(p.x, p.y)]);
      for (let k = 0; k < 5; k++) {
        this.spawnEntity(f, p.x + (Math.random() - 0.5) * 5, p.y + (Math.random() - 0.5) * 5, sub);
      }
    }

    // Apenas 1 Monólito inicial (ou qtd escolhida no Gerador!)
    const wilds = this.entities.filter(e => !e.sapient && !e.hostile);
    for (let m = 0; m < monolithCount; m++) {
      const anchor = wilds[m * 10] || { x: Math.floor(w.w * 0.5), y: Math.floor(w.h * 0.5) };
      this.placeMonolith(Math.floor(anchor.x + 2), Math.floor(anchor.y + 1));
    }

    this.rebuildSpatialGrid();
    // Cria 1 pequeno vilarejo satélite para cada reino inicial!
    for (const c of this.cities) {
      const nat = this.getNation(c.nationId);
      if (nat) this.spawnVillageNear(c, nat, true);
    }
    this.captureTimelineAnchor(true); // Âncora Inicial (Origem do Tempo!)
    const styleNote = w.randomSubStyle ? ` [Estilo Aleatório: ${w.randomSubStyle}]` : '';
    this.addChronicle(`🌍 Super-planeta 620×372 criado!${styleNote} ${this.nations.length} civilizações, ${this.villages.length} vilarejos, 80 DNAs, Clima Dinâmico e ${monolithCount} Monólito(s).`, '#38bdf8');
  }

  addChronicle(text, color = '#e2e8f0', loc = null, entityId = null) {
    const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const m = months[this.world.month || 0];
    const yr = this.world.year < 0 ? `${m} ${Math.abs(this.world.year)} a.C.` : `${m} ${this.world.year} d.C.`;
    const yearGroup = this.world.year < 0 ? `${Math.abs(this.world.year)} a.C.` : `${this.world.year} d.C.`;
    const entId = entityId != null ? entityId : (loc && loc.entityId != null ? loc.entityId : null);

    // Classificação orgânica por categoria
    let cat = 'era';
    if (/GUERRA|conquistou|Paz|ICBM|REBELIÃO|Escudo Orbital/i.test(text)) cat = 'war';
    else if (/CULTIVO|1º DO PLANETA|TRIBULAÇÃO|VIAGEM TEMPORAL|SALTO TEMPORAL|FENDA TEMPORAL|TRANSMIGRADO/i.test(text)) cat = 'cultivation';
    else if (/MONÓLITO|Monólito|subespécie|Mutação|RAÇA MISTA/i.test(text)) cat = 'monolith';
    else if (/obliterada|submersa|Massa Cinzenta|Vulcão|Erupção|Tornado|Terremoto|Incêndio|Tempestade Elétrica|Dragão|Zumbi|Praga|Buraco Negro|Tsunami|Meteoro/i.test(text)) cat = 'disaster';

    // Define se é um Marco Maior (destaque visual + elegível para banner) ou Nota Menor (compacta e agrupável)
    const isMajor = /GUERRA!|REBELIÃO!|COLAPSO!|ASCENSÃO!|ÊXODO ESTELAR!|DESPERTAR DO MONÓLITO|RAÇA MISTA!|TRANSMIGRADO!|ALERTA ICBM|alcançou a Era|1º DO PLANETA|Imortal Ascenso|VIAGEM TEMPORAL|FENDA TEMPORAL|Dragão|obliterada|Buraco Negro|Tsunami|Terremoto|Erupção|Tornado|Meteoro|Super-planeta|APROVOU/i.test(text);
    const tier = isMajor ? 'major' : 'minor';

    // Chave de agrupamento para evitar enxurrada de eventos repetitivos no mesmo período
    let groupKey = null;
    if (/descobriu/i.test(text)) groupKey = 'tech';
    else if (/fundou a colônia/i.test(text)) groupKey = 'colony';
    else if (/herdou o trono/i.test(text)) groupKey = 'heir';
    else if (/IPO na Bolsa/i.test(text)) groupKey = 'ipo';
    else if (/sucumbiu à Tribulação/i.test(text)) groupKey = 'trib_fail';
    else if (/Paz assinada/i.test(text)) groupKey = 'peace';
    else if (/GÊNIO!/i.test(text)) groupKey = 'genius_born';
    else if (/EUREKA!/i.test(text)) groupKey = 'eureka';
    else if (/TALENTO!/i.test(text)) groupKey = 'talent_wake';
    else if (/CULTIVO!/i.test(text) && !/1º DO PLANETA/i.test(text)) groupKey = 'cult_break';

    if (groupKey) {
      // Procura nos últimos 6 itens um evento da mesma natureza no mesmo período (diferença <= 3 anos)
      const recentIdx = this.chronicle.findIndex((c, idx) => idx < 6 && c.groupKey === groupKey && Math.abs((c.yearNum || 0) - this.world.year) <= 3);
      if (recentIdx >= 0) {
        const existing = this.chronicle[recentIdx];
        existing.count = (existing.count || 1) + 1;
        existing.year = yr;
        existing.yearGroup = yearGroup;
        existing.yearNum = this.world.year;
        existing.text = text; // mostra o mais recente + contador ×N
        existing.id = this.chronicleSeq++;
        if (loc) { existing.x = loc.x; existing.y = loc.y; }
        if (entId != null) existing.entityId = entId;
        // Sobe suavemente para o topo da linha do tempo
        if (recentIdx > 0) {
          this.chronicle.splice(recentIdx, 1);
          this.chronicle.unshift(existing);
        }
        return;
      }
    }

    const entry = {
      id: this.chronicleSeq++,
      year: yr,
      month: m,
      yearGroup,
      yearNum: this.world.year,
      text,
      color,
      cat,
      tier,
      groupKey,
      count: 1,
      x: loc ? loc.x : null,
      y: loc ? loc.y : null,
      entityId: entId
    };
    this.chronicle.unshift(entry);
    if (this.chronicle.length > 140) this.chronicle.pop();

    // Só envia para o banner flutuante no topo se for um evento realmente ÉPICO (evita poluição visual!)
    if (window.game && window.game.ui && isMajor && /GUERRA!|REBELIÃO!|DESPERTAR DO MONÓLITO|ALERTA ICBM|1º DO PLANETA|Imortal Ascenso|VIAGEM TEMPORAL|FENDA TEMPORAL|Dragão|Buraco Negro|Tsunami/i.test(text)) {
      window.game.ui.pushEventToast(entry);
    }
  }

  getNation(id) { return this.nations.find(n => n.id === id) || null; }
  getCity(id)   { return this.cities.find(c => c.id === id) || null; }

  spawnEntity(speciesId, x, y, subspecies = null, nationId = -1, parent = null, parent2 = null) {
    if (this.entities.length >= GM.CONFIG.MAX_ENTITIES) return null;
    let cx = Math.max(1, Math.min(this.world.w - 2, x));
    let cy = Math.max(1, Math.min(this.world.h - 2, y));
    const sp = GM.SPECIES[speciesId];
    const isAquaticOrAir = sp.boss || sp.defaultTraits.includes('winged') || sp.defaultTraits.includes('amphibious');
    let biomeId = this.world.biome[this.world.idx(Math.floor(cx), Math.floor(cy))];

    if (!isAquaticOrAir && GM.BIOME_BY_ID[biomeId].water) {
      let foundLand = false;
      for (let r = 1; r <= 6 && !foundLand; r++) {
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const lx = Math.floor(cx + Math.cos(ang) * r), ly = Math.floor(cy + Math.sin(ang) * r);
          if (this.world.inBounds(lx, ly) && GM.BIOME_BY_ID[this.world.biome[this.world.idx(lx, ly)]].walkable) {
            cx = lx + 0.5; cy = ly + 0.5; biomeId = this.world.biome[this.world.idx(lx, ly)];
            foundLand = true; break;
          }
        }
      }
      if (!foundLand) return null;
    }

    const sub = subspecies || GM.Genetics.getOrCreateBase(speciesId, biomeId);
    const nation = nationId >= 0 ? this.getNation(nationId) : null;
    const e = new GM.Entity(speciesId, cx, cy, sub, nationId, nation ? nation.lang : null);
    e.birthYear = this.world.year;
    if (parent) {
      // Bebê nascido no jogo começa com 0 anos (só pode ter filhos aos 18+!)
      e.age = 0;
      e.parentId = parent.id;
      e.parentName = parent.name;
      e.generation = parent.generation + 1;
      parent.childrenIds.push(e.id);
      this.syncGenealogyNode(parent);
    } else {
      // Fundadores ou criaturas invocadas já começam jovens adultos!
      e.age = e.sapient ? (19 + Math.random() * 14) : (4 + Math.random() * 5);
    }
    if (parent2 && parent2.id !== parent?.id) {
      e.parent2Id = parent2.id;
      e.parent2Name = parent2.name;
      e.generation = Math.max(e.generation, (parent2.generation || 1) + 1);
      parent2.childrenIds.push(e.id);
      this.syncGenealogyNode(parent2);
    }
    this.entities.push(e);
    if (e.sapient) this.syncGenealogyNode(e);
    return e;
  }

  placeMonolith(x, y) {
    if (!this.world.inBounds(x, y)) return null;
    const i = this.world.idx(x, y);
    if (this.world.elevation[i] < this.world.seaLevel) {
      this.world.elevation[i] = this.world.seaLevel + 0.08;
      this.world.biome[i] = GM.BIOMES.CRYSTAL.id; this.world.biomeLock[i] = 1;
      this.world.markDirtyRect(x - 1, y - 1, x + 1, y + 1);
    }
    const m = { id: this.world.nextMonolithId++, x, y, pulseTimer: 40, uplifts: 0, mutations: 0 };
    this.world.monoliths.push(m);
    GM.Audio.playMonolithPulse();
    this.shockwaves.push({ x: x + 0.5, y: y + 0.5, r: 0.4, maxR: 15, color: '#a855f7', alpha: 0.95 });
    this.addChronicle(`🗿 Monólito #${m.id} despertou em (${x}, ${y})!`, '#c084fc', { x, y });
    return m;
  }

  // Onda do Monólito calibrada (mais calma e equilibrada!)
  triggerMonolithWave(m) {
    this.shockwaves.push({ x: m.x + 0.5, y: m.y + 0.5, r: 0.5, maxR: 18, color: '#c084fc', alpha: 0.88 });
    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2;
      this.spawnParticle(m.x + 0.5, m.y + 0.5, '#e879f9', Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, 22, 2.2);
    }

    const nearby = this.getEntitiesInRadius(m.x, m.y, 18);
    let uplifted = false;
    for (const e of nearby) {
      const sp = GM.SPECIES[e.speciesId];
      if (!uplifted && !e.sapient && !e.hostile && sp.upliftTo && Math.random() < 0.28) {
        const targetSp = GM.SPECIES[sp.upliftTo];
        const biomeId = this.world.biome[this.world.idx(Math.floor(e.x), Math.floor(e.y))];
        const sub = GM.Genetics.getOrCreateBase(targetSp.id, biomeId, [...targetSp.defaultTraits, 'telepath']);
        e.speciesId = targetSp.id; e.sapient = true; e.subspeciesId = sub.id; e.subspeciesName = sub.name;
        e.traits = [...sub.traits]; e.color = sub.color; e.skinColor = targetSp.color; e.icon = targetSp.icon;
        e.role = e.pickRole(); e.recalcStats(0); e.hp = e.maxHp; e.say('✨ Eu... PENSO!', 60);
        m.uplifts++; uplifted = true;

        const tribe = nearby.filter(o => o.id !== e.id && o.speciesId === sp.id);
        let nation = null;
        if (!this.cities.some(c => Math.hypot(c.x - e.x, c.y - e.y) < 16)) {
          nation = this.foundNationAndCity(e, Math.floor(e.x), Math.floor(e.y), GM.RELIGIONS[0]);
        }
        for (const o of tribe.slice(0, 4)) {
          o.speciesId = targetSp.id; o.sapient = true; o.subspeciesId = sub.id; o.subspeciesName = sub.name;
          o.traits = [...sub.traits]; o.color = sub.color; o.skinColor = targetSp.color; o.icon = targetSp.icon;
          o.role = o.pickRole();
          if (nation) { o.nationId = nation.id; o.cityId = nation.capitalId; o.clanName = nation.clanName; }
          o.recalcStats(0); o.hp = o.maxHp; this.syncGenealogyNode(o);
        }
        GM.Audio.playMonolithPulse();
        this.addChronicle(`🧬 DESPERTAR DO MONÓLITO! ${sp.plural || sp.name} evoluíram para ${targetSp.icon} ${targetSp.name}!`, '#e879f9', { x: e.x, y: e.y, entityId: e.id });
      } else if (e.sapient && Math.random() < 0.07) {
        const parentSub = GM.Genetics.subspeciesList.find(s => s.id === e.subspeciesId);
        if (parentSub) {
          const { sub, addedTrait } = GM.Genetics.mutateSubspecies(parentSub);
          e.subspeciesId = sub.id; e.subspeciesName = sub.name; e.traits = [...sub.traits]; e.color = sub.color;
          e.recalcStats(e.lastEra || 0);
          if (addedTrait) e.say(`🧬 +${GM.TRAITS[addedTrait].name}!`, 45);
          m.mutations++;
        }
      }
    }
    for (const c of this.cities) {
      if (Math.hypot(c.x - m.x, c.y - m.y) <= 22) { const n = this.getNation(c.nationId); if (n) n.science += 16; }
    }
  }

  // ==================== TRIBULAÇÃO CELESTIAL (CULTIVO!) ====================
  triggerTribulationBolt(target, world, isNatural = false) {
    this.shockwaves.push({ x: target.x, y: target.y, r: 0.4, maxR: 7, color: '#e0f2fe', alpha: 0.96 });
    this.projectiles.push({ x1: target.x, y1: Math.max(0, target.y - 24), x2: target.x, y2: target.y, color: '#facc15', life: 12 });
    GM.Audio.playExplosion(false);
    const dmg = target.maxHp * (target.hasTrait('lucky') || target.hasTrait('heavenly_body') ? 0.28 : 0.45);
    target.hp -= dmg;
    if (target.hp > 0) {
      if (!isNatural) {
        target.addTrait('spirit_root');
        target.qi += 120;
        target.attemptBreakthrough(world, this);
      }
    } else {
      this.addChronicle(`⚡ ${target.name} sucumbiu à Tribulação Celestial!`, '#94a3b8', { x: target.x, y: target.y });
    }
  }

  // ==================== VIAGEM TEMPORAL & FENDAS TEMPORAIS ====================
  captureTimelineAnchor(isAuto = false) {
    const w = this.world;
    const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const yrLbl = w.year < 0 ? `${months[w.month]} ${Math.abs(w.year)} a.C.` : `${months[w.month]} ${w.year} d.C.`;

    // Snapshot rápido em RAM usando TypedArrays clonados (<1ms mesmo com 116k tiles!)
    const snap = {
      year: w.year, month: w.month, co2: w.co2, ash: w.ash, sunIntensity: w.sunIntensity,
      seaOffset: w.seaOffset, baseSea: w.baseSea, seaLevel: w.seaLevel, globalTemp: w.globalTemp,
      worldAgeIdx: w.worldAgeIdx,
      elevation: w.elevation.slice(), moisture: w.moisture.slice(), biome: w.biome.slice(),
      biomeLock: w.biomeLock.slice(), ores: w.ores.slice(), farms: w.farms.slice(),
      walls: w.walls.slice(), roads: w.roads.slice(), cityOwner: w.cityOwner.slice(),
      monoliths: w.monoliths.map(m => ({ ...m })),
      volcanoes: w.volcanoes.map(v => ({ ...v })),
      nations: this.nations.map(n => ({ ...n, techs: new Set(n.techs), wars: new Set(n.wars), allies: new Set(n.allies) })),
      cities: this.cities.map(c => ({ ...c, port: c.port ? { ...c.port } : null, buildings: c.buildings.map(b => ({ ...b })) })),
      corporations: this.corporations.map(co => ({ ...co })),
      entities: this.entities.slice(0, 1200).map(e => ({
        id: e.id, speciesId: e.speciesId, x: e.x, y: e.y, subspeciesId: e.subspeciesId, nationId: e.nationId,
        cityId: e.cityId, name: e.name, clanName: e.clanName, role: e.role, age: e.age, hp: e.hp,
        kills: e.kills, level: e.level, qi: e.qi, realm: e.realm, traits: [...e.traits],
        blessed: e.blessed, isRuler: e.isRuler, parentId: e.parentId, parentName: e.parentName,
        childrenIds: [...e.childrenIds], generation: e.generation, birthYear: e.birthYear, timeImmune: e.timeImmune
      }))
    };

    this.timelineAnchors.unshift({
      id: this.nextAnchorId++,
      yearLabel: yrLbl,
      year: w.year,
      pop: this.entities.length,
      nationsCount: this.nations.length,
      auto: isAuto,
      snap
    });
    if (this.timelineAnchors.length > 10) this.timelineAnchors.pop();
  }

  travelToAnchor(anchorId) {
    const anc = this.timelineAnchors.find(a => a.id === anchorId);
    if (!anc) return false;
    const s = anc.snap, w = this.world;

    // Preserva REGRESSORES (heróis com Sangue Temporal / timeImmune sobrevivem ao rewind com memória e poder futuro!!)
    const regressors = this.entities.filter(e => (e.hasTrait('chrono_blood') || e.timeImmune) && e.hp > 0);

    w.year = s.year; w.month = s.month; w.co2 = s.co2; w.ash = s.ash; w.sunIntensity = s.sunIntensity;
    w.seaOffset = s.seaOffset; w.baseSea = s.baseSea; w.seaLevel = s.seaLevel; w.globalTemp = s.globalTemp;
    w.worldAgeIdx = s.worldAgeIdx;
    w.elevation.set(s.elevation); w.moisture.set(s.moisture); w.biome.set(s.biome);
    w.biomeLock.set(s.biomeLock); w.ores.set(s.ores); w.farms.set(s.farms);
    w.walls.set(s.walls); w.roads.set(s.roads); w.cityOwner.set(s.cityOwner);
    w.fire.fill(0); w.radiation.fill(0); w.pollution.fill(0);
    w.monoliths = s.monoliths.map(m => ({ ...m }));
    w.volcanoes = s.volcanoes.map(v => ({ ...v }));
    w.markFullDirty();

    this.nations = s.nations.map(n => ({ ...n, techs: new Set(n.techs), wars: new Set(n.wars), allies: new Set(n.allies) }));
    this.cities = s.cities.map(c => ({ ...c, port: c.port ? { ...c.port } : null, buildings: c.buildings.map(b => ({ ...b })) }));
    this.corporations = s.corporations.map(co => ({ ...co }));
    this.ships = []; this.aircraft = []; this.missiles = []; this.tradeCaravans = [];

    this.entities = [];
    for (const se of s.entities) {
      const sub = GM.Genetics.subspeciesList.find(su => su.id === se.subspeciesId) || GM.Genetics.getOrCreateBase(se.speciesId, 4);
      const e = new GM.Entity(se.speciesId, se.x, se.y, sub, se.nationId);
      Object.assign(e, se);
      const n = this.getNation(e.nationId);
      e.recalcStats(n ? n.era : 0);
      e.hp = Math.min(e.maxHp, se.hp || e.maxHp);
      this.entities.push(e);
    }

    // Reinsere os Regressores no passado mantendo seus Reinos de Cultivo, DNA e poder!
    for (const reg of regressors) {
      if (!this.entities.some(e => e.id === reg.id)) {
        reg.say('⏳ Regressei no tempo!', 75);
        this.entities.push(reg);
      }
    }

    this.rebuildSpatialGrid();
    GM.Audio.playMonolithPulse();
    this.addChronicle(`⏳ VIAGEM TEMPORAL! O mundo retornou para ${anc.yearLabel}! ${regressors.length > 0 ? regressors.length + ' regressor(es) mantiveram poder futuro!' : ''}`, '#22d3ee');
    return true;
  }

  jumpForwardYears(years = 50) {
    this.captureTimelineAnchor(false);
    const totalTicks = years * 36; // 36 ticks = 1 ano
    const capTicks = Math.min(totalTicks, 450); // executa em burst rápido sem travar
    const yearBoost = Math.max(0, years - Math.floor(capTicks / 36));
    for (let k = 0; k < capTicks; k++) {
      this.world.step(this);
      this.step();
    }
    if (yearBoost > 0) this.world.year += yearBoost;
    this.world.markFullDirty();
    GM.Audio.playEraUp();
    this.addChronicle(`⏩ SALTO TEMPORAL! O universo avançou +${years} anos no futuro!`, '#38bdf8');
  }

  triggerTimeRiftPulse(rf) {
    this.shockwaves.push({ x: rf.x, y: rf.y, r: 0.4, maxR: 12, color: '#22d3ee', alpha: 0.92 });
    const spPool = ['human', 'elf', 'orc', 'dwarf', 'lupino', 'avian'];
    const sp = spPool[Math.floor(Math.random() * spPool.length)];
    const traveler = this.spawnEntity(sp, rf.x + (Math.random() - 0.5) * 3, rf.y + (Math.random() - 0.5) * 3);
    if (traveler) {
      traveler.addTrait('chrono_blood');
      traveler.addTrait(Math.random() < 0.5 ? 'cybernetic' : 'heavenly_body');
      traveler.realm = Math.min(5, Math.floor(Math.random() * 5));
      traveler.recalcStats(Math.floor(Math.random() * 8));
      traveler.hp = traveler.maxHp;
      traveler.say('⏳ Vim de outra Era!', 65);
    }
    for (const e of this.getEntitiesInRadius(rf.x, rf.y, 10)) {
      if (Math.random() < 0.25) e.addTrait('chrono_blood');
    }
  }

  // ==================== CIVILIZAÇÕES ====================
  foundNationAndCity(founder, tx, ty, forcedReligion = null) {
    const color = GM.NAME_PARTS.nationColors[this.colorCursor++ % GM.NAME_PARTS.nationColors.length];
    const sp = GM.SPECIES[founder.speciesId];
    const lang = GM.randLang();
    const religion = forcedReligion || GM.RELIGIONS[Math.floor(Math.random() * GM.RELIGIONS.length)];
    const clanName = 'Casa ' + GM.randName(false, lang);

    const nation = {
      id: this.nextNationId++, name: GM.randName(true, lang),
      speciesId: founder.speciesId, speciesName: sp.name, icon: sp.icon, color,
      lang, religion, clanName, generation: 1, ruler: founder.name, rulerId: founder.id,
      era: 0, science: 0, gdp: 30, stability: 88, nukes: 0,
      gov: GM.GOVERNMENTS[0], techs: new Set(['farming']), wars: new Set(), allies: new Set(),
      capitalId: -1, foundedYear: this.world.year,
    };
    this.nations.push(nation);

    founder.isRuler = true; founder.clanName = clanName;
    const city = this.createCity(nation, tx, ty, true);
    nation.capitalId = city.id; founder.nationId = nation.id; founder.cityId = city.id;
    this.syncGenealogyNode(founder);
    this.addChronicle(`🚩 Nasceu ${nation.icon} ${nation.name} (${sp.name}, ${religion.icon} ${religion.name}) em ${city.name}!`, color, { x: tx, y: ty });
    return nation;
  }

  foundColony(nation, tx, ty) {
    const city = this.createCity(nation, tx, ty, false);
    this.addChronicle(`🏘️ ${nation.name} fundou a colônia de ${city.name}.`, nation.color, { x: tx, y: ty });
    return city;
  }

  triggerRebellion(city) {
    const oldNation = this.getNation(city.nationId);
    if (!oldNation) return null;
    const citizens = this.getEntitiesInRadius(city.x, city.y, 16).filter(e => e.nationId === oldNation.id);
    const leader = citizens[0] || this.spawnEntity(oldNation.speciesId, city.x, city.y, null, -1);
    if (!leader) return null;

    const color = GM.NAME_PARTS.nationColors[this.colorCursor++ % GM.NAME_PARTS.nationColors.length];
    const newN = {
      id: this.nextNationId++, name: 'Nova ' + city.name,
      speciesId: oldNation.speciesId, speciesName: oldNation.speciesName, icon: oldNation.icon, color,
      lang: oldNation.lang, religion: GM.RELIGIONS[Math.floor(Math.random() * GM.RELIGIONS.length)],
      clanName: 'Clã Rebelde ' + leader.name, generation: 1, ruler: leader.name, rulerId: leader.id,
      era: oldNation.era, science: oldNation.science * 0.9, gdp: Math.max(40, oldNation.gdp * 0.35),
      stability: 72, nukes: 0, gov: GM.GOVERNMENTS[2 + Math.floor(Math.random() * 6)],
      techs: new Set([...oldNation.techs]), wars: new Set([oldNation.id]), allies: new Set(),
      capitalId: city.id, foundedYear: this.world.year,
    };
    oldNation.wars.add(newN.id);
    this.nations.push(newN);
    city.nationId = newN.id; city.isCapital = true;
    for (const c of citizens) { c.nationId = newN.id; c.cityId = city.id; c.recalcStats(newN.era); this.syncGenealogyNode(c); }
    leader.isRuler = true; this.syncGenealogyNode(leader);
    this.claimTerritory(city, this.world);
    this.addChronicle(`✊ REBELIÃO! ${city.name} declarou independência de ${oldNation.name} como ${newN.name}!`, color, { x: city.x, y: city.y });
    return newN;
  }

  createCity(nation, tx, ty, isCapital) {
    const suffix = isCapital ? ' Prime' : (Math.random() < 0.5 ? 'vale' : 'grad');
    const initBld = [
      { dx: 0, dy: 0, kind: 'hall', hVar: 1.08 },
      { dx: -2, dy: 1, kind: 'cottage', hVar: 0.9 },
      { dx: 2, dy: 1, kind: 'house', hVar: 0.95 },
    ];
    if (isCapital) {
      initBld.push({ dx: -2, dy: -2, kind: 'barracks', hVar: 1.0 });
      initBld.push({ dx: 2, dy: -2, kind: 'market', hVar: 1.0 });
    }
    const city = {
      id: this.nextCityId++, nationId: nation.id,
      name: GM.randName(false, nation.lang) + suffix,
      x: tx, y: ty, level: isCapital ? 2 : 1, buildProgress: 0, isCapital,
      port: this.findCoastalTileNear(tx, ty, 9),
      buildings: initBld
    };
    this.cities.push(city);
    this.claimTerritory(city, this.world);
    // Conecta vilarejos/cidades do mesmo Reino com estradas reais (estilo Earth Simulator!)
    const sibling = this.cities.find(c => c.id !== city.id && c.nationId === nation.id && Math.hypot(c.x - tx, c.y - ty) < 85);
    if (sibling) this.connectCitiesWithRoad(city, sibling, nation.era);
    return city;
  }

  connectCitiesWithRoad(cA, cB, era = 0) {
    const w = this.world;
    const roadLv = era >= 6 ? 3 : (era >= 4 ? 2 : 1);
    const steps = Math.ceil(Math.hypot(cB.x - cA.x, cB.y - cA.y));
    let x0 = cA.x, y0 = cA.y, x1 = cA.x, y1 = cA.y;
    for (let s = 0; s <= steps; s++) {
      const t = s / Math.max(1, steps);
      const rx = Math.round(cA.x + (cB.x - cA.x) * t);
      const ry = Math.round(cA.y + (cB.y - cA.y) * t);
      if (!w.inBounds(rx, ry)) continue;
      const idx = w.idx(rx, ry);
      if (w.elevation[idx] >= w.seaLevel) {
        w.roads[idx] = Math.max(w.roads[idx], roadLv);
        if (rx < x0) x0 = rx; if (rx > x1) x1 = rx;
        if (ry < y0) y0 = ry; if (ry > y1) y1 = ry;
      }
    }
    w.markDirtyRect(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
  }

  findCoastalTileNear(cx, cy, rad) {
    const w = this.world;
    for (let r = 2; r <= rad; r++) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const x = Math.floor(cx + Math.cos(ang) * r), y = Math.floor(cy + Math.sin(ang) * r);
        if (!w.inBounds(x, y)) continue;
        const b = GM.BIOME_BY_ID[w.biome[w.idx(x, y)]];
        if (b && b.water) return { x, y };
      }
    }
    return null;
  }

  claimTerritory(city, world) {
    const rad = Math.min(28, Math.round(7 + city.level * 1.5 + (city.expansionBonus || 0)));
    const nation = this.getNation(city.nationId);
    const roadLv = nation ? (nation.era >= 6 ? 3 : (nation.era >= 4 ? 2 : 1)) : 1;
    const hasWalls = nation && nation.techs.has('walls') && city.isCapital;
    const wallLv = nation ? (nation.era >= 6 ? 3 : (nation.era >= 3 ? 2 : 1)) : 1;
    const hasFarming = !nation || nation.techs.has('farming');
    let claimedNew = false;

    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > rad) continue;
        const x = city.x + dx, y = city.y + dy;
        if (!world.inBounds(x, y)) continue;
        const i = world.idx(x, y);
        if (world.elevation[i] >= world.seaLevel) {
          const curOwner = world.cityOwner[i];
          const canClaim = curOwner < 0 || curOwner === city.nationId || (nation && nation.wars.has(curOwner));
          if (!canClaim) continue;
          if (curOwner !== city.nationId) {
            world.cityOwner[i] = city.nationId;
            claimedNew = true;
          }
          if ((dx === 0 || dy === 0) && Math.abs(dx) + Math.abs(dy) <= Math.min(12, rad - 1)) world.roads[i] = Math.max(world.roads[i], roadLv);
          if (hasFarming && dx >= 2 && dx <= 4 && dy >= 1 && dy <= 3 && world.roads[i] === 0 && world.biome[i] === GM.BIOMES.GRASS.id) world.farms[i] = Math.max(world.farms[i], 1);
          if (hasWalls && d >= rad - 1.2 && d <= rad - 0.1 && dx !== 0 && dy !== 0) world.walls[i] = wallLv;
        }
      }
    }
    if (claimedNew) world.borderDirty = true;
    world.markDirtyRect(city.x - rad - 1, city.y - rad - 1, city.x + rad + 1, city.y + rad + 1);
  }

  voteCouncilResolution(resId) {
    const res = GM.COUNCIL_RESOLUTIONS.find(r => r.id === resId);
    if (!res) return null;
    if (this.activeResolutions.has(resId)) {
      this.activeResolutions.delete(resId);
      this.addChronicle(`🏛️ Conselho Mundial revogou: ${res.icon} ${res.name}.`, '#94a3b8');
      return { passed: false, revoked: true, yes: 0, no: 0 };
    }
    let yes = 0, no = 0;
    let lastMigrant = null;
    for (const n of this.nations) {
      let score = 0.55;
      if (resId === 'carbon_zero' && (n.gov.id === 'megacorp' || n.era === 4)) score -= 0.35;
      if (resId === 'nuke_ban' && (n.gov.id === 'empire' || n.gov.id === 'junta')) score -= 0.45;
      if (resId === 'free_trade' && (n.gov.id === 'republic' || n.gov.id === 'megacorp' || n.gov.id === 'federation')) score += 0.35;
      if (resId === 'monolith_law' && n.religion?.id === 'monolith_order') score += 0.45;
      if (Math.random() < score) yes++; else no++;
    }
    const passed = yes >= no;
    if (passed) {
      this.activeResolutions.add(resId);
      this.addChronicle(`🏛️ Conselho Mundial APROVOU (${yes}×${no}): ${res.icon} ${res.name}!`, '#38bdf8');
      GM.Audio.playEraUp();
    } else {
      this.addChronicle(`🏛️ Conselho Mundial REJEITOU (${yes}×${no}): ${res.icon} ${res.name}.`, '#f87171');
    }
    this.councilLog.unshift({ res, yes, no, passed });
    return { passed, yes, no };
  }

  step() {
    this.rebuildSpatialGrid();
    const w = this.world;

    const alive = [];
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e.step(w, this)) alive.push(e);
      else if (this.avatar.active && this.avatar.entity === e && window.game) window.game.exitAvatarMode();
    }
    this.entities = alive;

    if (w.tickCount % 8 === 0) {
      this.stepCities();
      this.stepVillages();
    }
    if (w.tickCount % 14 === 0) this.stepNations();
    if (w.tickCount % 42 === 0) this.stepMigration();
    this.stepShipsAndTrade();
    this.stepAirAndMissiles();
    this.stepVisualFX();
  }

  // Passo em VELOCIDADE TERRÁQUEA (1:1 humano no Modo 3D):
  // Mantém os cidadãos próximos caminhando e reagindo suavemente sem disparar meses/anos nem envelhecer!
  stepEarthRealTime() {
    this.rebuildSpatialGrid();
    const w = this.world;
    const savedOldAge = w.laws.oldAge;
    w.laws.oldAge = false; // em tempo terráqueo 1:1, ninguém envelhece 10 anos em 1 minuto!
    const ax = this.avatar.x || 0, ay = this.avatar.y || 0;
    const alive = [];
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e === this.avatar.entity) { alive.push(e); continue; }
      // Atualiza suavemente apenas entidades próximas do jogador em 3D (raio 48 tiles)
      if (Math.hypot(e.x - ax, e.y - ay) <= 48) {
        if (e.step(w, this)) alive.push(e);
      } else {
        e.prevX = e.x; e.prevY = e.y;
        alive.push(e);
      }
    }
    this.entities = alive;
    w.laws.oldAge = savedOldAge;
    this.stepVisualFX();
  }

  stepCities() {
    const w = this.world;
    const surviving = [];
    for (const c of this.cities) {
      const ci = w.idx(c.x, c.y);
      if (w.elevation[ci] < w.seaLevel - 0.015) {
        this.addChronicle(`🌊 A cidade costeira de ${c.name} foi submersa pela subida do mar!`, '#38bdf8', { x: c.x, y: c.y });
        continue;
      }
      if (w.biome[ci] === GM.BIOMES.GREY_GOO.id) {
        this.addChronicle(`👾 ${c.name} foi consumida pela Massa Cinzenta!`, '#a1a1aa', { x: c.x, y: c.y });
        continue;
      }
      const nation = this.getNation(c.nationId);
      if (!nation) continue;
      if (!c.port) c.port = this.findCoastalTileNear(c.x, c.y, 9);

      const pop = this.countEntitiesNear(c.x, c.y, 15, e => e.nationId === nation.id);
      const farmBoost = nation.techs.has('farming') ? 1.25 : 1.0;
      c.buildProgress += (0.85 + pop * 0.22) * farmBoost;

      if (c.buildProgress >= 16 + c.level * 11 && c.level < 12) {
        c.buildProgress = 0; c.level++;
        this.claimTerritory(c, w);
        const batch = nation.era >= 4 ? 3 : 2;
        for (let bAdd = 0; bAdd < batch && c.buildings.length < 34; bAdd++) {
          for (let tries = 0; tries < 12; tries++) {
            const spread = 4 + Math.min(8, c.level);
            const dx = Math.floor((Math.random() - 0.5) * spread * 2);
            const dy = Math.floor((Math.random() - 0.5) * spread * 2);
            const bx = c.x + dx, by = c.y + dy;
            if (!w.inBounds(bx, by)) continue;
            if (w.elevation[w.idx(bx, by)] >= w.seaLevel && !c.buildings.some(b => b.dx === dx && b.dy === dy)) {
              // 12 tipos reais de casa/construção conforme a hierarquia (Vilarejo -> Vila -> Cidade -> Metrópole!)
              const pool = c.level <= 2
                ? ['cottage', 'cottage', 'house', 'house', 'tavern', 'market', 'workshop']
                : (c.level <= 5
                  ? ['house', 'house', 'mansion', 'market', 'tavern', 'temple', 'barracks', 'library', 'tower', 'workshop']
                  : ['house', 'mansion', 'market', 'temple', 'barracks', 'library', 'tower', 'workshop', 'monument', 'landmark']);
              c.buildings.push({ dx, dy, kind: pool[Math.floor(Math.random() * pool.length)], hVar: 0.78 + Math.random() * 0.65 });
              break;
            }
          }
        }
      }

      if (pop < 6 + c.level * 2 && this.entities.length < GM.CONFIG.MAX_ENTITIES && Math.random() < 0.24) {
        const sub = GM.Genetics.getOrCreateBase(nation.speciesId, w.biome[ci]);
        const unit = this.spawnEntity(nation.speciesId, c.x + (Math.random() - 0.5) * 3, c.y + (Math.random() - 0.5) * 3, sub, nation.id);
        if (unit) { unit.cityId = c.id; unit.clanName = nation.clanName; unit.recalcStats(nation.era); }
      }

      // Expansão territorial contínua do Reino!
      if (pop >= 6 && (c.expansionBonus || 0) < 12 && Math.random() < 0.085) {
        c.expansionBonus = (c.expansionBonus || 0) + 1;
        this.claimTerritory(c, w);
      }

      if (w.laws.rebellions && !c.isCapital && this.nations.length < 28 && Math.random() < 0.0028) this.triggerRebellion(c);
      surviving.push(c);
    }
    this.cities = surviving;
  }

  spawnVillageNear(city, nation, silent = false) {
    if (!city || !nation || this.villages.length >= 65) return null;
    const w = this.world;
    const suffixes = ['Aldeia', 'Vila', 'Povoado', 'Roça', 'Estância', 'Refúgio'];
    for (let tries = 0; tries < 28; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 14;
      const vx = Math.floor(city.x + Math.cos(ang) * dist);
      const vy = Math.floor(city.y + Math.sin(ang) * dist);
      if (!w.inBounds(vx, vy) || vx < 6 || vx >= w.w - 6 || vy < 6 || vy >= w.h - 6) continue;
      const vi = w.idx(vx, vy);
      if (w.elevation[vi] < w.seaLevel + 0.02 || w.elevation[vi] > 0.72) continue;
      if (this.cities.some(oc => Math.hypot(oc.x - vx, oc.y - vy) < 10)) continue;
      if (this.villages.some(ov => Math.hypot(ov.x - vx, ov.y - vy) < 9)) continue;

      const vName = `${suffixes[Math.floor(Math.random() * suffixes.length)]} ${GM.randName().slice(0, 5)}`;
      const village = {
        id: this.nextVillageId++,
        name: vName,
        nationId: nation.id,
        parentCityId: city.id,
        x: vx,
        y: vy,
        pop: 3 + Math.floor(Math.random() * 3),
        houses: 2 + Math.floor(Math.random() * 2),
        era: nation.era,
        color: nation.color,
        createdYear: w.year
      };
      this.villages.push(village);
      // Pequena roça ao lado do vilarejo
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = 1; dx <= 2; dx++) {
          const fx = vx + dx, fy = vy + dy;
          if (w.inBounds(fx, fy) && w.elevation[w.idx(fx, fy)] >= w.seaLevel) w.farms[w.idx(fx, fy)] = 3;
        }
      }
      w.markDirtyRect(vx - 4, vy - 4, vx + 4, vy + 4);
      if (!silent) this.addChronicle(`🏡 Novo vilarejo ${vName} fundado perto de ${city.name} (${nation.name})!`, nation.color, { x: vx, y: vy });
      return village;
    }
    return null;
  }

  stepVillages() {
    const w = this.world;
    const kept = [];
    for (const v of this.villages) {
      const vi = w.idx(v.x, v.y);
      if (w.elevation[vi] < w.seaLevel - 0.015) continue;
      const nation = this.getNation(v.nationId);
      if (!nation) continue;
      v.era = nation.era;
      v.color = nation.color;
      if (Math.random() < 0.08) {
        v.pop = Math.min(24, v.pop + 1);
        v.houses = Math.min(5, 2 + Math.floor(v.pop / 5));
        nation.gdp += 0.45;
      }
      // Vilarejo próspero se transforma em uma nova Cidade do Reino!
      const myCities = this.cities.filter(c => c.nationId === nation.id);
      if (v.pop >= 18 && myCities.length < 6 && Math.random() < 0.14) {
        const newCity = {
          id: this.nextCityId++, nationId: nation.id, name: v.name, x: v.x, y: v.y,
          isCapital: false, level: 2, buildProgress: 0, port: this.findCoastalTileNear(v.x, v.y, 9),
          buildings: [{ dx: 0, dy: 0, kind: 'hall' }, { dx: -2, dy: 1, kind: 'house' }, { dx: 2, dy: -1, kind: 'market' }]
        };
        this.cities.push(newCity);
        this.claimTerritory(newCity, w);
        const parentCity = this.getCity(v.parentCityId) || myCities[0];
        if (parentCity) this.connectRoad(parentCity, newCity, nation.era);
        this.addChronicle(`🏙️ O vilarejo ${v.name} prosperou e tornou-se uma nova Cidade de ${nation.name}!`, nation.color, { x: v.x, y: v.y });
        continue;
      }
      kept.push(v);
    }
    this.villages = kept;

    // Cidades populosas fundam novos vilarejos próximos
    for (const c of this.cities) {
      const nat = this.getNation(c.nationId);
      if (!nat) continue;
      const myV = this.villages.filter(v => v.parentCityId === c.id).length;
      if (myV < 3 && c.level >= 2 && Math.random() < 0.06) {
        this.spawnVillageNear(c, nat, false);
      }
    }
  }

  stepMigration() {
    if (this.nations.length < 2 || this.world.laws.migration === false) return;
    let movedCount = 0;
    let sampleDesc = '';
    let lastMigrant = null;
    for (const n of this.nations) {
      const unrest = n.wars.size > 0 || (n.stability || 80) < 62;
      const destCandidates = this.nations.filter(o => o.id !== n.id && !o.wars.has(n.id) && (o.stability || 70) >= (n.stability || 70) - 5 && this.cities.some(c => c.nationId === o.id));
      if (destCandidates.length === 0) continue;

      const chance = unrest ? 0.38 : 0.14;
      if (Math.random() > chance) continue;

      const cands = this.entities.filter(e =>
        e.sapient && e.nationId === n.id && !e.isRuler && !e.isAvatar && !e.migratingTo && e.age >= 16 && e.age <= 55
      );
      if (cands.length <= 4) continue;

      const migrant = cands[Math.floor(Math.random() * cands.length)];
      destCandidates.sort((a, b) => (b.stability + b.era * 12) - (a.stability + a.era * 12));
      const dest = destCandidates[Math.floor(Math.random() * Math.min(2, destCandidates.length))];
      const destCities = this.cities.filter(c => c.nationId === dest.id);
      if (destCities.length === 0) continue;
      const destCity = destCities[Math.floor(Math.random() * destCities.length)];

      migrant.migratingTo = {
        nationId: dest.id,
        cityId: destCity.id,
        x: destCity.x,
        y: destCity.y,
        fromNationName: n.name,
        toNationName: dest.name,
        ticksLeft: 260
      };
      migrant.thought = `Migrando para ${dest.name} em busca de novas oportunidades!`;
      migrant.say('🧳 Migrando!', 50);

      // Se a distância for grande e ambos tiverem costa, pode enviar um barco de migrantes visual!
      const fromCity = this.cities.find(c => c.id === migrant.cityId) || this.cities.find(c => c.nationId === n.id);
      if (fromCity && fromCity.port && destCity.port && this.ships.length < 32 && Math.random() < 0.45) {
        this.ships.push({
          x: fromCity.port.x, y: fromCity.port.y,
          from: fromCity.port, to: destCity.port,
          nationA: n.id, nationB: dest.id, kind: 'migrant',
          color: dest.color, era: n.era, progress: 0
        });
      }

      movedCount++;
      lastMigrant = migrant;
      const spLabel = (GM.SPECIES[migrant.speciesId] && GM.SPECIES[migrant.speciesId].name) || migrant.speciesId;
      sampleDesc = `${migrant.name} (${spLabel}) de ${n.name} → ${dest.name}`;
      if (movedCount >= 3) break;
    }
    if (movedCount > 0 && Math.random() < 0.45) {
      this.addChronicle(`🧳 Migração: ${sampleDesc}!`, '#38bdf8', lastMigrant ? { x: lastMigrant.x, y: lastMigrant.y, entityId: lastMigrant.id } : null);
    }
  }

  stepNations() {
    const activeNations = [];
    let lastMigrant = null;
    for (const n of this.nations) {
      const myCities = this.cities.filter(c => c.nationId === n.id);
      const myPop = this.entities.filter(e => e.nationId === n.id).length;
      if (myCities.length === 0 && myPop === 0) {
        this.addChronicle(`⚰️ A civilização ${n.name} desapareceu da história.`, '#94a3b8');
        continue;
      }
      n.pop = myPop; n.cityCount = myCities.length;

      const bankMult = n.techs.has('banking') ? 1.30 : 1.0;
      const ageSci = this.world.getAge().id === 'wonders' ? 1.35 : (this.world.getAge().id === 'chaos' || this.world.getAge().id === 'ash' ? 0.65 : 1.0);
      const councilSci = this.activeResolutions.has('space_pact') ? 1.2 : 1.0;
      const relSci = n.religion ? (1 + n.religion.sciBonus * 0.65) : 1.0;
      const warPenalty = n.wars.size > 0 ? Math.max(0.45, 1 - n.wars.size * 0.22) : 1.0;
      const biomeBonus = myCities.reduce((acc, c) => {
        const b = this.world.biome[this.world.idx(c.x, c.y)];
        return acc + (b === GM.BIOMES.ENCHANTED.id || b === GM.BIOMES.CRYSTAL.id ? 0.8 : 0);
      }, 0);

      // Progressão científica realista e bem dosada (mundo avança mais devagar!)
      const eraDrag = 1 / (1 + n.era * 0.28);
      n.science += (0.35 + Math.sqrt(Math.max(1, myPop)) * 0.48 + myCities.length * 0.55 + biomeBonus) * 0.42 * n.gov.sciMult * ageSci * councilSci * relSci * warPenalty * eraDrag;
      n.gdp += (0.80 + myPop * 0.15 + myCities.length * 1.35) * n.gov.gdpMult * bankMult;

      // Calcula pressão de radiação/poluição/guerra sobre a estabilidade do Reino!
      let radLoad = 0;
      for (const c of myCities) {
        const ci = this.world.idx(c.x, c.y);
        radLoad += (this.world.radiation[ci] || 0) * 35 + (this.world.pollution[ci] || 0) * 14;
      }
      const targetStab = 84 - n.wars.size * 15 - radLoad - (this.world.ash > 30 ? 15 : 0) + (n.gov.id === 'republic' || n.gov.id === 'federation' ? 8 : 0);
      n.stability = Math.max(8, Math.min(99, Math.round((n.stability || 82) * 0.88 + targetStab * 0.12)));

      if (n.era >= 6 && this.world.laws.nuclearWeapons && !this.activeResolutions.has('nuke_ban') && (n.nukes || 0) < 6 && Math.random() < 0.03) n.nukes = (n.nukes || 0) + 1;

      for (const ct of GM.CULTURE_TECHS) {
        if (!n.techs.has(ct.id) && n.era >= ct.minEra && Math.random() < 0.025) {
          n.techs.add(ct.id);
          if (ct.id === 'walls') myCities.forEach(c => this.claimTerritory(c, this.world));
          this.addChronicle(`📘 Cultura de ${n.name} descobriu ${ct.icon} ${ct.name}!`, n.color);
        }
      }

      // Avanço de Era (12 Eras!) — Eras avançadas exigem estabilidade + tecnologias culturais!
      if (n.era < GM.ERAS.length - 1) {
        const nextEra = GM.ERAS[n.era + 1];
        const minTechs = nextEra.id >= 9 ? 7 : (nextEra.id >= 5 ? 4 : 0);
        const minStab  = nextEra.id >= 9 ? 65 : (nextEra.id >= 5 ? 45 : 20);
        if (n.science >= nextEra.techReq && n.techs.size >= minTechs && n.stability >= minStab) {
          n.era++;
          GM.Audio.playEraUp();
          this.addChronicle(`${nextEra.icon} ${n.name} alcançou a Era ${nextEra.name}!`, nextEra.color, myCities[0] ? { x: myCities[0].x, y: myCities[0].y, entityId: n.rulerId || null } : null);
          if (n.era === 1 || n.era === 2) n.gov = GM.GOVERNMENTS[1 + Math.floor(Math.random() * 4)];
          if (n.era === 5 && Math.random() < 0.6) n.gov = GM.GOVERNMENTS[[2, 6, 7, 8, 9][Math.floor(Math.random() * 5)]];
          if (n.era >= 8 && Math.random() < 0.7) n.gov = GM.GOVERNMENTS[[5, 6, 7, 10, 11][Math.floor(Math.random() * 5)]];
          for (const e of this.entities) if (e.nationId === n.id) e.recalcStats(n.era);
          for (const c of myCities) this.claimTerritory(c, this.world);
        }
      }

      // ==================== DESTINOS ÉPICOS: COLAPSO, ASCENSÃO OU ÊXODO ESTELAR! ====================
      if (this.world.laws.civDestinies !== false) {
        // 1. COLAPSO DE CIVILIZAÇÃO (estabilidade crítica / guerras longas / radiação / era das cinzas)
        if (n.stability <= 24 || (n.wars.size >= 2 && n.stability < 36)) {
          n.collapseTicks = (n.collapseTicks || 0) + 1;
          if (n.collapseTicks >= 16 && Math.random() < 0.22) {
            this.collapseNation(n, myCities, radLoad > 12 ? 'colapso ambiental/nuclear' : 'guerra civil e crise');
          }
        } else {
          n.collapseTicks = Math.max(0, (n.collapseTicks || 0) - 1);
        }

        // 2. ASCENSÃO A UM PLANO SUPERIOR (Era Transcendente 11 OU 3+ Imortais Ascensos em paz!)
        const immortalsCount = this.entities.filter(e => e.nationId === n.id && e.realm >= 8).length;
        if ((n.era >= 11 && n.stability >= 75) || (immortalsCount >= 3 && n.stability >= 82 && n.wars.size === 0 && Math.random() < 0.08)) {
          this.ascendNation(n, myCities);
          continue; // saiu do plano mortal!
        }

        // 3. ÊXODO PLANETÁRIO / SAÍDA DO PLANETA (Era Espacial 9+ com Arca Estelar!)
        const planetaryCrisis = this.world.globalTemp > 31 || this.world.ash > 55;
        const exodusChance = planetaryCrisis ? 0.14 : 0.025;
        if (n.era >= 9 && n.gdp >= 900 && n.techs.size >= 7 && Math.random() < exodusChance) {
          this.exodusNation(n, myCities, planetaryCrisis ? 'fuga de crise planetária' : 'expansão intergaláctica');
          continue; // deixou o planeta rumo às estrelas!
        }
      }

      const myCorps = this.corporations.filter(co => co.nationId === n.id);
      if (n.era >= 4 && myCorps.length < 2 && this.corporations.length < 22 && Math.random() < 0.10) {
        const cname = GM.randCorpName();
        const ticker = cname.replace(/[^A-Z]/gi, '').slice(0, 4).toUpperCase();
        const price = Math.round(45 + Math.random() * 140);
        this.corporations.push({ id: this.nextCorpId++, name: cname, ticker, nationId: n.id, nationName: n.name, color: n.color, price, delta: 0, cap: price * 12 });
        this.addChronicle(`📈 IPO na Bolsa! ${cname} (${ticker}) listada em ${n.name} a $${price}!`, '#34d399');
      }

      for (const other of this.nations) {
        if (other.id <= n.id) continue;
        const otherCities = this.cities.filter(c => c.nationId === other.id);
        if (myCities.length === 0 || otherCities.length === 0) continue;

        const atWar = n.wars.has(other.id);
        const chaosBonus = this.world.getAge().id === 'chaos' ? 0.05 : 0;

        if (!atWar) {
          const d = Math.hypot(myCities[0].x - otherCities[0].x, myCities[0].y - otherCities[0].y);
          const warChance = this.world.laws.diplomacy ? ((n.gov.warBias + other.gov.warBias) * 0.0075 + chaosBonus + (d < 55 ? 0.006 : 0)) : 0;
          if (Math.random() < warChance && n.wars.size < 2) {
            this.declareWar(n, other);
          } else {
            const pA = myCities.find(c => c.port), pB = otherCities.find(c => c.port);
            if (pA && pB && this.ships.length < 32 && Math.random() < 0.28) {
              this.ships.push({ x: pA.port.x, y: pA.port.y, from: pA.port, to: pB.port, nationA: n.id, nationB: other.id, kind: 'trade', color: n.color, era: n.era, progress: 0 });
            } else if (Math.random() < 0.16 && this.tradeCaravans.length < 20) {
              this.tradeCaravans.push({ x: myCities[0].x, y: myCities[0].y, fromCity: myCities[0], toCity: otherCities[0], nationA: n.id, nationB: other.id, progress: 0, color: '#facc15' });
            }
          }
        } else {
          if (Math.random() < 0.025) {
            n.wars.delete(other.id); other.wars.delete(n.id);
            this.addChronicle(`🕊️ Paz assinada entre ${n.name} e ${other.name}.`, '#93c5fd');
          } else {
            const pA = myCities.find(c => c.port), pB = otherCities.find(c => c.port);
            if (pA && pB && this.ships.length < 32 && Math.random() < 0.22) {
              this.ships.push({ x: pA.port.x, y: pA.port.y, from: pA.port, to: pB.port, nationA: n.id, nationB: other.id, kind: 'war', color: n.color, era: n.era, progress: 0 });
            }
            if (n.era >= 5 && this.aircraft.length < 16 && Math.random() < 0.22) this.launchAircraft(n, myCities[0], otherCities[0]);
            const nukeAllowed = this.world.laws.nuclearWeapons && !this.activeResolutions.has('nuke_ban');
            if (nukeAllowed && n.era >= 5 && (n.nukes || 0) > 0 && Math.random() < 0.022 && this.missiles.length < 2) {
              n.nukes--;
              this.launchICBM(n, myCities[0], otherCities[0]);
            }
          }
        }
      }

      // Barcos pesqueiros / exploradores locais e Veículos terrestres entre cidades e vilarejos!
      for (const c of myCities) {
        if (c.port && this.ships.length < 32 && Math.random() < 0.22) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 12 + Math.random() * 18;
          const tx = Math.max(4, Math.min(this.world.w - 5, Math.floor(c.port.x + Math.cos(ang) * dist)));
          const ty = Math.max(4, Math.min(this.world.h - 5, Math.floor(c.port.y + Math.sin(ang) * dist)));
          if (this.world.elevation[this.world.idx(tx, ty)] < this.world.seaLevel) {
            this.ships.push({
              x: c.port.x, y: c.port.y, from: c.port, to: { x: tx, y: ty },
              nationA: n.id, nationB: n.id, kind: 'fishing', color: n.color, era: n.era, progress: 0
            });
          }
        }
      }
      if (this.vehicles.length < 36 && myCities.length > 0 && Math.random() < 0.35) {
        const myVillages = this.villages.filter(v => v.nationId === n.id);
        const destPool = myVillages.length > 0 ? myVillages : (myCities.length > 1 ? myCities : []);
        if (destPool.length > 0) {
          const fromC = myCities[Math.floor(Math.random() * myCities.length)];
          const toD = destPool[Math.floor(Math.random() * destPool.length)];
          if (Math.hypot(fromC.x - toD.x, fromC.y - toD.y) > 4) {
            const vKind = n.era >= 8 ? 'hovercar' : (n.era >= 6 ? (Math.random() < 0.5 ? 'car' : 'truck') : (n.era >= 3 ? 'carriage' : 'cart'));
            this.vehicles.push({
              x: fromC.x, y: fromC.y, from: { x: fromC.x, y: fromC.y }, to: { x: toD.x, y: toD.y },
              nationId: n.id, era: n.era, kind: vKind, color: n.color, progress: 0, angle: Math.atan2(toD.y - fromC.y, toD.x - fromC.x)
            });
          }
        }
      }
      activeNations.push(n);
    }
    this.nations = activeNations;

    this.corporations = this.corporations.filter(co => {
      const n = this.getNation(co.nationId);
      if (!n) return false;
      const pct = (Math.random() - 0.47 + (n.wars.size > 0 ? -0.02 : 0.015)) * 0.16;
      co.delta = Number((pct * 100).toFixed(1));
      co.price = Math.max(8, Math.round(co.price * (1 + pct)));
      co.cap = co.price * (10 + n.era * 3);
      return true;
    });

    for (const s of GM.Genetics.subspeciesList) s.popCount = 0;
    for (const e of this.entities) {
      const s = GM.Genetics.subspeciesList.find(sub => sub.id === e.subspeciesId);
      if (s) s.popCount++;
    }
  }

  declareWar(nA, nB) {
    if (nA.id === nB.id || nA.wars.has(nB.id)) return;
    nA.wars.add(nB.id); nB.wars.add(nA.id);
    const cA = this.getCity(nA.capitalId);
    const cB = this.getCity(nB.capitalId);
    if (cA) {
      this.shockwaves.push({ x: cA.x, y: cA.y, r: 0.8, maxR: 12, color: '#ef4444', alpha: 0.95 });
      this.spawnBattleEffect('clash', cA.x, cA.y, '#ef4444', 0);
    }
    if (cB) {
      this.shockwaves.push({ x: cB.x, y: cB.y, r: 0.8, maxR: 12, color: '#ef4444', alpha: 0.95 });
      this.spawnBattleEffect('clash', cB.x, cB.y, '#ef4444', 0);
    }
    this.addChronicle(`🔥 GUERRA! ${nA.icon} ${nA.name} declarou guerra contra ${nB.icon} ${nB.name}!`, '#f87171', cA ? { x: cA.x, y: cA.y } : null);
  }

  launchAircraft(nation, fromCity, targetCity) {
    this.aircraft.push({ x: fromCity.x, y: fromCity.y, targetX: targetCity.x, targetY: targetCity.y, nationId: nation.id, color: nation.color, era: nation.era, life: 220, bombed: false });
  }

  launchICBM(nation, fromCity, targetCity) {
    this.missiles.push({ x1: fromCity.x, y1: fromCity.y, x2: targetCity.x, y2: targetCity.y, progress: 0, nationId: nation.id, targetNationId: targetCity.nationId });
    this.addChronicle(`☢️ ALERTA ICBM! ${nation.name} lançou míssil nuclear contra ${targetCity.name}!`, '#a3e635', { x: targetCity.x, y: targetCity.y });
  }

  stepShipsAndTrade() {
    const freeTrade = this.activeResolutions.has('free_trade') ? 2.0 : 1.0;
    const keptShips = [];
    for (const sh of this.ships) {
      sh.progress += sh.kind === 'war' ? 0.015 : (sh.kind === 'fishing' ? 0.010 : 0.013);
      sh.x = sh.from.x + (sh.to.x - sh.from.x) * sh.progress;
      sh.y = sh.from.y + (sh.to.y - sh.from.y) * sh.progress;
      sh.angle = Math.atan2(sh.to.y - sh.from.y, sh.to.x - sh.from.x);
      if (sh.progress >= 1) {
        if (sh.kind === 'trade' || sh.kind === 'migrant') {
          const nA = this.getNation(sh.nationA), nB = this.getNation(sh.nationB);
          if (nA) { nA.gdp += 24 * freeTrade; nA.science += 5; }
          if (nB) { nB.gdp += 24 * freeTrade; nB.science += 5; }
        } else if (sh.kind === 'fishing') {
          const nA = this.getNation(sh.nationA);
          if (nA) nA.gdp += 8;
        } else {
          this.shockwaves.push({ x: sh.to.x, y: sh.to.y, r: 0.3, maxR: 5, color: '#f97316', alpha: 0.85 });
          for (const e of this.getEntitiesInRadius(sh.to.x, sh.to.y, 7)) if (e.nationId === sh.nationB) e.hp -= 55;
          GM.Audio.playExplosion(false);
        }
      } else keptShips.push(sh);
    }
    this.ships = keptShips;

    const keptVeh = [];
    for (const vh of this.vehicles) {
      const spdMult = vh.era >= 8 ? 0.026 : (vh.era >= 6 ? 0.020 : 0.014);
      vh.progress += spdMult;
      vh.x = vh.from.x + (vh.to.x - vh.from.x) * vh.progress;
      vh.y = vh.from.y + (vh.to.y - vh.from.y) * vh.progress;
      if (vh.progress >= 1) {
        const n = this.getNation(vh.nationId);
        if (n) n.gdp += 6 * freeTrade;
      } else keptVeh.push(vh);
    }
    this.vehicles = keptVeh;

    const keptCar = [];
    for (const tr of this.tradeCaravans) {
      tr.progress += 0.015;
      tr.x = tr.fromCity.x + (tr.toCity.x - tr.fromCity.x) * tr.progress;
      tr.y = tr.fromCity.y + (tr.toCity.y - tr.fromCity.y) * tr.progress;
      if (tr.progress >= 1) {
        const nA = this.getNation(tr.nationA), nB = this.getNation(tr.nationB);
        if (nA) { nA.gdp += 18 * freeTrade; nA.science += 4; }
        if (nB) { nB.gdp += 18 * freeTrade; nB.science += 4; }
      } else keptCar.push(tr);
    }
    this.tradeCaravans = keptCar;
  }

  stepAirAndMissiles() {
    const keptAir = [];
    for (const a of this.aircraft) {
      a.life--;
      const dx = a.targetX - a.x, dy = a.targetY - a.y, dist = Math.hypot(dx, dy);
      const spd = a.era >= 6 ? 1.15 : 0.85;
      if (dist > 1.3) {
        a.x += (dx / dist) * spd; a.y += (dy / dist) * spd; a.angle = Math.atan2(dy, dx);
        if (Math.random() < 0.4) this.spawnParticle(a.x, a.y, 'rgba(226,232,240,0.6)', 0, 0, 14, 1.5);
      } else if (!a.bombed) {
        a.bombed = true;
        this.shockwaves.push({ x: a.x, y: a.y, r: 0.3, maxR: 4.8, color: '#fb923c', alpha: 0.85 });
        for (const e of this.getEntitiesInRadius(a.x, a.y, 5)) if (e.nationId !== a.nationId) e.hp -= 48;
        this.world.fire[this.world.idx(Math.floor(a.x), Math.floor(a.y))] = 0.8;
        GM.Audio.playExplosion(false); a.life = 0;
      }
      if (a.life > 0) keptAir.push(a);
    }
    this.aircraft = keptAir;

    const keptMis = [];
    for (const m of this.missiles) {
      m.progress += 0.017;
      if (m.progress > 0.65 && m.progress < 0.70) {
        const defN = this.getNation(m.targetNationId);
        if (defN && defN.techs.has('orbital_def') && Math.random() < 0.55) {
          const mx = m.x1 + (m.x2 - m.x1) * m.progress, my = m.y1 + (m.y2 - m.y1) * m.progress;
          this.shockwaves.push({ x: mx, y: my, r: 0.5, maxR: 7, color: '#22d3ee', alpha: 0.95 });
          this.addChronicle(`🛡️ Escudo Orbital de ${defN.name} interceptou um ICBM!`, '#22d3ee', { x: mx, y: my });
          GM.Audio.playBless(); continue;
        }
      }
      if (m.progress >= 1) this.world.detonate(Math.floor(m.x2), Math.floor(m.y2), 8, 'nuke', this);
      else keptMis.push(m);
    }
    this.missiles = keptMis;
  }

  collapseNation(n, myCities, reason = 'crise interna') {
    const drop = n.era >= 4 ? 2 : (n.era >= 1 ? 1 : 0);
    n.era = Math.max(0, n.era - drop);
    n.science = Math.max(0, GM.ERAS[n.era].techReq);
    n.gdp = Math.round(n.gdp * 0.45);
    n.stability = 55;
    n.collapseTicks = 0;
    n.wars.clear();
    for (const o of this.nations) o.wars.delete(n.id);

    // Fragmenta colônias periféricas em novos Reinos independentes + arruína parte dos prédios!
    for (const c of myCities) {
      if (c.buildings.length > 3) c.buildings.splice(Math.ceil(c.buildings.length * 0.55));
      c.level = Math.max(1, c.level - 2);
      this.shockwaves.push({ x: c.x, y: c.y, r: 0.5, maxR: 12, color: '#ef4444', alpha: 0.9 });
      if (!c.isCapital && this.nations.length < 28 && Math.random() < 0.65) {
        this.triggerRebellion(c);
      }
    }
    const cap = myCities[0];
    this.addChronicle(`🏚️ COLAPSO! ${n.icon} ${n.name} ruiu por ${reason} e retrocedeu para a Era ${GM.ERAS[n.era].name}!`, '#f87171', cap ? { x: cap.x, y: cap.y } : null);
    GM.Audio.playExplosion(true);
  }

  ascendNation(n, myCities) {
    const w = this.world;
    const cap = myCities[0];
    for (const c of myCities) {
      this.shockwaves.push({ x: c.x, y: c.y, r: 0.5, maxR: 18, color: '#fde047', alpha: 0.98 });
      for (let k = 0; k < 18; k++) {
        this.spawnParticle(c.x + (Math.random() - 0.5) * 6, c.y + (Math.random() - 0.5) * 6, '#fde047', (Math.random() - 0.5) * 0.2, -0.45 - Math.random() * 0.3, 45, 3);
      }
      // Santifica o solo ao redor da capital ascendida em Bioma Cristal/Encantado
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = c.x + dx, y = c.y + dy;
          if (w.inBounds(x, y) && w.elevation[w.idx(x, y)] >= w.seaLevel) {
            w.biome[w.idx(x, y)] = (dx * dx + dy * dy <= 6) ? GM.BIOMES.CRYSTAL.id : GM.BIOMES.ENCHANTED.id;
            w.cityOwner[w.idx(x, y)] = -1;
          }
        }
      }
      w.markDirtyRect(c.x - 5, c.y - 5, c.x + 5, c.y + 5);
    }
    // Registra no Hall de Civilizações Ascendidas e eleva os cidadãos (exceto Avatar 3D)
    const yrLbl = w.year < 0 ? `${Math.abs(w.year)} a.C.` : `${w.year} d.C.`;
    this.departedNations.unshift({
      name: n.name, icon: n.icon, color: n.color, eraName: GM.ERAS[n.era].name,
      pop: n.pop || 0, year: yrLbl, fate: '✨ Ascendeu ao Plano Celestial'
    });
    this.entities = this.entities.filter(e => e.nationId !== n.id || e.isAvatar);
    this.cities = this.cities.filter(c => c.nationId !== n.id);
    for (const o of this.nations) o.wars.delete(n.id);
    this.addChronicle(`✨ ASCENSÃO! ${n.icon} ${n.name} transcendeu a matéria e ascendeu a um Plano Superior de Luz!`, '#fde047', cap ? { x: cap.x, y: cap.y } : null);
    GM.Audio.playEraUp();
  }

  exodusNation(n, myCities, reason = 'exploração galáctica') {
    const w = this.world;
    const cap = myCities[0];
    for (const c of myCities) {
      // Lança Arcas Estelares / Foguetes subindo ao espaço no mapa!
      this.starships.push({ x: c.x, y: c.y, vy: -0.22, altitude: 0, color: n.color, name: n.name, life: 110 });
      this.shockwaves.push({ x: c.x, y: c.y, r: 0.5, maxR: 15, color: '#38bdf8', alpha: 0.95 });
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const x = c.x + dx, y = c.y + dy;
          if (w.inBounds(x, y) && w.cityOwner[w.idx(x, y)] === n.id) w.cityOwner[w.idx(x, y)] = -1;
        }
      }
    }
    const yrLbl = w.year < 0 ? `${Math.abs(w.year)} a.C.` : `${w.year} d.C.`;
    this.departedNations.unshift({
      name: n.name, icon: n.icon, color: n.color, eraName: GM.ERAS[n.era].name,
      pop: n.pop || 0, year: yrLbl, fate: `🚀 Saiu do Planeta (${reason})`
    });
    this.entities = this.entities.filter(e => e.nationId !== n.id || e.isAvatar);
    this.cities = this.cities.filter(c => c.nationId !== n.id);
    for (const o of this.nations) o.wars.delete(n.id);
    this.addChronicle(`🚀 ÊXODO ESTELAR! ${n.icon} ${n.name} construiu Arcas Estelares e saiu do planeta (${reason})!`, '#38bdf8', cap ? { x: cap.x, y: cap.y } : null);
    GM.Audio.playEraUp();
  }

  stepVisualFX() {
    this.particles = this.particles.filter(p => { p.x += p.vx; p.y += p.vy; return --p.life > 0; });
    this.projectiles = this.projectiles.filter(p => --p.life > 0);
    this.shockwaves = this.shockwaves.filter(s => { s.r += (s.maxR - s.r) * 0.16 + 0.12; s.alpha *= 0.91; return s.alpha > 0.04 && s.r < s.maxR; });
    this.battleEffects = (this.battleEffects || []).filter(b => --b.life > 0);
    this.starships = this.starships.filter(st => {
      st.altitude += 0.9 + st.altitude * 0.035;
      if (Math.random() < 0.85) this.spawnParticle(st.x + (Math.random() - 0.5) * 0.6, st.y - st.altitude * 0.15, '#fb923c', (Math.random() - 0.5) * 0.12, 0.25, 18, 2.8);
      return --st.life > 0;
    });
  }

  spawnBattleEffect(kind, x, y, color = '#ef4444', angle = 0) {
    if (!this.battleEffects) this.battleEffects = [];
    if (kind === 'clash') {
      const existing = this.battleEffects.find(b => b.kind === 'clash' && Math.hypot(b.x - x, b.y - y) < 8);
      if (existing) { existing.life = Math.max(existing.life, 42); return; }
    }
    if (this.battleEffects.length >= 90) return;
    const maxLife = kind === 'clash' ? 42 : (kind === 'boom' ? 18 : 12);
    this.battleEffects.push({ kind, x, y, color, angle, life: maxLife, maxLife });
  }

  spawnParticle(x, y, color, vx, vy, life, size = 2) {
    if (this.particles.length >= GM.CONFIG.MAX_PARTICLES) return;
    this.particles.push({ x, y, color, vx, vy, life, maxLife: life, size });
  }

  serialize() {
    const w = this.world;
    return JSON.stringify({
      version: 4,
      world: {
        w: w.w, h: w.h, year: w.year, month: w.month, co2: w.co2, ash: w.ash,
        sunIntensity: w.sunIntensity, seaOffset: w.seaOffset, baseSea: w.baseSea, seaLevel: w.seaLevel,
        globalTemp: w.globalTemp, worldAgeIdx: w.worldAgeIdx, autoAge: w.autoAge, laws: w.laws, seed: w.seed,
        monoliths: w.monoliths, volcanoes: w.volcanoes, history: w.history,
        elevation: Array.from(w.elevation), moisture: Array.from(w.moisture),
        biome: Array.from(w.biome), biomeLock: Array.from(w.biomeLock),
        ores: Array.from(w.ores), farms: Array.from(w.farms),
        walls: Array.from(w.walls), roads: Array.from(w.roads), cityOwner: Array.from(w.cityOwner)
      },
      nations: this.nations.map(n => ({ ...n, techs: Array.from(n.techs), wars: Array.from(n.wars), allies: Array.from(n.allies) })),
      cities: this.cities, villages: this.villages, corporations: this.corporations,
      activeResolutions: Array.from(this.activeResolutions),
      subspecies: GM.Genetics.subspeciesList,
      entities: this.entities.slice(0, 800).map(e => ({
        id: e.id, speciesId: e.speciesId, x: e.x, y: e.y, subspeciesId: e.subspeciesId, nationId: e.nationId,
        cityId: e.cityId, name: e.name, clanName: e.clanName, role: e.role, age: e.age, hp: e.hp,
        kills: e.kills, level: e.level, qi: e.qi, realm: e.realm, traits: e.traits, blessed: e.blessed,
        isRuler: e.isRuler, parentId: e.parentId, parentName: e.parentName,
        parent2Id: e.parent2Id, parent2Name: e.parent2Name, generation: e.generation,
        isHybrid: e.isHybrid, hybridLabel: e.hybridLabel, isProdigy: e.isProdigy,
        prodigyTitle: e.prodigyTitle, iqBase: e.iqBase, inventions: e.inventions, memories: e.memories,
        blessings: e.blessings, isTransmigrator: e.isTransmigrator, transOrigin: e.transOrigin, subraceName: e.subraceName,
        favorite: !!e.favorite
      })),
      chronicle: this.chronicle.slice(0, 50)
    });
  }

  deserialize(jsonStr) {
    const d = JSON.parse(jsonStr);
    if (!d || !d.world) throw new Error('Arquivo de mundo inválido');
    this.reset();
    const w = this.world, sw = d.world;
    w.year = sw.year; w.month = sw.month || 0; w.co2 = sw.co2; w.ash = sw.ash; w.sunIntensity = sw.sunIntensity;
    w.seaOffset = sw.seaOffset; w.baseSea = sw.baseSea || 0.28; w.seaLevel = sw.seaLevel; w.globalTemp = sw.globalTemp;
    w.worldAgeIdx = sw.worldAgeIdx; w.autoAge = sw.autoAge; w.laws = { ...GM.DEFAULT_LAWS, ...(sw.laws || {}) };
    w.seed = sw.seed; w.monoliths = sw.monoliths || []; w.volcanoes = sw.volcanoes || []; w.history = sw.history || [];
    if (sw.elevation.length === w.size) {
      w.elevation.set(sw.elevation); w.moisture.set(sw.moisture); w.biome.set(sw.biome);
      w.biomeLock.set(sw.biomeLock); w.ores.set(sw.ores || []); w.farms.set(sw.farms || []);
      w.walls.set(sw.walls || []); w.roads.set(sw.roads || []); w.cityOwner.set(sw.cityOwner || []);
    }
    w.fire.fill(0); w.radiation.fill(0); w.pollution.fill(0);
    w.markFullDirty();

    GM.Genetics.subspeciesList = d.subspecies || [];
    GM.Genetics.nextSubId = GM.Genetics.subspeciesList.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    this.nations = (d.nations || []).map(n => ({ ...n, techs: new Set(n.techs || []), wars: new Set(n.wars || []), allies: new Set(n.allies || []) }));
    this.nextNationId = this.nations.reduce((m, n) => Math.max(m, n.id), 0) + 1;
    this.cities = d.cities || []; this.nextCityId = this.cities.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    this.villages = d.villages || []; this.nextVillageId = this.villages.reduce((m, v) => Math.max(m, v.id), 0) + 1;
    this.corporations = d.corporations || [];
    this.activeResolutions = new Set(d.activeResolutions || []);
    this.chronicle = d.chronicle || [];

    for (const se of (d.entities || [])) {
      const sub = GM.Genetics.subspeciesList.find(s => s.id === se.subspeciesId) || GM.Genetics.getOrCreateBase(se.speciesId, 4);
      const e = this.spawnEntity(se.speciesId, se.x, se.y, sub, se.nationId);
      if (e) {
        Object.assign(e, se);
        const n = this.getNation(e.nationId);
        e.recalcStats(n ? n.era : 0);
        e.hp = Math.min(e.maxHp, se.hp || e.maxHp);
        this.syncGenealogyNode(e);
      }
    }
    this.rebuildSpatialGrid();
    w.updateClimate(true);
    this.addChronicle('💾 Mundo carregado com sucesso!', '#38bdf8');
  }
};
