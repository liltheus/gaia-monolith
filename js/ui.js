// ============================================================================
// GAIA MONOLITH v2.0 — Interface Completa (Bolsa, Conselho, Gráficos,
// Leis do Mundo, Inspetor Neural/18-DNA, Save/Load JSON e HUD 3D)
// ============================================================================

window.GM = window.GM || {};

GM.UI = class UI {
  constructor(app) {
    this.app = app;
    this.activeCategory = 'inspect';
    this.activeTool = 'inspect';
    this.activeModalTab = 'nations';
    this.muralFilter = 'all';
    this.muralMajorOnly = false;
    this.alertsMuted = false;
    this.hoveringMural = false;
    this.lastToastTime = 0;
    this.muralRenderedSeq = 0;
    this.dnaFilter = 'all';
    this.dnaRarityFilter = 'all';
    this._inspRenderedKey = null;
    this.genealogyNationFilter = 'all';
    this.hoveringCellPanel = false;
    this.pinnedNationId = null;
    this.lastFeedSignature = '';
    this.inspectedEntity = null;
    this.inspectedMonolith = null;

    this.initDock();
    this.initTopBar();
    this.initMainMenu();
    this.initMural();
    this.initCellPanelLock();
    this.initClimatePanel();
    this.initModals();
    this.initLawsModal();
    this.initSaveModal();
    this.initAvatarHud();
    this.initDialogueBox();
    this.initFollowBar();
    this._brainNodesCache = [];
    this._hoveredNeuron = null;
  }

  initFollowBar() {
    const btnStop = document.getElementById('btnFollowStop');
    if (btnStop) btnStop.addEventListener('click', () => this.app.toggleFollowEntity(null));
    const btnInsp = document.getElementById('btnFollowInsp');
    if (btnInsp) btnInsp.addEventListener('click', () => {
      if (this.app.followingEntity) this.inspectEntity(this.app.followingEntity);
    });
  }

  updateFollowBar() {
    const fb = document.getElementById('followBar');
    if (!fb) return;
    const fe = this.app.followingEntity;
    if (!fe || fe.hp <= 0 || this.app.walk3d.active) {
      fb.classList.add('hidden');
      return;
    }
    fb.classList.remove('hidden');
    document.getElementById('followIcon').textContent = fe.icon;
    document.getElementById('followName').textContent = `${fe.isRuler ? '👑 ' : ''}${fe.isProdigy ? '💡 ' : ''}${fe.name} · ${fe.getRealm().icon} ${fe.getRealm().name}`;
    document.getElementById('followMeta').textContent = `❤️ ${Math.ceil(fe.hp)}/${fe.maxHp} • 🎂 ${Math.floor(fe.age)}a • 💭 ${fe.thought}`;
  }

  initCellPanelLock() {
    const el = document.getElementById('cellNationPanel');
    if (el) {
      el.addEventListener('mouseenter', () => { this.hoveringCellPanel = true; });
      el.addEventListener('mouseleave', () => { this.hoveringCellPanel = false; });
    }
    const syncTopSafe = () => {
      const tb = document.getElementById('topBar');
      if (tb) document.documentElement.style.setProperty('--top-safe', (Math.ceil(tb.getBoundingClientRect().bottom) + 8) + 'px');
    };
    window.addEventListener('resize', syncTopSafe);
    setTimeout(syncTopSafe, 80);
    setInterval(syncTopSafe, 1000);
  }

  initDock() {
    const tabsEl = document.getElementById('categoryTabs');
    tabsEl.innerHTML = '';
    for (const cat of GM.TOOL_CATEGORIES) {
      const btn = document.createElement('button');
      btn.className = 'cat-tab' + (cat.id === this.activeCategory ? ' active' : '');
      btn.textContent = `${cat.icon} ${cat.name}`;
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.activeCategory = cat.id;
        tabsEl.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderToolStrip();
      });
      tabsEl.appendChild(btn);
    }

    const rngBrush = document.getElementById('rngBrush');
    const lblBrush = document.getElementById('lblBrush');
    rngBrush.addEventListener('input', () => {
      const v = parseInt(rngBrush.value, 10);
      lblBrush.textContent = v;
      this.app.renderer.brushRadius = v;
    });

    this.renderToolStrip();
  }

  renderToolStrip() {
    const strip = document.getElementById('toolStrip');
    const cat = GM.TOOL_CATEGORIES.find(c => c.id === this.activeCategory);
    strip.innerHTML = '';
    if (!cat) return;

    if (!cat.tools.some(t => t.id === this.activeTool)) {
      this.activeTool = cat.tools[0].id;
    }

    for (const tool of cat.tools) {
      const btn = document.createElement('button');
      btn.className = 'tool-btn' + (tool.id === this.activeTool ? ' active' : '');
      btn.innerHTML = `<span class="t-ico">${tool.icon}</span><span class="t-lbl">${tool.name}</span>`;
      btn.title = tool.desc;
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.activeTool = tool.id;
        strip.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('toolDesc').textContent = tool.desc;
      });
      strip.appendChild(btn);
    }
    const cur = cat.tools.find(t => t.id === this.activeTool);
    if (cur) document.getElementById('toolDesc').textContent = cur.desc;
  }

  initTopBar() {
    document.querySelectorAll('.speed-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.setSpeedUI(parseFloat(btn.dataset.speed));
      });
    });

    document.querySelectorAll('.ov-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        document.querySelectorAll('.ov-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.app.renderer.overlay = btn.dataset.overlay;
      });
    });

    document.getElementById('btnClimate').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('climatePanel').classList.toggle('hidden');
      this.syncClimateSliders();
    });

    const btnTilt = document.getElementById('btnTiltToggle');
    btnTilt.addEventListener('click', () => {
      GM.Audio.playClick();
      this.app.renderer.tiltMode = !this.app.renderer.tiltMode;
      btnTilt.textContent = this.app.renderer.tiltMode ? '🌐 3D' : '🗺️ 2D';
      btnTilt.classList.toggle('active-tilt', this.app.renderer.tiltMode);
      this.app.renderer.fitWorld();
    });

    document.getElementById('btnCellPanel').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('cellNationPanel').classList.toggle('hidden');
    });

    document.getElementById('btnMural').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('eventMural').classList.toggle('hidden');
      this.renderMural(true);
    });

    document.getElementById('btnTimeTravel').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('timeModal').classList.remove('hidden');
      this.renderTimeModal();
    });

    document.getElementById('btnChronicle').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('worldModal').classList.remove('hidden');
      this.renderWorldModal();
    });

    document.getElementById('btnLaws').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('lawsModal').classList.remove('hidden');
      this.renderLawsModal();
    });

    document.getElementById('btnSaveLoad').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('saveStatus').textContent = '';
      document.getElementById('saveModal').classList.remove('hidden');
    });

    document.getElementById('btnNewWorld').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('mapModal').classList.remove('hidden');
    });

    document.getElementById('btnMainMenu').addEventListener('click', () => {
      GM.Audio.playClick();
      this.openMainMenu(true);
    });

    const btnMute = document.getElementById('btnMute');
    btnMute.addEventListener('click', () => {
      GM.Audio.muted = !GM.Audio.muted;
      btnMute.textContent = GM.Audio.muted ? '🔇' : '🔊';
    });

    document.getElementById('btnCloseInsp').addEventListener('click', () => this.clearInspection());
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => document.getElementById(btn.dataset.close).classList.add('hidden'));
    });
  }

  setSpeedUI(spd) {
    this.app.simSpeed = spd;
    document.querySelectorAll('.speed-btn').forEach(b => b.classList.toggle('active', parseFloat(b.dataset.speed) === spd));
  }

  initMainMenu() {
    this.menuPreset = 'earth';
    document.querySelectorAll('.mp-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.menuPreset = btn.dataset.mpreset;
        document.querySelectorAll('.mp-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.getElementById('btnMenuPlay').addEventListener('click', () => {
      GM.Audio.init();
      GM.Audio.playEraUp();
      const seedLife = document.getElementById('chkMenuSeed').checked;
      this.app.newWorld(this.menuPreset, { civCount: seedLife ? 10 : 0, monolithCount: seedLife ? 1 : 0 });
      this.closeMainMenu();
    });

    document.getElementById('btnMenuResume').addEventListener('click', () => {
      GM.Audio.playClick();
      this.closeMainMenu();
    });

    document.getElementById('btnMenuLoadSave').addEventListener('click', () => {
      const raw = localStorage.getItem('gaia_monolith_v2_save');
      if (!raw) { alert('Nenhum save rápido encontrado ainda! Salve um mundo pelo botão 💾 Salvar.'); return; }
      try {
        this.app.exitAvatarMode();
        this.app.sim.deserialize(raw);
        this.app.renderer.fitWorld();
        this.syncClimateSliders();
        this.closeMainMenu();
      } catch (err) {
        alert('Erro ao carregar save: ' + err.message);
      }
    });

    document.getElementById('inpMenuImport').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          this.app.exitAvatarMode();
          this.app.sim.deserialize(reader.result);
          this.app.renderer.fitWorld();
          this.syncClimateSliders();
          this.closeMainMenu();
        } catch (err) {
          alert('Arquivo .json inválido: ' + err.message);
        }
      };
      reader.readAsText(file);
    });

    // Abre no Menu Principal ao carregar
    this.openMainMenu(false);
  }

  openMainMenu(canResume = true) {
    document.body.classList.add('in-menu');
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('btnMenuResume').classList.toggle('hidden', !canResume);
    const hasSave = !!localStorage.getItem('gaia_monolith_v2_save');
    document.getElementById('btnMenuLoadSave').style.opacity = hasSave ? '1' : '0.55';
  }

  closeMainMenu() {
    document.body.classList.remove('in-menu');
    document.getElementById('mainMenu').classList.add('hidden');
    this.app.hasStarted = true;
    this.renderMural(true);
  }

  initMural() {
    const muralEl = document.getElementById('eventMural');
    if (muralEl) {
      muralEl.addEventListener('mouseenter', () => { this.hoveringMural = true; });
      muralEl.addEventListener('mouseleave', () => {
        this.hoveringMural = false;
        const list = document.getElementById('muralList');
        if (list && list.scrollTop <= 18) this.renderMural(false);
      });
    }

    document.getElementById('btnToggleMural').addEventListener('click', () => {
      GM.Audio.playClick();
      document.getElementById('eventMural').classList.add('hidden');
    });

    const btnMajor = document.getElementById('btnMuralMajor');
    if (btnMajor) {
      btnMajor.addEventListener('click', () => {
        GM.Audio.playClick();
        this.muralMajorOnly = !this.muralMajorOnly;
        btnMajor.classList.toggle('active', this.muralMajorOnly);
        this.renderMural(true);
      });
    }

    const btnAlerts = document.getElementById('btnMuralAlerts');
    if (btnAlerts) {
      btnAlerts.addEventListener('click', () => {
        GM.Audio.playClick();
        this.alertsMuted = !this.alertsMuted;
        btnAlerts.textContent = this.alertsMuted ? '🔕' : '🔔';
        btnAlerts.classList.toggle('muted', this.alertsMuted);
        if (this.alertsMuted) {
          const box = document.getElementById('eventToasts');
          if (box) box.innerHTML = '';
        }
      });
    }

    const pill = document.getElementById('muralNewPill');
    if (pill) {
      pill.addEventListener('click', () => {
        GM.Audio.playClick();
        const list = document.getElementById('muralList');
        if (list) list.scrollTop = 0;
        this.renderMural(true);
      });
    }

    document.querySelectorAll('.mf-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.muralFilter = btn.dataset.cat;
        document.querySelectorAll('.mf-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const list = document.getElementById('muralList');
        if (list) list.scrollTop = 0;
        this.renderMural(true);
      });
    });
  }

  renderMural(force = false) {
    const sim = this.app.sim;
    let items = this.muralFilter === 'all'
      ? sim.chronicle
      : sim.chronicle.filter(c => c.cat === this.muralFilter);
    if (this.muralMajorOnly) items = items.filter(c => c.tier === 'major');

    const badge = document.getElementById('muralCount');
    if (badge) badge.textContent = items.length;

    const list = document.getElementById('muralList');
    const pill = document.getElementById('muralNewPill');
    if (!list) return;

    const topId = items[0] ? items[0].id : 0;
    const sig = `${this.muralFilter}|${this.muralMajorOnly}|${items.length}|${topId}|${items[0]?.count || 1}`;
    if (!force && sig === this.lastFeedSignature) return;

    // PROTEÇÃO DE SCROLL: Se o jogador estiver passando o mouse ou rolando o Mural,
    // NÃO destrói o scroll! Mostra um botão suave "↑ X novos eventos" no topo!
    const isReading = !force && (this.hoveringMural || list.scrollTop > 18);
    if (isReading) {
      if (pill) {
        const unread = items.filter(c => (c.id || 0) > this.muralRenderedSeq).length;
        if (unread > 0) {
          pill.textContent = `↑ ${unread} ${unread === 1 ? 'novo evento' : 'novos eventos'} — atualizar`;
          pill.classList.remove('hidden');
        }
      }
      return;
    }

    this.lastFeedSignature = sig;
    this.muralRenderedSeq = topId;
    if (pill) pill.classList.add('hidden');

    if (items.length === 0) {
      list.innerHTML = `<div class="mural-card minor" style="color:#94a3b8;text-align:center;padding:12px">
        ${this.muralMajorOnly ? 'Nenhum marco histórico grande ainda nesta categoria.' : 'A crônica do planeta aguarda os primeiros acontecimentos.'}
      </div>`;
      return;
    }

    const catLabels = { war: 'Guerra', cultivation: 'Cultivo', monolith: 'Monólito', era: 'Era', disaster: 'Caos' };
    const shown = items.slice(0, 50);
    let lastYearGroup = null;
    let html = '';

    shown.forEach((c, idx) => {
      const yg = c.yearGroup || c.year;
      if (yg !== lastYearGroup) {
        lastYearGroup = yg;
        html += `<div class="mural-year-sep"><span>${yg}</span></div>`;
      }
      const hasLoc = c.x !== null && c.y !== null && c.x !== undefined;
      const aliveEnt = c.entityId != null ? sim.entities.find(o => o.id === c.entityId && o.hp > 0) : null;
      const isClickable = hasLoc || !!aliveEnt;
      const isMaj = c.tier === 'major';
      const cntBadge = c.count > 1 ? `<span class="mural-repeat" title="${c.count} eventos semelhantes agrupados">×${c.count}</span>` : '';
      const catTag = catLabels[c.cat] || 'Mundo';
      const locBadge = aliveEnt
        ? '<span class="mural-loc" style="color:#facc15;font-weight:700">👤 Acessar</span>'
        : (hasLoc ? '<span class="mural-loc">📍 Ver</span>' : '');
      html += `
        <div class="mural-item-wrap ${isMaj ? 'major' : 'minor'}" style="--dot-col:${c.color || '#38bdf8'}">
          <span class="mural-dot"></span>
          <div class="mural-card ${isMaj ? 'major' : 'minor'} ${isClickable ? 'clickable' : ''}" data-midx="${idx}" style="--card-col:${c.color || '#38bdf8'}">
            <div class="mural-card-meta">
              <span class="mural-meta-left">
                <span>${c.month || ''}</span>
                <span class="mural-cat-tag">${catTag}</span>
                ${cntBadge}
              </span>
              ${locBadge}
            </div>
            <div>${c.text}</div>
          </div>
        </div>`;
    });

    list.innerHTML = html;

    list.querySelectorAll('.mural-card.clickable').forEach(card => {
      card.addEventListener('click', () => {
        const c = shown[parseInt(card.dataset.midx, 10)];
        if (c) this.focusChronicleEntry(c);
      });
    });
  }

  focusChronicleEntry(c) {
    if (!c) return;
    GM.Audio.playClick();
    if (this.app.walk3d.active) this.app.exitAvatarMode();
    const ent = c.entityId != null ? this.app.sim.entities.find(o => o.id === c.entityId && o.hp > 0) : null;
    if (ent) {
      this.app.renderer.cam.targetX = ent.x * this.app.renderer.tileSize;
      this.app.renderer.cam.targetY = ent.y * this.app.renderer.tileSize;
      this.app.renderer.cam.targetZoom = Math.max(2.1, this.app.renderer.cam.targetZoom);
      this.app.renderer.selectedEntity = ent;
      this.inspectEntity(ent);
      this.app.sim.shockwaves.push({ x: ent.x, y: ent.y, r: 0.4, maxR: 7, color: '#facc15', alpha: 0.95 });
      return;
    }
    if (c.x != null && c.y != null) {
      this.app.renderer.cam.targetX = c.x * this.app.renderer.tileSize;
      this.app.renderer.cam.targetY = c.y * this.app.renderer.tileSize;
      this.app.renderer.cam.targetZoom = Math.max(1.5, this.app.renderer.cam.targetZoom);
      this.app.sim.shockwaves.push({ x: c.x, y: c.y, r: 0.4, maxR: 7, color: '#38bdf8', alpha: 0.9 });
    }
  }

  initClimatePanel() {
    const rngSun = document.getElementById('rngSun');
    const rngCo2 = document.getElementById('rngCo2');
    const rngSea = document.getElementById('rngSea');

    rngSun.addEventListener('input', () => {
      this.app.world.sunIntensity = parseInt(rngSun.value, 10) / 100;
      document.getElementById('lblSun').textContent = `${rngSun.value}%`;
      this.app.world.updateClimate(true);
    });
    rngCo2.addEventListener('input', () => {
      this.app.world.co2 = parseInt(rngCo2.value, 10);
      document.getElementById('lblCo2').textContent = `${rngCo2.value} ppm`;
      this.app.world.updateClimate(true);
    });
    rngSea.addEventListener('input', () => {
      this.app.world.seaOffset = parseInt(rngSea.value, 10) / 100;
      document.getElementById('lblSea').textContent = `${rngSea.value > 0 ? '+' : ''}${rngSea.value}%`;
      this.app.world.updateClimate(true);
    });

    document.getElementById('chkAutoAge').addEventListener('change', e => this.app.world.autoAge = e.target.checked);
    document.getElementById('chkBorders').addEventListener('change', e => this.app.renderer.showBorders = e.target.checked);
    document.getElementById('chkLabels').addEventListener('change', e => this.app.renderer.showLabels = e.target.checked);
    this.renderWorldAgeGrid();
  }

  renderWorldAgeGrid() {
    const grid = document.getElementById('worldAgeGrid');
    grid.innerHTML = '';
    GM.WORLD_AGES.forEach((ag, idx) => {
      const btn = document.createElement('button');
      btn.className = 'age-btn' + (this.app.world.worldAgeIdx === idx ? ' active' : '');
      btn.innerHTML = `${ag.icon} ${ag.name}`;
      btn.title = ag.desc;
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.app.world.worldAgeIdx = idx;
        this.app.world.ageTimer = 0;
        this.app.world.updateClimate(true);
        this.app.sim.addChronicle(`🌌 Era Cósmica alterada para ${ag.icon} ${ag.name}!`, '#c084fc');
        this.renderWorldAgeGrid();
      });
      grid.appendChild(btn);
    });
  }

  syncClimateSliders() {
    const w = this.app.world;
    document.getElementById('rngSun').value = Math.round(w.sunIntensity * 100);
    document.getElementById('lblSun').textContent = `${Math.round(w.sunIntensity * 100)}%`;
    document.getElementById('rngCo2').value = Math.round(w.co2);
    document.getElementById('lblCo2').textContent = `${Math.round(w.co2)} ppm`;
    const seaPct = Math.round(w.seaOffset * 100);
    document.getElementById('rngSea').value = seaPct;
    document.getElementById('lblSea').textContent = `${seaPct > 0 ? '+' : ''}${seaPct}%`;
    document.getElementById('lblAsh').textContent = `${Math.round(w.ash)}%`;
    document.getElementById('barAsh').style.width = `${Math.min(100, Math.round(w.ash))}%`;
    this.renderWorldAgeGrid();
  }

  initModals() {
    document.querySelectorAll('.mtab').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.activeModalTab = btn.dataset.mtab;
        document.querySelectorAll('.mtab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderWorldModal();
      });
    });

    // Sliders do Estúdio Gerador de Mapas
    const bindGen = (rngId, lblId, suf = '') => {
      const r = document.getElementById(rngId), l = document.getElementById(lblId);
      if (r && l) r.addEventListener('input', () => { l.textContent = r.value + suf; });
    };
    bindGen('rngGenLand', 'lblGenLand', '%');
    bindGen('rngGenMtn', 'lblGenMtn', '%');
    bindGen('rngGenExo', 'lblGenExo');
    bindGen('rngGenCivs', 'lblGenCivs');
    bindGen('rngGenMonos', 'lblGenMonos');

    document.querySelectorAll('.preset-card').forEach(card => {
      card.addEventListener('click', () => {
        GM.Audio.playClick();
        const opts = {
          landAmount: parseInt(document.getElementById('rngGenLand').value, 10),
          mountains: parseInt(document.getElementById('rngGenMtn').value, 10),
          exoticBiomes: parseInt(document.getElementById('rngGenExo').value, 10),
          civCount: parseInt(document.getElementById('rngGenCivs').value, 10),
          monolithCount: parseInt(document.getElementById('rngGenMonos').value, 10),
          seed: parseInt(document.getElementById('inpGenSeed').value, 10) || 0,
        };
        this.app.newWorld(card.dataset.preset, opts);
        document.getElementById('mapModal').classList.add('hidden');
      });
    });
  }

  renderTimeModal() {
    const body = document.getElementById('timeModalBody');
    const sim = this.app.sim;
    const regressors = sim.entities.filter(e => e.hasTrait('chrono_blood') || e.timeImmune);

    const anchorsHtml = sim.timelineAnchors.map(a => `
      <div class="anchor-card">
        <div>
          <strong style="color:#e0f2fe">📌 ${a.yearLabel}</strong> ${a.auto ? '<small style="color:#64748b">(Auto)</small>' : '<small style="color:#facc15">(Manual)</small>'}
          <div style="font-size:11px;color:#94a3b8">👥 ${a.pop} hab. • 🚩 ${a.nationsCount} civilizações</div>
        </div>
        <button class="etoast-show" data-rewind="${a.id}">⏪ Voltar p/ cá</button>
      </div>
    `).join('');

    body.innerHTML = `
      <p class="modal-intro">Crie <strong>Âncoras Temporais</strong>, salte para o futuro ou rebobine o planeta inteiro! Criaturas com o traço <strong>⏳ Sangue Temporal</strong> (ou Imunidade Temporal) sobrevivem ao retorno mantendo seu Reino de Cultivo e poder futuro (<em>Regressão</em>!).</p>
      <div class="time-hero-btns">
        <button id="btnSnapNow" class="primary-action-btn" style="margin:0">📌 Criar Âncora</button>
        <button id="btnJump25" class="secondary-btn">⏩ +25 Anos</button>
        <button id="btnJump100" class="secondary-btn">⏩ +100 Anos</button>
      </div>
      <div class="section-title">Regressores Imunes ao Tempo (${regressors.length})</div>
      <div style="font-size:11.5px;color:#7dd3fc;margin-bottom:10px">
        ${regressors.length > 0 ? regressors.slice(0, 10).map(r => `${r.icon} ${r.name} (${r.getRealm().icon})`).join(' · ') : 'Nenhum ainda. Ative "Sangue Temporal" no Inspetor de qualquer herói ou abra uma ⏳ Fenda Temporal!'}
      </div>
      <div class="section-title">Linha do Tempo (Âncoras Salvas)</div>
      <div class="anchor-list">${anchorsHtml || '<p class="modal-intro">Nenhuma âncora salva ainda.</p>'}</div>
    `;

    document.getElementById('btnSnapNow').addEventListener('click', () => {
      sim.captureTimelineAnchor(false);
      GM.Audio.playBless();
      this.renderTimeModal();
    });
    document.getElementById('btnJump25').addEventListener('click', () => {
      sim.jumpForwardYears(25);
      this.syncClimateSliders();
      this.renderTimeModal();
    });
    document.getElementById('btnJump100').addEventListener('click', () => {
      sim.jumpForwardYears(100);
      this.syncClimateSliders();
      this.renderTimeModal();
    });
    body.querySelectorAll('[data-rewind]').forEach(btn => {
      btn.addEventListener('click', () => {
        sim.travelToAnchor(parseInt(btn.dataset.rewind, 10));
        this.syncClimateSliders();
        document.getElementById('timeModal').classList.add('hidden');
      });
    });
  }

  initLawsModal() {
    // Renderizado sob demanda ao abrir
  }

  renderLawsModal() {
    const body = document.getElementById('lawsModalBody');
    const defs = [
      { key: 'diplomacy',       icon: '⚔️', name: 'Diplomacia & Guerras',   desc: 'Nações declaram guerras, assinam paz e formam alianças.' },
      { key: 'rebellions',      icon: '✊', name: 'Rebeliões Coloniais',    desc: 'Colônias distantes podem se rebelar e criar novas nações.' },
      { key: 'oldAge',          icon: '⏳', name: 'Envelhecimento',         desc: 'Criaturas mortais envelhecem e passam o trono a herdeiros.' },
      { key: 'climateChange',   icon: '🌡️', name: 'Mudança Climática Real', desc: 'CO₂ aquece o planeta e derrete calotas subindo o mar.' },
      { key: 'nuclearWeapons',  icon: '☢️', name: 'Mísseis Nucleares ICBM', desc: 'Impérios modernos/espaciais podem lançar ogivas em guerras.' },
      { key: 'monolithActive',  icon: '🗿', name: 'Pulsos dos Monólitos',   desc: 'Monólitos elevam animais e geram mutações (ritmo calmo).' },
      { key: 'cultivation',     icon: '☯️', name: 'Cultivo de Qi',          desc: 'Habitantes absorvem Qi, rompem Reinos e enfrentam Tribulações.' },
      { key: 'prodigies',       icon: '💡', name: 'Nascimento de Gênios',   desc: 'Prodígios com QI elevado nascem naturalmente e criam invenções.' },
      { key: 'hybrids',         icon: '🧬', name: 'Raças Mistas (Híbridos)',desc: 'Espécies diferentes em paz podem ter filhos híbridos de DNA misto.' },
      { key: 'transmigrators',  icon: '🌀', name: 'Pessoas Transmigradas',  desc: 'Viajantes de outros mundos (Isekai + Sistema) despertam naturalmente.' },
      { key: 'civDestinies',    icon: '🚀', name: 'Colapso, Ascensão & Êxodo',desc: 'Civilizações podem colapsar em crise, ascender à luz ou sair do planeta.' },
      { key: 'biomeSpread',     icon: '✨', name: 'Expansão de Biomas',     desc: 'Biomas Encantado, Corrompido, Cogumelo e Doce se espalham.' },
      { key: 'naturalDisasters',icon: '🌪️', name: 'Desastres Naturais',     desc: 'Tornados e eventos climáticos podem surgir naturalmente.' },
    ];
    body.innerHTML = `<div class="laws-grid">${defs.map(d => `
      <label class="law-card">
        <div>
          <div style="font-weight:700">${d.icon} ${d.name}</div>
          <div style="font-size:11px;color:#94a3b8">${d.desc}</div>
        </div>
        <input type="checkbox" data-law="${d.key}" ${this.app.world.laws[d.key] ? 'checked' : ''}>
      </label>
    `).join('')}</div>`;
    body.querySelectorAll('[data-law]').forEach(inp => {
      inp.addEventListener('change', () => {
        this.app.world.laws[inp.dataset.law] = inp.checked;
        GM.Audio.playClick();
      });
    });
  }

  initSaveModal() {
    const status = document.getElementById('saveStatus');
    document.getElementById('btnQuickSave').addEventListener('click', () => {
      try {
        localStorage.setItem('gaia_monolith_v2_save', this.app.sim.serialize());
        status.textContent = '✅ Mundo salvo rapidamente no navegador!';
        GM.Audio.playBless();
      } catch (err) {
        status.textContent = '❌ Erro ao salvar: ' + err.message;
      }
    });

    document.getElementById('btnQuickLoad').addEventListener('click', () => {
      const raw = localStorage.getItem('gaia_monolith_v2_save');
      if (!raw) { status.textContent = '⚠️ Nenhum save rápido encontrado ainda.'; return; }
      try {
        this.app.exitAvatarMode();
        this.app.sim.deserialize(raw);
        this.app.renderer.fitWorld();
        this.syncClimateSliders();
        status.textContent = '✅ Save rápido carregado!';
        document.getElementById('saveModal').classList.add('hidden');
      } catch (err) {
        status.textContent = '❌ Erro ao carregar: ' + err.message;
      }
    });

    document.getElementById('btnExportJson').addEventListener('click', () => {
      const blob = new Blob([this.app.sim.serialize()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `gaia-monolith-${Date.now()}.json`;
      a.click();
      status.textContent = '⬇️ Arquivo .json baixado! Você pode guardar no seu Google Drive.';
      GM.Audio.playBless();
    });

    document.getElementById('inpImportJson').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          this.app.exitAvatarMode();
          this.app.sim.deserialize(reader.result);
          this.app.renderer.fitWorld();
          this.syncClimateSliders();
          status.textContent = '✅ Mundo importado com sucesso!';
          document.getElementById('saveModal').classList.add('hidden');
        } catch (err) {
          status.textContent = '❌ Arquivo inválido: ' + err.message;
        }
      };
      reader.readAsText(file);
    });
  }

  initAvatarHud() {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('click', () => { fn(); el.blur(); });
    };
    bind('btnAvAttack', () => this.app.walk3d.attack());
    bind('btnAvTalk',   () => this.app.walk3d.interact());
    bind('btnAvWork',   () => this.app.walk3d.workShift());
    bind('btnAvVeh',    () => this.app.walk3d.toggleVehicle());
    bind('btnAvFly',    () => this.app.walk3d.toggleFlight());
    bind('btnAvExit',   () => this.app.exitAvatarMode());
  }

  initDialogueBox() {
    const close = () => {
      document.getElementById('dialogueBox').classList.add('hidden');
      this.app.walk3d.talkingTo = null;
    };
    document.getElementById('btnCloseDlg').addEventListener('click', close);

    document.getElementById('btnDlgChat').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      npc.mood = Math.min(100, npc.mood + 6);
      GM.Audio.playClick();
      this.openDialogue(npc, this.app.walk3d.buildNpcLine(npc));
    });

    document.getElementById('btnDlgGift').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const w3 = this.app.walk3d, npc = w3.talkingTo;
      if (!npc) return;
      if (w3.money < 20) {
        this.openDialogue(npc, '⚠️ Você precisa de $20 (aperte T perto de uma cidade para trabalhar!).');
        return;
      }
      w3.money -= 20;
      npc.mood = 100;
      const n = npc.nationId >= 0 ? this.app.sim.getNation(npc.nationId) : null;
      if (n) { n.gdp += 25; n.science += 18; }
      GM.Audio.playCoin();
      this.openDialogue(npc, `"Muito obrigado pelos $20! ${n ? n.name + ' investiu em ciência (+18) e economia!' : 'Você é muito generoso!'}"`);
    });

    document.getElementById('btnDlgBless').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      npc.blessed = true; npc.infected = false; npc.zombieVirus = false; npc.mad = false;
      npc.mood = 100; npc.recalcStats(npc.lastEra || 0); npc.hp = npc.maxHp;
      GM.Audio.playBless();
      this.openDialogue(npc, `"✨ Sinto uma energia divina renovando minhas forças! (HP ${npc.maxHp}/${npc.maxHp}, Abençoado!)"`);
    });

    document.getElementById('btnDlgFollow').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      npc.followingAvatar = !npc.followingAvatar;
      GM.Audio.playClick();
      document.getElementById('btnDlgFollow').textContent = npc.followingAvatar ? '🛑 Parar de seguir' : '🤝 Seguir-me';
      this.openDialogue(npc, npc.followingAvatar
        ? `"Com certeza! Vou te acompanhar pela superfície, ${this.app.walk3d.entity.name}!"`
        : '"Certo, vou voltar às minhas tarefas na cidade."');
    });

    document.getElementById('btnDlgDna').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (npc) this.inspectEntity(npc);
    });

    // Novas interações ricas no Diálogo 3D (estilo Earth Simulator!)
    document.getElementById('btnDlgRealm').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      const n = npc.nationId >= 0 ? this.app.sim.getNation(npc.nationId) : null;
      GM.Audio.playClick();
      if (!n) {
        this.openDialogue(npc, '"Ainda sou um viajante livre! Estou buscando terras férteis para fundar um vilarejo."');
        return;
      }
      const era = GM.ERAS[n.era];
      const w = this.app.world;
      this.openDialogue(npc, `"Vivemos em ${n.name} (${n.gov.name}, Era ${era.name}). Nossa estabilidade está em ${n.stability}% com PIB de $${Math.round(n.gdp)}B. Hoje o clima está em ${w.weatherState} (${w.globalTemp.toFixed(1)}°C, ${w.getSeasonName()})!"`);
    });

    document.getElementById('btnDlgFamily').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      GM.Audio.playClick();
      const pTxt = npc.parentName ? `Meus pais são ${npc.parentName}${npc.parent2Name ? ' e ' + npc.parent2Name : ''}. ` : 'Sou fundador da minha linhagem (1ª Geração). ';
      const lTxt = npc.loverName ? `Meu parceiro(a) é ${npc.loverName}. ` : '';
      const cTxt = npc.childrenIds.length > 0 ? `Tenho ${npc.childrenIds.length} filho(s)!` : 'Ainda não tenho filhos.';
      this.openDialogue(npc, `"Tenho ${Math.floor(npc.age)} anos (${npc.getLifeStage()}). ${pTxt}${lTxt}${cTxt}"`);
    });

    document.getElementById('btnDlgTrain').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const w3 = this.app.walk3d, npc = w3.talkingTo;
      if (!npc) return;
      npc.level = Math.min(15, npc.level + 1);
      npc.lifeXp.combat += 8;
      npc.recalcStats(npc.lastEra || 0);
      npc.hp = npc.maxHp;
      if (w3.entity) { w3.entity.level = Math.min(15, w3.entity.level + 1); w3.entity.recalcStats(w3.getLocalEra()); }
      GM.Audio.playAvatarStrike();
      this.openDialogue(npc, `"⚔️ Excelente treino! Sinto meus golpes muito mais fortes (agora Nv.${npc.level}, ATK ${npc.atk})!"`);
    });

    document.getElementById('btnDlgTeach').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      npc.iqBase = Math.min(220, (npc.iqBase || 100) + 12);
      npc.lifeXp.study += 10;
      const n = npc.nationId >= 0 ? this.app.sim.getNation(npc.nationId) : null;
      if (n) n.science += 25;
      npc.recalcStats(npc.lastEra || 0);
      npc.checkLifeAwakening(this.app.sim, n);
      GM.Audio.playBless();
      this.openDialogue(npc, `"📖 Que ensinamento brilhante! Minha mente expandiu para QI ${npc.iq} e nossa ciência avançou!"`);
    });

    document.getElementById('btnDlgCrown').addEventListener('click', (ev) => {
      ev.currentTarget.blur();
      const npc = this.app.walk3d.talkingTo;
      if (!npc) return;
      const n = npc.nationId >= 0 ? this.app.sim.getNation(npc.nationId) : null;
      if (!n) { this.openDialogue(npc, '"Não pertenço a nenhum Reino ainda para ser coroado!"'); return; }
      for (const o of this.app.sim.entities) if (o.nationId === n.id) o.isRuler = false;
      npc.isRuler = true; n.ruler = npc.name; n.rulerId = npc.id;
      this.app.sim.syncGenealogyNode(npc);
      GM.Audio.playEraUp();
      this.openDialogue(npc, `"👑 Que honra suprema! Assumo hoje a coroa de ${n.name}!"`);
    });
  }

  openDialogue(npc, text) {
    const n = npc.nationId >= 0 ? this.app.sim.getNation(npc.nationId) : null;
    const era = n ? GM.ERAS[n.era] : null;
    document.getElementById('dlgIcon').textContent = npc.icon;
    document.getElementById('dlgName').textContent = `${npc.isRuler ? '👑 ' : ''}${npc.name} (${npc.role})`;
    document.getElementById('dlgSub').textContent = n
      ? `${n.icon} ${n.name} • ${era.icon} Era ${era.name} • ${npc.clanName} • Humor ${Math.round(npc.mood)}%`
      : `${npc.subspeciesName} • Selvagem • Humor ${Math.round(npc.mood)}%`;
    document.getElementById('dlgText').textContent = text;
    document.getElementById('btnDlgFollow').textContent = npc.followingAvatar ? '🛑 Parar de seguir' : '🤝 Seguir-me';
    document.getElementById('dialogueBox').classList.remove('hidden');
  }

  // ==================== EVENT TOASTS CALMOS COM COOLDOWN ====================
  pushEventToast(entry) {
    if (this.alertsMuted || document.body.classList.contains('in-menu') || this.app.walk3d.active) return;
    const now = Date.now();
    // Cooldown de 7.5s entre banners no topo — ZERO enxurrada!
    if (now - this.lastToastTime < 7500) return;
    this.lastToastTime = now;

    const box = document.getElementById('eventToasts');
    if (!box) return;
    // No máximo 1 banner limpo por vez no topo
    box.innerHTML = '';

    const card = document.createElement('div');
    card.className = 'etoast';
    card.style.borderLeftColor = entry.color || '#38bdf8';
    const hasLoc = entry.x !== null && entry.y !== null && entry.x !== undefined;
    const hasEnt = entry.entityId != null && this.app.sim.entities.some(o => o.id === entry.entityId && o.hp > 0);
    const canJump = hasLoc || hasEnt;
    if (canJump) card.style.cursor = 'pointer';
    card.innerHTML = `
      <div class="etoast-txt"><span class="etoast-yr">${entry.year}</span>${entry.text}</div>
      <div class="etoast-btns">
        ${canJump ? `<button class="etoast-show">${hasEnt ? '👤 Acessar' : 'Ver'}</button>` : ''}
        <button class="close-btn" style="font-size:13px">✕</button>
      </div>
    `;
    const remove = () => { if (card.parentNode) card.parentNode.removeChild(card); };
    card.querySelector('.close-btn').addEventListener('click', (ev) => { ev.stopPropagation(); remove(); });
    const showBtn = card.querySelector('.etoast-show');
    if (showBtn) {
      const jump = (ev) => {
        ev.stopPropagation();
        this.focusChronicleEntry(entry);
        remove();
      };
      showBtn.addEventListener('click', jump);
      card.addEventListener('click', jump);
    }
    box.appendChild(card);
    setTimeout(remove, 4600);
  }

  // ==================== PAINEL LATERAL CÉLULA + NAÇÃO (BUG 'VER LÍDER' CORRIGIDO!) ====================
  updateCellNationPanel() {
    const panel = document.getElementById('cellNationPanel');
    if (!panel || panel.classList.contains('hidden')) return;
    // NUNCA reconstrói o HTML enquanto o mouse estiver DENTRO do painel (evita o botão 'Ver Líder' sumir!)
    if (this.hoveringCellPanel) return;
    if (!document.getElementById('inspectorPanel').classList.contains('hidden')) return;

    const ht = this.app.renderer.hoverTile;
    const w = this.app.world;
    if (!w.inBounds(ht.x, ht.y)) return;

    const i = w.idx(ht.x, ht.y);
    const ownerId = w.cityOwner[i];
    if (ownerId >= 0) this.pinnedNationId = ownerId;
    const nation = (ownerId >= 0 ? this.app.sim.getNation(ownerId) : null) || (this.pinnedNationId ? this.app.sim.getNation(this.pinnedNationId) : null);

    const key = `${ht.x},${ht.y},${nation ? nation.id : -1},${w.tickCount >> 3}`;
    if (this._lastCellKey === key) return;
    this._lastCellKey = key;

    const b = GM.BIOME_BY_ID[w.biome[i]];
    const latDeg = Math.round(((0.5 - ht.y / w.h) * 2) * 85);
    const latLbl = `${Math.abs(latDeg)}° ${latDeg >= 0 ? 'N' : 'S'}`;
    const elevM = Math.round((w.elevation[i] - w.seaLevel) * 4200);
    const ecoPct = b.water ? 100 : Math.max(0, Math.min(100, Math.round((b.fertility - w.pollution[i] * 0.7 - w.radiation[i]) * 100)));
    const polPct = Math.round((w.pollution[i] + w.radiation[i]) * 100);
    const oreNames = ['Nenhum', 'Pedra', 'Ferro', 'Ouro', 'Mitril'];
    const nearFauna = this.app.sim.findNearestEntity(ht.x, ht.y, 16, e => !e.sapient);
    const nearCity = this.app.sim.cities.find(c => Math.hypot(c.x - ht.x, c.y - ht.y) < 12);

    let html = `
      <div class="cn-sec"><span>CÉLULA (${ht.x}, ${ht.y})</span><span>${latLbl}</span></div>
      <div class="cn-row"><span>Bioma</span><strong><span class="cn-swatch" style="background:${b.color}"></span>${b.name}</strong></div>
      <div class="cn-row"><span>Temperatura / Qi</span><strong>${w.temp[i].toFixed(1)}°C · ☯️${Math.round((b.qi || 0) * 100)}%</strong></div>
      <div class="cn-row"><span>Umidade / Eco</span><strong>${Math.round(w.moisture[i] * 100)}% · ${ecoPct}%</strong></div>
      <div class="cn-row"><span>Poluição / Depósito</span><strong>${polPct}% · ${oreNames[w.ores[i]]}</strong></div>
      <div class="cn-row"><span>Elevação / Fauna</span><strong>${elevM}m · ${nearFauna ? nearFauna.icon : '—'}</strong></div>
      <div class="cn-row"><span>Assentamento</span><strong>${nearCity ? (() => { const t = GM.getSettlementTier(nearCity.level, nearCity.isCapital); return `${t.icon} ${t.name} ${nearCity.name} (${nearCity.buildings.length} casas)`; })() : 'Livre'}</strong></div>
    `;

    if (nation) {
      const era = GM.ERAS[nation.era];
      html += `
        <div class="cn-divider"></div>
        <div class="cn-sec"><span>NAÇÃO FIXADA</span><span style="color:${era.color}">${era.icon} ${era.name}</span></div>
        <div class="cn-row"><span>Nome</span><strong><span class="cn-swatch" style="background:${nation.color}"></span>${nation.icon} ${nation.name}</strong></div>
        <div class="cn-row"><span>Governo</span><strong>${nation.gov.icon} ${nation.gov.name}</strong></div>
        <div class="cn-row"><span>Líder / Clã</span><strong>👑 ${nation.ruler}</strong></div>
        <div class="cn-row"><span>Religião</span><strong>${nation.religion.icon} ${nation.religion.name}</strong></div>
        <div class="cn-row"><span>Pop. / Estab.</span><strong>${nation.pop || 0} · ${nation.stability || 85}%</strong></div>
        <div class="cn-row"><span>PIB / Cultura</span><strong>$${Math.round(nation.gdp)}B · 📘${nation.techs.size}/10</strong></div>
        <div class="cn-row"><span>Guerras / Ogivas</span><strong>🔥${nation.wars.size} · ☢️${nation.nukes || 0}</strong></div>
        <div class="cn-btns">
          <button class="cn-mini-btn" id="btnCnWalk">🕹️ Walk 3D</button>
          <button class="cn-mini-btn" id="btnCnRuler">👑 Ver Líder</button>
        </div>
      `;
    }

    const body = document.getElementById('cellNationBody');
    body.innerHTML = html;

    const btnWalk = document.getElementById('btnCnWalk');
    if (btnWalk && nation) {
      btnWalk.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const cap = this.app.sim.getCity(nation.capitalId);
        this.app.enterAvatarMode(null, cap ? cap.x : ht.x, cap ? cap.y : ht.y);
      });
    }
    const btnRuler = document.getElementById('btnCnRuler');
    if (btnRuler && nation) {
      btnRuler.addEventListener('click', (ev) => {
        ev.stopPropagation();
        let r = this.app.sim.entities.find(e => e.id === nation.rulerId && e.hp > 0) ||
                this.app.sim.entities.find(e => e.nationId === nation.id && e.isRuler && e.hp > 0) ||
                this.app.sim.entities.find(e => e.nationId === nation.id && e.hp > 0);
        if (r) {
          r.isRuler = true; nation.ruler = r.name; nation.rulerId = r.id;
          this.inspectEntity(r);
          // Voa a câmera suavemente até o Líder!
          this.app.renderer.cam.targetX = r.x * this.app.renderer.tileSize;
          this.app.renderer.cam.targetY = r.y * this.app.renderer.tileSize;
          this.app.renderer.cam.targetZoom = Math.max(1.6, this.app.renderer.cam.targetZoom);
          this.app.sim.shockwaves.push({ x: r.x, y: r.y, r: 0.4, maxR: 7, color: '#facc15', alpha: 0.95 });
          GM.Audio.playClick();
        }
      });
    }
  }

  // ==================== INSPETOR (SCROLL 100% ESTÁVEL + 50 TRAÇOS FILTRÁVEIS) ====================
  inspectEntity(entity) {
    this.inspectedEntity = entity;
    this.inspectedMonolith = null;
    this.app.renderer.selectedEntity = entity;
    document.getElementById('inspectorPanel').classList.remove('hidden');
    this.renderInspector(true);
  }

  inspectMonolith(m) {
    this.inspectedMonolith = m;
    this.inspectedEntity = null;
    this.app.renderer.selectedEntity = null;
    document.getElementById('inspectorPanel').classList.remove('hidden');
    this.renderInspector(true);
  }

  clearInspection() {
    this.inspectedEntity = null;
    this.inspectedMonolith = null;
    this._inspRenderedKey = null;
    this.app.renderer.selectedEntity = null;
    document.getElementById('inspectorPanel').classList.add('hidden');
  }

  getTraitCategory(tk) {
    // Categorias inspiradas no vídeo (Cognitivo / Mente / Espírito / Físico)!
    if (['genius','scholar','inventor','strategist','architect','polyglot','overclocked','greedy','charismatic'].includes(tk)) return 'cognitive';
    if (['telepath','peaceful','empath','stoic','savage','berserker','lucky','alchemist'].includes(tk)) return 'mind';
    if (['spirit_root','heavenly_body','chrono_blood','immortal','phoenix_soul','prophet','void_touched','quantum','crystalline'].includes(tk)) return 'spirit';
    return 'physique';
  }

  renderInspector(forceRebuild = false) {
    const panel = document.getElementById('inspectorPanel');
    if (panel.classList.contains('hidden')) return;
    const body = document.getElementById('inspBody');

    const targetKey = this.inspectedMonolith
      ? `M_${this.inspectedMonolith.id}`
      : (this.inspectedEntity ? `E_${this.inspectedEntity.id}` : null);

    // Se já está renderizado para o mesmo alvo e não houve clique/mudança manual,
    // faz apenas atualização cirúrgica em tempo real (NUNCA reseta o scroll!)
    if (!forceRebuild && targetKey && this._inspRenderedKey === targetKey) {
      this.refreshInspectorLive();
      return;
    }

    // Preserva scroll atual caso seja um rebuild do mesmo alvo (ex: ao clicar num traço)
    const sameTarget = targetKey && this._inspRenderedKey === targetKey;
    const prevBodyScroll = sameTarget ? body.scrollTop : 0;
    const prevDnaEl = sameTarget ? body.querySelector('.dna-scroll') : null;
    const prevDnaScroll = prevDnaEl ? prevDnaEl.scrollTop : 0;
    this._inspRenderedKey = targetKey;

    if (this.inspectedMonolith) {
      const m = this.inspectedMonolith;
      if (!this.app.world.monoliths.includes(m)) { this.clearInspection(); return; }
      document.getElementById('inspTitle').textContent = `🗿 Monólito #${m.id}`;
      const pct = Math.min(100, Math.round((m.pulseTimer / GM.CONFIG.MONOLITH_PULSE_REQ) * 100));
      body.innerHTML = `
        <div class="insp-hero">
          <div class="insp-avatar-badge" style="border-color:#c084fc">🗿</div>
          <div>
            <div class="insp-name">Monólito Primordial</div>
            <div class="insp-sub">Posição (${m.x}, ${m.y}) • Raio 18 tiles</div>
          </div>
        </div>
        <div class="stat-grid">
          <div class="stat-box"><small>Despertares</small><strong id="inspMonoUplifts">${m.uplifts}</strong></div>
          <div class="stat-box"><small>Mutações</small><strong id="inspMonoMuts">${m.mutations}</strong></div>
          <div class="stat-box"><small>Carga</small><strong id="inspMonoCharge">${pct}%</strong></div>
        </div>
        <div class="thought-box">Eleva 8 espécies de animais em civilizações (Lupinos, Ribbits, Crustax, Ursídeos, Avians, Rattos, Felídeos, Saurianos) e cria subespécies mutantes!</div>
        <button id="btnForcePulse" class="primary-action-btn">⚡ Disparar Onda do Monólito Agora</button>
      `;
      document.getElementById('btnForcePulse').addEventListener('click', () => {
        m.pulseTimer = 0; this.app.sim.triggerMonolithWave(m); this.renderInspector(true);
      });
      body.scrollTop = prevBodyScroll;
      return;
    }

    const e = this.inspectedEntity;
    if (!e || e.hp <= 0) { this.clearInspection(); return; }
    const nation = e.nationId >= 0 ? this.app.sim.getNation(e.nationId) : null;
    const era = nation ? GM.ERAS[nation.era] : null;
    const realmObj = e.getRealm();
    const nextR = GM.CULTIVATION_REALMS[e.realm + 1];
    const qiPct = nextR ? Math.min(100, Math.round((e.qi / nextR.qiReq) * 100)) : 100;
    document.getElementById('inspTitle').textContent = `🧠 Mente, Cultivo & Linhagem`;

    // Genealogia Completa (igual ao vídeo: Parceiro/Lover, Pais, Avós, Irmãos e Filhos!)
    const sim = this.app.sim;
    const findAlive = (id) => id ? sim.entities.find(o => o.id === id && o.hp > 0) : null;
    const parentAlive = findAlive(e.parentId);
    const parent2Alive = findAlive(e.parent2Id);
    const loverAlive = findAlive(e.loverId);

    // Avós (pais dos pais via registro permanente de genealogia!)
    const gpIds = new Set();
    const gpNodes = [];
    for (const pid of [e.parentId, e.parent2Id]) {
      if (!pid) continue;
      const pNode = sim.genealogy.get(pid);
      if (pNode) {
        for (const gpid of [pNode.parentId, pNode.parent2Id]) {
          if (gpid && !gpIds.has(gpid)) {
            gpIds.add(gpid);
            const gNode = sim.genealogy.get(gpid);
            if (gNode) gpNodes.push(gNode);
          }
        }
      }
    }

    // Irmãos (quem compartilha o mesmo parentId)
    const siblings = e.parentId
      ? sim.entities.filter(o => o.id !== e.id && o.parentId === e.parentId && o.hp > 0).slice(0, 4)
      : [];

    const childrenChips = (e.childrenIds || []).slice(0, 6).map(cid => {
      const ch = sim.entities.find(o => o.id === cid) || sim.genealogy.get(cid);
      if (!ch) return '';
      return `<button class="lineage-chip" data-jump-ent="${cid}">${ch.alive === false ? '⚰️' : '👶'} ${ch.name}</button>`;
    }).join('');
    const sibChips = siblings.map(s => `<button class="lineage-chip" data-jump-ent="${s.id}">🤝 ${s.name}</button>`).join('');
    const gpChips = gpNodes.slice(0, 4).map(g => `<button class="lineage-chip" data-jump-ent="${g.id}">👵 ${g.name} ${g.alive ? '' : '⚰️'}</button>`).join('');
    const isFollowing = this.app.followingEntity === e;

    const subHtml = (e.subthoughts || []).map(st => `<div class="subthought-item"><b>↳</b> ${st}</div>`).join('');
    const memHtml = (e.memories || []).length > 0
      ? `<div class="memories-row">${e.memories.map(m => `<span class="mem-chip">${m}</span>`).join('')}</div>`
      : '';

    // Filtra e organiza os 80 traços por Categoria + Raridade (Comum / Raro / Lendário / Mítico / Único)!
    const rarOrder = { unique: 5, mythic: 4, legendary: 3, rare: 2, common: 1 };
    let traitList = [...GM.TRAIT_KEYS];
    if (this.dnaFilter === 'active') traitList = traitList.filter(tk => e.hasTrait(tk));
    else if (this.dnaFilter !== 'all') traitList = traitList.filter(tk => this.getTraitCategory(tk) === this.dnaFilter);
    if (this.dnaRarityFilter !== 'all') traitList = traitList.filter(tk => (GM.TRAITS[tk].rarity || 'common') === this.dnaRarityFilter);
    traitList.sort((a, b) => {
      const ha = e.hasTrait(a) ? 1 : 0, hb = e.hasTrait(b) ? 1 : 0;
      if (hb !== ha) return hb - ha;
      return (rarOrder[GM.TRAITS[b].rarity || 'common'] || 1) - (rarOrder[GM.TRAITS[a].rarity || 'common'] || 1);
    });

    const traitsHtml = traitList.length > 0 ? traitList.map(tk => {
      const tr = GM.TRAITS[tk];
      const rar = GM.RARITIES[tr.rarity || 'common'];
      const has = e.hasTrait(tk);
      return `<button class="trait-pill r-${tr.rarity || 'common'} ${has ? '' : 'inactive'}" data-trait="${tk}" style="${has ? `border-color:${rar.color};color:${rar.color}` : ''}" title="[${rar.name.toUpperCase()}] ${tr.desc}">${tr.icon} ${tr.name}</button>`;
    }).join('') : '<span style="font-size:11px;color:#64748b;padding:4px">Nenhum traço neste filtro.</span>';

    const blessBadges = (e.blessings || []).map(bid => {
      const bl = GM.BLESSINGS && GM.BLESSINGS[bid];
      return bl ? `<span class="insp-tag bless" title="${bl.desc}">${bl.icon} ${bl.name}</span>` : '';
    }).join('');

    body.innerHTML = `
      <div class="insp-hero">
        <div class="insp-avatar-badge" id="inspBadge" style="padding:0;overflow:hidden;border-color:${realmObj.aura || (e.isProdigy ? '#38bdf8' : (nation ? nation.color : e.color))}"><canvas id="inspPortraitCanvas" width="54" height="54" style="image-rendering:pixelated;width:54px;height:54px;display:block"></canvas></div>
        <div>
          <div class="insp-name" id="inspNameLbl">${e.isRuler ? '👑 ' : ''}${e.isTransmigrator ? '🌀 ' : ''}${e.isProdigy ? '💡 ' : ''}${e.name} <small style="color:#94a3b8">Nv.${e.level} · G${e.generation}</small></div>
          <div class="insp-sub">${e.subspeciesName} • ${e.clanName || 'Sem Clã'}</div>
          <div class="insp-sub">${nation ? `${nation.icon} ${nation.name} (${era.icon}${era.name})` : 'Selvagem / Livre'}</div>
          <div class="insp-badges">
            <span id="inspIqTag" class="insp-tag ${e.isProdigy ? 'prodigy' : ''}">${e.isProdigy ? `💡 ${e.prodigyTitle}` : '🧠 Mente'} · QI ${e.iq || 100}</span>
            ${e.isTransmigrator ? `<span class="insp-tag trans">🌀 Transmigrado (${e.transOrigin ? e.transOrigin.world : 'Outro Mundo'})</span>` : ''}
            ${e.isHybrid ? `<span class="insp-tag hybrid">🧬 ${e.hybridLabel || 'Raça Mista'}</span>` : ''}
            ${blessBadges}
          </div>
        </div>
      </div>

      <div class="qi-bar-wrap">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px">
          <strong id="inspRealmLbl" style="color:${realmObj.aura || '#e2e8f0'}">${realmObj.icon} ${realmObj.name}</strong>
          <span id="inspQiText" style="color:#94a3b8">${nextR ? `Qi ${Math.floor(e.qi)}/${nextR.qiReq}` : 'Ápice Imortal'}</span>
        </div>
        <div class="mini-bar"><div id="inspQiFill" class="mini-bar-fill" style="width:${qiPct}%;background:linear-gradient(90deg,#38bdf8,#facc15)"></div></div>
        <div style="display:flex;gap:5px;margin-top:6px">
          <button id="btnInspQi" class="cn-mini-btn" style="flex:1">☯️ Injetar Qi (+60)</button>
          <button id="btnInspChrono" class="cn-mini-btn" style="flex:1">${e.hasTrait('chrono_blood') ? '⏳ Regressor ATIVO' : '⏳ Tornar Regressor'}</button>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-box"><small>Vida</small><strong id="inspHp">${Math.ceil(e.hp)}/${e.maxHp}</strong></div>
        <div class="stat-box"><small>Ataque</small><strong id="inspAtk">${e.atk}</strong></div>
        <div class="stat-box"><small>Humor</small><strong id="inspMood">${Math.round(e.mood)}%</strong></div>
        <div class="stat-box"><small>Idade</small><strong id="inspAge">${Math.floor(e.age)}a (${e.getLifeStage()})</strong></div>
        <div class="stat-box"><small>Abates</small><strong id="inspKills">${e.kills}</strong></div>
        <div class="stat-box"><small>Neurônio</small><strong id="inspIntent" style="color:#38bdf8">${e.intent}</strong></div>
      </div>

      <div class="section-title">⚡ Ações com esta Pessoa</div>
      <div class="person-actions-grid">
        <button id="btnActFav" class="cn-mini-btn ${e.favorite ? 'fav-on' : ''}">${e.favorite ? '⭐ Favorito' : '☆ Favoritar'}</button>
        <button id="btnActRename" class="cn-mini-btn">✏️ Renomear</button>
        <button id="btnActBless" class="cn-mini-btn">✨ Bênção Divina</button>
        <button id="btnActRole" class="cn-mini-btn">⚔️ Papel: ${e.role}</button>
        <button id="btnActCrown" class="cn-mini-btn">👑 Coroar Líder</button>
        <button id="btnActMarry" class="cn-mini-btn">💍 Formar Par</button>
        <button id="btnActGenius" class="cn-mini-btn">💡 Despertar Gênio</button>
        <button id="btnActTrans" class="cn-mini-btn">🌀 Transmigrar</button>
      </div>

      <div class="section-title">🌳 Genealogia (Parceiro, Pais, Avós, Irmãos &amp; Filhos)</div>
      <div class="lineage-chips">
        ${e.loverName ? `<button class="lineage-chip" style="border-color:rgba(244,114,182,0.65);color:#fbcfe8" data-jump-ent="${e.loverId || 0}">❤️ Parceiro: ${e.loverName} ${loverAlive ? '' : '(⚰️)'}</button>` : ''}
        ${e.parentName ? `<button class="lineage-chip" data-jump-ent="${e.parentId || 0}">👴 ${e.parentName} ${parentAlive ? '(Vivo)' : '(⚰️)'}</button>` : '<span style="font-size:11px;color:#64748b">⭐ Fundador (1ª Geração)</span>'}
        ${e.parent2Name ? `<button class="lineage-chip" data-jump-ent="${e.parent2Id || 0}">🧬 × ${e.parent2Name} ${parent2Alive ? '(Vivo)' : '(⚰️)'}</button>` : ''}
        ${gpChips ? `<div class="gen-sub-lbl">Avós</div>${gpChips}` : ''}
        ${sibChips ? `<div class="gen-sub-lbl">Irmãos</div>${sibChips}` : ''}
        ${childrenChips ? `<div class="gen-sub-lbl">Filhos (${e.childrenIds.length})</div>${childrenChips}` : ''}
      </div>

      <div class="thought-box">
        <div id="inspThought" class="thought-main">💭 "${e.thought}"</div>
        <div id="inspSubthoughts" class="subthoughts-list">${subHtml}</div>
        <div id="inspMemories">${memHtml}</div>
      </div>

      <div class="section-title" style="display:flex;justify-content:space-between;align-items:center">
        <span>🧠 Rede Neural (16 Neurônios)</span>
        <span id="inspNeuralMode" style="color:#facc15;font-size:10px;text-transform:none">${e.neuralMode || '🕊️ Progresso'}</span>
      </div>
      <div class="brain-wrap">
        <canvas id="brainCanvas" width="305" height="186"></canvas>
        <div id="brainTooltip" class="brain-tooltip hidden"></div>
      </div>
      <div class="brain-hint">Passe o mouse num neurônio para inspecionar · Clique para ⚡ Estimular ou 🚫 Inibir</div>

      <div class="section-title">🧬 ${GM.TRAIT_KEYS.length} Traços &amp; Mutações (${e.traits.length} ativos)</div>
      <div class="rarity-bar">
        <button class="rar-btn ${this.dnaRarityFilter === 'all' ? 'active' : ''}" data-rf="all">Todas (${GM.TRAIT_KEYS.length})</button>
        <button class="rar-btn ${this.dnaRarityFilter === 'common' ? 'active' : ''}" data-rf="common" style="--rar-col:#cbd5e1">⚪ Comum</button>
        <button class="rar-btn ${this.dnaRarityFilter === 'rare' ? 'active' : ''}" data-rf="rare" style="--rar-col:#38bdf8">🔵 Raro</button>
        <button class="rar-btn ${this.dnaRarityFilter === 'legendary' ? 'active' : ''}" data-rf="legendary" style="--rar-col:#facc15">🟡 Lendário</button>
        <button class="rar-btn ${this.dnaRarityFilter === 'mythic' ? 'active' : ''}" data-rf="mythic" style="--rar-col:#e879f9">🟣 Mítico</button>
        <button class="rar-btn ${this.dnaRarityFilter === 'unique' ? 'active' : ''}" data-rf="unique" style="--rar-col:#fb7185">🔴 Único</button>
      </div>
      <div class="dna-filter-bar">
        <button class="dna-fbtn ${this.dnaFilter === 'all' ? 'active' : ''}" data-df="all">Todos</button>
        <button class="dna-fbtn ${this.dnaFilter === 'active' ? 'active' : ''}" data-df="active">✓ Ativos (${e.traits.length})</button>
        <button class="dna-fbtn ${this.dnaFilter === 'cognitive' ? 'active' : ''}" data-df="cognitive">💡 Cognitivo</button>
        <button class="dna-fbtn ${this.dnaFilter === 'mind' ? 'active' : ''}" data-df="mind">🧠 Mente</button>
        <button class="dna-fbtn ${this.dnaFilter === 'spirit' ? 'active' : ''}" data-df="spirit">☯️ Espírito</button>
        <button class="dna-fbtn ${this.dnaFilter === 'physique' ? 'active' : ''}" data-df="physique">💪 Físico</button>
      </div>
      <div class="trait-pills dna-scroll">${traitsHtml}</div>

      <div class="insp-action-row">
        <button id="btnFollowUnit" class="secondary-btn">${isFollowing ? '👁️ Seguindo [F]' : '👁️ Seguir no mapa [F]'}</button>
        <button id="btnPossess" class="primary-action-btn">🕹️ Descer em 3D</button>
      </div>
    `;

    const pCanvas = document.getElementById('inspPortraitCanvas');
    if (pCanvas && this.app.renderer && this.app.renderer.drawPortraitCanvas) {
      this.app.renderer.drawPortraitCanvas(pCanvas, e);
    }

    document.getElementById('btnInspQi').addEventListener('click', () => {
      e.addTrait('spirit_root');
      e.qi += 60;
      const nr = GM.CULTIVATION_REALMS[e.realm + 1];
      if (nr && e.qi >= nr.qiReq) e.attemptBreakthrough(this.app.world, this.app.sim);
      GM.Audio.playBless();
      this.renderInspector(true);
    });

    document.getElementById('btnInspChrono').addEventListener('click', () => {
      if (e.hasTrait('chrono_blood')) e.removeTrait('chrono_blood');
      else { e.addTrait('chrono_blood'); GM.Audio.playMonolithPulse(); }
      this.renderInspector(true);
    });

    // Ações Diretas com a Pessoa!
    document.getElementById('btnActFav').addEventListener('click', () => {
      e.favorite = !e.favorite;
      GM.Audio.playClick();
      this.renderInspector(true);
    });
    document.getElementById('btnActRename').addEventListener('click', () => {
      const novo = prompt('Novo nome para esta pessoa:', e.name);
      if (novo && novo.trim()) {
        e.name = novo.trim().slice(0, 24);
        if (e.isRuler && nation) nation.ruler = e.name;
        this.app.sim.syncGenealogyNode(e);
        GM.Audio.playClick();
        this.renderInspector(true);
      }
    });
    document.getElementById('btnActBless').addEventListener('click', () => {
      const bl = GM.BLESSING_LIST[Math.floor(Math.random() * GM.BLESSING_LIST.length)];
      e.addBlessing(bl.id, this.app.world, this.app.sim);
      GM.Audio.playBless();
      this.renderInspector(true);
    });
    document.getElementById('btnActRole').addEventListener('click', () => {
      const roles = ['construtor', 'soldado', 'cientista', 'mercador'];
      e.role = roles[(roles.indexOf(e.role) + 1) % roles.length];
      GM.Audio.playClick();
      this.renderInspector(true);
    });
    document.getElementById('btnActCrown').addEventListener('click', () => {
      if (!nation) return;
      for (const o of this.app.sim.entities) if (o.nationId === nation.id) o.isRuler = false;
      e.isRuler = true; nation.ruler = e.name; nation.rulerId = e.id;
      e.addMemory(`👑 Coroado líder de ${nation.name}`);
      this.app.sim.syncGenealogyNode(e);
      GM.Audio.playEraUp();
      this.renderInspector(true);
    });
    document.getElementById('btnActMarry').addEventListener('click', () => {
      if (e.age < 18) { e.say('Ainda sou jovem (<18a)!', 50); return; }
      const mate = this.app.sim.findNearestEntity(e.x, e.y, 45, o => o.id !== e.id && o.sapient && !o.hostile && o.age >= 18);
      if (mate) {
        e.loverId = mate.id; e.loverName = mate.name;
        mate.loverId = e.id; mate.loverName = e.name;
        e.mood = 100; mate.mood = 100;
        e.addMemory(`💍 Casou-se com ${mate.name}`);
        e.say(`💍 ${mate.name}!`, 55);
        GM.Audio.playBless();
        this.renderInspector(true);
      }
    });
    document.getElementById('btnActGenius').addEventListener('click', () => {
      e.makeProdigy(this.app.sim, nation, false);
      GM.Audio.playEraUp();
      this.renderInspector(true);
    });
    document.getElementById('btnActTrans').addEventListener('click', () => {
      e.makeTransmigrator(this.app.sim, nation, false);
      GM.Audio.playEraUp();
      this.renderInspector(true);
    });

    body.querySelectorAll('.rar-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.dnaRarityFilter = btn.dataset.rf;
        this.renderInspector(true);
      });
    });

    body.querySelectorAll('.dna-fbtn').forEach(btn => {
      btn.addEventListener('click', () => {
        GM.Audio.playClick();
        this.dnaFilter = btn.dataset.df;
        this.renderInspector(true);
      });
    });

    body.querySelectorAll('[data-jump-ent]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = this.app.sim.entities.find(o => o.id === parseInt(btn.dataset.jumpEnt, 10));
        if (target) {
          this.inspectEntity(target);
          this.app.renderer.cam.targetX = target.x * this.app.renderer.tileSize;
          this.app.renderer.cam.targetY = target.y * this.app.renderer.tileSize;
        }
      });
    });

    body.querySelectorAll('.trait-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const tk = btn.dataset.trait;
        if (e.hasTrait(tk)) e.removeTrait(tk);
        else { e.addTrait(tk); GM.Audio.playBless(); }
        this.renderInspector(true);
      });
    });

    document.getElementById('btnFollowUnit').addEventListener('click', () => {
      this.app.toggleFollowEntity(e);
      this.renderInspector(true);
    });

    document.getElementById('btnPossess').addEventListener('click', () => {
      this.app.enterAvatarMode(e, e.x, e.y);
    });

    // Interatividade do Cérebro de 16 Neurônios (Hover Tooltip + Clique Estimular/Inibir!)
    const bCvs = document.getElementById('brainCanvas');
    const bTip = document.getElementById('brainTooltip');
    if (bCvs && bTip) {
      const pickNode = (ev) => {
        const rect = bCvs.getBoundingClientRect();
        const mx = (ev.clientX - rect.left) * (bCvs.width / rect.width);
        const my = (ev.clientY - rect.top) * (bCvs.height / rect.height);
        for (const n of (this._brainNodesCache || [])) {
          if (Math.hypot(mx - n.x, my - n.y) <= 13) return n;
        }
        return null;
      };
      bCvs.addEventListener('mousemove', (ev) => {
        const hit = pickNode(ev);
        this._hoveredNeuron = hit ? hit.key : null;
        if (hit) {
          const pct = Math.round((e.brain[hit.key] || 0.1) * 100);
          const state = e.boostedNeurons?.has(hit.key) ? '⚡ Estimulado' : (e.inhibitedNeurons?.has(hit.key) ? '🚫 Inibido' : (e.intent === hit.key ? '⭐ Dominante' : 'Normal'));
          bTip.innerHTML = `<strong>${hit.name} (${pct}% · ${state})</strong>${hit.desc}`;
          bTip.classList.remove('hidden');
        } else {
          bTip.classList.add('hidden');
        }
        this.drawBrainGraph(e);
      });
      bCvs.addEventListener('mouseleave', () => {
        this._hoveredNeuron = null;
        bTip.classList.add('hidden');
        this.drawBrainGraph(e);
      });
      bCvs.addEventListener('click', (ev) => {
        const hit = pickNode(ev);
        if (!hit) return;
        if (!e.boostedNeurons) e.boostedNeurons = new Set();
        if (!e.inhibitedNeurons) e.inhibitedNeurons = new Set();
        if (e.boostedNeurons.has(hit.key)) {
          e.boostedNeurons.delete(hit.key);
          e.inhibitedNeurons.add(hit.key);
        } else if (e.inhibitedNeurons.has(hit.key)) {
          e.inhibitedNeurons.delete(hit.key);
        } else {
          e.boostedNeurons.add(hit.key);
        }
        GM.Genetics.evaluateBrain(e, this.app.world, this.app.sim);
        GM.Audio.playClick();
        this.refreshInspectorLive();
        const pct = Math.round((e.brain[hit.key] || 0.1) * 100);
        const state = e.boostedNeurons.has(hit.key) ? '⚡ Estimulado' : (e.inhibitedNeurons.has(hit.key) ? '🚫 Inibido' : 'Normal');
        bTip.innerHTML = `<strong>${hit.name} (${pct}% · ${state})</strong>${hit.desc}`;
      });
    }

    // Restaura a posição de scroll sem pulos!
    body.scrollTop = prevBodyScroll;
    const newDnaEl = body.querySelector('.dna-scroll');
    if (newDnaEl) newDnaEl.scrollTop = prevDnaScroll;

    this.drawBrainGraph(e);
  }

  // Atualização cirúrgica a cada 250ms — ZERO recriação de DOM, scroll 100% livre!
  refreshInspectorLive() {
    if (this.inspectedMonolith) {
      const m = this.inspectedMonolith;
      if (!this.app.world.monoliths.includes(m)) { this.clearInspection(); return; }
      const u = document.getElementById('inspMonoUplifts');
      const mu = document.getElementById('inspMonoMuts');
      const ch = document.getElementById('inspMonoCharge');
      if (u) u.textContent = m.uplifts;
      if (mu) mu.textContent = m.mutations;
      if (ch) ch.textContent = `${Math.min(100, Math.round((m.pulseTimer / GM.CONFIG.MONOLITH_PULSE_REQ) * 100))}%`;
      return;
    }
    const e = this.inspectedEntity;
    if (!e || e.hp <= 0) { this.clearInspection(); return; }

    const realmObj = e.getRealm();
    const nextR = GM.CULTIVATION_REALMS[e.realm + 1];
    const qiPct = nextR ? Math.min(100, Math.round((e.qi / nextR.qiReq) * 100)) : 100;

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('inspHp', `${Math.ceil(e.hp)}/${e.maxHp}`);
    setTxt('inspAtk', e.atk);
    setTxt('inspMood', `${Math.round(e.mood)}%`);
    setTxt('inspAge', `${Math.floor(e.age)}a (${e.getLifeStage()})`);
    setTxt('inspKills', e.kills);
    setTxt('inspIntent', e.intent);
    setTxt('inspNeuralMode', e.neuralMode || '🕊️ Progresso');
    setTxt('inspThought', `💭 "${e.thought}"`);
    setTxt('inspQiText', nextR ? `Qi ${Math.floor(e.qi)}/${nextR.qiReq}` : 'Ápice Imortal');
    setTxt('inspIqTag', `${e.isProdigy ? `💡 ${e.prodigyTitle}` : '🧠 Mente'} · QI ${e.iq || 100}`);

    const subEl = document.getElementById('inspSubthoughts');
    if (subEl) {
      const subSig = (e.subthoughts || []).join('|');
      if (subEl.dataset.sig !== subSig) {
        subEl.dataset.sig = subSig;
        subEl.innerHTML = (e.subthoughts || []).map(st => `<div class="subthought-item"><b>↳</b> ${st}</div>`).join('');
      }
    }
    const memEl = document.getElementById('inspMemories');
    if (memEl) {
      const memSig = (e.memories || []).join('|');
      if (memEl.dataset.sig !== memSig) {
        memEl.dataset.sig = memSig;
        memEl.innerHTML = (e.memories || []).length > 0
          ? `<div class="memories-row">${e.memories.map(m => `<span class="mem-chip">${m}</span>`).join('')}</div>`
          : '';
      }
    }

    const rLbl = document.getElementById('inspRealmLbl');
    if (rLbl) { rLbl.textContent = `${realmObj.icon} ${realmObj.name}`; rLbl.style.color = realmObj.aura || '#e2e8f0'; }
    const qFill = document.getElementById('inspQiFill');
    if (qFill) qFill.style.width = `${qiPct}%`;
    this.drawBrainGraph(e);
  }

  drawBrainGraph(entity) {
    const cvs = document.getElementById('brainCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const w = cvs.width, h = cvs.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2, cy = h / 2;

    // Fundo orgânico de lobos cerebrais (estilo tela "Mind" do vídeo!)
    ctx.save();
    ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(cx - 48, cy, 88, 74, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 48, cy, 88, 74, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // 16 Neurônios em 2 anéis interconectados (10 de ação no anel externo + 6 cognitivos no anel interno!)
    const defs = GM.Genetics.NEURON_DEFS || [];
    const outerDefs = defs.filter(d => d.ring === 1);
    const innerDefs = defs.filter(d => d.ring === 0);

    const nodes = [];
    outerDefs.forEach((d, idx) => {
      const ang = -Math.PI / 2 + (idx / outerDefs.length) * Math.PI * 2;
      nodes.push({ ...d, x: cx + Math.cos(ang) * 116, y: cy + Math.sin(ang) * 68 });
    });
    innerDefs.forEach((d, idx) => {
      const ang = -Math.PI / 2 + 0.25 + (idx / innerDefs.length) * Math.PI * 2;
      nodes.push({ ...d, x: cx + Math.cos(ang) * 58, y: cy + Math.sin(ang) * 36 });
    });
    this._brainNodesCache = nodes;

    // Teia de sinapses inter-neurônios (anel externo + cruzamentos com anel interno!)
    ctx.lineWidth = 0.75;
    for (let i = 0; i < outerDefs.length; i++) {
      const a = nodes[i], b = nodes[(i + 1) % outerDefs.length];
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const inner = nodes[outerDefs.length + (i % innerDefs.length)];
      if (inner) {
        const va = entity.brain[a.key] || 0.1, vb = entity.brain[inner.key] || 0.1;
        ctx.strokeStyle = a.col;
        ctx.globalAlpha = 0.10 + (va * vb) * 0.45;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(inner.x, inner.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Sinapse luminosa direta entre Neurônio Dominante e Subpensamento Paralelo!
    const winNode = nodes.find(n => n.key === entity.intent);
    const secNode = nodes.find(n => n.key === entity.secondaryIntent);
    if (winNode && secNode && winNode !== secNode) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#38bdf8';
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(winNode.x, winNode.y); ctx.lineTo(secNode.x, secNode.y); ctx.stroke();
      ctx.restore();
    }

    // Conexões ao núcleo central
    for (const n of nodes) {
      const val = entity.brain[n.key] || 0.1;
      const inhibited = entity.inhibitedNeurons?.has(n.key);
      ctx.strokeStyle = inhibited ? '#475569' : n.col;
      ctx.globalAlpha = inhibited ? 0.12 : (0.14 + val * 0.68);
      ctx.lineWidth = n.ring === 0 ? (0.8 + val * 1.4) : (0.7 + val * 2.0);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n.x, n.y); ctx.stroke();
    }

    // Núcleo Neural Central (dourado se Prodígio!)
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = entity.isProdigy ? '#facc15' : '#38bdf8';
    ctx.lineWidth = entity.isProdigy ? 2.4 : 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = entity.isProdigy ? '#fef08a' : '#e0f2fe';
    ctx.font = 'bold 9.2px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`QI ${entity.iq || 100}`, cx, cy + 3.2);

    // Desenha os 16 nós neurais
    for (const n of nodes) {
      const val = entity.brain[n.key] || 0.1;
      const isWinner = entity.intent === n.key;
      const isSec = entity.secondaryIntent === n.key;
      const isHovered = this._hoveredNeuron === n.key;
      const boosted = entity.boostedNeurons?.has(n.key);
      const inhibited = entity.inhibitedNeurons?.has(n.key);

      const baseR = n.ring === 0 ? 3.5 : 4.2;
      const r = baseR + val * (n.ring === 0 ? 3.5 : 4.8) + (isHovered ? 1.8 : 0);

      ctx.fillStyle = inhibited ? '#1e293b' : (isWinner ? n.col : (boosted ? 'rgba(250,204,21,0.45)' : (isSec ? 'rgba(56,189,248,0.3)' : 'rgba(15,23,42,0.95)')));
      ctx.strokeStyle = isHovered ? '#ffffff' : (inhibited ? '#64748b' : (boosted ? '#facc15' : n.col));
      ctx.lineWidth = isHovered ? 2.4 : (isWinner || boosted ? 2.1 : 1.2);
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (inhibited) {
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(n.x - 3, n.y - 3); ctx.lineTo(n.x + 3, n.y + 3); ctx.stroke();
      }

      ctx.fillStyle = inhibited ? '#64748b' : (isWinner || isHovered ? '#ffffff' : (isSec ? '#e0f2fe' : '#94a3b8'));
      ctx.font = (isWinner || isHovered) ? 'bold 9px system-ui' : '8.2px system-ui';
      const ly = n.y < cy - 8 ? n.y - r - 2.5 : n.y + r + 8.5;
      ctx.fillText(n.label, n.x, ly);
    }
  }

  // ==================== MODAL DE MUNDO (6 ABAS) ====================
  renderWorldModal() {
    const body = document.getElementById('worldModalBody');
    const sim = this.app.sim;

    if (this.activeModalTab === 'nations') {
      if (sim.nations.length === 0) {
        body.innerHTML = '<p class="modal-intro">Nenhuma civilização fundada ainda.</p>';
        return;
      }
      const rows = [...sim.nations].sort((a, b) => b.science - a.science).map(n => {
        const era = GM.ERAS[n.era];
        const wars = n.wars.size > 0 ? `🔥 ${n.wars.size}` : '🕊️ Paz';
        return `<tr>
          <td><span class="color-dot" style="background:${n.color}"></span><strong>${n.icon} ${n.name}</strong><br><small style="color:#94a3b8">${n.clanName} (👑 ${n.ruler})</small></td>
          <td style="color:${era.color};font-weight:700">${era.icon} ${era.name}</td>
          <td>${n.gov.icon} ${n.gov.name}</td>
          <td>${n.religion.icon} ${n.religion.name}</td>
          <td>📘 ${n.techs.size}/10</td>
          <td>${n.pop || 0}</td>
          <td>$${Math.round(n.gdp)}B</td>
          <td>${wars}</td>
        </tr>`;
      }).join('');
      const depHtml = (sim.departedNations && sim.departedNations.length > 0) ? `
        <div class="section-title" style="margin-top:14px">✨ Hall de Civilizações Ascendidas &amp; Êxodo Estelar (${sim.departedNations.length})</div>
        <table class="data-table">
          <thead><tr><th>Civilização</th><th>Última Era</th><th>Pop.</th><th>Ano</th><th>Destino</th></tr></thead>
          <tbody>${sim.departedNations.map(d => `<tr>
            <td><span class="color-dot" style="background:${d.color}"></span><strong>${d.icon} ${d.name}</strong></td>
            <td>${d.eraName}</td><td>${d.pop}</td><td>${d.year}</td><td style="color:#fde047;font-weight:700">${d.fate}</td>
          </tr>`).join('')}</tbody>
        </table>` : '';
      body.innerHTML = `<table class="data-table">
        <thead><tr><th>Nação &amp; Dinastia</th><th>Era (12)</th><th>Governo</th><th>Religião</th><th>Cultura</th><th>Pop.</th><th>PIB</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>${depHtml}`;
    } else if (this.activeModalTab === 'genealogy') {
      const nationsOpts = `<option value="all">Todas as Dinastias (${sim.genealogy.size} registros)</option>` +
        sim.nations.map(n => `<option value="${n.id}" ${String(this.genealogyNationFilter) === String(n.id) ? 'selected' : ''}>${n.icon} ${n.name} (${n.clanName})</option>`).join('');

      let nodes = Array.from(sim.genealogy.values());
      if (this.genealogyNationFilter !== 'all') {
        nodes = nodes.filter(nd => String(nd.nationId) === String(this.genealogyNationFilter));
      }
      // Agrupa por geração (Geração 1 -> Geração 2 -> Geração 3...)
      const byGen = {};
      for (const nd of nodes) {
        const g = nd.generation || 1;
        if (!byGen[g]) byGen[g] = [];
        byGen[g].push(nd);
      }
      const gens = Object.keys(byGen).map(Number).sort((a, b) => a - b);
      const treeHtml = gens.map(g => `
        <div class="gen-level">
          <div class="gen-level-title">🌳 Geração ${g} (${byGen[g].length})</div>
          <div class="gen-nodes">
            ${byGen[g].slice(0, 28).map(nd => {
              const r = GM.CULTIVATION_REALMS[nd.realm || 0];
              const pStr = nd.parentName
                ? ('↳ ' + nd.parentName + (nd.parent2Name ? ' × ' + nd.parent2Name : ''))
                : '⭐ Fundador';
              const badges = (nd.isTransmigrator ? ' 🌀' : '') + (nd.isProdigy ? ' 💡' : '') + (nd.isHybrid ? ' 🧬' : '');
              return `<div class="gen-node ${nd.isRuler ? 'ruler' : ''} ${nd.alive ? '' : 'dead'}" data-gnode="${nd.id}">
                <div><strong>${nd.isRuler ? '👑 ' : ''}${nd.icon} ${nd.name}${badges}</strong> ${nd.alive ? '' : '⚰️'}</div>
                <div style="font-size:10px;color:#94a3b8">${nd.nationName} · ${r.icon} ${r.name}${nd.iq >= 145 ? ' · QI ' + nd.iq : ''}</div>
                <div style="font-size:10px;color:#7dd3fc">${pStr} ${nd.childrenIds.length ? `· 👶 ${nd.childrenIds.length}` : ''}</div>
              </div>`;
            }).join('')}
          </div>
        </div>
      `).join('');

      body.innerHTML = `
        <div class="tree-controls">
          <label>Filtrar Dinastia:</label>
          <select id="selGenNation" class="tree-select">${nationsOpts}</select>
          <small style="color:#94a3b8">Clique em qualquer membro vivo para inspecionar e ir até ele!</small>
        </div>
        ${treeHtml || '<p class="modal-intro">Aguarde nascimentos e sucessões para expandir a Árvore Genealógica.</p>'}
      `;
      document.getElementById('selGenNation').addEventListener('change', (ev) => {
        this.genealogyNationFilter = ev.target.value;
        this.renderWorldModal();
      });
      body.querySelectorAll('[data-gnode]').forEach(card => {
        card.addEventListener('click', () => {
          const ent = sim.entities.find(e => e.id === parseInt(card.dataset.gnode, 10));
          if (ent) {
            document.getElementById('worldModal').classList.add('hidden');
            this.inspectEntity(ent);
            this.app.renderer.cam.targetX = ent.x * this.app.renderer.tileSize;
            this.app.renderer.cam.targetY = ent.y * this.app.renderer.tileSize;
            this.app.renderer.cam.targetZoom = Math.max(1.6, this.app.renderer.cam.targetZoom);
          }
        });
      });
    } else if (this.activeModalTab === 'cultivation') {
      const top = [...sim.entities].filter(e => e.sapient).sort((a, b) => (b.realm * 10000 + b.qi) - (a.realm * 10000 + a.qi)).slice(0, 25);
      const rows = top.map((e, idx) => {
        const r = e.getRealm();
        const n = e.nationId >= 0 ? sim.getNation(e.nationId) : null;
        return `<tr>
          <td><strong>#${idx + 1}</strong></td>
          <td>${e.icon} <strong>${e.name}</strong></td>
          <td style="color:${r.aura || '#cbd5e1'};font-weight:700">${r.icon} ${r.name}</td>
          <td>${Math.floor(e.qi)} Qi</td>
          <td>${e.maxHp} HP / ${e.atk} ATK</td>
          <td>${n ? n.icon + ' ' + n.name : 'Ermitão'}</td>
          <td><button class="etoast-show" data-cult-jump="${e.id}">📍 Ver</button></td>
        </tr>`;
      }).join('');
      body.innerHTML = `<p class="modal-intro">Ranking global dos <strong>Maiores Cultivadores de Qi</strong>! Dica: use <code>☯️ Chuva de Qi</code>, <code>💊 Pílula da Ascensão</code> ou <code>⚡ Tribulação</code> para criar Imortais Ascensos!</p>
        <table class="data-table"><thead><tr><th>#</th><th>Cultivador</th><th>Reino</th><th>Qi</th><th>Poder</th><th>Seita / Nação</th><th>Ação</th></tr></thead><tbody>${rows}</tbody></table>`;
      body.querySelectorAll('[data-cult-jump]').forEach(btn => {
        btn.addEventListener('click', () => {
          const ent = sim.entities.find(e => e.id === parseInt(btn.dataset.cultJump, 10));
          if (ent) {
            document.getElementById('worldModal').classList.add('hidden');
            this.inspectEntity(ent);
            this.app.renderer.cam.targetX = ent.x * this.app.renderer.tileSize;
            this.app.renderer.cam.targetY = ent.y * this.app.renderer.tileSize;
            this.app.renderer.cam.targetZoom = Math.max(1.6, this.app.renderer.cam.targetZoom);
          }
        });
      });
    } else if (this.activeModalTab === 'stocks') {
      if (sim.corporations.length === 0) {
        body.innerHTML = '<p class="modal-intro">Nenhuma corporação listada na Bolsa ainda. Civilizações fundam megacorporações a partir da <strong>Era Industrial (Era 4)</strong>! Dica: use <code>🚀 Salto de Era</code> em uma cidade.</p>';
        return;
      }
      const rows = [...sim.corporations].sort((a, b) => b.cap - a.cap).map(c => `<tr>
        <td><strong style="color:#38bdf8">${c.ticker}</strong></td>
        <td><span class="color-dot" style="background:${c.color}"></span>${c.name}</td>
        <td>${c.nationName}</td>
        <td><strong>$${c.price}</strong></td>
        <td class="${c.delta >= 0 ? 'delta-up' : 'delta-dn'}">${c.delta >= 0 ? '▲' : '▼'} ${Math.abs(c.delta)}%</td>
        <td>$${c.cap}B</td>
      </tr>`).join('');
      body.innerHTML = `<table class="data-table">
        <thead><tr><th>Ticker</th><th>Corporação</th><th>Sede</th><th>Ação</th><th>Variação</th><th>Valor de Mercado</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    } else if (this.activeModalTab === 'council') {
      const cards = GM.COUNCIL_RESOLUTIONS.map(r => {
        const active = sim.activeResolutions.has(r.id);
        return `<div class="council-card ${active ? 'active' : ''}">
          <div style="font-weight:800;font-size:13.5px">${r.icon} ${r.name} ${active ? '<span style="color:#4ade80">• EM VIGOR</span>' : ''}</div>
          <div style="font-size:11.5px;color:#94a3b8">${r.desc}</div>
          <button class="${active ? 'secondary-btn' : 'primary-action-btn'}" data-vote="${r.id}">${active ? 'Revogar Tratado' : '🏛️ Submeter à Votação Global'}</button>
        </div>`;
      }).join('');
      body.innerHTML = `<p class="modal-intro">O <strong>Conselho Mundial</strong> reúne todas as ${sim.nations.length} civilizações ativas para votar tratados planetários conforme seus governos e religiões:</p><div class="council-grid">${cards}</div>`;
      body.querySelectorAll('[data-vote]').forEach(btn => {
        btn.addEventListener('click', () => {
          sim.voteCouncilResolution(btn.dataset.vote);
          this.renderWorldModal();
        });
      });
    } else if (this.activeModalTab === 'subspecies') {
      const subs = GM.Genetics.subspeciesList.filter(s => s.popCount > 0);
      const rows = subs.map(s => {
        const trs = s.traits.map(t => GM.TRAITS[t] ? `${GM.TRAITS[t].icon} ${GM.TRAITS[t].name}` : '').join(' • ') || 'Padrão';
        return `<tr>
          <td><span class="color-dot" style="background:${s.color}"></span><strong>${s.name}</strong>${s.hybridLabel ? `<br><small style="color:#f5d0fe">${s.hybridLabel}</small>` : ''}</td>
          <td>${s.isHybrid ? '🧬 Raça Mista' : (s.sapient ? '🧠 Senciente' : '🐾 Fauna')}</td>
          <td>Gen ${s.generation}</td>
          <td>${s.popCount}</td>
          <td style="font-size:11.5px">${trs}</td>
        </tr>`;
      }).join('');
      body.innerHTML = `<table class="data-table"><thead><tr><th>Subespécie</th><th>Tipo</th><th>Ger.</th><th>Pop.</th><th>Traços DNA</th></tr></thead><tbody>${rows}</tbody></table>`;
    } else if (this.activeModalTab === 'charts') {
      body.innerHTML = `
        <p class="modal-intro">Evolução histórica em tempo real de <strong>População (azul)</strong>, <strong>CO₂ ppm (roxo)</strong> e <strong>Temperatura °C (laranja)</strong>:</p>
        <canvas id="historyChart" class="chart-canvas" width="840" height="220"></canvas>
      `;
      this.drawHistoryChart();
    } else {
      const items = sim.chronicle.map(c =>
        `<div class="chron-row" style="border-left-color:${c.color}"><span class="chron-yr">${c.year}</span><span>${c.text}</span></div>`
      ).join('');
      body.innerHTML = `<div class="chronicle-list">${items || '<p class="modal-intro">Sem registros ainda.</p>'}</div>`;
    }
  }

  drawHistoryChart() {
    const cvs = document.getElementById('historyChart');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const W = cvs.width, H = cvs.height;
    ctx.clearRect(0, 0, W, H);
    const hist = this.app.world.history;
    if (hist.length < 2) {
      ctx.fillStyle = '#94a3b8'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Aguarde alguns segundos de simulação para acumular dados históricos...', W / 2, H / 2);
      return;
    }

    // Grade horizontal
    ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = (H / 5) * i;
      ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(W - 15, y); ctx.stroke();
    }

    const plotLine = (key, maxVal, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2.4;
      ctx.beginPath();
      hist.forEach((pt, idx) => {
        const x = 30 + (idx / (hist.length - 1)) * (W - 45);
        const y = H - 22 - Math.min(1, Math.max(0, pt[key] / maxVal)) * (H - 42);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    const maxPop = Math.max(150, ...hist.map(h => h.pop));
    plotLine('pop', maxPop, '#38bdf8');
    plotLine('co2', 900, '#c084fc');
    plotLine('temp', 45, '#fb923c');

    ctx.font = 'bold 11px system-ui';
    ctx.fillStyle = '#38bdf8'; ctx.fillText(`● População (máx ${maxPop})`, 36, 18);
    ctx.fillStyle = '#c084fc'; ctx.fillText(`● CO₂ (${hist[hist.length - 1].co2} ppm)`, 210, 18);
    ctx.fillStyle = '#fb923c'; ctx.fillText(`● Temp (${hist[hist.length - 1].temp}°C)`, 360, 18);
  }

  updateHUD() {
    const w = this.app.world, sim = this.app.sim;
    const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const mLbl = months[w.month || 0];

    if (this.app.walk3d.active) {
      const hr = Math.floor(this.app.walk3d.dayClock) % 24;
      const mn = Math.floor((this.app.walk3d.dayClock % 1) * 60);
      const hhmm = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
      document.getElementById('yearDisplay').textContent = `🌍 Terráqueo ${hhmm}`;
    } else {
      document.getElementById('yearDisplay').textContent = w.year < 0 ? `${mLbl} ${Math.abs(w.year)} a.C.` : `${mLbl} ${w.year} d.C.`;
    }
    document.getElementById('ageIcon').textContent = w.getAge().icon;
    document.getElementById('tempDisplay').textContent = `${w.globalTemp.toFixed(1)}°C · ${w.weatherState || 'Limpo'}`;
    document.getElementById('co2Display').textContent = `${Math.round(w.co2)}`;
    const seaM = Math.round((w.seaLevel - 0.29) * 180);
    document.getElementById('seaDisplay').textContent = `${seaM >= 0 ? '+' : ''}${seaM}m`;
    document.getElementById('popDisplay').textContent = sim.entities.length;
    document.getElementById('nationsDisplay').textContent = sim.nations.length;

    // Atualiza o Mural de Eventos ao Vivo, Painel Célula+Nação e Barra Seguir [F]
    this.renderMural(false);
    this.updateCellNationPanel();
    this.updateFollowBar();

    if (!document.getElementById('inspectorPanel').classList.contains('hidden')) this.renderInspector(false);

    // Atualiza HUD do Modo 3D (com Tempo Terráqueo 1:1!)
    if (this.app.walk3d.active && this.app.walk3d.entity) {
      const w3 = this.app.walk3d;
      const e = w3.entity;
      const era = GM.ERAS[w3.getLocalEra()];
      const city = w3.getLocalCity();
      const hr = Math.floor(w3.dayClock) % 24;
      const mn = Math.floor((w3.dayClock % 1) * 60);
      const hhmm = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
      document.getElementById('avIcon').textContent = e.icon;
      document.getElementById('avName').textContent = `${e.name} • $${w3.money} • 🌍 ${hhmm}${w3.inVehicle ? ' • 🚗 ' + era.vehicle : ''}${w3.flying ? ' • 🪽 Voando' : ''}`;
      document.getElementById('avMeta').textContent = `Tempo Terráqueo 1:1 • HP ${Math.ceil(e.hp)}/${e.maxHp} • ${era.icon} Era ${era.name} • ${city ? '📍 ' + city.name : '🌿 Natureza'}`;
    }
  }
};
