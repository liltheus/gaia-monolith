// ============================================================================
// GAIA MONOLITH v4.0 — Entidades: 50 DNAs, Cultivo de Qi (9 Reinos),
// Árvore Genealógica (Pais/Filhos/Dinastia) e Habilidades de Mutação
// ============================================================================

window.GM = window.GM || {};

GM.nextEntityId = 1;

GM.Entity = class Entity {
  constructor(speciesId, x, y, subspecies, nationId = -1, lang = null) {
    const sp = GM.SPECIES[speciesId];
    this.id = GM.nextEntityId++;
    this.speciesId = speciesId;
    this.sapient = sp.sapient;
    this.hostile = !!sp.hostile;
    this.boss = !!sp.boss;
    this.subspeciesId = subspecies.id;
    this.subspeciesName = subspecies.name;
    this.subraceName = subspecies.subraceName || '';
    this.traits = [...subspecies.traits];
    this.blessings = []; // até 3 Bênçãos Divinas simultâneas!
    this.isTransmigrator = false;
    this.transOrigin = null;
    this.color = subspecies.color;
    this.skinColor = subspecies.skinColor || sp.color;
    this.icon = sp.icon;
    this.isHybrid = !!subspecies.isHybrid;
    this.hybridSpecies = subspecies.hybridSpecies ? [...subspecies.hybridSpecies] : null;
    this.hybridLabel = subspecies.hybridLabel || null;

    this.name = GM.randName(false, lang);
    this.clanName = this.sapient ? ('Clã ' + GM.randName(false, lang)) : '';
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.loverId = null;
    this.loverName = null;
    this.inhibitedNeurons = new Set();
    this.boostedNeurons = new Set();

    // Genealogia (Árvore Genealógica real — com suporte a 2 pais para Raças Mistas!)
    this.parentId = null;
    this.parentName = null;
    this.parent2Id = null;
    this.parent2Name = null;
    this.childrenIds = [];
    this.generation = 1;
    this.birthYear = 0;

    // Capacidade Neural, QI & Prodígios/Gênios
    this.iqBase = this.sapient ? Math.round(90 + Math.random() * 34) : Math.round(35 + Math.random() * 25);
    this.iq = this.iqBase;
    this.isProdigy = false;
    this.prodigyTitle = '';
    this.inventions = [];
    this.eurekaCooldown = 60 + Math.floor(Math.random() * 90);

    // Cultivo de Qi (9 Reinos Xianxia!)
    this.qi = 0;
    this.realm = 0; // 0 = Mortal .. 8 = Imortal Ascenso
    this.phoenixUsed = false;
    this.timeImmune = false;

    this.nationId = nationId;
    this.cityId = -1;
    this.role = this.boss ? 'chefe' : (this.hostile ? 'infectado' : (this.sapient ? this.pickRole() : 'fauna'));
    this.age = 0;
    this.maxAge = 165 + Math.random() * 95;
    this.lifeAwakenings = 0;
    this.lifeXp = { combat: 0, study: 0, craft: 0, spirit: 0, social: 0 };
    this.neuralMode = '🕊️ Progresso';
    this.mood = 74 + Math.random() * 20;
    this.kills = 0;
    this.level = 1;
    this.infected = false;
    this.zombieVirus = false;
    this.mad = false;
    this.blessed = false;
    this.isRuler = false;
    this.isAvatar = false;
    this.inWater = false;

    this.brain = {
      sobreviver: 0.15, explorar: 0.30, construir: 0.15, pesquisar: 0.12, guerrear: 0.08,
      socializar: 0.18, cultivar: 0.10, criar: 0.10, ambicionar: 0.10, relacionar: 0.16
    };
    this.intent = 'explorar';
    this.secondaryIntent = 'socializar';
    this.thought = 'Observando o mundo ao redor...';
    this.subthoughts = ['Avaliando o terreno e o horizonte...', 'Sintonizando pensamentos iniciais.'];
    this.memories = [];
    this.speechTimer = 0;
    this.speechText = '';

    this.recalcStats(0);
    this.hp = this.maxHp;
    this.atkCooldown = 0;
    this.breedCooldown = 65 + Math.random() * 75;
    this.aiTimer = Math.floor(Math.random() * 14);
    this.targetX = x;
    this.targetY = y;
  }

  pickRole() {
    const r = Math.random();
    if (r < 0.30) return 'construtor';
    if (r < 0.58) return 'soldado';
    if (r < 0.80) return 'cientista';
    return 'mercador';
  }

  hasTrait(id) { return this.traits.includes(id); }

  addTrait(id) {
    if (!this.traits.includes(id) && GM.TRAITS[id]) {
      this.traits.push(id);
      if (id === 'chrono_blood') this.timeImmune = true;
      this.recalcStats(this.lastEra || 0);
      return true;
    }
    return false;
  }

  removeTrait(id) {
    const idx = this.traits.indexOf(id);
    if (idx >= 0) {
      this.traits.splice(idx, 1);
      this.recalcStats(this.lastEra || 0);
      return true;
    }
    return false;
  }

  getRealm() {
    return GM.CULTIVATION_REALMS[this.realm] || GM.CULTIVATION_REALMS[0];
  }

  getLifeStage() {
    if (!this.sapient) return this.age < 4 ? 'Filhote' : 'Adulto';
    if (this.age < 13) return 'Criança';
    if (this.age < 18) return 'Jovem';
    if (this.age < 60) return 'Adulto';
    return 'Ancião';
  }

  // Despertar orgânico de talentos ao longo da vida conforme experiências reais!
  checkLifeAwakening(sim, nation) {
    if (!this.sapient || this.hostile || this.age < 14 || this.lifeAwakenings >= 3) return;
    const xp = this.lifeXp;
    let domain = null;
    if (xp.combat >= 14)      { domain = 'combat'; xp.combat = 0; }
    else if (xp.study >= 16)  { domain = 'study';  xp.study = 0; }
    else if (xp.craft >= 16)  { domain = 'craft';  xp.craft = 0; }
    else if (xp.spirit >= 16) { domain = 'spirit'; xp.spirit = 0; }
    else if (xp.social >= 18) { domain = 'social'; xp.social = 0; }
    if (!domain) return;

    const pools = {
      combat: ['hardy', 'hunter', 'swordmaster', 'iron_will', 'berserker', 'shadow_blade', 'dragon_heart'],
      study:  ['scholar', 'inventor', 'alchemist', 'archmage', 'telepath', 'sage_mind'],
      craft:  ['artisan', 'miner', 'farmer', 'architect', 'runesmith', 'sailor'],
      spirit: ['stoic', 'spirit_root', 'prophet', 'crystalline', 'heavenly_body', 'primordial_qi'],
      social: ['charismatic', 'noble_blood', 'strategist', 'polyglot', 'empath', 'king_aura'],
    };
    const candidates = pools[domain].filter(tk => !this.hasTrait(tk));
    if (candidates.length === 0) return;

    // Pondera pela raridade (talentos Comuns/Raros despertam mais fácil; Lendários/Míticos são mais raros!)
    let totalW = 0;
    for (const k of candidates) totalW += (GM.RARITIES[GM.TRAITS[k].rarity || 'common']?.weight || 10);
    let r = Math.random() * totalW, chosen = candidates[0];
    for (const k of candidates) {
      r -= (GM.RARITIES[GM.TRAITS[k].rarity || 'common']?.weight || 10);
      if (r <= 0) { chosen = k; break; }
    }

    if (this.addTrait(chosen)) {
      this.lifeAwakenings++;
      const tr = GM.TRAITS[chosen];
      const rar = GM.RARITIES[tr.rarity || 'common'];
      this.addMemory(`✨ Despertou talento: ${tr.icon} ${tr.name} (${rar.name})`);
      this.say(`✨ ${tr.name}!`, 52);
      if (domain === 'study' && !this.isProdigy && (tr.rarity === 'legendary' || Math.random() < 0.14) && sim.world.laws.prodigies !== false) {
        this.makeProdigy(sim, nation, false);
      } else if (tr.rarity === 'legendary' || tr.rarity === 'mythic') {
        sim.shockwaves.push({ x: this.x, y: this.y, r: 0.3, maxR: 4.5, color: rar.color, alpha: 0.85 });
        sim.addChronicle(`✨ TALENTO! ${this.name}${nation ? ' (' + nation.name + ')' : ''} despertou ${tr.icon} ${tr.name} (${rar.name}) aos ${Math.floor(this.age)} anos!`, rar.color, { x: this.x, y: this.y, entityId: this.id });
      }
      sim.syncGenealogyNode(this);
    }
  }

  recalcStats(eraIdx = 0) {
    this.lastEra = eraIdx;
    const sp = GM.SPECIES[this.speciesId];
    const era = GM.ERAS[eraIdx] || GM.ERAS[0];
    const realm = this.getRealm();
    let hpM = 1, atkM = 1, spdM = 1, sciM = 1, qiM = 1;
    for (const t of this.traits) {
      const tr = GM.TRAITS[t];
      if (!tr) continue;
      hpM *= tr.hpMult; atkM *= tr.atkMult; spdM *= tr.spdMult; sciM *= tr.sciMult;
      qiM *= (tr.qiMult || 1);
    }
    // Multiplicadores das 10 Bênçãos Divinas!
    let blessIq = 0;
    for (const bid of (this.blessings || [])) {
      const bl = GM.BLESSINGS && GM.BLESSINGS[bid];
      if (!bl) continue;
      hpM *= bl.hpMult; atkM *= bl.atkMult; spdM *= bl.spdMult; sciM *= bl.sciMult; qiM *= bl.qiMult;
      if (bl.iqBonus) blessIq += bl.iqBonus;
      if (bl.timeImmune) this.timeImmune = true;
    }
    const lvMult = 1 + (this.level - 1) * 0.14;
    const oldMax = this.maxHp || 100;
    this.maxHp = Math.round((sp.baseHp + (this.sapient ? era.hpBonus : 0)) * hpM * realm.hpMult * lvMult * (this.blessed ? 1.25 : 1));
    this.atk   = Math.round((sp.baseAtk + (this.sapient ? era.atkBonus : 0)) * atkM * realm.atkMult * lvMult * (this.blessed ? 1.2 : 1));
    this.speed = sp.baseSpd * spdM * realm.spdMult * (this.blessed ? 1.15 : 1);
    this.sciPower = sp.baseSci * sciM * (this.isProdigy ? 1.65 : 1.0) * (this.isTransmigrator ? 1.85 : 1.0);
    this.qiRate = qiM * (this.isProdigy ? 1.25 : 1.0);

    // Recalcula QI (Capacidade Neural) dinamicamente conforme traços, bênçãos, cultivo, prodígio e transmigrado
    let iqBonus = blessIq;
    if (this.hasTrait('genius')) iqBonus += 34;
    if (this.hasTrait('sage_mind')) iqBonus += 42;
    if (this.hasTrait('transmigrator')) iqBonus += 48;
    if (this.hasTrait('system_host')) iqBonus += 30;
    if (this.hasTrait('scholar')) iqBonus += 18;
    if (this.hasTrait('inventor')) iqBonus += 20;
    if (this.hasTrait('telepath')) iqBonus += 16;
    if (this.hasTrait('quantum')) iqBonus += 22;
    if (this.hasTrait('overclocked')) iqBonus += 26;
    if (this.hasTrait('strategist') || this.hasTrait('alchemist')) iqBonus += 12;
    if (this.isHybrid) iqBonus += 6;
    if (this.isProdigy) iqBonus += 22;
    this.iq = Math.min(320, Math.round((this.iqBase || 100) + iqBonus + this.realm * 5));

    if (this.hp) this.hp = Math.min(this.maxHp, this.hp + Math.max(0, this.maxHp - oldMax));
  }

  hasBlessing(id) { return (this.blessings || []).includes(id); }

  addBlessing(blessId, world = null, sim = null) {
    const bl = GM.BLESSINGS && GM.BLESSINGS[blessId];
    if (!bl) return false;
    if (!this.blessings) this.blessings = [];
    if (!this.blessings.includes(blessId)) {
      this.blessings.push(blessId);
      if (this.blessings.length > 4) this.blessings.shift();
    }
    this.blessed = true;
    this.infected = false; this.zombieVirus = false; this.mad = false;
    this.mood = 100;
    if (blessId === 'bless_time') { this.addTrait('chrono_blood'); this.age = Math.max(16, this.age * 0.5); }
    if (blessId === 'bless_phoenix') { this.addTrait('phoenix_soul'); this.addTrait('immortal'); }
    if (blessId === 'bless_war') this.level = Math.min(15, this.level + 2);
    if (blessId === 'bless_wisdom' && !this.isProdigy && Math.random() < 0.5) this.makeProdigy(sim, null, true);
    if (blessId === 'bless_ascension') {
      const leg = GM.Genetics.pickWeightedTrait(this.traits, 'legendary');
      if (leg) this.addTrait(leg);
      if (world && sim && this.realm < GM.CULTIVATION_REALMS.length - 1) {
        this.qi = Math.max(this.qi, GM.CULTIVATION_REALMS[this.realm + 1].qiReq);
        this.attemptBreakthrough(world, sim);
      }
    }
    this.recalcStats(this.lastEra || 0);
    this.hp = this.maxHp;
    this.addMemory(`${bl.icon} Recebeu ${bl.name}`);
    this.say(`${bl.icon} ${bl.name}!`, 55);
    return true;
  }

  makeTransmigrator(sim, nation = null, silent = false) {
    if (this.isTransmigrator || !this.sapient) return;
    const orig = GM.TRANSMIGRATOR_ORIGINS[Math.floor(Math.random() * GM.TRANSMIGRATOR_ORIGINS.length)];
    this.isTransmigrator = true;
    this.transOrigin = orig;
    this.iqBase = Math.max(this.iqBase, Math.round(145 + Math.random() * 40));
    this.addTrait('transmigrator');
    if (Math.random() < 0.65) this.addTrait('system_host');
    if (orig.bonusTrait) this.addTrait(orig.bonusTrait);
    const rareOrLeg = GM.Genetics.pickWeightedTrait(this.traits, 'legendary');
    if (rareOrLeg) this.addTrait(rareOrLeg);
    this.recalcStats(nation ? nation.era : (this.lastEra || 0));
    this.hp = this.maxHp;
    this.addMemory(`🌀 Transmigrou de ${orig.world} (${orig.job})`);
    this.thought = orig.thoughts[0];
    this.say('🌀 Outro Mundo?!', 65);
    if (sim) {
      sim.shockwaves.push({ x: this.x, y: this.y, r: 0.4, maxR: 7, color: '#f43f5e', alpha: 0.95 });
      sim.syncGenealogyNode(this);
      if (!silent) {
        const n = nation || (this.nationId >= 0 ? sim.getNation(this.nationId) : null);
        sim.addChronicle(`🌀 TRANSMIGRADO! ${this.name} (${orig.job} de ${orig.world}) despertou${n ? ' em ' + n.name : ''} com Sistema e QI ${this.iq}!`, '#fb7185', { x: this.x, y: this.y, entityId: this.id });
      }
    }
  }

  addMemory(text) {
    if (!text) return;
    if (this.memories[0] === text) return;
    this.memories.unshift(text);
    if (this.memories.length > 4) this.memories.pop();
  }

  makeProdigy(sim, nation = null, silent = false) {
    if (this.isProdigy || !this.sapient) return;
    const arch = GM.GENIUS_ARCHETYPES[Math.floor(Math.random() * GM.GENIUS_ARCHETYPES.length)];
    this.isProdigy = true;
    this.prodigyTitle = arch.title;
    this.iqBase = Math.max(this.iqBase, Math.round(135 + Math.random() * 35));
    this.addTrait('genius');
    this.addTrait(arch.bonusTrait);
    if (this.role !== 'cientista' && Math.random() < 0.65) this.role = 'cientista';
    this.recalcStats(nation ? nation.era : (this.lastEra || 0));
    this.hp = this.maxHp;
    this.addMemory(`💡 Despertou como ${arch.title} (QI ${this.iq})`);
    this.say(`💡 Prodígio!`, 55);
    if (sim) {
      sim.shockwaves.push({ x: this.x, y: this.y, r: 0.3, maxR: 5.5, color: '#38bdf8', alpha: 0.85 });
      sim.syncGenealogyNode(this);
      if (!silent) {
        const n = nation || (this.nationId >= 0 ? sim.getNation(this.nationId) : null);
        sim.addChronicle(`💡 GÊNIO! Nasceu ${this.name} (${arch.title}, QI ${this.iq})${this.isHybrid ? ' · Raça Mista' : ''}${n ? ' em ' + n.name : ''}!`, '#38bdf8', { x: this.x, y: this.y, entityId: this.id });
      }
    }
  }

  say(text, duration = 48) {
    this.speechText = text;
    this.speechTimer = duration;
  }

  attemptBreakthrough(world, sim) {
    if (this.realm >= GM.CULTIVATION_REALMS.length - 1) return;
    const nextR = GM.CULTIVATION_REALMS[this.realm + 1];
    // Tribulação Celestial ao romper para os 2 últimos reinos!
    if (nextR.id >= 7) {
      sim.triggerTribulationBolt(this, world, true);
      if (this.hp <= 0) return;
    }
    this.realm++;
    this.recalcStats(this.lastEra || 0);
    this.hp = this.maxHp;
    this.mood = 100;
    const r = this.getRealm();
    this.say(`${r.icon} Rompi: ${r.name}!`, 65);
    sim.shockwaves.push({ x: this.x, y: this.y, r: 0.4, maxR: 6 + this.realm, color: r.aura || '#facc15', alpha: 0.9 });
    if (this.realm >= 3) {
      const isFirstInWorld = !sim.firstRealmUnlocked.has(this.realm);
      if (isFirstInWorld) sim.firstRealmUnlocked.add(this.realm);
      // Marcos individuais: 1º do planeta naquele Reino, Líder >= Reino 5, ou Imortal Ascenso (Reino 8)
      if (isFirstInWorld || this.realm >= 8 || (this.isRuler && this.realm >= 5)) {
        const n = this.nationId >= 0 ? sim.getNation(this.nationId) : null;
        const prefix = isFirstInWorld ? '🌟 1º DO PLANETA! ' : '☯️ CULTIVO! ';
        sim.addChronicle(`${prefix}${this.name}${n ? ' (' + n.name + ')' : ''} rompeu para ${r.icon} ${r.name}!`, r.aura || '#facc15', { x: this.x, y: this.y, entityId: this.id });
        if (isFirstInWorld || this.realm >= 8) GM.Audio.playEraUp();
      }
    }
    sim.syncGenealogyNode(this);
  }

  step(world, sim) {
    // Salva posição anterior para interpolação sub-frame ultra-fluida no zoom (60-144 FPS!)
    this.prevX = this.x;
    this.prevY = this.y;

    // Alma da Fênix renasce das cinzas 1 vez!
    if (this.hp <= 0 && this.hasTrait('phoenix_soul') && !this.phoenixUsed) {
      this.phoenixUsed = true;
      this.hp = Math.round(this.maxHp * 0.78);
      this.say('🔥 Renasci das cinzas!', 65);
      sim.shockwaves.push({ x: this.x, y: this.y, r: 0.5, maxR: 7, color: '#f97316', alpha: 0.95 });
      GM.Audio.playBless();
    }

    if (this.hp <= 0) {
      this.onDeath(world, sim);
      return false;
    }
    if (this.speechTimer > 0) this.speechTimer--;
    if (this.atkCooldown > 0) this.atkCooldown--;
    if (this.breedCooldown > 0) this.breedCooldown--;
    if (this.eurekaCooldown > 0) this.eurekaCooldown--;

    const realmObj = this.getRealm();
    const isImmortal = this.hasTrait('immortal') || this.hasTrait('eternal_emperor') || this.hasBlessing('bless_phoenix') || realmObj.immortal;

    if (world.laws.oldAge && !isImmortal && !this.isAvatar && !this.boss && this.speciesId !== 'zombie') {
      // Reinos mais altos vivem muito mais tempo!
      const lifeExt = 1 + this.realm * 0.8;
      this.age += 0.042 / lifeExt;
      if (this.age > this.maxAge) {
        this.hp = 0;
        this.onDeath(world, sim);
        return false;
      }
    } else if (!this.isAvatar && !this.boss && this.age < 25) {
      // Mesmo Imortais crescem de criança até a fase adulta (25 anos)!
      this.age += 0.042;
    }

    if (this.hasTrait('regen') || this.hasTrait('swift_heal') || this.hasBlessing('bless_moon') || this.hasBlessing('bless_gaia') || this.blessed || this.realm >= 2 || (this.hasTrait('photosynth') && world.globalTemp > 10)) {
      this.hp = Math.min(this.maxHp, this.hp + 0.48 + this.realm * 0.25);
    }

    const tx = Math.max(0, Math.min(world.w - 1, Math.floor(this.x)));
    const ty = Math.max(0, Math.min(world.h - 1, Math.floor(this.y)));
    const ti = world.idx(tx, ty);
    const biomeId = world.biome[ti];
    const biome = GM.BIOME_BY_ID[biomeId];
    const nation = this.nationId >= 0 ? sim.getNation(this.nationId) : null;

    // Cultivo passivo de Qi!
    if (world.laws.cultivation && this.sapient && !this.hostile && this.realm < GM.CULTIVATION_REALMS.length - 1) {
      const canCultivate = this.hasTrait('spirit_root') || this.hasTrait('heavenly_body') || this.realm > 0 || biome.qi >= 0.45 || (nation && nation.religion?.id === 'dao_heaven');
      if (canCultivate) {
        const relBoost = (nation && nation.religion?.id === 'dao_heaven') ? 1.5 : 1.0;
        const ageBoost = (world.getAge().id === 'moon' || world.getAge().id === 'wonders') ? 1.5 : 1.0;
        const councilBoost = sim.activeResolutions.has('space_pact') ? 1.3 : 1.0;
        this.qi += (0.14 + biome.qi * 0.55) * (this.qiRate || 1) * relBoost * ageBoost * councilBoost;
        const nextReq = GM.CULTIVATION_REALMS[this.realm + 1].qiReq;
        if (this.qi >= nextReq) this.attemptBreakthrough(world, sim);
      }
    }

    const canFly = this.hasTrait('winged') || this.hasTrait('celestial_wings') || this.hasTrait('astral_body') || this.hasBlessing('bless_wind') || this.boss || realmObj.canFly;
    const canSwim = this.hasTrait('amphibious') || this.hasTrait('leviathan');
    this.inWater = biome.water && !canFly;

    if (biome.water && !canFly && !canSwim) {
      this.hp -= 1.2;
      this.mood = Math.max(0, this.mood - 1);
      for (let r = 1; r <= 7; r++) {
        let escaped = false;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const lx = Math.floor(this.x + Math.cos(ang) * r);
          const ly = Math.floor(this.y + Math.sin(ang) * r);
          if (world.inBounds(lx, ly) && GM.BIOME_BY_ID[world.biome[world.idx(lx, ly)]].walkable) {
            this.targetX = lx + 0.5; this.targetY = ly + 0.5;
            escaped = true; break;
          }
        }
        if (escaped) break;
      }
    }

    if (biomeId === GM.BIOMES.GREY_GOO.id && !canFly) this.hp -= 14;
    if ((world.fire[ti] > 0.25 || biomeId === GM.BIOMES.LAVA.id) && !this.hasTrait('fireproof') && !this.hasTrait('astral_body') && !this.hasBlessing('bless_sun') && !canFly) {
      this.hp -= (biomeId === GM.BIOMES.LAVA.id ? 9 : 2.8);
    }
    if (world.radiation[ti] > 0.2 && !this.hasTrait('toxic') && !this.hasTrait('cybernetic') && !this.hasTrait('astral_body')) {
      this.hp -= world.radiation[ti] * 2.2;
      if (Math.random() < 0.015) this.addTrait('toxic');
    }

    if (biomeId === GM.BIOMES.ENCHANTED.id || biomeId === GM.BIOMES.CANDY.id || biomeId === GM.BIOMES.SAKURA.id) {
      this.mood = Math.min(100, this.mood + 0.5);
    } else if (biomeId === GM.BIOMES.CORRUPTED.id) {
      this.mood = Math.max(10, this.mood - 0.5);
      if (Math.random() < 0.0015 && !isImmortal) this.zombieVirus = true;
    }

    if (this.hasTrait('stoic') || this.hasTrait('iron_will')) this.mad = false;

    if (this.infected || this.zombieVirus) {
      if (this.infected && !this.hasTrait('toxic') && !isImmortal) {
        this.hp -= 1.2;
        if (Math.random() < 0.008) this.infected = false;
      }
      if (this.zombieVirus && this.speciesId !== 'zombie' && !isImmortal) this.hp -= 0.7;
      if (Math.random() < 0.12) {
        const other = sim.findNearestEntity(this.x, this.y, 2.8, e => e.id !== this.id && !e.boss);
        if (other && !other.hasTrait('toxic') && !other.hasTrait('immortal')) {
          if (this.infected) other.infected = true;
          if (this.zombieVirus) other.zombieVirus = true;
        }
      }
    }

    if (this.isAvatar) return this.hp > 0;

    if (this.followingAvatar && sim.avatar.active && sim.avatar.entity) {
      const av = sim.avatar.entity;
      if (Math.hypot(av.x - this.x, av.y - this.y) > 2.2) {
        const ang = Math.atan2(av.y - this.y, av.x - this.x);
        this.targetX = av.x - Math.cos(ang) * 1.6;
        this.targetY = av.y - Math.sin(ang) * 1.6;
        this.thought = 'Seguindo você na expedição!';
      }
    }

    if (this.speciesId === 'dragon') { this.stepDragon(world, sim); return this.hp > 0; }

    if (this.migratingTo) {
      const m = this.migratingTo;
      this.targetX = m.x;
      this.targetY = m.y;
      this.thought = `Migrando para ${m.toNationName}...`;
      m.ticksLeft = (m.ticksLeft || 200) - 1;
      const md = Math.hypot(m.x - this.x, m.y - this.y);
      if (md < 5.5 || m.ticksLeft <= 0) {
        if (md >= 5.5 && m.ticksLeft <= 0) {
          this.x = m.x + (Math.random() - 0.5) * 3;
          this.y = m.y + (Math.random() - 0.5) * 3;
        }
        const destNat = sim.getNation(m.nationId);
        if (destNat) {
          this.nationId = destNat.id;
          this.cityId = m.cityId;
          this.clanName = destNat.clanName;
          this.addMemory(`Migrou de ${m.fromNationName} para ${destNat.name}`);
          this.thought = `Começando nova vida em ${destNat.name}!`;
          this.say('🏡 Novo Lar!', 45);
          sim.syncGenealogyNode(this);
        }
        this.migratingTo = null;
      }
    } else {
      this.aiTimer--;
      if (this.aiTimer <= 0) {
        this.aiTimer = 9 + Math.floor(Math.random() * 9);
        GM.Genetics.evaluateBrain(this, world, sim);
        this.chooseAction(world, sim, nation);
        this.checkLifeAwakening(sim, nation);
      }
    }

    const dx = this.targetX - this.x, dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.25) {
      const roadBoost = world.roads[ti] > 0 ? (1 + world.roads[ti] * 0.22) : 1;
      const waterSlow = biome.water ? (canFly ? 1.15 : (canSwim ? 0.78 : 0.45)) : 1;
      const spd = 0.20 * this.speed * roadBoost * waterSlow;
      const nx = this.x + (dx / dist) * spd, ny = this.y + (dy / dist) * spd;
      const ntx = Math.max(0, Math.min(world.w - 1, Math.floor(nx)));
      const nty = Math.max(0, Math.min(world.h - 1, Math.floor(ny)));
      const nb = GM.BIOME_BY_ID[world.biome[world.idx(ntx, nty)]];

      const allowWaterStep = (canSwim && (nb.id === GM.BIOMES.SHALLOW_WATER.id || nb.id === GM.BIOMES.CLOSE_OCEAN.id)) || (biome.water && nb.water);
      if (canFly || nb.walkable || allowWaterStep) {
        this.vx = nx - this.x; this.vy = ny - this.y;
        this.x = Math.max(1, Math.min(world.w - 2, nx));
        this.y = Math.max(1, Math.min(world.h - 2, ny));
        if (Math.abs(this.vx) > 0.01) this.facing = this.vx > 0 ? 1 : -1;
      } else {
        this.targetX = this.x + (Math.random() - 0.5) * 6;
        this.targetY = this.y + (Math.random() - 0.5) * 6;
      }
    }

    // Combate com habilidades dos 50 DNAs + Cultivo!
    if (this.atkCooldown <= 0) {
      const enemy = this.findEnemy(sim, nation);
      if (enemy) {
        const d = Math.hypot(enemy.x - this.x, enemy.y - this.y);
        const range = (this.realm >= 4 || (nation && nation.era >= 4)) ? 5.2 : 2.0;
        if (d <= range) {
          this.atkCooldown = 7;
          const techBonus = (nation && nation.techs.has('metallurgy')) ? 1.2 : 1.0;
          const relBonus = (nation && nation.religion) ? (1 + nation.religion.atkBonus) : 1.0;
          const berserk = (this.hasTrait('berserker') && this.hp < this.maxHp * 0.5) ? 1.55 : 1.0;
          const crit = (this.hasTrait('lucky') && Math.random() < 0.28) ? 1.65 : 1.0;
          const dmg = this.atk * techBonus * relBonus * berserk * crit * (0.85 + Math.random() * 0.32);
          enemy.hp -= dmg;

          if (this.hasTrait('blood_lord')) this.hp = Math.min(this.maxHp, this.hp + dmg * 0.45);
          else if (this.hasTrait('vampiric')) this.hp = Math.min(this.maxHp, this.hp + dmg * 0.30);
          if (enemy.hasTrait('thorns'))  this.hp -= dmg * 0.25;
          if ((this.hasTrait('toxic') || this.hasTrait('venomous')) && Math.random() < 0.35) enemy.infected = true;
          if (this.speciesId === 'zombie' && Math.random() < 0.45) enemy.zombieVirus = true;
          if (this.hasTrait('pyromaniac') && Math.random() < 0.3) {
            world.fire[world.idx(Math.floor(enemy.x), Math.floor(enemy.y))] = 0.8;
          }
          if (this.hasTrait('quantum') && Math.random() < 0.25) {
            this.x = Math.max(2, Math.min(world.w - 3, enemy.x + (Math.random() - 0.5) * 2));
            this.y = Math.max(2, Math.min(world.h - 3, enemy.y + (Math.random() - 0.5) * 2));
          }

          const ang = Math.atan2(enemy.y - this.y, enemy.x - this.x);
          if (nation && nation.era >= 4) {
            sim.spawnBattleEffect('boom', enemy.x, enemy.y, '#fb923c', ang);
            sim.spawnParticle(enemy.x, enemy.y, '#94a3b8', (Math.random() - 0.5) * 0.2, -0.18, 16, 2.5);
          } else {
            sim.spawnBattleEffect('slash', (this.x + enemy.x) * 0.5, (this.y + enemy.y) * 0.5, '#fef08a', ang);
            sim.spawnParticle(enemy.x, enemy.y, '#fde047', (Math.random() - 0.5) * 0.3, -0.25, 10, 1.8);
          }
          if (nation && enemy.nationId >= 0 && nation.wars.has(enemy.nationId)) {
            sim.spawnBattleEffect('clash', enemy.x, enemy.y, '#ef4444', 0);
          }

          if (range > 2.2 || this.hasTrait('stormborn') || this.realm >= 3) {
            const pCol = this.hasTrait('stormborn') ? '#60a5fa' : (realmObj.aura || (nation && nation.era >= 6 ? '#22d3ee' : '#facc15'));
            sim.projectiles.push({ x1: this.x, y1: this.y, x2: enemy.x, y2: enemy.y, color: pCol, life: 6 });
          } else {
            sim.spawnParticle(enemy.x, enemy.y, '#ef4444', (Math.random() - 0.5) * 0.25, -0.2, 12, 2);
          }

          if (enemy.hp <= 0) {
            this.kills++;
            this.lifeXp.combat += 5;
            if (this.sapient && world.laws.cultivation) this.qi += 8 + enemy.realm * 18;
            if (this.kills % 3 === 0 && this.level < 12) { this.level++; this.recalcStats(nation ? nation.era : 0); }
            this.mood = Math.min(100, this.mood + 10);
          }
        }
      }
    }

    // Reprodução com IDADE MÍNIMA REAL (18+ anos para sencientes — ZERO crianças tendo filhos!)
    const fertMult = this.hasTrait('fertile') ? 0.55 : 1.0;
    const minBreedAge = this.sapient ? 18 : 3;
    const maxBreedAge = (isImmortal || this.realm >= 3) ? 9999 : (this.sapient ? 65 : 40);
    const canBreedAge = this.age >= minBreedAge && this.age <= maxBreedAge;

    if (!this.hostile && canBreedAge && this.breedCooldown <= 0 && sim.entities.length < GM.CONFIG.MAX_ENTITIES && this.hp > this.maxHp * 0.65 && !biome.water) {
      this.breedCooldown = Math.round((this.sapient ? 132 : 160) * fertMult);
      const nearbySapient = this.sapient
        ? sim.getEntitiesInRadius(this.x, this.y, 18).filter(e => e.id !== this.id && e.sapient && !e.hostile && e.hp > 0 && e.age >= 18)
        : [];
      const nearbySame = this.sapient
        ? nearbySapient.filter(e => e.speciesId === this.speciesId).length + 1
        : sim.countEntitiesNear(this.x, this.y, 14, e => e.speciesId === this.speciesId && e.age >= 3);

      // Procura parceiro pacífico de OUTRA espécie para gerar Raça Mista (Híbrido!)
      let hybridPartner = null;
      if (this.sapient && world.laws.hybrids !== false) {
        const diffPartners = nearbySapient.filter(e => {
          if (e.speciesId === this.speciesId) return false;
          if (nation && e.nationId >= 0 && nation.wars.has(e.nationId)) return false;
          return true;
        });
        if (diffPartners.length > 0 && Math.random() < 0.52) {
          hybridPartner = diffPartners[Math.floor(Math.random() * diffPartners.length)];
        }
      }

      if ((hybridPartner && nearbySapient.length < 28) || (nearbySame >= 2 && nearbySame < 24)) {
        let childSub = null;
        let isNewHybridLine = false;
        let secondParent = null;

        if (hybridPartner) {
          const res = GM.Genetics.getOrCreateHybrid(this, hybridPartner, biomeId);
          childSub = res.sub;
          isNewHybridLine = res.isNew;
          secondParent = hybridPartner;
        } else {
          childSub = GM.Genetics.subspeciesList.find(s => s.id === this.subspeciesId) || GM.Genetics.getOrCreateBase(this.speciesId, biomeId);
          const sameMate = nearbySapient.find(e => e.speciesId === this.speciesId);
          if (sameMate) secondParent = sameMate;
        }

        if (secondParent) {
          this.loverId = secondParent.id;
          this.loverName = secondParent.name;
          secondParent.loverId = this.id;
          secondParent.loverName = this.name;
        }

        const child = sim.spawnEntity(this.speciesId, this.x + (Math.random() - 0.5) * 2, this.y + (Math.random() - 0.5) * 2, childSub, this.nationId, this, secondParent);
        if (child) {
          child.cityId = this.cityId;
          child.clanName = this.clanName;

          // Herança genética real dos DOIS pais!
          for (const t of this.traits) {
            if (Math.random() < 0.55) child.addTrait(t);
          }
          if (secondParent) {
            for (const t of secondParent.traits) {
              if (Math.random() < (hybridPartner ? 0.62 : 0.40)) child.addTrait(t);
            }
          }

          // Mutação rara ponderada pelas 5 Raridades (Comum > Raro > Lendário > Mítico > Único)!
          const mutChance = hybridPartner ? 0.10 : 0.05;
          if (Math.random() < mutChance) {
            const randT = GM.Genetics.pickWeightedTrait(child.traits, 'common');
            if (randT) child.addTrait(randT);
          }

          // Despertar natural raro de Pessoa Transmigrada (Isekai)!
          if (this.sapient && world.laws.transmigrators !== false && Math.random() < 0.009) {
            child.makeTransmigrator(sim, nation, false);
          }

          if (hybridPartner) {
            child.addMemory(`🧬 Nasceu híbrido (${childSub.hybridLabel})`);
            child.say(`🧬 ${childSub.shortHybridName || 'Híbrido'}!`, 48);
            if (isNewHybridLine) {
              sim.addChronicle(`🧬 RAÇA MISTA! Nasceu a nova linhagem híbrida ${childSub.shortHybridName} (${childSub.hybridLabel})${nation ? ' em ' + nation.name : ''}!`, childSub.color, { x: child.x, y: child.y, entityId: child.id });
            }
          }

          // Nascimento Natural de Gênios / Prodígios!
          if (this.sapient && world.laws.prodigies !== false) {
            let geniusChance = 0.045;
            if (this.isProdigy || this.hasTrait('genius') || this.hasTrait('scholar') || this.hasTrait('inventor')) geniusChance += 0.045;
            if (secondParent && (secondParent.isProdigy || secondParent.hasTrait('genius'))) geniusChance += 0.035;
            if (hybridPartner) geniusChance += 0.035; // Vigor Híbrido favorece prodígios!
            if (world.getAge().id === 'wonders') geniusChance += 0.03;
            if (nation && nation.techs.has('genetics_k')) geniusChance += 0.05;
            if (Math.random() < geniusChance) {
              child.makeProdigy(sim, nation, false);
            }
          }

          if (nation) child.recalcStats(nation.era);
          sim.syncGenealogyNode(child);
        }
      }
    }

    return this.hp > 0;
  }

  onDeath(world, sim) {
    sim.markGenealogyDead(this);
    if (this.zombieVirus && this.speciesId !== 'zombie' && !this.boss && sim.entities.length < GM.CONFIG.MAX_ENTITIES) {
      const zsub = GM.Genetics.getOrCreateBase('zombie', GM.BIOMES.CORRUPTED.id);
      const z = sim.spawnEntity('zombie', this.x, this.y, zsub, -1);
      if (z) { z.name = 'Zumbi ' + this.name; z.say('🧟 Brains...!', 40); }
    }
    if (this.isRuler && this.nationId >= 0) {
      const n = sim.getNation(this.nationId);
      if (n) {
        // Prioriza um FILHO vivo como herdeiro da dinastia na árvore genealógica!
        const childHeir = sim.entities.find(e => e.id !== this.id && e.parentId === this.id && e.hp > 0);
        const heir = childHeir || sim.entities.find(e => e.id !== this.id && e.nationId === n.id && e.hp > 0);
        if (heir) {
          heir.isRuler = true;
          heir.clanName = n.clanName;
          if (!heir.parentId) { heir.parentId = this.id; heir.parentName = this.name; heir.generation = this.generation + 1; }
          n.ruler = heir.name;
          n.rulerId = heir.id;
          n.generation++;
          sim.syncGenealogyNode(heir);
          sim.addChronicle(`👑 ${heir.name} (${n.clanName}, ${n.generation}ª ger.) herdou o trono de ${n.name}.`, n.color, { x: heir.x, y: heir.y, entityId: heir.id });
        }
      }
    }
  }

  stepDragon(world, sim) {
    this.thought = 'Queimando reinos lá embaixo!';
    this.aiTimer--;
    if (this.aiTimer <= 0) {
      this.aiTimer = 24;
      const tc = sim.cities.length > 0 ? sim.cities[Math.floor(Math.random() * sim.cities.length)] : null;
      this.targetX = tc ? tc.x + (Math.random() - 0.5) * 6 : (15 + Math.random() * (world.w - 30));
      this.targetY = tc ? tc.y + (Math.random() - 0.5) * 6 : (15 + Math.random() * (world.h - 30));
    }
    const dx = this.targetX - this.x, dy = this.targetY - this.y, d = Math.hypot(dx, dy);
    if (d > 0.5) { this.x += (dx / d) * 0.42; this.y += (dy / d) * 0.42; this.facing = dx >= 0 ? 1 : -1; }
    if (this.atkCooldown <= 0) {
      const prey = sim.findNearestEntity(this.x, this.y, 8, e => e.id !== this.id && e.speciesId !== 'dragon');
      if (prey) {
        this.atkCooldown = 12;
        world.fire[world.idx(Math.floor(prey.x), Math.floor(prey.y))] = 1.0;
        sim.projectiles.push({ x1: this.x, y1: this.y, x2: prey.x, y2: prey.y, color: '#f97316', life: 8 });
        for (const e of sim.getEntitiesInRadius(prey.x, prey.y, 3.8)) {
          if (e.id !== this.id && !e.hasTrait('fireproof')) e.hp -= 38;
        }
        GM.Audio.playExplosion(false);
      }
    }
  }

  findEnemy(sim, nation) {
    if (this.mad) return sim.findNearestEntity(this.x, this.y, 8, e => e.id !== this.id);
    if (this.speciesId === 'zombie') return sim.findNearestEntity(this.x, this.y, 9, e => e.id !== this.id && e.speciesId !== 'zombie');
    if (!this.sapient) {
      if (this.speciesId === 'wolf' || this.speciesId === 'bear' || this.speciesId === 'croc' || this.speciesId === 'eagle') {
        return sim.findNearestEntity(this.x, this.y, 5.5, e => e.id !== this.id && e.speciesId !== this.speciesId && !e.isAvatar);
      }
      return null;
    }
    return sim.findNearestEntity(this.x, this.y, 9, e => {
      if (e.id === this.id) return false;
      if (e.hostile || e.mad) return true;
      if (nation && e.nationId >= 0 && nation.wars.has(e.nationId)) return true;
      return false;
    });
  }

  chooseAction(world, sim, nation) {
    const tx = Math.max(0, Math.min(world.w - 1, Math.floor(this.x)));
    const ty = Math.max(0, Math.min(world.h - 1, Math.floor(this.y)));
    const ti = world.idx(tx, ty);

    if (this.speciesId === 'zombie' || this.mad) {
      const prey = sim.findNearestEntity(this.x, this.y, 24, e => e.id !== this.id && (this.mad || e.speciesId !== 'zombie'));
      if (prey) { this.thought = this.mad ? '🌀 FÚRIA CEGA!' : '🧟 Perseguindo vivos!'; this.targetX = prey.x; this.targetY = prey.y; }
      else { this.targetX = this.x + (Math.random() - 0.5) * 14; this.targetY = this.y + (Math.random() - 0.5) * 14; }
      return;
    }

    if (!this.sapient) {
      this.thought = 'Explorando bioma e buscando alimento...';
      this.targetX = this.x + (Math.random() - 0.5) * 12;
      this.targetY = this.y + (Math.random() - 0.5) * 12;
      return;
    }

    if (!nation) {
      const b = GM.BIOME_BY_ID[world.biome[ti]];
      if (b.walkable && b.fertility >= 0.16) {
        const tooClose = sim.cities.some(c => Math.hypot(c.x - this.x, c.y - this.y) < 22);
        if (!tooClose) { sim.foundNationAndCity(this, tx, ty); this.thought = 'Fundando uma nova civilização!'; return; }
        const friendly = sim.cities.find(c => {
          const n = sim.getNation(c.nationId);
          return n && n.speciesId === this.speciesId && Math.hypot(c.x - this.x, c.y - this.y) < 26;
        });
        if (friendly) {
          this.nationId = friendly.nationId; this.cityId = friendly.id;
          const n = sim.getNation(this.nationId); if (n) this.recalcStats(n.era);
          return;
        }
      }
      this.thought = 'Buscando vale fértil para fundar reino...';
      this.targetX = this.x + (Math.random() - 0.5) * 18; this.targetY = this.y + (Math.random() - 0.5) * 18;
      return;
    }

    const homeCity = sim.getCity(this.cityId) || sim.cities.find(c => c.nationId === nation.id);
    if (homeCity) this.cityId = homeCity.id;

    switch (this.intent) {
      case 'sobreviver':
        this.thought = 'Recuando para segurança da cidade!';
        if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 4; this.targetY = homeCity.y + (Math.random() - 0.5) * 4; }
        break;
      case 'guerrear': {
        const threat = sim.findNearestEntity(this.x, this.y, 16, e => e.hostile || e.mad);
        if (threat) { this.thought = `Defendendo contra ${threat.name}!`; this.targetX = threat.x; this.targetY = threat.y; break; }
        const enemyCity = sim.cities.find(c => nation.wars.has(c.nationId));
        if (enemyCity) {
          this.thought = `Marchando contra ${enemyCity.name}!`;
          this.targetX = enemyCity.x + (Math.random() - 0.5) * 3; this.targetY = enemyCity.y + (Math.random() - 0.5) * 3;
          if (Math.hypot(enemyCity.x - this.x, enemyCity.y - this.y) < 3.6) {
            const defs = sim.countEntitiesNear(enemyCity.x, enemyCity.y, 6, e => e.nationId === enemyCity.nationId);
            if (defs <= 1) {
              const oldN = sim.getNation(enemyCity.nationId);
              enemyCity.nationId = nation.id;
              sim.claimTerritory(enemyCity, world);
              sim.addChronicle(`⚔️ ${nation.name} conquistou ${enemyCity.name}${oldN ? ' de ' + oldN.name : ''}!`, nation.color, { x: enemyCity.x, y: enemyCity.y });
            }
          }
        } else if (homeCity) {
          this.thought = 'Guarnecendo as muralhas...';
          this.targetX = homeCity.x + (Math.random() - 0.5) * 12; this.targetY = homeCity.y + (Math.random() - 0.5) * 12;
        }
        break;
      }
      case 'construir':
        this.thought = 'Construindo casas, muralhas e infraestrutura...';
        this.lifeXp.craft += 1.4;
        if (homeCity) {
          this.targetX = homeCity.x + (Math.random() - 0.5) * 9; this.targetY = homeCity.y + (Math.random() - 0.5) * 9;
          const buildSpd = this.hasTrait('world_architect') ? 4.2 : (this.hasTrait('architect') ? 2.8 : (this.hasTrait('artisan') ? 2.1 : 1.4));
          homeCity.buildProgress += buildSpd;
          if (world.ores[ti] > 0 && nation.techs.has('mining')) {
            const mineM = this.hasTrait('miner') ? 2 : 1;
            nation.gdp += world.ores[ti] * 10 * mineM; nation.science += world.ores[ti] * 1.2 * mineM;
            world.ores[ti] = 0; world.markDirtyRect(tx, ty, tx, ty);
            this.lifeXp.craft += 3.5;
            this.thought = 'Extraí minério valioso!';
          }
        }
        break;
      case 'pesquisar': {
        const ageBonus = world.getAge().id === 'wonders' ? 1.35 : 1.0;
        const councilBonus = sim.activeResolutions.has('space_pact') ? 1.2 : 1.0;
        const relBonus = nation.religion ? (1 + nation.religion.sciBonus * 0.6) : 1.0;
        const eraName = GM.ERAS[nation.era].name;
        const thoughts = [
          `Estudando avanços da Era ${eraName}...`,
          `Analisando segredos da natureza e da história...`,
          `Documentando fórmulas na biblioteca de ${homeCity ? homeCity.name : nation.name}...`
        ];
        this.thought = thoughts[Math.floor(Math.random() * thoughts.length)];
        this.lifeXp.study += 1.5;
        // Progresso científico realista e lento (Era Espacial agora é rara e merecida!)
        nation.science += 0.055 * this.sciPower * nation.gov.sciMult * ageBonus * councilBonus * relBonus;
        if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 5; this.targetY = homeCity.y + (Math.random() - 0.5) * 5; }
        break;
      }
      case 'cultivar': {
        const b = GM.BIOME_BY_ID[world.biome[ti]];
        const realmName = this.getRealm().name;
        this.thought = this.realm > 0
          ? `Meditando profundamente (${realmName}) para refinar Qi...`
          : `Absorvendo essência espiritual de ${b ? b.name : 'Gaia'}...`;
        this.lifeXp.spirit += 1.6;
        if (world.laws.cultivation) {
          this.qi += (0.85 + (b?.qi || 0) * 1.4) * (this.qiRate || 1);
          const nextR = GM.CULTIVATION_REALMS[this.realm + 1];
          if (nextR && this.qi >= nextR.qiReq) this.attemptBreakthrough(world, sim);
        }
        this.mood = Math.min(100, this.mood + 1.2);
        if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 8; this.targetY = homeCity.y + (Math.random() - 0.5) * 8; }
        break;
      }
      case 'criar': {
        const arch = GM.GENIUS_ARCHETYPES.find(a => a.title === this.prodigyTitle) || GM.GENIUS_ARCHETYPES[Math.floor(Math.random() * GM.GENIUS_ARCHETYPES.length)];
        this.thought = this.isProdigy
          ? `Projetando invenção genial (${this.prodigyTitle})...`
          : 'Criando novos conceitos, arte e engenharia...';
        this.lifeXp.study += 1.4;
        nation.science += (this.isProdigy || this.isTransmigrator ? 0.16 : 0.05) * this.sciPower;
        nation.gdp += this.isProdigy ? 1.2 : 0.4;
        if (this.eurekaCooldown <= 0 && (this.isProdigy || this.isTransmigrator || this.hasTrait('genius') || this.hasTrait('inventor')) && Math.random() < (this.isProdigy ? 0.25 : 0.06)) {
          this.eurekaCooldown = 260;
          const baseInv = arch.inventions[Math.floor(Math.random() * arch.inventions.length)];
          const invName = `${baseInv} de ${this.name}`;
          this.inventions.push(invName);
          if (this.inventions.length > 5) this.inventions.shift();
          nation.science += 14 * (this.isProdigy || this.isTransmigrator ? 1.4 : 1.0);
          nation.gdp += 18;
          this.qi += 12;
          this.mood = 100;
          this.thought = `💡 EUREKA! Criei "${invName}"!`;
          this.addMemory(`💡 Criou "${invName}"`);
          this.say('💡 Eureka!', 55);
          sim.shockwaves.push({ x: this.x, y: this.y, r: 0.3, maxR: 5, color: '#facc15', alpha: 0.85 });
          sim.addChronicle(`💡 EUREKA! O gênio ${this.name} (${nation.name}) criou "${invName}"!`, '#facc15', { x: this.x, y: this.y, entityId: this.id });
        }
        if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 6; this.targetY = homeCity.y + (Math.random() - 0.5) * 6; }
        break;
      }
      case 'ambicionar': {
        this.thought = this.isRuler
          ? `Planejando a grandeza e diplomacia de ${nation.name}...`
          : `Buscando prestígio e liderança no ${this.clanName || 'clã'}...`;
        this.lifeXp.social += 1.6;
        if (nation.stability < 98) nation.stability = Math.min(100, nation.stability + (this.hasTrait('charismatic') ? 0.42 : 0.16));
        nation.gdp += 0.38;
        if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 6; this.targetY = homeCity.y + (Math.random() - 0.5) * 6; }
        break;
      }
      case 'relacionar': {
        this.lifeXp.social += 1.3;
        // Crianças brincam/aprendem perto da cidade; adultos podem conhecer parceiros de outras raças!
        const friendlyOther = this.age >= 18 ? sim.findNearestEntity(this.x, this.y, 26, e =>
          e.id !== this.id && e.sapient && !e.hostile && e.age >= 18 && e.speciesId !== this.speciesId &&
          !(e.nationId >= 0 && nation.wars.has(e.nationId))
        ) : null;
        if (friendlyOther && world.laws.hybrids !== false) {
          this.thought = `Interagindo em paz com ${friendlyOther.name} (${GM.SPECIES[friendlyOther.speciesId].name})!`;
          this.targetX = friendlyOther.x + (Math.random() - 0.5) * 2;
          this.targetY = friendlyOther.y + (Math.random() - 0.5) * 2;
          this.mood = Math.min(100, this.mood + 2.2);
        } else {
          const famLines = this.age < 13
            ? ['Brincando e aprendendo na praça da vila...', 'Ouvindo histórias dos anciãos da cidade...']
            : ['Conversando com família e vizinhos da cidade...', 'Trocando histórias e fortalecendo laços culturais...', 'Celebrando um festival comunitário na praça...'];
          this.thought = famLines[Math.floor(Math.random() * famLines.length)];
          this.mood = Math.min(100, this.mood + 1.8);
          if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 9; this.targetY = homeCity.y + (Math.random() - 0.5) * 9; }
        }
        break;
      }
      case 'socializar': {
        const greedyMult = this.hasTrait('greedy') ? 1.6 : 1.0;
        const fortMult = this.hasBlessing('bless_fortune') ? 2.5 : 1.0;
        this.lifeXp.social += 1.4;
        const socLines = [
          'Negociando na praça e no mercado...',
          'Fechando rotas de comércio entre vilarejos...',
          'Debatendo ideias e notícias com viajantes...'
        ];
        this.thought = socLines[Math.floor(Math.random() * socLines.length)];
        this.mood = Math.min(100, this.mood + 1.5);
        nation.gdp += 0.45 * nation.gov.gdpMult * greedyMult * fortMult;
        if (homeCity) { this.targetX = homeCity.x + (Math.random() - 0.5) * 9; this.targetY = homeCity.y + (Math.random() - 0.5) * 9; }
        break;
      }
      default:
        this.thought = 'Explorando novos continentes...';
        this.targetX = this.x + (Math.random() - 0.5) * 18; this.targetY = this.y + (Math.random() - 0.5) * 18;
        if (homeCity && Math.hypot(this.x - homeCity.x, this.y - homeCity.y) > 26) {
          const b = GM.BIOME_BY_ID[world.biome[ti]];
          const tooClose = sim.cities.some(c => Math.hypot(c.x - this.x, c.y - this.y) < 22);
          if (b.walkable && b.fertility >= 0.2 && !tooClose && sim.cities.filter(c => c.nationId === nation.id).length < 5) {
            sim.foundColony(nation, tx, ty);
            this.thought = 'Fundei uma nova colônia!';
          }
        }
        break;
    }
  }
};
