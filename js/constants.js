// ============================================================================
// GAIA MONOLITH v4.0 — Constantes (440x264, 30 Biomas, 50 DNAs, 9 Reinos Cultivo)
// ============================================================================

window.GM = window.GM || {};

GM.CONFIG = {
  GRID_W: 620,
  GRID_H: 372,
  TILE_SIZE: 6,
  MAX_ENTITIES: 4500,
  MAX_PARTICLES: 1800,
  SIM_TPS: 4.59,
  MONOLITH_PULSE_REQ: 260,
};

// 30 Biomas e Camadas de Terreno
GM.BIOMES = {
  DEEP_OCEAN:    { id: 0,  name: 'Oceano Profundo',   color: '#0b2540', altColor: '#0e2d4d', walkable: false, water: true,  co2Sink: 0.04, fertility: 0.00, qi: 0.05 },
  CLOSE_OCEAN:   { id: 1,  name: 'Mar Médio',         color: '#154773', altColor: '#195080', walkable: false, water: true,  co2Sink: 0.03, fertility: 0.00, qi: 0.05 },
  SHALLOW_WATER: { id: 2,  name: 'Água Rasa / Rio',   color: '#2576a8', altColor: '#2c82b5', walkable: false, water: true,  co2Sink: 0.03, fertility: 0.00, qi: 0.08 },
  SAND:          { id: 3,  name: 'Praia / Areia',     color: '#e5cc8a', altColor: '#dbc07b', walkable: true,  water: false, co2Sink: 0.00, fertility: 0.18, qi: 0.05 },
  GRASS:         { id: 4,  name: 'Planície Fértil',   color: '#63ab49', altColor: '#579d3f', walkable: true,  water: false, co2Sink: 0.09, fertility: 0.92, qi: 0.12 },
  FOREST:        { id: 5,  name: 'Floresta Densa',    color: '#2f753d', altColor: '#286735', walkable: true,  water: false, co2Sink: 0.24, fertility: 0.88, qi: 0.22 },
  JUNGLE:        { id: 6,  name: 'Selva Tropical',    color: '#1b6131', altColor: '#155228', walkable: true,  water: false, co2Sink: 0.34, fertility: 0.96, qi: 0.26 },
  SAVANNA:       { id: 7,  name: 'Savana Dourada',    color: '#bca949', altColor: '#ad9a3e', walkable: true,  water: false, co2Sink: 0.05, fertility: 0.56, qi: 0.10 },
  DESERT:        { id: 8,  name: 'Deserto Árido',     color: '#dea659', altColor: '#cf984c', walkable: true,  water: false, co2Sink: 0.00, fertility: 0.10, qi: 0.14 },
  TUNDRA:        { id: 9,  name: 'Tundra Boreal',     color: '#8aa4a8', altColor: '#7d979b', walkable: true,  water: false, co2Sink: 0.02, fertility: 0.22, qi: 0.16 },
  SNOW:          { id: 10, name: 'Neve / Calota',     color: '#dfecf5', altColor: '#d2e2ed', walkable: true,  water: false, co2Sink: 0.01, fertility: 0.06, qi: 0.20 },
  HILLS:         { id: 11, name: 'Colinas Rochosas',  color: '#7c8277', altColor: '#6f756a', walkable: true,  water: false, co2Sink: 0.02, fertility: 0.32, qi: 0.24 },
  MOUNTAIN:      { id: 12, name: 'Montanha Alta',     color: '#646a73', altColor: '#565c64', walkable: true,  water: false, co2Sink: 0.00, fertility: 0.08, qi: 0.45 },
  PEAK:          { id: 13, name: 'Pico Nevado',       color: '#d4dde6', altColor: '#c3cfd9', walkable: false, water: false, co2Sink: 0.00, fertility: 0.00, qi: 0.60 },
  ENCHANTED:     { id: 14, name: 'Bioma Encantado',   color: '#3ec4ae', altColor: '#32b39d', walkable: true,  water: false, co2Sink: 0.38, fertility: 1.00, qi: 0.85 },
  CORRUPTED:     { id: 15, name: 'Terra Corrompida',  color: '#4f3061', altColor: '#412552', walkable: true,  water: false, co2Sink: -0.06,fertility: 0.20, qi: 0.35 },
  INFERNAL:      { id: 16, name: 'Solo Infernal',     color: '#73261c', altColor: '#611e15', walkable: true,  water: false, co2Sink: -0.18,fertility: 0.12, qi: 0.40 },
  CRYSTAL:       { id: 17, name: 'Planície Cristal',  color: '#71b8f0', altColor: '#60a6de', walkable: true,  water: false, co2Sink: 0.16, fertility: 0.62, qi: 0.95 },
  CANDY:         { id: 18, name: 'Bioma Doce',        color: '#f28cb8', altColor: '#e678a7', walkable: true,  water: false, co2Sink: 0.12, fertility: 0.90, qi: 0.30 },
  SWAMP:         { id: 19, name: 'Pântano Místico',   color: '#465e3a', altColor: '#3a4f30', walkable: true,  water: false, co2Sink: 0.14, fertility: 0.55, qi: 0.32 },
  LAVA:          { id: 20, name: 'Magma / Lava',      color: '#f95d16', altColor: '#ff7d29', walkable: false, water: false, co2Sink: -0.45,fertility: 0.00, qi: 0.30 },
  WASTELAND:     { id: 21, name: 'Cratera Radioativa',color: '#5a6346', altColor: '#4c543a', walkable: true,  water: false, co2Sink: -0.12,fertility: 0.04, qi: 0.05 },
  GREY_GOO:      { id: 22, name: 'Massa Cinzenta',    color: '#52525b', altColor: '#3f3f46', walkable: false, water: false, co2Sink: -0.20,fertility: 0.00, qi: 0.00 },
  TAIGA:         { id: 23, name: 'Taiga Boreal',      color: '#2c5c52', altColor: '#234c44', walkable: true,  water: false, co2Sink: 0.22, fertility: 0.62, qi: 0.25 },
  SAKURA:        { id: 24, name: 'Bosque Sakura',     color: '#88c96b', altColor: '#79bd5c', walkable: true,  water: false, co2Sink: 0.24, fertility: 0.96, qi: 0.72 },
  REDWOOD:       { id: 25, name: 'Sequoias Gigantes', color: '#395e32', altColor: '#2e4f28', walkable: true,  water: false, co2Sink: 0.40, fertility: 0.90, qi: 0.48 },
  BADLANDS:      { id: 26, name: 'Cânions Badlands',  color: '#c46a3b', altColor: '#b05b2e', walkable: true,  water: false, co2Sink: 0.01, fertility: 0.26, qi: 0.22 },
  MUSHROOM:      { id: 27, name: 'Ilha Cogumelo',     color: '#6b538c', altColor: '#5c467a', walkable: true,  water: false, co2Sink: 0.18, fertility: 0.85, qi: 0.68 },
  BAMBOO:        { id: 28, name: 'Floresta de Bambu', color: '#45a853', altColor: '#399646', walkable: true,  water: false, co2Sink: 0.30, fertility: 0.94, qi: 0.62 },
  VOLCANIC_ASH:  { id: 29, name: 'Planície Vulcânica',color: '#474345', altColor: '#3b3739', walkable: true,  water: false, co2Sink: 0.02, fertility: 0.58, qi: 0.36 },
};

GM.BIOME_LIST = Object.values(GM.BIOMES);
GM.BIOME_BY_ID = {};
GM.BIOME_LIST.forEach(b => GM.BIOME_BY_ID[b.id] = b);

GM.ORES = { NONE: 0, STONE: 1, IRON: 2, GOLD: 3, MYTHRIL: 4 };

// 9 Reinos de Cultivo de Qi (Xianxia / Manhwa!)
GM.CULTIVATION_REALMS = [
  { id: 0, name: 'Mortal',                 qiReq: 0,    hpMult: 1.0,  atkMult: 1.0,  spdMult: 1.0,  aura: null,      canFly: false, immortal: false, icon: '⚪' },
  { id: 1, name: 'Refinamento de Qi',      qiReq: 40,   hpMult: 1.3,  atkMult: 1.3,  spdMult: 1.08, aura: '#60a5fa', canFly: false, immortal: false, icon: '🔵' },
  { id: 2, name: 'Estab. da Fundação',     qiReq: 110,  hpMult: 1.75, atkMult: 1.7,  spdMult: 1.15, aura: '#22d3ee', canFly: false, immortal: false, icon: '💠' },
  { id: 3, name: 'Núcleo Dourado',         qiReq: 230,  hpMult: 2.5,  atkMult: 2.3,  spdMult: 1.24, aura: '#facc15', canFly: false, immortal: false, icon: '🟡' },
  { id: 4, name: 'Alma Nascente',          qiReq: 410,  hpMult: 3.6,  atkMult: 3.3,  spdMult: 1.35, aura: '#a855f7', canFly: true,  immortal: false, icon: '🟣' },
  { id: 5, name: 'Transformação Divina',   qiReq: 660,  hpMult: 5.2,  atkMult: 4.8,  spdMult: 1.46, aura: '#f472b6', canFly: true,  immortal: false, icon: '🌸' },
  { id: 6, name: 'Soberano do Vazio',      qiReq: 990,  hpMult: 7.5,  atkMult: 6.8,  spdMult: 1.58, aura: '#6366f1', canFly: true,  immortal: false, icon: '🌌' },
  { id: 7, name: 'Tribulação Celestial',   qiReq: 1450, hpMult: 11.0, atkMult: 10.0, spdMult: 1.70, aura: '#e0f2fe', canFly: true,  immortal: false, icon: '⚡' },
  { id: 8, name: 'Imortal Ascenso',        qiReq: 2100, hpMult: 18.0, atkMult: 16.0, spdMult: 1.88, aura: '#fde047', canFly: true,  immortal: true,  icon: '👑' },
];

