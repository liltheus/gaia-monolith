// ============================================================================
// GAIA MONOLITH v4.1 — Genética Avançada, Raças Mistas (Híbridos),
// Rede Neural de 10 Neurônios & Corrente de Subpensamentos
// ============================================================================

window.GM = window.GM || {};

GM.Genetics = {
  subspeciesList: [],
  nextSubId: 1,

  reset() {
    this.subspeciesList = [];
    this.nextSubId = 1;
  },

  getOrCreateBase(speciesId, biomeId, customTraits = null) {
    const sp = GM.SPECIES[speciesId];
    if (!customTraits) {
      const existing = this.subspeciesList.find(s => s.speciesId === speciesId && !s.mutated && !s.isHybrid);
      if (existing) return existing;
    }

    // Seleciona Sub-Raça autêntica para todas as 18 raças sencientes!
    const subPool = GM.SUBRACES && GM.SUBRACES[speciesId];
    const pickedSubrace = subPool ? subPool[Math.floor(Math.random() * subPool.length)] : null;
    const baseTraits = [...sp.defaultTraits];
    if (pickedSubrace && pickedSubrace.trait && !baseTraits.includes(pickedSubrace.trait)) {
      baseTraits.push(pickedSubrace.trait);
    }

    const traits = customTraits ? [...new Set([...baseTraits, ...customTraits])] : baseTraits;
    const hueShift = customTraits ? (Math.floor(Math.random() * 64) - 32) : 0;
    const subLabel = pickedSubrace ? pickedSubrace.name : (customTraits ? this.pickSubPrefix(traits, biomeId) : 'Prime');
    const sub = {
      id: this.nextSubId++,
      speciesId,
      name: `${sp.name} · ${subLabel}`,
      subraceName: subLabel,
      sapient: sp.sapient,
      traits,
      mutated: !!customTraits,
      isHybrid: false,
      hybridSpecies: null,
      generation: customTraits ? 2 : 1,
      color: customTraits ? this.mutateColor(sp.accent, hueShift) : sp.accent,
      skinColor: sp.color,
      popCount: 0,
    };
    this.subspeciesList.push(sub);
    return sub;
  },

  // Sorteio orgânico de traço respeitando Raridade (Comum > Raro > Lendário > Mítico > Único)
  pickWeightedTrait(exclude = [], minRarity = 'common') {
    const order = ['common', 'rare', 'legendary', 'mythic', 'unique'];
    const minIdx = Math.max(0, order.indexOf(minRarity));
    const pool = GM.TRAIT_KEYS.filter(k => {
      if (exclude.includes(k)) return false;
      const rIdx = order.indexOf(GM.TRAITS[k].rarity || 'common');
      return rIdx >= minIdx;
    });
    if (pool.length === 0) return null;
    let total = 0;
    for (const k of pool) total += (GM.RARITIES[GM.TRAITS[k].rarity || 'common']?.weight || 10);
    let roll = Math.random() * total;
    for (const k of pool) {
      roll -= (GM.RARITIES[GM.TRAITS[k].rarity || 'common']?.weight || 10);
      if (roll <= 0) return k;
    }
    return pool[pool.length - 1];
  },

  // Cria ou reutiliza uma Raça Mista (Híbrido Inter-Racial) real!
  getOrCreateHybrid(parentA, parentB, biomeId = 4) {
    const spA = GM.SPECIES[parentA.speciesId];
    const spB = GM.SPECIES[parentB.speciesId];
    const pair = [parentA.speciesId, parentB.speciesId].sort();
    const pairKey = pair.join('+');

    const existing = this.subspeciesList.find(s => s.isHybrid && s.hybridKey === pairKey);
    if (existing) return { sub: existing, isNew: false };

    const shortName = (sp) => sp.name.replace(/ões$/, 'ão').replace(/s$/, '');
    const customName = (GM.HYBRID_NAMES && GM.HYBRID_NAMES[pairKey])
      || `${shortName(GM.SPECIES[pair[0]])}-${shortName(GM.SPECIES[pair[1]])}`;

    // Herança mista dos traços base das duas espécies (máx 4 traços de base)
    const basePool = [...new Set([...(spA.defaultTraits || []), ...(spB.defaultTraits || [])])];
    const traits = basePool.slice(0, 4);

    const sub = {
      id: this.nextSubId++,
      speciesId: parentA.speciesId, // corpo-base principal com cor e traços fundidos
      name: `${customName} (Híbrido)`,
      shortHybridName: customName,
      sapient: true,
      traits,
      mutated: true,
      isHybrid: true,
      hybridKey: pairKey,
      hybridSpecies: [parentA.speciesId, parentB.speciesId],
      hybridLabel: `${spA.icon}${spA.name} × ${spB.icon}${spB.name}`,
      generation: Math.max(parentA.generation || 1, parentB.generation || 1) + 1,
      color: this.mixColors(parentA.color || spA.accent, parentB.color || spB.accent),
      skinColor: this.mixColors(parentA.skinColor || spA.color, parentB.skinColor || spB.color),
      popCount: 0,
    };
    this.subspeciesList.push(sub);
    return { sub, isNew: true };
  },

  mutateSubspecies(parentSub, extraTrait = null) {
    const traits = [...parentSub.traits];
    let added = extraTrait;
    if (!added) {
      const pool = GM.TRAIT_KEYS.filter(t => !traits.includes(t));
      if (pool.length > 0) added = pool[Math.floor(Math.random() * pool.length)];
    }
    if (added && !traits.includes(added)) {
      traits.push(added);
      if (traits.length > 6) traits.shift();
    }

    const sp = GM.SPECIES[parentSub.speciesId];
    const sub = {
      id: this.nextSubId++,
      speciesId: parentSub.speciesId,
      name: `${sp.name} ${this.pickSubPrefix(traits, 0)}`,
      sapient: sp.sapient,
      traits,
      mutated: true,
      isHybrid: !!parentSub.isHybrid,
      hybridKey: parentSub.hybridKey || null,
      hybridSpecies: parentSub.hybridSpecies || null,
      hybridLabel: parentSub.hybridLabel || null,
      generation: parentSub.generation + 1,
      color: this.mutateColor(parentSub.color, (Math.random() < 0.5 ? 1 : -1) * (35 + Math.random() * 45)),
      skinColor: parentSub.skinColor || sp.color,
      popCount: 0,
    };
    this.subspeciesList.push(sub);
    return { sub, addedTrait: added };
  },

  pickSubPrefix(traits, biomeId) {
    if (traits.includes('chrono_blood')) return 'Cronos';
    if (traits.includes('heavenly_body'))return 'Celestiais';
    if (traits.includes('cybernetic'))   return 'Neo-Sintéticos';
    if (traits.includes('winged'))       return 'Alados';
    if (traits.includes('telepath'))     return 'Psíquicos';
    if (traits.includes('pyromaniac'))   return 'Piroclastos';
    if (traits.includes('giant'))        return 'Titãs';
    if (traits.includes('tiny'))         return 'Pigmeus';
    if (traits.includes('fireproof'))    return 'Ignis';
    if (traits.includes('amphibious'))   return 'Abissais';
    if (traits.includes('genius'))       return 'Sapiens+';
    if (traits.includes('toxic'))        return 'Mutantes';
    if (traits.includes('immortal'))     return 'Eternos';
    if (traits.includes('photosynth'))   return 'Silvestres';
    if (biomeId === GM.BIOMES.SNOW.id)   return 'Boreais';
    if (biomeId === GM.BIOMES.DESERT.id) return 'das Dunas';
    if (biomeId === GM.BIOMES.CANDY.id)  return 'Açucarados';
    return 'Alfa-' + Math.floor(1 + Math.random() * 9);
  },

  mixColors(hexA, hexB) {
    const parse = (h) => {
      const v = parseInt((h || '#94a3b8').replace('#', ''), 16);
      return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    };
    const [r1, g1, b1] = parse(hexA);
    const [r2, g2, b2] = parse(hexB);
    const r = Math.round((r1 + r2) * 0.5);
    const g = Math.round((g1 + g2) * 0.5);
    const b = Math.round((b1 + b2) * 0.5);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  },

  mutateColor(hex, shift) {
    const c = parseInt((hex || '#38bdf8').slice(1), 16);
    let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    r = Math.max(40, Math.min(245, r + shift));
    g = Math.max(40, Math.min(245, g - shift * 0.5));
    b = Math.max(40, Math.min(245, b + shift * 0.7));
    return '#' + ((1 << 24) + ((r | 0) << 16) + ((g | 0) << 8) + (b | 0)).toString(16).slice(1);
  },

  // ==================== REDE NEURAL EXPANDIDA (16 NEURÔNIOS INTERATIVOS!) ====================
  NEURON_DEFS: [
    // Anel Externo (10 neurônios de ação direta)
    { key: 'sobreviver',  label: 'Sobrev.',    name: 'Instinto de Sobrevivência', ring: 1, col: '#ef4444', desc: 'Foge de perigos, fogo, radiação e busca cura.' },
    { key: 'explorar',    label: 'Explorar',   name: 'Exploração Territorial',    ring: 1, col: '#38bdf8', desc: 'Desbrava novos continentes e funda colônias.' },
    { key: 'construir',   label: 'Construir',  name: 'Engenharia & Obras',        ring: 1, col: '#f59e0b', desc: 'Expande megacidades, muralhas e extrai minérios.' },
    { key: 'pesquisar',   label: 'Pesquisar',  name: 'Ciência & Erudição',        ring: 1, col: '#c084fc', desc: 'Impulsiona ciência e avanços de Era histórica.' },
    { key: 'criar',       label: 'Criar',      name: 'Inovação & Eureka',         ring: 1, col: '#facc15', desc: 'Gera invenções únicas e descobertas geniais.' },
    { key: 'cultivar',    label: 'Cultivar',   name: 'Cultivo de Qi & Dao',       ring: 1, col: '#2dd4bf', desc: 'Medita, absorve Qi e busca ascensão imortal.' },
    { key: 'socializar',  label: 'Social',     name: 'Comércio & Praça',          ring: 1, col: '#22c55e', desc: 'Negocia na bolsa, fortalece PIB e moral.' },
    { key: 'relacionar',  label: 'Laços',      name: 'Afeto & Intercâmbio',       ring: 1, col: '#f472b6', desc: 'Forma casais (inclusive híbridos!) e famílias.' },
    { key: 'ambicionar',  label: 'Ambição',    name: 'Liderança & Política',      ring: 1, col: '#818cf8', desc: 'Busca prestígio, estabilidade e trono.' },
    { key: 'guerrear',    label: 'Guerrear',   name: 'Combate & Conquista',       ring: 1, col: '#fb7185', desc: 'Defende fronteiras e marcha contra inimigos.' },
    // Anel Interno (6 sub-neurônios cognitivos e emocionais!)
    { key: 'curiosidade', label: 'Curios.',    name: 'Curiosidade Cósmica',       ring: 0, col: '#67e8f9', desc: 'Amplifica exploração, pesquisa e novas ideias.' },
    { key: 'empatia',     label: 'Empatia',    name: 'Empatia Social',            ring: 0, col: '#fda4af', desc: 'Reduz agressividade e favorece paz inter-racial.' },
    { key: 'coragem',     label: 'Coragem',    name: 'Bravura em Batalha',        ring: 0, col: '#fb923c', desc: 'Mantém firmeza contra ameaças e tribulações.' },
    { key: 'fe',          label: 'Fé / Dao',   name: 'Espiritualidade',           ring: 0, col: '#e879f9', desc: 'Fortalece cultivo, religião e resiliência mental.' },
    { key: 'comercio',    label: 'Finanças',   name: 'Tino Comercial',            ring: 0, col: '#fcd34d', desc: 'Aumenta lucros urbanos e crescimento do PIB.' },
    { key: 'sabedoria',   label: 'Sabedoria',  name: 'Córtex Analítico',          ring: 0, col: '#a78bfa', desc: 'Eleva qualidade dos subpensamentos e síntese.' },
  ],

  evaluateBrain(entity, world, sim) {
    const neurons = {
      sobreviver: 0.12, explorar: 0.20, construir: 0.10, pesquisar: 0.10, guerrear: 0.06,
      socializar: 0.16, cultivar: 0.08, criar: 0.08, ambicionar: 0.08, relacionar: 0.14,
      curiosidade: 0.18, empatia: 0.16, coragem: 0.14, fe: 0.12, comercio: 0.14, sabedoria: 0.15,
    };

    if (entity.mad || entity.speciesId === 'zombie' || entity.speciesId === 'dragon') {
      neurons.guerrear = 1.0;
      neurons.coragem = 0.95;
      entity.brain = neurons;
      entity.intent = 'guerrear';
      entity.secondaryIntent = 'sobreviver';
      entity.subthoughts = [
        entity.mad ? '⚡ Sinapses em curto-circuito!' : '🩸 Instinto predatório dominante',
        'Ignorando dor e diplomacia...'
      ];
      return 'guerrear';
    }

    const hpPct = entity.hp / entity.maxHp;
    const tx = Math.max(0, Math.min(world.w - 1, Math.floor(entity.x)));
    const ty = Math.max(0, Math.min(world.h - 1, Math.floor(entity.y)));
    const ti = world.idx(tx, ty);
    const biome = GM.BIOME_BY_ID[world.biome[ti]];
    const dangerHere = (world.fire[ti] > 0.2 || world.radiation[ti] > 0.3 || world.biome[ti] === GM.BIOMES.LAVA.id || world.biome[ti] === GM.BIOMES.GREY_GOO.id);

    if (hpPct < 0.45 || dangerHere) neurons.sobreviver += 0.88;
    if (entity.mood < 35) neurons.guerrear += 0.22;
    if (entity.mood > 65) {
      neurons.construir += 0.18; neurons.socializar += 0.20; neurons.relacionar += 0.22; neurons.empatia += 0.25;
    }

    if (entity.hasTrait('genius') || entity.isProdigy) { neurons.pesquisar += 0.48; neurons.criar += 0.56; neurons.sabedoria += 0.65; neurons.curiosidade += 0.52; }
    if (entity.hasTrait('inventor') || entity.hasTrait('scholar') || entity.hasTrait('quantum')) { neurons.criar += 0.42; neurons.pesquisar += 0.34; neurons.sabedoria += 0.4; }
    if (entity.hasTrait('telepath') || entity.hasTrait('cybernetic') || entity.hasTrait('overclocked')) { neurons.pesquisar += 0.36; neurons.criar += 0.28; neurons.curiosidade += 0.35; }
    if (entity.hasTrait('spirit_root') || entity.hasTrait('heavenly_body') || entity.realm > 0) { neurons.cultivar += 0.44 + Math.min(0.28, (biome?.qi || 0) * 0.4); neurons.fe += 0.48; }
    if (entity.hasTrait('savage') || entity.hasTrait('berserker') || entity.hasTrait('pyromaniac')) { neurons.guerrear += 0.42; neurons.coragem += 0.52; }
    if (entity.hasTrait('peaceful') || entity.hasTrait('empath') || entity.hasTrait('polyglot')) {
      neurons.guerrear *= 0.20; neurons.socializar += 0.32; neurons.relacionar += 0.38; neurons.empatia += 0.55;
    }
    if (entity.hasTrait('charismatic') || entity.hasTrait('strategist') || entity.isRuler) { neurons.ambicionar += 0.46; neurons.coragem += 0.28; }
    if (entity.hasTrait('fast') || entity.hasTrait('winged')) { neurons.explorar += 0.28; neurons.curiosidade += 0.32; }
    if (entity.hasTrait('greedy')) { neurons.socializar += 0.32; neurons.ambicionar += 0.24; neurons.comercio += 0.55; }
    if (entity.hasTrait('architect')) { neurons.construir += 0.44; neurons.criar += 0.24; }
    if (entity.hasTrait('alchemist')) { neurons.criar += 0.38; neurons.cultivar += 0.26; neurons.sabedoria += 0.3; }
    if (entity.isHybrid) { neurons.relacionar += 0.22; neurons.criar += 0.16; neurons.empatia += 0.28; }

    const nation = entity.nationId >= 0 ? sim.getNation(entity.nationId) : null;
    if (nation) {
      if (nation.wars.size > 0) { neurons.guerrear += (entity.role === 'soldado' ? 0.78 : 0.20); neurons.coragem += 0.3; }
      if (entity.role === 'construtor') neurons.construir += 0.50;
      if (entity.role === 'cientista')  { neurons.pesquisar += 0.54; neurons.criar += 0.34; neurons.sabedoria += 0.35; }
      if (entity.role === 'mercador')   { neurons.socializar += 0.48; neurons.relacionar += 0.24; neurons.comercio += 0.5; }
      if (nation.religion?.id === 'dao_heaven') { neurons.cultivar += 0.28; neurons.fe += 0.35; }
      if (world.getAge().id === 'chaos') neurons.guerrear += 0.34;
      if (world.getAge().id === 'wonders') { neurons.criar += 0.24; neurons.pesquisar += 0.18; }
      if (world.getAge().id === 'moon') { neurons.cultivar += 0.28; neurons.fe += 0.3; }
    } else if (entity.sapient) {
      neurons.construir += 0.52;
    }

    // ==================== ADAPTAÇÃO NEURAL DINÂMICA CONFORME NECESSIDADE ====================
    let mode = '🕊️ Progresso';
    if (entity.sapient && entity.age < 13) {
      // Crianças focam em aprender, explorar seguro e crescer — não guerreiam!
      mode = '🧒 Aprendizado';
      neurons.guerrear *= 0.05;
      neurons.ambicionar *= 0.1;
      neurons.curiosidade += 0.6;
      neurons.relacionar += 0.45;
      neurons.explorar += 0.3;
    } else if (hpPct < 0.45 || dangerHere || entity.infected) {
      mode = '🚨 Emergência';
      neurons.sobreviver += 0.95;
      neurons.socializar *= 0.25;
      neurons.criar *= 0.25;
      neurons.explorar *= 0.25;
    } else if (nation && nation.wars.size > 0 && (entity.role === 'soldado' || entity.mood < 55 || Math.random() < 0.45)) {
      mode = '⚔️ Mobilização';
      neurons.guerrear += (entity.role === 'soldado' ? 0.85 : 0.45);
      neurons.coragem += 0.55;
      neurons.construir += 0.22; // fortalece defesas
      neurons.socializar *= 0.45;
    } else if (nation && (nation.stability < 48 || nation.gdp < 80)) {
      // Crise ou risco de colapso: IA muda neurônios para reconstruir economia e estabilidade!
      mode = '📉 Salvar Reino';
      neurons.construir += 0.55;
      neurons.socializar += 0.50;
      neurons.comercio += 0.55;
      neurons.ambicionar += 0.45;
      neurons.guerrear *= 0.35;
    } else if (world.laws.cultivation && ((biome?.qi || 0) >= 0.45 || world.getAge().id === 'moon') && (entity.realm > 0 || entity.hasTrait('spirit_root'))) {
      mode = '☯️ Busca de Qi';
      neurons.cultivar += 0.55;
      neurons.fe += 0.45;
    }
    entity.neuralMode = mode;

    // Aplica modulações manuais do jogador no Cérebro Interativo (Estimular / Inibir)!
    const actionKeys = ['sobreviver','explorar','construir','pesquisar','guerrear','socializar','cultivar','criar','ambicionar','relacionar'];
    for (const k in neurons) {
      if (entity.boostedNeurons && entity.boostedNeurons.has(k)) neurons[k] += 0.65;
      if (entity.inhibitedNeurons && entity.inhibitedNeurons.has(k)) neurons[k] *= 0.12;
      neurons[k] = Math.min(1, Math.max(0.04, neurons[k] + Math.random() * 0.14));
    }

    // Elege neurônio de ação dominante + neurônio secundário
    let bestKey = 'explorar', bestVal = -1;
    let secKey = 'socializar', secVal = -1;
    for (const k of actionKeys) {
      if (neurons[k] > bestVal) {
        secVal = bestVal; secKey = bestKey;
        bestVal = neurons[k]; bestKey = k;
      } else if (neurons[k] > secVal) {
        secVal = neurons[k]; secKey = k;
      }
    }

    entity.brain = neurons;
    entity.intent = bestKey;
    entity.secondaryIntent = secKey;
    entity.subthoughts = this.buildSubthoughts(entity, world, sim, nation, biome, secKey);
    return bestKey;
  },

  buildSubthoughts(e, world, sim, nation, biome, secKey) {
    const subs = [];
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // Camada 1: Subpensamento ligado ao 2º neurônio mais ativo (mente paralela!)
    const secPool = {
      sobreviver: [
        e.hp < e.maxHp * 0.6 ? 'Preciso recuperar o fôlego e curar feridas.' : 'Mapeando rotas de fuga seguras.',
        biome && biome.water ? 'Evitando correntezas profundas.' : 'Ficando atento a ameaças no horizonte.'
      ],
      explorar: [
        'O que será que existe além daquela cordilheira?',
        'Observando as correntes de vento e novos terrenos.',
        `Curioso sobre os segredos de ${biome ? biome.name : 'terras distantes'}.`
      ],
      construir: [
        'Planejando expandir bairros e oficinas da cidade.',
        'Imaginando torres mais altas e estradas pavimentadas.',
        'Calculando materiais para a próxima grande obra.'
      ],
      pesquisar: [
        `Analisando padrões da Era ${nation ? GM.ERAS[nation.era].name : 'atual'}.`,
        'Conectando observações antigas com novas hipóteses.',
        'Será que o Monólito responde a frequências matemáticas?'
      ],
      guerrear: [
        nation && nation.wars.size > 0 ? 'Vigilância total: estamos em estado de guerra!' : 'Afiando reflexos para proteger meu povo.',
        'Avaliando a força tática dos reinos vizinhos.'
      ],
      socializar: [
        'Comentando as últimas novidades da praça e da bolsa.',
        'Ouvindo histórias de viajantes de longe.',
        'Fortalecendo laços de confiança na comunidade.'
      ],
      cultivar: [
        `Sentindo o fluxo de Qi (${Math.round((biome?.qi || 0) * 100)}%) neste solo.`,
        e.realm > 0 ? `Estabilizando meu núcleo em ${e.getRealm().name}.` : 'Buscando despertar minha energia espiritual.',
        'Alinhando respiração, mente e espírito.'
      ],
      criar: [
        e.isProdigy ? `Rascunhando uma teoria digna de um ${e.prodigyTitle}!` : 'Testando uma ideia fora do comum...',
        'Misturando técnica antiga com inovação criativa.',
        'Se eu combinar esses dois conceitos, surge algo inédito!'
      ],
      ambicionar: [
        e.isRuler ? `Pensando no legado histórico de ${nation ? nation.name : 'meu povo'}.` : 'Sonhando em liderar grandes feitos um dia.',
        `Honrando o nome do ${e.clanName || 'meu clã'} (G${e.generation}).`
      ],
      relacionar: [
        e.childrenIds.length > 0 ? `Pensando no futuro dos meus ${e.childrenIds.length} filho(s).` : 'Desejando formar família e deixar descendência.',
        'Acredito que raças diferentes podem construir pontes juntas.'
      ],
    };
    subs.push(pick(secPool[secKey] || secPool.explorar));

    // Camada 2: Subpensamento de identidade profunda (Transmigrado / Híbrido / Prodígio / Cultura / Clima)
    if (e.isTransmigrator && e.transOrigin) {
      subs.push(pick(e.transOrigin.thoughts));
    } else if (e.isHybrid && e.hybridLabel) {
      subs.push(pick([
        `Carrego o sangue unido de ${e.hybridLabel}.`,
        'Ser de raça mista me dá dois olhares sobre o mundo.',
        `Orgulho da minha origem híbrida (${e.subspeciesName.replace(' (Híbrido)', '')}).`
      ]));
    } else if (e.isProdigy) {
      subs.push(pick([
        `Mente em hiper-foco (QI ${e.iq}) — dezenas de ideias por segundo!`,
        e.inventions.length > 0 ? `Refinando minha obra "${e.inventions[e.inventions.length - 1]}".` : 'Sinto que estou perto de um momento Eureka!'
      ]));
    } else if (e.hasTrait('chrono_blood')) {
      subs.push('Sinto ecos de linhas do tempo passadas na minha memória...');
    } else if (world.globalTemp > 26) {
      subs.push('O clima planetário está esquentando demais ultimamente.');
    } else if (world.globalTemp < 4) {
      subs.push('Esse frio glacial exige mais abrigo e reservas.');
    } else if (nation && nation.wars.size > 0) {
      subs.push('Torcendo para essa guerra terminar sem destruir nossa cidade.');
    } else {
      subs.push(pick([
        `Clima agradável (${world.globalTemp.toFixed(1)}°C) para trabalhar e evoluir.`,
        `Era Cósmica: ${world.getAge().icon} ${world.getAge().name}.`,
        e.mood > 80 ? 'Sinto paz e otimismo hoje.' : 'Refletindo sobre o destino do planeta.'
      ]));
    }

    // Camada 3 (para mentes de QI >= 130 ou cultivadores Realm >= 2): 3º subpensamento profundo!
    if (e.iq >= 130 || e.realm >= 2 || e.isRuler) {
      subs.push(pick([
        `Simulando ${3 + (e.iq % 7)} cenários futuros em paralelo.`,
        e.inventions.length > 0 ? `Legado intelectual: ${e.inventions.length} invenção(ões) registrada(s).` : 'Buscando padrões ocultos nas estrelas e no terreno.',
        'Avaliando equilíbrio entre progresso, natureza e poder.'
      ]));
    }

    return subs;
  }
};