// 12 Eras Históricas (Progressão realista e lenta — alcançar Era Espacial/Interestelar é um marco raro!)
GM.ERAS = [
  { id: 0,  name: 'Tribal',        techReq: 0,      co2PerCity: 0.00, color: '#a87c52', icon: '🏕️', weapon: 'Lança de Pedra',      vehicle: 'A Pé',              vehSpd: 1.0, atkBonus: 0,  hpBonus: 0,   canSail: false, canFly: false, canNuke: false },
  { id: 1,  name: 'Bronze',        techReq: 650,    co2PerCity: 0.01, color: '#c48f45', icon: '🏺', weapon: 'Espada de Bronze',    vehicle: 'Biga de Bronze',    vehSpd: 1.3, atkBonus: 3,  hpBonus: 12,  canSail: true,  canFly: false, canNuke: false },
  { id: 2,  name: 'Clássica',      techReq: 1900,   co2PerCity: 0.02, color: '#d9c48c', icon: '🏛️', weapon: 'Gládio Imperial',     vehicle: 'Cavalo de Guerra',  vehSpd: 1.5, atkBonus: 7,  hpBonus: 24,  canSail: true,  canFly: false, canNuke: false },
  { id: 3,  name: 'Medieval',      techReq: 4500,   co2PerCity: 0.03, color: '#94a3b8', icon: '🏰', weapon: 'Espada de Aço',       vehicle: 'Corcel Blindado',   vehSpd: 1.6, atkBonus: 12, hpBonus: 40,  canSail: true,  canFly: false, canNuke: false },
  { id: 4,  name: 'Renascença',    techReq: 9200,   co2PerCity: 0.06, color: '#eab308', icon: '🎨', weapon: 'Mosquete Real',       vehicle: 'Carruagem Real',    vehSpd: 1.8, atkBonus: 16, hpBonus: 54,  canSail: true,  canFly: false, canNuke: false },
  { id: 5,  name: 'Industrial',    techReq: 17500,  co2PerCity: 0.28, color: '#8c6d56', icon: '🏭', weapon: 'Rifle a Vapor',       vehicle: 'Locomotiva / Auto', vehSpd: 2.1, atkBonus: 22, hpBonus: 70,  canSail: true,  canFly: false, canNuke: false },
  { id: 6,  name: 'Atômica',       techReq: 30000,  co2PerCity: 0.36, color: '#f59e0b', icon: '⚡', weapon: 'Fuzil Automático',    vehicle: 'Sedan Clássico',    vehSpd: 2.4, atkBonus: 29, hpBonus: 88,  canSail: true,  canFly: true,  canNuke: true  },
  { id: 7,  name: 'Moderna',       techReq: 48000,  co2PerCity: 0.32, color: '#4b92cc', icon: '🏙️', weapon: 'Fuzil Tático',        vehicle: 'Carro Esportivo',   vehSpd: 2.7, atkBonus: 36, hpBonus: 108, canSail: true,  canFly: true,  canNuke: true  },
  { id: 8,  name: 'Cibernética',   techReq: 75000,  co2PerCity: 0.09, color: '#14d4c4', icon: '🌆', weapon: 'Rifle de Plasma',     vehicle: 'Hoverbike Neon',    vehSpd: 3.1, atkBonus: 46, hpBonus: 132, canSail: true,  canFly: true,  canNuke: true  },
  { id: 9,  name: 'Espacial',      techReq: 118000, co2PerCity: -0.05,color: '#a864ff', icon: '🚀', weapon: 'Canhão Graviton',     vehicle: 'Nave Graviton',     vehSpd: 3.6, atkBonus: 60, hpBonus: 165, canSail: true,  canFly: true,  canNuke: true  },
  { id: 10, name: 'Interestelar',  techReq: 185000, co2PerCity: -0.10,color: '#38bdf8', icon: '🌌', weapon: 'Lança Estelar',       vehicle: 'Cruzador Dobra',    vehSpd: 4.2, atkBonus: 78, hpBonus: 210, canSail: true,  canFly: true,  canNuke: true  },
  { id: 11, name: 'Transcendente', techReq: 290000, co2PerCity: -0.16,color: '#fde047', icon: '✨', weapon: 'Fio da Realidade',    vehicle: 'Corpo de Luz',      vehSpd: 5.0, atkBonus: 105,hpBonus: 270, canSail: true,  canFly: true,  canNuke: true  },
];

// 12 Formas de Governo
GM.GOVERNMENTS = [
  { id: 'tribal',      name: 'Conselho Tribal',   sciMult: 0.90, warBias: 0.35, gdpMult: 0.85, popMult: 1.05, icon: '🪶' },
  { id: 'monarchy',    name: 'Monarquia',         sciMult: 1.00, warBias: 0.55, gdpMult: 1.05, popMult: 1.08, icon: '👑' },
  { id: 'republic',    name: 'República',         sciMult: 1.25, warBias: 0.26, gdpMult: 1.25, popMult: 1.15, icon: '⚖️' },
  { id: 'empire',      name: 'Império',           sciMult: 1.08, warBias: 0.82, gdpMult: 1.12, popMult: 1.02, icon: '🦅' },
  { id: 'theocracy',   name: 'Teocracia',         sciMult: 0.95, warBias: 0.52, gdpMult: 0.95, popMult: 1.22, icon: '☀️' },
  { id: 'technocracy', name: 'Tecnocracia',       sciMult: 1.60, warBias: 0.28, gdpMult: 1.32, popMult: 0.96, icon: '🧬' },
  { id: 'megacorp',    name: 'Megacorporação',    sciMult: 1.38, warBias: 0.45, gdpMult: 1.72, popMult: 1.05, icon: '💹' },
  { id: 'federation',  name: 'Federação Unida',   sciMult: 1.35, warBias: 0.18, gdpMult: 1.40, popMult: 1.18, icon: '🌐' },
  { id: 'junta',       name: 'Ditadura Militar',  sciMult: 1.02, warBias: 0.90, gdpMult: 0.95, popMult: 0.95, icon: '🎖️' },
  { id: 'commune',     name: 'Comuna Popular',    sciMult: 1.10, warBias: 0.34, gdpMult: 1.02, popMult: 1.25, icon: '🌾' },
  { id: 'arcane',      name: 'Seita Cultivadora', sciMult: 1.48, warBias: 0.38, gdpMult: 1.15, popMult: 1.00, icon: '☯️' },
  { id: 'galactic',    name: 'Império Galáctico', sciMult: 1.70, warBias: 0.65, gdpMult: 1.60, popMult: 1.15, icon: '🌌' },
];

GM.RELIGIONS = [
  { id: 'monolith_order', name: 'Ordem do Monólito', icon: '🗿', color: '#c084fc', sciBonus: 0.22, atkBonus: 0.05, moodBonus: 8,  desc: 'Adoram Monólitos e ascensão genética.' },
  { id: 'dao_heaven',     name: 'Caminho do Dao',    icon: '☯️', color: '#38bdf8', sciBonus: 0.18, atkBonus: 0.14, moodBonus: 12, desc: 'Seita de cultivo: acelera ganho de Qi em 50%.' },
  { id: 'solar_cult',     name: 'Culto Solar',       icon: '☀️', color: '#facc15', sciBonus: 0.05, atkBonus: 0.18, moodBonus: 6,  desc: 'Veneram o Sol; guerreiros ferozes sob calor.' },
  { id: 'gaia_way',       name: 'Caminho de Gaia',   icon: '🌿', color: '#4ade80', sciBonus: 0.10, atkBonus: 0.00, moodBonus: 14, desc: 'Harmonia ecológica; cidades emitem menos CO₂.' },
  { id: 'iron_creed',     name: 'Credo do Aço',      icon: '⚒️', color: '#94a3b8', sciBonus: 0.15, atkBonus: 0.22, moodBonus: 4,  desc: 'Foco em forja, mineração e poder militar.' },
  { id: 'techno_faith',   name: 'Tecno-Sintonia',    icon: '⚡', color: '#22d3ee', sciBonus: 0.32, atkBonus: 0.10, moodBonus: 5,  desc: 'Fé no progresso cibernético e robótica.' },
  { id: 'void_whisper',   name: 'Sussurro do Abismo',icon: '👁️', color: '#f43f5e', sciBonus: 0.12, atkBonus: 0.28, moodBonus: -5, desc: 'Seita sombria sedenta por conquista e caos.' },
];

GM.CULTURE_TECHS = [
  { id: 'farming',     name: 'Agricultura',      icon: '🌾', minEra: 0, desc: 'Fazendas aceleram crescimento populacional.' },
  { id: 'mining',      name: 'Mineração',        icon: '⛏️', minEra: 0, desc: 'Extrai pedra, ferro e ouro de depósitos.' },
  { id: 'navigation',  name: 'Navegação Naval',  icon: '⛵', minEra: 1, desc: 'Permite construir portos, navios comerciais e de guerra.' },
  { id: 'walls',       name: 'Muralhas Urbanas', icon: '🧱', minEra: 2, desc: 'Cidades constroem defesas ao redor da capital.' },
  { id: 'metallurgy',  name: 'Metalurgia',       icon: '🗡️', minEra: 2, desc: '+20% ataque para todos os soldados da cultura.' },
  { id: 'banking',     name: 'Bancos & Bolsa',   icon: '🏦', minEra: 4, desc: '+35% PIB e corporações mais valiosas.' },
  { id: 'aviation',    name: 'Aviação Militar',  icon: '✈️', minEra: 5, desc: 'Esquadrões aéreos mais rápidos e precisos.' },
  { id: 'genetics_k',  name: 'Bioengenharia',    icon: '🧬', minEra: 6, desc: 'Cidadãos nascem com traços positivos extras.' },
  { id: 'clean_fusion',name: 'Fusão Limpa',      icon: '🔋', minEra: 6, desc: 'Reduz em 70% a poluição industrial.' },
  { id: 'orbital_def', name: 'Escudo Orbital',   icon: '🛡️', minEra: 7, desc: 'Intercepta 55% dos ICBMs inimigos no ar!' },
];

GM.COUNCIL_RESOLUTIONS = [
  { id: 'carbon_zero',  name: 'Acordo de Carbono Zero',        icon: '🌱', desc: 'Reduz emissão global de CO₂ das cidades em 55%.' },
  { id: 'nuke_ban',     name: 'Tratado Anti-Nuclear',          icon: '🕊️', desc: 'Proíbe lançamento de ICBMs pelas nações signatárias.' },
  { id: 'free_trade',   name: 'Zona de Livre Comércio Global', icon: '🚢', desc: 'Dobra o lucro de navios e caravanas comerciais.' },
  { id: 'monolith_law', name: 'Proteção aos Monólitos',        icon: '🗿', desc: 'Acelera em 40% a ciência e ondas dos Monólitos.' },
  { id: 'space_pact',   name: 'Pacto Científico & Cultivo',    icon: '🚀', desc: '+30% pesquisa e +30% ganho de Qi global.' },
];

GM.WORLD_AGES = [
  { id: 'hope',    name: 'Era da Esperança',  icon: '🌤️', tempDelta: 0,   skyTop: '#1d4ed8', skyBot: '#93c5fd', tint: 'rgba(0,0,0,0)',           desc: 'Clima equilibrado, boas colheitas e prosperidade.' },
  { id: 'sun',     name: 'Era do Sol',        icon: '🔥', tempDelta: +8,  skyTop: '#b45309', skyBot: '#fde68a', tint: 'rgba(255,140,40,0.12)',   desc: 'Calor intenso, secas, derretimento polar e fogo.' },
  { id: 'ice',     name: 'Era do Gelo',       icon: '❄️', tempDelta: -13, skyTop: '#1e3a5f', skyBot: '#cbd5e1', tint: 'rgba(130,200,255,0.16)',  desc: 'Geleiras avançam, mares congelam e recuam.' },
  { id: 'moon',    name: 'Era da Lua Mística',icon: '🌙', tempDelta: -2,  skyTop: '#1e1b4b', skyBot: '#6d28d9', tint: 'rgba(40,35,95,0.20)',     desc: 'Monólitos e Cultivo de Qi ganham +60% de força.' },
  { id: 'ash',     name: 'Era das Cinzas',    icon: '🌋', tempDelta: -4,  skyTop: '#3f3f46', skyBot: '#a1a1aa', tint: 'rgba(90,75,65,0.22)',     desc: 'Cinzas vulcânicas, doenças e céu acinzentado.' },
  { id: 'chaos',   name: 'Era do Caos',       icon: '⚡', tempDelta: +4,  skyTop: '#450a0a', skyBot: '#dc2626', tint: 'rgba(140,20,30,0.16)',    desc: 'Fúria generalizada, guerras e rebeliões!' },
  { id: 'wonders', name: 'Era das Maravilhas',icon: '✨', tempDelta: +1,  skyTop: '#0f766e', skyBot: '#a7f3d0', tint: 'rgba(45,212,191,0.10)',   desc: 'Ciência +50%, Qi abundante e comércio aquecido.' },
];

// 50 TRAÇOS GENÉTICOS & MUTAÇÕES (18 base + 32 novos!)
GM.TRAITS = {
  // --- Originais (18) ---
  giant:          { id: 'giant',          name: 'Gigante',        icon: '🗿', color: '#e69f56', hpMult: 1.65, atkMult: 1.35, spdMult: 0.84, sciMult: 0.95, qiMult: 1.0,  desc: '+65% Vida, +35% Ataque, grande estatura.' },
  tiny:           { id: 'tiny',           name: 'Minúsculo',      icon: '🐁', color: '#f9a8d4', hpMult: 0.72, atkMult: 0.85, spdMult: 1.35, sciMult: 1.15, qiMult: 1.0,  desc: 'Menor, muito ágil (+35% vel.).' },
  genius:         { id: 'genius',         name: 'Gênio',          icon: '🧠', color: '#38bdf8', hpMult: 0.95, atkMult: 1.00, spdMult: 1.05, sciMult: 1.85, qiMult: 1.3,  desc: '+85% Ciência e +30% Cultivo.' },
  fast:           { id: 'fast',           name: 'Veloz',          icon: '⚡', color: '#ffe052', hpMult: 0.95, atkMult: 1.05, spdMult: 1.48, sciMult: 1.00, qiMult: 1.0,  desc: '+48% Velocidade de movimento.' },
  fireproof:      { id: 'fireproof',      name: 'Ignífugo',       icon: '🔥', color: '#ff7043', hpMult: 1.15, atkMult: 1.12, spdMult: 1.00, sciMult: 1.00, qiMult: 1.0,  desc: 'Imune a fogo, lava e calor.' },
  pyromaniac:     { id: 'pyromaniac',     name: 'Pirocinético',   icon: '☄️', color: '#fb923c', hpMult: 1.05, atkMult: 1.30, spdMult: 1.05, sciMult: 0.95, qiMult: 1.1,  desc: 'Ataques incendeiam inimigos e solo.' },
  regen:          { id: 'regen',          name: 'Regeneração',    icon: '💚', color: '#4ade80', hpMult: 1.22, atkMult: 1.00, spdMult: 1.00, sciMult: 1.00, qiMult: 1.1,  desc: 'Regenera vida continuamente.' },
  immortal:       { id: 'immortal',       name: 'Imortal',        icon: '✨', color: '#facc15', hpMult: 1.40, atkMult: 1.22, spdMult: 1.05, sciMult: 1.25, qiMult: 1.4,  desc: 'Não morre de velhice nem praga.' },
  amphibious:     { id: 'amphibious',     name: 'Anfíbio',        icon: '🌊', color: '#0ea5e9', hpMult: 1.08, atkMult: 1.00, spdMult: 1.12, sciMult: 1.00, qiMult: 1.0,  desc: 'Nada facilmente em águas rasas.' },
  winged:         { id: 'winged',         name: 'Alado',          icon: '🪽', color: '#e2e8f0', hpMult: 0.95, atkMult: 1.10, spdMult: 1.42, sciMult: 1.05, qiMult: 1.1,  desc: 'Voa sobre oceanos, montanhas e lava.' },
  toxic:          { id: 'toxic',          name: 'Tóxico',         icon: '☢️', color: '#a3e635', hpMult: 1.12, atkMult: 1.25, spdMult: 1.00, sciMult: 1.00, qiMult: 1.0,  desc: 'Imune à radiação e envenena alvos.' },
  telepath:       { id: 'telepath',       name: 'Telepata',       icon: '🔮', color: '#c084fc', hpMult: 1.00, atkMult: 1.18, spdMult: 1.10, sciMult: 1.55, qiMult: 1.4,  desc: 'Conexão psíquica (+55% ciência, +40% Qi).' },
  cybernetic:     { id: 'cybernetic',     name: 'Cibernético',    icon: '🤖', color: '#22d3ee', hpMult: 1.38, atkMult: 1.42, spdMult: 1.22, sciMult: 1.50, qiMult: 1.0,  desc: 'Implantes biônicos de combate.' },
  savage:         { id: 'savage',         name: 'Feroz',          icon: '🩸', color: '#ef4444', hpMult: 1.18, atkMult: 1.48, spdMult: 1.14, sciMult: 0.80, qiMult: 1.0,  desc: 'Instinto guerreiro letal.' },
  peaceful:       { id: 'peaceful',       name: 'Pacífico',       icon: '🕊️', color: '#f8fafc', hpMult: 1.00, atkMult: 0.75, spdMult: 1.00, sciMult: 1.28, qiMult: 1.3,  desc: 'Prefere paz, comércio e meditação.' },
  photosynth:     { id: 'photosynth',     name: 'Fotossíntese',   icon: '🌱', color: '#22c55e', hpMult: 1.15, atkMult: 0.95, spdMult: 0.98, sciMult: 1.10, qiMult: 1.2,  desc: 'Regenera ao sol e absorve CO₂.' },
  greedy:         { id: 'greedy',         name: 'Ambicioso',      icon: '💰', color: '#fbbf24', hpMult: 1.00, atkMult: 1.12, spdMult: 1.08, sciMult: 1.05, qiMult: 1.0,  desc: 'Gera +60% PIB/ouro.' },
  lucky:          { id: 'lucky',          name: 'Sortudo',        icon: '🍀', color: '#34d399', hpMult: 1.10, atkMult: 1.20, spdMult: 1.10, sciMult: 1.20, qiMult: 1.25, desc: 'Críticos frequentes e sorte em tribulações.' },

  // --- +32 NOVOS TRAÇOS GENÉTICOS & MUTAÇÕES ---
  armored:        { id: 'armored',        name: 'Couraça Óssea',  icon: '🛡️', color: '#94a3b8', hpMult: 1.45, atkMult: 1.05, spdMult: 0.92, sciMult: 1.00, qiMult: 1.0,  desc: 'Exoesqueleto natural (+45% HP).' },
  vampiric:       { id: 'vampiric',       name: 'Vampírico',      icon: '🧛', color: '#e11d48', hpMult: 1.12, atkMult: 1.32, spdMult: 1.18, sciMult: 1.00, qiMult: 1.15, desc: 'Rouba 30% do dano causado como HP!' },
  berserker:      { id: 'berserker',      name: 'Berserker',      icon: '💢', color: '#dc2626', hpMult: 1.20, atkMult: 1.55, spdMult: 1.20, sciMult: 0.75, qiMult: 1.0,  desc: 'Fúria extrema quando ferido.' },
  thorns:         { id: 'thorns',         name: 'Espinhos',       icon: '🌵', color: '#65a30d', hpMult: 1.18, atkMult: 1.22, spdMult: 0.96, sciMult: 1.00, qiMult: 1.0,  desc: 'Devolve dano físico a atacantes.' },
  agile:          { id: 'agile',          name: 'Acrobata',       icon: '🤸', color: '#38bdf8', hpMult: 0.96, atkMult: 1.12, spdMult: 1.38, sciMult: 1.05, qiMult: 1.1,  desc: 'Alta esquiva e velocidade.' },
  titan_blood:    { id: 'titan_blood',    name: 'Sangue de Titã', icon: '🏛️', color: '#d97706', hpMult: 1.95, atkMult: 1.60, spdMult: 0.88, sciMult: 1.00, qiMult: 1.35, desc: 'Linhagem colossal ancestral!' },
  frostborn:      { id: 'frostborn',      name: 'Criogênico',     icon: '❄️', color: '#bae6fd', hpMult: 1.18, atkMult: 1.18, spdMult: 1.05, sciMult: 1.10, qiMult: 1.2,  desc: 'Imune ao frio extremo e lentifica inimigos.' },
  stormborn:      { id: 'stormborn',      name: 'Elétrico',       icon: '🌩️', color: '#60a5fa', hpMult: 1.05, atkMult: 1.42, spdMult: 1.30, sciMult: 1.15, qiMult: 1.35, desc: 'Canaliza relâmpagos em combate!' },
  shadowstep:     { id: 'shadowstep',     name: 'Sombrio',        icon: '🌑', color: '#6366f1', hpMult: 0.95, atkMult: 1.36, spdMult: 1.40, sciMult: 1.05, qiMult: 1.2,  desc: 'Passos nas sombras e ataque furtivo.' },
  venomous:       { id: 'venomous',       name: 'Peçonhento',     icon: '🐍', color: '#84cc16', hpMult: 1.02, atkMult: 1.34, spdMult: 1.12, sciMult: 1.00, qiMult: 1.0,  desc: 'Golpes aplicam veneno letal.' },
  stone_skin:     { id: 'stone_skin',     name: 'Pele de Pedra',  icon: '🪨', color: '#78716c', hpMult: 1.55, atkMult: 1.12, spdMult: 0.85, sciMult: 0.95, qiMult: 1.1,  desc: 'Resistência brutal contra explosões.' },
  fertile:        { id: 'fertile',        name: 'Hiper-Fértil',   icon: '🥚', color: '#f472b6', hpMult: 1.00, atkMult: 0.95, spdMult: 1.05, sciMult: 1.00, qiMult: 1.0,  desc: 'Gera linhagens numerosas rapidamente.' },
  charismatic:    { id: 'charismatic',    name: 'Carismático',    icon: '🌟', color: '#fbbf24', hpMult: 1.02, atkMult: 1.00, spdMult: 1.05, sciMult: 1.25, qiMult: 1.1,  desc: 'Eleva estabilidade e moral da nação.' },
  strategist:     { id: 'strategist',     name: 'Estrategista',   icon: '♟️', color: '#818cf8', hpMult: 1.08, atkMult: 1.35, spdMult: 1.10, sciMult: 1.35, qiMult: 1.1,  desc: 'Liderança tática superior em guerras.' },
  architect:      { id: 'architect',      name: 'Arquiteto',      icon: '📐', color: '#fb923c', hpMult: 1.05, atkMult: 0.95, spdMult: 1.02, sciMult: 1.30, qiMult: 1.0,  desc: 'Acelera construção de megacidades em 2x.' },
  alchemist:      { id: 'alchemist',      name: 'Alquimista',     icon: '⚗️', color: '#2dd4bf', hpMult: 1.05, atkMult: 1.15, spdMult: 1.02, sciMult: 1.45, qiMult: 1.55, desc: 'Refina pílulas de Qi e cura aliados.' },
  prophet:        { id: 'prophet',        name: 'Profeta',        icon: '📜', color: '#f5d0fe', hpMult: 1.00, atkMult: 1.05, spdMult: 1.05, sciMult: 1.35, qiMult: 1.45, desc: 'Visões divinas e fervor religioso.' },
  polyglot:       { id: 'polyglot',       name: 'Poliglota',      icon: '🗣️', color: '#67e8f9', hpMult: 1.00, atkMult: 1.00, spdMult: 1.05, sciMult: 1.40, qiMult: 1.0,  desc: 'Facilita tratados e comércio global.' },
  scholar:        { id: 'scholar',        name: 'Erudito',        icon: '📚', color: '#93c5fd', hpMult: 0.92, atkMult: 0.90, spdMult: 1.00, sciMult: 1.65, qiMult: 1.25, desc: 'Avança tecnologia cultural rapidamente.' },
  inventor:       { id: 'inventor',       name: 'Inventor',       icon: '⚙️', color: '#fcd34d', hpMult: 1.00, atkMult: 1.10, spdMult: 1.05, sciMult: 1.70, qiMult: 1.0,  desc: 'Impulsiona saltos de Era histórica!' },
  empath:         { id: 'empath',         name: 'Empata',         icon: '💖', color: '#fda4af', hpMult: 1.05, atkMult: 0.90, spdMult: 1.05, sciMult: 1.20, qiMult: 1.3,  desc: 'Acalma loucura e cura humor ao redor.' },
  stoic:          { id: 'stoic',          name: 'Estoico',        icon: '🗿', color: '#cbd5e1', hpMult: 1.25, atkMult: 1.10, spdMult: 0.98, sciMult: 1.15, qiMult: 1.35, desc: 'Mente inabalável; imune à Loucura.' },
  spirit_root:    { id: 'spirit_root',    name: 'Raiz Espiritual',icon: '☯️', color: '#38bdf8', hpMult: 1.15, atkMult: 1.20, spdMult: 1.10, sciMult: 1.15, qiMult: 2.2,  desc: 'Talento de Cultivo! Absorve Qi 2.2x mais rápido.' },
  heavenly_body:  { id: 'heavenly_body',  name: 'Corpo Celestial',icon: '☀️', color: '#fde047', hpMult: 1.50, atkMult: 1.45, spdMult: 1.22, sciMult: 1.25, qiMult: 3.4,  desc: 'Físico lendário de manhwa! Cultivo 3.4x!' },
  chrono_blood:   { id: 'chrono_blood',   name: 'Sangue Temporal',icon: '⏳', color: '#22d3ee', hpMult: 1.22, atkMult: 1.25, spdMult: 1.32, sciMult: 1.40, qiMult: 1.5,  desc: 'SOBREVIVE à Viagem Temporal (Regressão) mantendo memória e poder!' },
  quantum:        { id: 'quantum',        name: 'Quântico',       icon: '⚛️', color: '#a78bfa', hpMult: 1.10, atkMult: 1.38, spdMult: 1.55, sciMult: 1.60, qiMult: 1.4,  desc: 'Salto quântico em combate e velocidade surreal.' },
  bioluminescent: { id: 'bioluminescent', name: 'Bioluminescente',icon: '🪼', color: '#5eead4', hpMult: 1.08, atkMult: 1.08, spdMult: 1.08, sciMult: 1.15, qiMult: 1.25, desc: 'Brilha com luz própria e eleva moral.' },
  crystalline:    { id: 'crystalline',    name: 'Corpo Cristal',  icon: '💎', color: '#7dd3fc', hpMult: 1.48, atkMult: 1.28, spdMult: 0.95, sciMult: 1.25, qiMult: 1.65, desc: 'Reflete energia e condensa Qi puro.' },
  void_touched:   { id: 'void_touched',   name: 'Tocado p/ Vazio',icon: '🕳️', color: '#c084fc', hpMult: 1.30, atkMult: 1.65, spdMult: 1.25, sciMult: 1.30, qiMult: 1.85, desc: 'Mutação cósmica de dano devastador.' },
  phoenix_soul:   { id: 'phoenix_soul',   name: 'Alma da Fênix',  icon: '🔥', color: '#f97316', hpMult: 1.35, atkMult: 1.35, spdMult: 1.18, sciMult: 1.15, qiMult: 1.75, desc: 'Renasce em chamas 1 vez ao morrer!' },
  overclocked:    { id: 'overclocked',    name: 'Overclock',      icon: '⚡', color: '#06b6d4', hpMult: 0.92, atkMult: 1.50, spdMult: 1.52, sciMult: 1.75, qiMult: 1.1,  desc: 'Cérebro acelerado ao limite cibernético.' },
  leviathan:      { id: 'leviathan',      name: 'Leviatã',        icon: '🐋', color: '#0284c7', hpMult: 1.75, atkMult: 1.45, spdMult: 1.08, sciMult: 1.00, qiMult: 1.3,  desc: 'Colosso anfíbio dos mares profundos.' },

  // --- +30 NOVOS TRAÇOS v5.0 (Total: 80 Traços separados por 5 Raridades!) ---
  // Comuns (+7)
  hardy:          { id: 'hardy',          name: 'Robusto',        icon: '💪', color: '#cbd5e1', rarity: 'common',    hpMult: 1.20, atkMult: 1.08, spdMult: 1.00, sciMult: 1.00, qiMult: 1.0,  desc: 'Saúde firme (+20% Vida).' },
  farmer:         { id: 'farmer',         name: 'Lavrador',       icon: '🌾', color: '#a3e635', rarity: 'common',    hpMult: 1.06, atkMult: 0.98, spdMult: 1.02, sciMult: 1.05, qiMult: 1.0,  desc: 'Colheitas abundantes e cidades prósperas.' },
  hunter:         { id: 'hunter',         name: 'Caçador',        icon: '🏹', color: '#fbbf24', rarity: 'common',    hpMult: 1.04, atkMult: 1.22, spdMult: 1.15, sciMult: 1.00, qiMult: 1.0,  desc: 'Precisão letal à distância.' },
  artisan:        { id: 'artisan',        name: 'Artesão',        icon: '🔨', color: '#f59e0b', rarity: 'common',    hpMult: 1.05, atkMult: 1.06, spdMult: 1.00, sciMult: 1.22, qiMult: 1.0,  desc: 'Constrói casas e oficinas com maestria.' },
  sailor:         { id: 'sailor',         name: 'Navegador',      icon: '⚓', color: '#38bdf8', rarity: 'common',    hpMult: 1.05, atkMult: 1.05, spdMult: 1.16, sciMult: 1.10, qiMult: 1.0,  desc: 'Destemido nos mares e rotas comerciais.' },
  miner:          { id: 'miner',          name: 'Minerador',      icon: '⛏️', color: '#94a3b8', rarity: 'common',    hpMult: 1.15, atkMult: 1.12, spdMult: 0.98, sciMult: 1.08, qiMult: 1.0,  desc: 'Extrai o dobro de ouro e mitril.' },
  swift_heal:     { id: 'swift_heal',     name: 'Cura Rápida',    icon: '🩹', color: '#4ade80', rarity: 'common',    hpMult: 1.12, atkMult: 1.00, spdMult: 1.05, sciMult: 1.00, qiMult: 1.05, desc: 'Recupera ferimentos rapidamente.' },

  // Raros (+7)
  swordmaster:    { id: 'swordmaster',    name: 'Mestre Espada',  icon: '⚔️', color: '#60a5fa', rarity: 'rare',      hpMult: 1.18, atkMult: 1.52, spdMult: 1.24, sciMult: 1.05, qiMult: 1.25, desc: 'Esgrima impecável (+52% ATK, +24% Vel.).' },
  archmage:       { id: 'archmage',       name: 'Arquimago',      icon: '🪄', color: '#818cf8', rarity: 'rare',      hpMult: 1.05, atkMult: 1.44, spdMult: 1.08, sciMult: 1.62, qiMult: 1.65, desc: 'Domina magia arcana e fluxo de Qi.' },
  shadow_blade:   { id: 'shadow_blade',   name: 'Lâmina Oculta',  icon: '🗡️', color: '#6366f1', rarity: 'rare',      hpMult: 1.00, atkMult: 1.58, spdMult: 1.42, sciMult: 1.05, qiMult: 1.15, desc: 'Críticos furtivos devastadores.' },
  iron_will:      { id: 'iron_will',      name: 'Vontade Ferro',  icon: '🛡️', color: '#38bdf8', rarity: 'rare',      hpMult: 1.42, atkMult: 1.18, spdMult: 1.00, sciMult: 1.15, qiMult: 1.30, desc: 'Imune à loucura e firme em batalhas.' },
  beast_tamer:    { id: 'beast_tamer',    name: 'Domador',        icon: '🐾', color: '#2dd4bf', rarity: 'rare',      hpMult: 1.16, atkMult: 1.24, spdMult: 1.18, sciMult: 1.15, qiMult: 1.20, desc: 'Harmonia com fauna e feras.' },
  runesmith:      { id: 'runesmith',      name: 'Ferreiro Rúnico',icon: '🔥', color: '#fb923c', rarity: 'rare',      hpMult: 1.24, atkMult: 1.35, spdMult: 1.00, sciMult: 1.48, qiMult: 1.35, desc: 'Forja armas rúnicas para o reino.' },
  noble_blood:    { id: 'noble_blood',    name: 'Sangue Nobre',   icon: '👑', color: '#60a5fa', rarity: 'rare',      hpMult: 1.18, atkMult: 1.18, spdMult: 1.08, sciMult: 1.32, qiMult: 1.25, desc: 'Linhagem real que eleva estabilidade e PIB.' },

  // Lendários (+6)
  dragon_heart:   { id: 'dragon_heart',   name: 'Coração Dragão', icon: '🐉', color: '#facc15', rarity: 'legendary', hpMult: 1.85, atkMult: 1.72, spdMult: 1.20, sciMult: 1.15, qiMult: 1.85, desc: 'Vitalidade dracônica e chamas ancestrais!' },
  star_forged:    { id: 'star_forged',    name: 'Forjado Estrela',icon: '🌟', color: '#fde047', rarity: 'legendary', hpMult: 1.55, atkMult: 1.55, spdMult: 1.28, sciMult: 1.65, qiMult: 2.10, desc: 'Corpo temperado com poeira estelar!' },
  king_aura:      { id: 'king_aura',      name: 'Aura de Rei',    icon: '🦁', color: '#f59e0b', rarity: 'legendary', hpMult: 1.48, atkMult: 1.52, spdMult: 1.16, sciMult: 1.45, qiMult: 1.50, desc: 'Presença imperial que inspira exércitos!' },
  sage_mind:      { id: 'sage_mind',      name: 'Mente do Sábio', icon: '📖', color: '#fbbf24', rarity: 'legendary', hpMult: 1.15, atkMult: 1.25, spdMult: 1.15, sciMult: 2.30, qiMult: 2.00, desc: '+130% Ciência, +40 QI e sabedoria rara!' },
  celestial_wings:{ id: 'celestial_wings',name: 'Asas Celestiais',icon: '👼', color: '#fef08a', rarity: 'legendary', hpMult: 1.42, atkMult: 1.45, spdMult: 1.62, sciMult: 1.30, qiMult: 1.80, desc: 'Voo divino em velocidade surreal!' },
  blood_lord:     { id: 'blood_lord',     name: 'Senhor Carmesim',icon: '🩸', color: '#f43f5e', rarity: 'legendary', hpMult: 1.50, atkMult: 1.68, spdMult: 1.34, sciMult: 1.15, qiMult: 1.55, desc: 'Soberano vampírico: drena 45% de vida!' },

  // Míticos (+6)
  world_ender:    { id: 'world_ender',    name: 'Arauto Caos',    icon: '☄️', color: '#e879f9', rarity: 'mythic',    hpMult: 2.10, atkMult: 2.25, spdMult: 1.32, sciMult: 1.20, qiMult: 1.90, desc: 'Poder apocalíptico capaz de destruir exércitos!' },
  primordial_qi:  { id: 'primordial_qi',  name: 'Qi Primordial',  icon: '🌌', color: '#d946ef', rarity: 'mythic',    hpMult: 1.65, atkMult: 1.75, spdMult: 1.30, sciMult: 1.50, qiMult: 4.50, desc: 'Cultivo 4.5x mais rápido com energia do caos primordial!' },
  eternal_emperor:{ id: 'eternal_emperor',name: 'Imperador Eterno',icon:'👑', color: '#c084fc', rarity: 'mythic',    hpMult: 2.20, atkMult: 1.90, spdMult: 1.25, sciMult: 1.80, qiMult: 2.40, desc: 'Imortal absoluto, governante invencível!' },
  astral_body:    { id: 'astral_body',    name: 'Corpo Astral',   icon: '✨', color: '#a855f7', rarity: 'mythic',    hpMult: 1.75, atkMult: 1.80, spdMult: 1.65, sciMult: 1.85, qiMult: 2.60, desc: 'Voa, atravessa dimensões e ignora fogo/radiação!' },
  reality_weaver: { id: 'reality_weaver', name: 'Tecelão Real',   icon: '🔮', color: '#e879f9', rarity: 'mythic',    hpMult: 1.60, atkMult: 1.85, spdMult: 1.48, sciMult: 2.50, qiMult: 2.80, desc: 'Dobra as leis da física e acelera saltos de Era!' },
  nine_tails:     { id: 'nine_tails',     name: 'Nove Caudas',    icon: '🦊', color: '#f472b6', rarity: 'mythic',    hpMult: 1.70, atkMult: 1.72, spdMult: 1.55, sciMult: 1.70, qiMult: 3.10, desc: 'Linhagem mítica Kitsune de imenso charme e Qi!' },

  // Únicos (+4)
  transmigrator:  { id: 'transmigrator',  name: 'Alma Transmigrada',icon:'🌀',color: '#fb7185', rarity: 'unique',    hpMult: 1.45, atkMult: 1.55, spdMult: 1.30, sciMult: 3.20, qiMult: 2.40, desc: 'ÚNICO: Viajante de outro mundo com memórias avançadas!' },
  system_host:    { id: 'system_host',    name: 'Portador Sistema',icon:'📱', color: '#f43f5e', rarity: 'unique',    hpMult: 1.75, atkMult: 1.85, spdMult: 1.40, sciMult: 2.60, qiMult: 3.50, desc: 'ÚNICO: Possui um Sistema pessoal de missões e evolução!' },
  chosen_one:     { id: 'chosen_one',     name: 'O Escolhido',    icon: '⚡', color: '#fb7185', rarity: 'unique',    hpMult: 2.35, atkMult: 2.35, spdMult: 1.50, sciMult: 2.10, qiMult: 3.20, desc: 'ÚNICO: Protagonista abençoado pelo destino do planeta!' },
  world_architect:{ id: 'world_architect',name: 'Arquiteto Mundo',icon: '🏛️', color: '#f43f5e', rarity: 'unique',    hpMult: 1.80, atkMult: 1.60, spdMult: 1.35, sciMult: 3.50, qiMult: 2.50, desc: 'ÚNICO: Ergue metrópoles e revoluciona civilizações!' },
};

// Classificação automática de raridade para TODOS os 80 traços!
GM.RARITIES = {
  common:    { id: 'common',    name: 'Comum',    icon: '⚪', color: '#cbd5e1', bg: 'rgba(148,163,184,0.14)', weight: 52 },
  rare:      { id: 'rare',      name: 'Raro',     icon: '🔵', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)',  weight: 28 },
  legendary: { id: 'legendary', name: 'Lendário', icon: '🟡', color: '#facc15', bg: 'rgba(250,204,21,0.18)',  weight: 13 },
  mythic:    { id: 'mythic',    name: 'Mítico',   icon: '🟣', color: '#e879f9', bg: 'rgba(232,121,249,0.20)', weight: 5.5 },
  unique:    { id: 'unique',    name: 'Único',    icon: '🔴', color: '#fb7185', bg: 'rgba(244,63,94,0.24)',   weight: 1.5 },
};
(function assignRarities() {
  const map = {
    // Únicos
    chrono_blood: 'unique',
    // Míticos
    heavenly_body: 'mythic', phoenix_soul: 'mythic', void_touched: 'mythic', quantum: 'mythic', leviathan: 'mythic', immortal: 'mythic',
    // Lendários
    titan_blood: 'legendary', overclocked: 'legendary', cybernetic: 'legendary', crystalline: 'legendary', vampiric: 'legendary',
    stormborn: 'legendary', spirit_root: 'legendary', genius: 'legendary', prophet: 'legendary',
    // Raros
    giant: 'rare', pyromaniac: 'rare', regen: 'rare', winged: 'rare', telepath: 'rare', berserker: 'rare',
    shadowstep: 'rare', stone_skin: 'rare', strategist: 'rare', architect: 'rare', alchemist: 'rare',
    scholar: 'rare', inventor: 'rare', empath: 'rare', stoic: 'rare', bioluminescent: 'rare', frostborn: 'rare',
  };
  for (const k in GM.TRAITS) {
    if (!GM.TRAITS[k].rarity) GM.TRAITS[k].rarity = map[k] || 'common';
  }
})();
GM.TRAIT_KEYS = Object.keys(GM.TRAITS);

// 10 BÊNÇÃOS DIVINAS!
GM.BLESSINGS = {
  bless_sun:       { id: 'bless_sun',       name: 'Bênção do Sol',       icon: '☀️', color: '#f59e0b', hpMult: 1.20, atkMult: 1.35, spdMult: 1.08, sciMult: 1.05, qiMult: 1.25, desc: '+35% ATK, imune ao fogo e aura solar!' },
  bless_moon:      { id: 'bless_moon',      name: 'Bênção da Lua',       icon: '🌙', color: '#818cf8', hpMult: 1.15, atkMult: 1.15, spdMult: 1.12, sciMult: 1.25, qiMult: 1.85, desc: '+85% Cultivo de Qi e regeneração lunar!' },
  bless_gaia:      { id: 'bless_gaia',      name: 'Bênção de Gaia',      icon: '🌿', color: '#22c55e', hpMult: 1.60, atkMult: 1.08, spdMult: 1.05, sciMult: 1.15, qiMult: 1.30, desc: '+60% HP máximo e imunidade a pragas!' },
  bless_wisdom:    { id: 'bless_wisdom',    name: 'Bênção Sabedoria',    icon: '📚', color: '#38bdf8', hpMult: 1.05, atkMult: 1.10, spdMult: 1.05, sciMult: 2.20, qiMult: 1.45, iqBonus: 45, desc: '+45 QI, +120% Ciência e momentos Eureka!' },
  bless_war:       { id: 'bless_war',       name: 'Bênção de Ares',      icon: '⚔️', color: '#ef4444', hpMult: 1.30, atkMult: 1.72, spdMult: 1.20, sciMult: 1.00, qiMult: 1.15, desc: '+72% ATK e fúria de guerreiro lendário!' },
  bless_fortune:   { id: 'bless_fortune',   name: 'Bênção da Fortuna',   icon: '💰', color: '#facc15', hpMult: 1.12, atkMult: 1.20, spdMult: 1.15, sciMult: 1.35, qiMult: 1.35, desc: '+150% PIB, críticos frequentes e sorte!' },
  bless_wind:      { id: 'bless_wind',      name: 'Bênção dos Ventos',   icon: '💨', color: '#67e8f9', hpMult: 1.10, atkMult: 1.15, spdMult: 1.65, sciMult: 1.10, qiMult: 1.20, canFly: true, desc: '+65% Velocidade e poder de Voar!' },
  bless_time:      { id: 'bless_time',      name: 'Bênção de Cronos',    icon: '⏳', color: '#22d3ee', hpMult: 1.25, atkMult: 1.25, spdMult: 1.30, sciMult: 1.45, qiMult: 1.50, timeImmune: true, desc: 'Imunidade Temporal (Regressão) e juventude!' },
  bless_phoenix:   { id: 'bless_phoenix',   name: 'Bênção da Fênix',     icon: '🔥', color: '#f97316', hpMult: 1.45, atkMult: 1.40, spdMult: 1.20, sciMult: 1.15, qiMult: 1.60, immortal: true, desc: 'Imortalidade + renasce das cinzas!' },
  bless_ascension: { id: 'bless_ascension', name: 'Bênção da Ascensão',  icon: '👑', color: '#e879f9', hpMult: 1.55, atkMult: 1.55, spdMult: 1.25, sciMult: 1.50, qiMult: 2.50, desc: 'Salto de Reino de Cultivo + Traço Lendário!' },
};
GM.BLESSING_LIST = Object.values(GM.BLESSINGS);

// 18 Raças Sencientes (+6 novas!) + 8 Fauna + 2 Chefes
GM.SPECIES = {
  human:     { id: 'human',     name: 'Humanos',        plural: 'Humanos',         sapient: true,  color: '#f2c9a0', accent: '#3b82f6', baseHp: 88,  baseAtk: 10, baseSpd: 1.05, baseSci: 1.18, defaultTraits: [],                               icon: '🧑' },
  elf:       { id: 'elf',       name: 'Elfos',          plural: 'Elfos',           sapient: true,  color: '#fce2c4', accent: '#22c55e', baseHp: 78,  baseAtk: 11, baseSpd: 1.24, baseSci: 1.28, defaultTraits: ['fast', 'photosynth', 'spirit_root'], icon: '🧝' },
  orc:       { id: 'orc',       name: 'Orcs',           plural: 'Orcs',            sapient: true,  color: '#6ca84c', accent: '#ef4444', baseHp: 128, baseAtk: 16, baseSpd: 0.98, baseSci: 0.82, defaultTraits: ['savage', 'regen'],              icon: '👹' },
  dwarf:     { id: 'dwarf',     name: 'Anões',          plural: 'Anões',           sapient: true,  color: '#e5b890', accent: '#f59e0b', baseHp: 122, baseAtk: 13, baseSpd: 0.90, baseSci: 1.24, defaultTraits: ['fireproof', 'greedy', 'miner'], icon: '🧔' },

  // +6 NOVAS RAÇAS SENCIENTES v5.0!
  demon:     { id: 'demon',     name: 'Demônios',       plural: 'Demônios',        sapient: true,  color: '#dc2626', accent: '#991b1b', baseHp: 138, baseAtk: 19, baseSpd: 1.16, baseSci: 1.08, defaultTraits: ['fireproof', 'pyromaniac', 'savage'], icon: '😈' },
  angel:     { id: 'angel',     name: 'Celestiais',     plural: 'Celestiais',      sapient: true,  color: '#fef3c7', accent: '#facc15', baseHp: 118, baseAtk: 15, baseSpd: 1.42, baseSci: 1.38, defaultTraits: ['winged', 'peaceful', 'celestial_wings'], icon: '👼' },
  vampire:   { id: 'vampire',   name: 'Vampiros',       plural: 'Vampiros',        sapient: true,  color: '#e2e8f0', accent: '#be123c', baseHp: 114, baseAtk: 17, baseSpd: 1.32, baseSci: 1.26, defaultTraits: ['vampiric', 'immortal', 'shadowstep'], icon: '🧛' },
  dragonkin: { id: 'dragonkin', name: 'Draconatos',     plural: 'Draconatos',      sapient: true,  color: '#ea580c', accent: '#f59e0b', baseHp: 162, baseAtk: 21, baseSpd: 1.10, baseSci: 1.14, defaultTraits: ['fireproof', 'armored', 'dragon_heart'], icon: '🐲' },
  automaton: { id: 'automaton', name: 'Autômatos',      plural: 'Autômatos',       sapient: true,  color: '#94a3b8', accent: '#06b6d4', baseHp: 152, baseAtk: 16, baseSpd: 1.06, baseSci: 1.62, defaultTraits: ['cybernetic', 'immortal', 'stoic'], icon: '🤖' },
  kitsune:   { id: 'kitsune',   name: 'Kitsunes',       plural: 'Kitsunes',        sapient: true,  color: '#fed7aa', accent: '#f472b6', baseHp: 94,  baseAtk: 13, baseSpd: 1.36, baseSci: 1.36, defaultTraits: ['spirit_root', 'charismatic', 'lucky'], icon: '🦊' },

  wolf:      { id: 'wolf',      name: 'Lobo Selvagem',  plural: 'Lobos Selvagens', sapient: false, upliftTo: 'lupino',  color: '#9ca3af', accent: '#64748b', baseHp: 62,  baseAtk: 12, baseSpd: 1.38, baseSci: 0, defaultTraits: ['fast'],             icon: '🐺' },
  frog:      { id: 'frog',      name: 'Sapo Gigante',   plural: 'Sapos Gigantes',  sapient: false, upliftTo: 'anfibio', color: '#4ade80', accent: '#16a34a', baseHp: 48,  baseAtk: 7,  baseSpd: 1.12, baseSci: 0, defaultTraits: ['amphibious'],       icon: '🐸' },
  crab:      { id: 'crab',      name: 'Caranguejo',     plural: 'Caranguejos',     sapient: false, upliftTo: 'crustax', color: '#f87171', accent: '#dc2626', baseHp: 80,  baseAtk: 10, baseSpd: 0.92, baseSci: 0, defaultTraits: ['amphibious','armored'], icon: '🦀' },
  bear:      { id: 'bear',      name: 'Urso Polar',     plural: 'Ursos Polares',   sapient: false, upliftTo: 'ursoide', color: '#d6c7b2', accent: '#92400e', baseHp: 135, baseAtk: 17, baseSpd: 0.94, baseSci: 0, defaultTraits: ['giant','frostborn'],icon: '🐻' },
  eagle:     { id: 'eagle',     name: 'Águia Real',     plural: 'Águias Reais',    sapient: false, upliftTo: 'avian',   color: '#b4834b', accent: '#0284c7', baseHp: 58,  baseAtk: 11, baseSpd: 1.50, baseSci: 0, defaultTraits: ['winged', 'fast'],   icon: '🦅' },
  rat:       { id: 'rat',       name: 'Rato das Ruínas',plural: 'Ratos das Ruínas',sapient: false, upliftTo: 'ratto',   color: '#a8a29e', accent: '#84cc16', baseHp: 42,  baseAtk: 7,  baseSpd: 1.30, baseSci: 0, defaultTraits: ['tiny', 'toxic'],    icon: '🐀' },
  cat:       { id: 'cat',       name: 'Felino Selvagem',plural: 'Felinos Selvagens',sapient: false,upliftTo: 'felideo', color: '#fbbf24', accent: '#ec4899', baseHp: 64,  baseAtk: 11, baseSpd: 1.40, baseSci: 0, defaultTraits: ['fast', 'lucky'],    icon: '🐱' },
  croc:      { id: 'croc',      name: 'Jacaré Ancestral',plural:'Jacarés Ancestrais',sapient:false,upliftTo: 'saurian', color: '#3f7d3a', accent: '#10b981', baseHp: 118, baseAtk: 16, baseSpd: 0.96, baseSci: 0, defaultTraits: ['amphibious','savage'],icon:'🐊' },

  lupino:    { id: 'lupino',    name: 'Lupinos',        plural: 'Lupinos',         sapient: true,  uplifted: true, color: '#cbd5e1', accent: '#a855f7', baseHp: 102, baseAtk: 15, baseSpd: 1.34, baseSci: 1.08, defaultTraits: ['fast', 'savage'],      icon: '🐺' },
  anfibio:   { id: 'anfibio',   name: 'Ribbits',        plural: 'Ribbits',         sapient: true,  uplifted: true, color: '#4ade80', accent: '#06b6d4', baseHp: 84,  baseAtk: 10, baseSpd: 1.16, baseSci: 1.32, defaultTraits: ['amphibious', 'regen'], icon: '🐸' },
  crustax:   { id: 'crustax',   name: 'Crustax',        plural: 'Crustax',         sapient: true,  uplifted: true, color: '#fb7185', accent: '#f97316', baseHp: 132, baseAtk: 14, baseSpd: 0.96, baseSci: 1.18, defaultTraits: ['amphibious', 'armored'], icon: '🦀' },
  ursoide:   { id: 'ursoide',   name: 'Ursídeos',       plural: 'Ursídeos',        sapient: true,  uplifted: true, color: '#e7d5be', accent: '#38bdf8', baseHp: 150, baseAtk: 18, baseSpd: 0.96, baseSci: 1.04, defaultTraits: ['giant', 'frostborn'],  icon: '🐻' },
  avian:     { id: 'avian',     name: 'Avians',         plural: 'Avians',          sapient: true,  uplifted: true, color: '#e0c097', accent: '#0ea5e9', baseHp: 88,  baseAtk: 13, baseSpd: 1.46, baseSci: 1.30, defaultTraits: ['winged', 'genius'],    icon: '🦅' },
  ratto:     { id: 'ratto',     name: 'Rattos',         plural: 'Rattos',          sapient: true,  uplifted: true, color: '#d6d3d1', accent: '#84cc16', baseHp: 72,  baseAtk: 11, baseSpd: 1.32, baseSci: 1.26, defaultTraits: ['tiny', 'toxic'],       icon: '🐀' },
  felideo:   { id: 'felideo',   name: 'Felídeos',       plural: 'Felídeos',        sapient: true,  uplifted: true, color: '#fde68a', accent: '#f472b6', baseHp: 90,  baseAtk: 14, baseSpd: 1.38, baseSci: 1.22, defaultTraits: ['fast', 'lucky'],       icon: '🐱' },
  saurian:   { id: 'saurian',   name: 'Saurianos',      plural: 'Saurianos',       sapient: true,  uplifted: true, color: '#4d9e48', accent: '#10b981', baseHp: 144, baseAtk: 18, baseSpd: 1.02, baseSci: 1.12, defaultTraits: ['amphibious','regen'],  icon: '🐊' },

  zombie:    { id: 'zombie',    name: 'Zumbi',          plural: 'Zumbis',          sapient: false, hostile: true,  color: '#65a30d', accent: '#365314', baseHp: 95,  baseAtk: 14, baseSpd: 0.85, baseSci: 0, defaultTraits: ['toxic'], icon: '🧟' },
  dragon:    { id: 'dragon',    name: 'Dragão Ancestral',plural:'Dragões Ancestrais',sapient:false,hostile: true,  boss: true, color: '#dc2626', accent: '#f97316', baseHp: 950, baseAtk: 55, baseSpd: 1.65, baseSci: 0, defaultTraits: ['winged', 'fireproof', 'giant', 'pyromaniac'], icon: '🐉' },
};

// Sub-Raças distintas para TODAS as 18 Raças Sencientes!
GM.SUBRACES = {
  human:     [{ name: 'Imperial', trait: 'noble_blood' }, { name: 'Nômade', trait: 'sailor' }, { name: 'Arcano', trait: 'archmage' }],
  elf:       [{ name: 'Alto Elfo', trait: 'scholar' }, { name: 'Silvestre', trait: 'hunter' }, { name: 'Elfo Negro', trait: 'shadow_blade' }],
  orc:       [{ name: 'Guerreiro Ferro', trait: 'berserker' }, { name: 'Xamã', trait: 'spirit_root' }, { name: 'Colosso', trait: 'giant' }],
  dwarf:     [{ name: 'da Montanha', trait: 'stone_skin' }, { name: 'da Forja', trait: 'runesmith' }, { name: 'Rúnico', trait: 'artisan' }],
  demon:     [{ name: 'Abissal', trait: 'void_touched' }, { name: 'Ígneo', trait: 'berserker' }, { name: 'Cintilante', trait: 'charismatic' }],
  angel:     [{ name: 'Serafim', trait: 'immortal' }, { name: 'Valquíria', trait: 'swordmaster' }, { name: 'Solar', trait: 'heavenly_body' }],
  vampire:   [{ name: 'Carmesim', trait: 'blood_lord' }, { name: 'Noturno', trait: 'shadow_blade' }, { name: 'Ancestral', trait: 'noble_blood' }],
  dragonkin: [{ name: 'Dourado', trait: 'king_aura' }, { name: 'Vulcânico', trait: 'pyromaniac' }, { name: 'Tempestuoso', trait: 'stormborn' }],
  automaton: [{ name: 'Clockwork', trait: 'artisan' }, { name: 'Quântico', trait: 'quantum' }, { name: 'Aegis', trait: 'iron_will' }],
  kitsune:   [{ name: 'Nove-Caudas', trait: 'nine_tails' }, { name: 'Ilusionista', trait: 'telepath' }, { name: 'Celeste', trait: 'alchemist' }],
  lupino:    [{ name: 'Alcateia Alfa', trait: 'hunter' }, { name: 'Lunar', trait: 'spirit_root' }, { name: 'Boreal', trait: 'frostborn' }],
  anfibio:   [{ name: 'Abissal', trait: 'leviathan' }, { name: 'Alquimista', trait: 'alchemist' }, { name: 'Tóxico', trait: 'venomous' }],
  crustax:   [{ name: 'Couraçado', trait: 'stone_skin' }, { name: 'Mercador', trait: 'sailor' }, { name: 'Cristalino', trait: 'crystalline' }],
  ursoide:   [{ name: 'Glacial', trait: 'iron_will' }, { name: 'Titã', trait: 'titan_blood' }, { name: 'Guardião', trait: 'hardy' }],
  avian:     [{ name: 'Tempestade', trait: 'stormborn' }, { name: 'Solar', trait: 'celestial_wings' }, { name: 'Sábio', trait: 'scholar' }],
  ratto:     [{ name: 'das Sombras', trait: 'shadow_blade' }, { name: 'Engenheiro', trait: 'inventor' }, { name: 'Alquímico', trait: 'alchemist' }],
  felideo:   [{ name: 'Acrobata', trait: 'agile' }, { name: 'Real', trait: 'noble_blood' }, { name: 'Caçador', trait: 'hunter' }],
  saurian:   [{ name: 'Dracônico', trait: 'dragon_heart' }, { name: 'Pântano', trait: 'venomous' }, { name: 'Ancestral', trait: 'iron_will' }],
};

// Hierarquia Urbana: Vilarejo -> Vila -> Cidade -> Metrópole -> Capital do Reino
GM.SETTLEMENT_TIERS = [
  { minLv: 1, name: 'Vilarejo',  icon: '🏕️' },
  { minLv: 3, name: 'Vila',      icon: '🏘️' },
  { minLv: 5, name: 'Cidade',    icon: '🏙️' },
  { minLv: 8, name: 'Metrópole', icon: '🏛️' },
];
GM.getSettlementTier = function(level, isCapital) {
  let tier = GM.SETTLEMENT_TIERS[0];
  for (const t of GM.SETTLEMENT_TIERS) if (level >= t.minLv) tier = t;
  return isCapital && level >= 5 ? { name: 'Capital', icon: '👑' } : tier;
};

// Origens de Pessoas Transmigradas (Isekai / Viajantes de Outro Mundo!)
GM.TRANSMIGRATOR_ORIGINS = [
  { world: 'Terra (Séc. XXI)',     job: 'Engenheiro',   bonusTrait: 'inventor',     thoughts: ['Lembro da eletricidade na Terra — vou recriar isso aqui!', 'Meu Sistema detectou ferro e carvão por perto!', 'Com saneamento e engenharia, este reino vai voar!'] },
  { world: 'Terra (Séc. XXI)',     job: 'Médico',       bonusTrait: 'alchemist',    thoughts: ['Vou adaptar antibióticos usando as ervas deste mundo!', 'Meu Sistema de cura está no nível máximo!', 'Nenhuma praga vai derrubar esta cidade comigo aqui.'] },
  { world: 'Mundo Cyberpunk 2099', job: 'Hacker',       bonusTrait: 'overclocked',  thoughts: ['Troquei arranha-céus neon por magia e espadas...', 'Hackeando as leis do Qi como se fosse código-fonte!', 'Interface do Sistema sincronizada a 100%!'] },
  { world: 'Império Murim Antigo', job: 'Grão-Mestre',  bonusTrait: 'primordial_qi',thoughts: ['Reencarnei neste plano — hora de reconstruir minha seita!', 'O Qi deste planeta é puro demais para desperdiçar!', 'Meus passos de espada transcendem este reino!'] },
  { world: 'Galáxia Arcana',       job: 'Arquimago',    bonusTrait: 'archmage',     thoughts: ['As runas deste universo vibram em outra frequência...', 'Vou fundir magia arcana com a tecnologia local!', 'Transmigrar para cá abriu um novo caminho imortal!'] },
  { world: 'Terra (Séc. XXI)',     job: 'Estrategista', bonusTrait: 'strategist',   thoughts: ['Conheço toda a história militar da Terra — ninguém nos vence!', 'Logística, estradas e diplomacia ganham guerras!', 'Meu Sistema abriu a árvore de táticas avançadas!'] },
  { world: 'Terra (Séc. XXI)',     job: 'Arquiteto',    bonusTrait: 'world_architect',thoughts:['Vou transformar este vilarejo numa metrópole lendária!', 'Ruas largas, muralhas firmes e praças organizadas!', 'Hora de modernizar estas casas!'] },
];

GM.DEFAULT_LAWS = {
  diplomacy:       true,
  rebellions:      true,
  oldAge:          true,
  climateChange:   true,
  nuclearWeapons:  true,
  monolithActive:  true,
  cultivation:     true,
  biomeSpread:     true,
  naturalDisasters:true,
  prodigies:       true,
  hybrids:         true,
  transmigrators:  true,
  civDestinies:    true,
};

// Nomes icônicos de Raças Mistas (Híbridos Inter-Raciais)
GM.HYBRID_NAMES = {
  'elf+human':      'Meio-Elfo',
  'human+orc':      'Meio-Orc',
  'dwarf+human':    'Anão-Mestiço',
  'human+lupino':   'Licantropo',
  'avian+human':    'Nefilim Alado',
  'felideo+human':  'Nekojin',
  'anfibio+human':  'Tritão',
  'human+saurian':  'Draconato',
  'elf+orc':        'Elfo Sombrio',
  'dwarf+orc':      'Orc-da-Forja',
  'dwarf+elf':      'Elfo da Forja',
  'avian+elf':      'Serafim Silvestre',
  'elf+felideo':    'Fae-Felino',
  'elf+lupino':     'Guardião Lunar',
  'orc+saurian':    'Dragão-Orc',
  'orc+ursoide':    'Colosso Brutal',
  'crustax+dwarf':  'Carapaça de Ferro',
  'anfibio+saurian':'Naga Abissal',
  'avian+felideo':  'Grifo Senciente',
  'lupino+ursoide': 'Fera Alfa',
  'ratto+saurian':  'Escama-Sombria',
};

// Arquétipos de Prodígios / Gênios Naturais
GM.GENIUS_ARCHETYPES = [
  { title: 'Polímata',            icon: '💡', bonusTrait: 'scholar',     inventions: ['Enciclopédia Universal', 'Método Científico', 'Teorema Harmônico', 'Cálculo Planetário'] },
  { title: 'Arquiteto Supremo',   icon: '📐', bonusTrait: 'architect',   inventions: ['Cúpula Geodésica', 'Aqueduto Orbital', 'Ponte de Cristal', 'Torre Ecológica'] },
  { title: 'Grão-Alquimista',     icon: '⚗️', bonusTrait: 'alchemist',   inventions: ['Elixir de Qi Puro', 'Soro da Longevidade', 'Catalisador Solar', 'Pílula da Alma'] },
  { title: 'Estrategista Lendário',icon:'♟️', bonusTrait: 'strategist',  inventions: ['Arte da Guerra Viva', 'Doutrina de Escudos', 'Formação Celeste', 'Código Diplomático'] },
  { title: 'Visionário Quântico', icon: '⚛️', bonusTrait: 'inventor',    inventions: ['Motor de Fusão', 'Rede Neural Óptica', 'Sonda Interestelar', 'Lente Temporal'] },
  { title: 'Sábio do Dao',        icon: '☯️', bonusTrait: 'spirit_root', inventions: ['Sutra dos Nove Céus', 'Espada de Pensamento', 'Vórtice Espiritual', 'Caminho do Equilíbrio'] },
];

// Dock Inferior Completo v4.0 (com Cultivo, Tempo e Catástrofes Cósmicas!)
GM.TOOL_CATEGORIES = [
  {
    id: 'inspect', name: 'Observar & 3D', icon: '👁️',
    tools: [
      { id: 'inspect',  name: 'Inspecionar',   icon: '🔍', desc: 'Clique em qualquer criatura, cidade ou monólito para ver Mente, Genealogia, Cultivo e 50 DNAs.' },
      { id: 'avatar',   name: 'Descer em 3D',  icon: '🕹️', desc: 'Desça à superfície em Primeira Pessoa 3D! Ande, converse, trabalhe, dirija e lute!' },
      { id: 'magnet',   name: 'Ímã Divino',    icon: '🧲', desc: 'Segure para atrair multidões e mover entre continentes.' },
      { id: 'eraser',   name: 'Apagar Vida',   icon: '🧹', desc: 'Remove criaturas, zumbis, massa cinzenta, buracos negros ou vulcões.' },
    ]
  },
  {
    id: 'terrain', name: 'Terreno & Biomas', icon: '🏔️',
    tools: [
      { id: 'raise',     name: 'Elevar',       icon: '⛰️', desc: 'Eleva terreno (oceano → praia → planície → montanha).' },
      { id: 'lower',     name: 'Rebaixar',     icon: '🌊', desc: 'Escava rios, lagos, canais navais e oceanos.' },
      { id: 'forest',    name: 'Floresta',     icon: '🌲', desc: 'Floresta densa absorvedora de CO₂.' },
      { id: 'jungle',    name: 'Selva',        icon: '🌴', desc: 'Selva tropical fértil.' },
      { id: 'sakura',    name: 'Sakura',       icon: '🌸', desc: 'Bosque de cerejeiras rico em Qi e humor!' },
      { id: 'redwood',   name: 'Sequoias',     icon: '🪵', desc: 'Sequoias gigantes com máxima absorção de CO₂.' },
      { id: 'bamboo',    name: 'Bambu',        icon: '🎋', desc: 'Bosque de bambu espiritual para cultivadores.' },
      { id: 'taiga',     name: 'Taiga',        icon: '🎄', desc: 'Pinheiros boreais.' },
      { id: 'badlands',  name: 'Cânions',      icon: '🏜️', desc: 'Cânions Badlands ricos em ferro e ouro.' },
      { id: 'desert',    name: 'Deserto',      icon: '🐪', desc: 'Dunas secas.' },
      { id: 'snow',      name: 'Neve/Gelo',    icon: '❄️', desc: 'Calotas polares.' },
      { id: 'enchanted', name: 'Encantado',    icon: '✨', desc: 'Bioma mágico de altíssimo Qi e ciência.' },
      { id: 'mushroom',  name: 'Cogumelos',    icon: '🍄', desc: 'Ilha de cogumelos gigantes.' },
      { id: 'corrupted', name: 'Corrompido',   icon: '🟣', desc: 'Solo sombrio que gera mutações e zumbis.' },
      { id: 'crystal',   name: 'Cristal',      icon: '💎', desc: 'Planície cristalina de Qi puro e mitril.' },
      { id: 'candy',     name: 'Bioma Doce',   icon: '🍭', desc: 'Bioma doce que eleva humor.' },
      { id: 'swamp',     name: 'Pântano',      icon: '🪷', desc: 'Pântano místico.' },
      { id: 'volcanic',  name: 'Vulcânico',    icon: '🪨', desc: 'Basalto vulcânico.' },
      { id: 'ores',      name: 'Minérios',     icon: '⛏️', desc: 'Ferro, ouro e mitril.' },
      { id: 'lava',      name: 'Lava',         icon: '🔥', desc: 'Magma fervente.' },
    ]
  },
  {
    id: 'life', name: 'Raças & Monólito', icon: '🧬',
    tools: [
      { id: 'monolith',  name: 'O Monólito',  icon: '🗿', desc: 'Artefato pulsante que eleva animais e gera mutações.' },
      { id: 'human',     name: 'Humanos',     icon: '🧑', desc: 'Versáteis e rápidos no avanço tecnológico.' },
      { id: 'elf',       name: 'Elfos',       icon: '🧝', desc: 'Ágeis, ecológicos e nascem com Raiz Espiritual.' },
      { id: 'orc',       name: 'Orcs',        icon: '👹', desc: 'Guerreiros regenerativos.' },
      { id: 'dwarf',     name: 'Anões',       icon: '🧔', desc: 'Mineradores ignífugos e forjadores.' },
      { id: 'demon',     name: 'Demônios',    icon: '😈', desc: 'NOVA RAÇA! Pirocinéticos ferozes do abismo.' },
      { id: 'angel',     name: 'Celestiais',  icon: '👼', desc: 'NOVA RAÇA! Alados luminosos de alta sabedoria.' },
      { id: 'vampire',   name: 'Vampiros',    icon: '🧛', desc: 'NOVA RAÇA! Imortais carmesim que drenam vida.' },
      { id: 'dragonkin', name: 'Draconatos',  icon: '🐲', desc: 'NOVA RAÇA! Colossos blindados com Coração de Dragão.' },
      { id: 'automaton', name: 'Autômatos',   icon: '🤖', desc: 'NOVA RAÇA! Seres mecânicos imortais de alta ciência.' },
      { id: 'kitsune',   name: 'Kitsunes',    icon: '🦊', desc: 'NOVA RAÇA! Raposas místicas de cultivo e carisma.' },
      { id: 'wolf',      name: 'Lobos',       icon: '🐺', desc: 'Elevam para Lupinos.' },
      { id: 'frog',      name: 'Sapos',       icon: '🐸', desc: 'Elevam para Ribbits.' },
      { id: 'crab',      name: 'Caranguejos', icon: '🦀', desc: 'Elevam para Crustax.' },
      { id: 'bear',      name: 'Ursos',       icon: '🐻', desc: 'Elevam para Ursídeos.' },
      { id: 'eagle',     name: 'Águias',      icon: '🦅', desc: 'Elevam para Avians.' },
      { id: 'rat',       name: 'Ratos',       icon: '🐀', desc: 'Elevam para Rattos.' },
      { id: 'cat',       name: 'Felinos',     icon: '🐱', desc: 'Elevam para Felídeos.' },
      { id: 'croc',      name: 'Jacarés',     icon: '🐊', desc: 'Elevam para Saurianos.' },
    ]
  },
  {
    id: 'blessings', name: '10 Bênçãos', icon: '✨',
    tools: [
      { id: 'bless_sun',       name: 'B. do Sol',      icon: '☀️', desc: 'Bênção do Sol: +35% ATK, imune ao fogo e aura solar!' },
      { id: 'bless_moon',      name: 'B. da Lua',      icon: '🌙', desc: 'Bênção da Lua: +85% Cultivo de Qi e regeneração!' },
      { id: 'bless_gaia',      name: 'B. de Gaia',     icon: '🌿', desc: 'Bênção de Gaia: +60% HP máximo e cura pragas!' },
      { id: 'bless_wisdom',    name: 'B. Sabedoria',   icon: '📚', desc: 'Bênção da Sabedoria: +45 QI e +120% Ciência!' },
      { id: 'bless_war',       name: 'B. de Ares',     icon: '⚔️', desc: 'Bênção de Ares: +72% ATK e fúria heroica!' },
      { id: 'bless_fortune',   name: 'B. Fortuna',     icon: '💰', desc: 'Bênção da Fortuna: +150% PIB e sorte extrema!' },
      { id: 'bless_wind',      name: 'B. Ventos',      icon: '💨', desc: 'Bênção dos Ventos: +65% Velocidade e Voo!' },
      { id: 'bless_time',      name: 'B. Cronos',      icon: '⏳', desc: 'Bênção de Cronos: Imunidade Temporal e juventude!' },
      { id: 'bless_phoenix',   name: 'B. Fênix',       icon: '🔥', desc: 'Bênção da Fênix: Imortalidade + renascer das cinzas!' },
      { id: 'bless_ascension', name: 'B. Ascensão',    icon: '👑', desc: 'Bênção da Ascensão: Rompe Reino de Cultivo + Traço Lendário!' },
    ]
  },
  {
    id: 'powers', name: 'Poderes & Reinos', icon: '☯️',
    tools: [
      { id: 'transmigrate',  name: 'Transmigrado',   icon: '🌀', desc: 'Invoca uma Pessoa Transmigrada de outro mundo (Isekai + Sistema)!' },
      { id: 'spawn_genius',  name: 'Despertar Gênio',icon: '💡', desc: 'Desperta criatura como Prodígio/Gênio de QI 180+!' },
      { id: 'spawn_hybrid',  name: 'Forjar Híbrido', icon: '🧬', desc: 'Cria descendente de Raça Mista na região!' },
      { id: 'spawn_village', name: 'Fundar Vilarejo',icon: '🏕️', desc: 'Ergue um novo Vilarejo com casas e habitantes!' },
      { id: 'build_castle',  name: 'Expandir Cidade',icon: '🏰', desc: 'Evolui vila em Cidade/Metrópole com castelo, templos e casas!' },
      { id: 'divine_road',   name: 'Estrada Imperial',icon:'🛣️', desc: 'Traça estradas pavimentadas de pedra/asfalto.' },
      { id: 'golden_age',    name: 'Era de Ouro',    icon: '🌟', desc: 'Prosperidade máxima: estabilidade 100%, PIB e ciência na nação!' },
      { id: 'qi_rain',       name: 'Chuva de Qi',    icon: '☯️', desc: 'Desperta Raiz Espiritual e acelera Cultivo!' },
      { id: 'immortal_pill', name: 'Pílula Ascensão',icon: '💊', desc: 'Concede Corpo Celestial + Alma da Fênix e rompe Reino!' },
      { id: 'tribulation',   name: 'Tribulação',     icon: '⚡', desc: 'Invoca Raio da Tribulação Celestial!' },
      { id: 'time_rift',     name: 'Fenda Temporal', icon: '⏳', desc: 'Abre portal do tempo com viajantes de outras Eras!' },
      { id: 'time_warp',     name: 'Bolha Temporal', icon: '🌀', desc: 'Acelera tempo local: evolui cidades e cultivo!' },
      { id: 'evolve',        name: 'Salto de Era',   icon: '🚀', desc: 'Avança a cidade para a próxima Era histórica!' },
      { id: 'era_regress',   name: 'Regredir Era',   icon: '⏪', desc: 'Faz uma civilização retroceder 1 Era histórica!' },
      { id: 'rebel',         name: 'Rebelião',       icon: '✊', desc: 'Independência imediata de uma colônia formando novo Reino!' },
      { id: 'spite',         name: 'Discórdia',      icon: '⚔️', desc: 'Instiga guerra entre nações.' },
      { id: 'global_war',    name: 'Guerra Total',   icon: '🔥', desc: 'Coloca reinos vizinhos em guerra épica!' },
      { id: 'peace',         name: 'Paz Regional',   icon: '🕊️', desc: 'Encerra guerras da nação clicada.' },
      { id: 'peace_treaty',  name: 'Paz Mundial',    icon: '🌍', desc: 'Assina paz imediata em TODO o planeta!' },
    ]
  },
  {
    id: 'arcane', name: 'Arcano & Clima', icon: '🔮',
    tools: [
      { id: 'summon_hero',    name: 'Herói Escolhido',icon: '🦸', desc: 'Invoca um Campeão com Traço Único/Lendário e espada espiritual!' },
      { id: 'summon_titan',   name: 'Invocar Titã',   icon: '🗿', desc: 'Invoca um Colosso Gigante com Sangue de Titã!' },
      { id: 'clone_army',     name: 'Clonar Herói',   icon: '👥', desc: 'Duplica as criaturas mais fortes na área!' },
      { id: 'aurora_heal',    name: 'Aurora Curativa',icon: '🌈', desc: 'Cura HP, remove praga, zumbificação, loucura e radiação!' },
      { id: 'world_tree',     name: 'Árvore Mundo',   icon: '🌳', desc: 'Transforma região em Bioma Encantado fértil de alto Qi!' },
      { id: 'mana_geyser',    name: 'Gêiser de Qi',   icon: '💎', desc: 'Abre fonte Cristalina de Qi 95% e Mitril!' },
      { id: 'mutate',         name: 'Raio Mutação',   icon: '🧪', desc: 'Injeta mutação entre os 80 traços (Comum a Único)!' },
      { id: 'black_obelisk',  name: 'Obelisco Sombrio',icon:'⬛', desc: 'Corrompe solo e concede traços Míticos/Únicos!' },
      { id: 'blood_moon',     name: 'Lua de Sangue',  icon: '🩸', desc: 'Desperta vampirismo, fúria e poder sombrio na área!' },
      { id: 'lightning_storm',name: 'Tempestade Raios',icon:'⛈️',desc: 'Cadeia de relâmpagos que desperta traço Elétrico!' },
      { id: 'frost_nova',     name: 'Nova Glacial',   icon: '❄️', desc: 'Congela terreno em neve/tundra e esfria o clima!' },
      { id: 'solar_flare',    name: 'Erupção Solar',  icon: '☀️', desc: 'Onda de calor extremo que incendeia e aquece o planeta!' },
      { id: 'acid_rain',      name: 'Chuva Ácida',    icon: '☢️', desc: 'Corrói biomas e gera mutações tóxicas!' },
      { id: 'meteor_ice',     name: 'Cometa de Gelo', icon: '🧊', desc: 'Impacto criogênico que cria lagos congelados!' },
      { id: 'gravity_crush',  name: 'Pulso Gravidade',icon: '🪨', desc: 'Esmaga área e rebaixa o terreno!' },
      { id: 'rain',           name: 'Chuva Fértil',   icon: '🌧️', desc: 'Apaga fogo, limpa radiação e fertiliza solo.' },
      { id: 'madness',        name: 'Loucura',        icon: '😵', desc: 'Enlouquece criaturas na área!' },
    ]
  },
  {
    id: 'disasters', name: 'Catástrofes', icon: '☄️',
    tools: [
      { id: 'meteor',       name: 'Meteoro',        icon: '☄️', desc: 'Impacto orbital com cratera e cinzas.' },
      { id: 'meteorshower', name: 'Chuva Meteoros', icon: '🌠', desc: 'Bombardeio de 6 meteoros na região!' },
      { id: 'nuke',         name: 'Bomba Tsar',     icon: '☢️', desc: 'Explosão termonuclear gigante + Inverno Nuclear!' },
      { id: 'antimatter',   name: 'Antimatéria',    icon: '⚛️', desc: 'Vaporiza terra e cidades em oceano profundo!' },
      { id: 'blackhole',    name: 'Buraco Negro',   icon: '🕳️', desc: 'Singularidade cósmica que suga criaturas e apaga o solo!' },
      { id: 'tsunami',      name: 'Tsunami',        icon: '🌊', desc: 'Onda gigante que varre o litoral e inunda cidades!' },
      { id: 'volcano',      name: 'Vulcão Vivo',    icon: '🌋', desc: 'Vulcão ativo que cospe lava periodicamente.' },
      { id: 'tornado',      name: 'Tornado',        icon: '🌪️', desc: 'Vórtice móvel que arremessa criaturas.' },
      { id: 'quake',        name: 'Terremoto',      icon: '💥', desc: 'Fratura placas tectônicas.' },
      { id: 'plague',       name: 'Praga',          icon: '☣️', desc: 'Epidemia contagiosa.' },
      { id: 'zombie',       name: 'Vírus Zumbi',    icon: '🧟', desc: 'Mortos levantam como Zumbis!' },
      { id: 'greygoo',      name: 'Massa Cinzenta', icon: '👾', desc: 'Nanobots que devoram continentes!' },
      { id: 'dragon',       name: 'Dragão Chefe',   icon: '🐉', desc: 'Dragão Ancestral voador cuspidor de fogo!' },
    ]
  }
];

GM.LANG_FAMILIES = [
  { name: 'Valiriano',  pre: ['Val','Sol','Aet','Cel','Lum','Bel','Mir','Aur'], mid: ['or','an','en','el','is','ar','ia'], suf: ['ia','os','um','gard','polis',' Prime','mar'] },
  { name: 'Krognar',    pre: ['Kro','Gor','Drak','Vok','Zug','Thrak','Morg','Gar'], mid: ['ak','ug','or','az','ul','ok','ar'], suf: ['dor','heim','grad','ok','stan','thar','k'] },
  { name: 'Sylvan',     pre: ['Syl','Elen','Thal','Lyr','Fae','Azu','Oph','Vae'], mid: ['en','il','ae','yn','al','el','ir'], suf: ['ion','eth','is','vale','wood','ia','iel'] },
  { name: 'Xian-Dao',   pre: ['Tian','Long','Xuan','Qing','Shen','Jin','Yun','Lin'], mid: ['he','shan','feng','yu','ming','dao','wu'], suf: [' Sect',' Peak',' Vale',' Jiang',' Cheng',' Dao',''] },
  { name: 'Neo-Tech',   pre: ['Zyn','Vex','Nyx','Nex','Cry','Ion','Kyn','Hex'], mid: ['ex','on','ix','at','os','un','ar'], suf: [' Prime','nova','core','plex','tron','os','7'] },
];

GM.NAME_PARTS = {
  corpSuf: [' Dynamics', ' BioCorp', ' Orbital', ' Heavy Ind.', ' OmniTech', ' Energy', ' Syndicate', ' Aero', ' Rail', ' Genetics'],
  nationColors: [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#a855f7',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
    '#14b8a6', '#e11d48', '#eab308', '#8b5cf6', '#0ea5e9', '#f43f5e',
    '#22c55e', '#d946ef', '#fb7185', '#38bdf8', '#fbbf24', '#34d399',
    '#c084fc', '#f87171', '#2dd4bf', '#818cf8', '#fb923c', '#a3e635'
  ]
};

GM.randLang = function() {
  const f = GM.LANG_FAMILIES[Math.floor(Math.random() * GM.LANG_FAMILIES.length)];
  return { ...f, label: f.name + ' ' + ['Antigo', 'Alto', 'Imperial', 'Comum', 'Celestial'][Math.floor(Math.random() * 5)] };
};

GM.randName = function(longForm = false, lang = null) {
  const f = lang || GM.LANG_FAMILIES[Math.floor(Math.random() * GM.LANG_FAMILIES.length)];
  const p = f.pre[Math.floor(Math.random() * f.pre.length)];
  const m = f.mid[Math.floor(Math.random() * f.mid.length)];
  const s = f.suf[Math.floor(Math.random() * f.suf.length)];
  return longForm ? (p + m + s) : (p + m);
};

GM.randCorpName = function() {
  return GM.randName(false) + GM.NAME_PARTS.corpSuf[Math.floor(Math.random() * GM.NAME_PARTS.corpSuf.length)];
};
