/* Plants vs. Zombies 2D (5x9 Canvas) — Đồ họa hoạt hình 2D & hiệu ứng sống động */
Object.assign(app, {
    pvzGame: null,
    _pvzKeysBound: false,
    _pvzBgCache: null,

    PVZ_ROWS: 5,
    PVZ_COLS: 9,
    PVZ_CANVAS_W: 900,
    PVZ_CANVAS_H: 470,
    PVZ_LAWN_X: 116,
    PVZ_LAWN_Y: 26,
    PVZ_CELL_W: 84,
    PVZ_CELL_H: 74,

    PVZ_DIFFICULTY: {
        easy: { label: "Dễ", zSpeed: 13, spawnBase: 6.8, totalZ: 12 },
        normal: { label: "Vừa", zSpeed: 18, spawnBase: 5.2, totalZ: 16 },
        hard: { label: "Khó", zSpeed: 24, spawnBase: 4.0, totalZ: 22 }
    },

    PVZ_MAX_DECK: 6,
    pvzDeck: ["peashooter", "sunflower", "wallnut", "potatomine", "snowpea", "cherrybomb"],

    PVZ_PLANTS: {
        peashooter: { name: "Peashooter", cost: 100, hp: 100, cd: 4, shootEvery: 1.6, topColor: "#22c55e", desc: "Bắn đậu xanh đều đặn" },
        sunflower: { name: "Sunflower", cost: 50, hp: 90, cd: 5, sunEvery: 9.5, topColor: "#eab308", desc: "Tạo +25 Sun định kỳ" },
        wallnut: { name: "Wall-nut", cost: 50, hp: 360, cd: 8, topColor: "#d97706", desc: "Tường chắn máu trâu" },
        potatomine: { name: "Potato Mine", cost: 25, hp: 80, cd: 9, armTime: 3.5, topColor: "#ef4444", desc: "Mìn nổ 1 ô khi lên nòng" },
        snowpea: { name: "Snow Pea", cost: 175, hp: 100, cd: 5, shootEvery: 1.7, topColor: "#38bdf8", desc: "Đậu băng làm chậm 50%" },
        repeater: { name: "Repeater", cost: 200, hp: 110, cd: 6, shootEvery: 1.7, topColor: "#16a34a", desc: "Bắn 2 viên đậu liên tiếp" },
        cherrybomb: { name: "Cherry Bomb", cost: 150, hp: 200, cd: 16, fuseTime: 0.75, topColor: "#dc2626", desc: "Nổ tung vùng 3×3 ngay lập tức" },
        chomper: { name: "Chomper", cost: 150, hp: 140, cd: 8, chewTime: 10, topColor: "#9333ea", desc: "Nuốt gọn 1 Zombie trước mặt" }
    },

    pvzRoundRect(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    },

    getPvzIconSvg(key) {
        const icons = {
            sun: `<svg viewBox="0 0 32 32" class="w-6 h-6 shrink-0" aria-hidden="true"><g fill="#f59e0b"><polygon points="16,1 18.5,6.5 13.5,6.5"/><polygon points="16,31 18.5,25.5 13.5,25.5"/><polygon points="1,16 6.5,13.5 6.5,18.5"/><polygon points="31,16 25.5,13.5 25.5,18.5"/><polygon points="5.4,5.4 10.6,7.8 7.8,10.6"/><polygon points="26.6,26.6 21.4,24.2 24.2,21.4"/><polygon points="26.6,5.4 24.2,10.6 21.4,7.8"/><polygon points="5.4,26.6 7.8,21.4 10.6,24.2"/></g><circle cx="16" cy="16" r="9" fill="#fde047" stroke="#d97706" stroke-width="1.8"/><circle cx="13" cy="13" r="2.6" fill="#fef9c3" opacity=".8"/></svg>`,
            peashooter: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><path d="M13 28 Q14 21 12 16" stroke="#15803d" stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="8.5" cy="27" rx="5.5" ry="2.6" fill="#22c55e" stroke="#14532d" stroke-width="1.1"/><ellipse cx="17.5" cy="27" rx="5.5" ry="2.6" fill="#22c55e" stroke="#14532d" stroke-width="1.1"/><circle cx="12.5" cy="12" r="8" fill="#4ade80" stroke="#14532d" stroke-width="1.6"/><rect x="18" y="8" width="9.5" height="7.5" rx="3" fill="#4ade80" stroke="#14532d" stroke-width="1.6"/><ellipse cx="26.8" cy="11.7" rx="1.8" ry="3.2" fill="#052e16"/><circle cx="15" cy="9.5" r="1.8" fill="#0f172a"/><circle cx="15.6" cy="8.9" r=".6" fill="#fff"/></svg>`,
            sunflower: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><path d="M16 29 L16 18" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="11.5" cy="27" rx="5" ry="2.4" fill="#22c55e" stroke="#14532d" stroke-width="1"/><ellipse cx="20.5" cy="27" rx="5" ry="2.4" fill="#22c55e" stroke="#14532d" stroke-width="1"/><g fill="#facc15" stroke="#ca8a04" stroke-width=".9"><circle cx="16" cy="4.5" r="3.2"/><circle cx="22.5" cy="6.8" r="3.2"/><circle cx="25.5" cy="12.5" r="3.2"/><circle cx="22.5" cy="18.2" r="3.2"/><circle cx="16" cy="20.5" r="3.2"/><circle cx="9.5" cy="18.2" r="3.2"/><circle cx="6.5" cy="12.5" r="3.2"/><circle cx="9.5" cy="6.8" r="3.2"/></g><circle cx="16" cy="12.5" r="6.8" fill="#92400e" stroke="#451a03" stroke-width="1.4"/><circle cx="13.7" cy="11.2" r="1.1" fill="#fff"/><circle cx="18.3" cy="11.2" r="1.1" fill="#fff"/><path d="M13.3 14.3 Q16 16.5 18.7 14.3" stroke="#fde047" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>`,
            wallnut: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><ellipse cx="16" cy="16.5" rx="10" ry="12" fill="#d97706" stroke="#78350f" stroke-width="1.8"/><ellipse cx="12.5" cy="11" rx="3" ry="4.5" fill="#f59e0b" opacity=".55"/><circle cx="12.3" cy="13.5" r="2.7" fill="#fff" stroke="#451a03" stroke-width=".9"/><circle cx="19.7" cy="13.5" r="2.7" fill="#fff" stroke="#451a03" stroke-width=".9"/><circle cx="12.8" cy="13.7" r="1.2" fill="#0f172a"/><circle cx="20.2" cy="13.7" r="1.2" fill="#0f172a"/><path d="M12.5 20.5 Q16 22.5 19.5 20.5" stroke="#451a03" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`,
            potatomine: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><ellipse cx="16" cy="24.5" rx="12" ry="4.5" fill="#78350f" stroke="#451a03" stroke-width="1.2"/><ellipse cx="16" cy="18.5" rx="9" ry="7" fill="#d6b88d" stroke="#5c4028" stroke-width="1.6"/><line x1="16" y1="11.5" x2="16" y2="6.5" stroke="#475569" stroke-width="2"/><circle cx="16" cy="5.5" r="3" fill="#ef4444" stroke="#991b1b" stroke-width="1.1"/><circle cx="13" cy="17.5" r="1.4" fill="#0f172a"/><circle cx="19" cy="17.5" r="1.4" fill="#0f172a"/><circle cx="13.4" cy="17" r=".45" fill="#fff"/><circle cx="19.4" cy="17" r=".45" fill="#fff"/></svg>`,
            snowpea: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><path d="M13 28 Q14 21 12 16" stroke="#0284c7" stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="8.5" cy="27" rx="5.5" ry="2.6" fill="#38bdf8" stroke="#0369a1" stroke-width="1.1"/><ellipse cx="17.5" cy="27" rx="5.5" ry="2.6" fill="#38bdf8" stroke="#0369a1" stroke-width="1.1"/><polygon points="5,10 8,12 5,14 3,12" fill="#e0f2fe" stroke="#0284c7" stroke-width=".9"/><circle cx="13" cy="12" r="8" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.6"/><rect x="18" y="8" width="9.5" height="7.5" rx="3" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.6"/><ellipse cx="26.8" cy="11.7" rx="1.8" ry="3.2" fill="#0c4a6e"/><circle cx="15" cy="9.5" r="1.8" fill="#0f172a"/><circle cx="15.6" cy="8.9" r=".6" fill="#fff"/></svg>`,
            repeater: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><path d="M13 28 Q14 21 12 16" stroke="#15803d" stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="8.5" cy="27" rx="5.5" ry="2.6" fill="#16a34a" stroke="#14532d" stroke-width="1.1"/><ellipse cx="17.5" cy="27" rx="5.5" ry="2.6" fill="#16a34a" stroke="#14532d" stroke-width="1.1"/><polygon points="5,8 1,5 4,11" fill="#15803d"/><polygon points="5,13 1,14 5,16" fill="#15803d"/><circle cx="12.5" cy="12" r="8" fill="#22c55e" stroke="#14532d" stroke-width="1.6"/><rect x="18" y="8" width="10" height="8" rx="3" fill="#22c55e" stroke="#14532d" stroke-width="1.6"/><line x1="12" y1="7" x2="18" y2="8.8" stroke="#14532d" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.5" cy="10.2" r="1.6" fill="#0f172a"/></svg>`,
            cherrybomb: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><path d="M10 15 Q14 7 18 4 Q21 9 23 16" stroke="#15803d" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="19" cy="5.5" rx="4.5" ry="2.2" fill="#22c55e" stroke="#14532d" stroke-width="1"/><circle cx="10" cy="21" r="7" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/><circle cx="22" cy="22" r="6.8" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/><line x1="7.5" y1="18" x2="12.5" y2="19.5" stroke="#450a0a" stroke-width="1.6"/><line x1="19.5" y1="20.5" x2="24.5" y2="19" stroke="#450a0a" stroke-width="1.6"/></svg>`,
            chomper: `<svg viewBox="0 0 32 32" class="w-7 h-7 shrink-0" aria-hidden="true"><path d="M14 28 Q15 21 12 16" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="10" cy="27" rx="5" ry="2.3" fill="#22c55e"/><ellipse cx="19" cy="27" rx="5" ry="2.3" fill="#22c55e"/><circle cx="15" cy="12" r="9" fill="#9333ea" stroke="#581c87" stroke-width="1.5"/><path d="M15 12 L25 7 L25 17 Z" fill="#881337"/><polygon points="18,10 20,12 22,9.5" fill="#fff"/><polygon points="18,14 20,12.2 22,14.5" fill="#fff"/></svg>`,
            shovel: `<svg viewBox="0 0 32 32" class="w-5 h-5 shrink-0" aria-hidden="true"><line x1="9" y1="23" x2="23" y2="9" stroke="#92400e" stroke-width="3.2" stroke-linecap="round"/><path d="M20 6 L26 6 L26 12 L22 14 L18 10 Z" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/><circle cx="7.5" cy="24.5" r="3.2" fill="none" stroke="#dc2626" stroke-width="2.4"/></svg>`
        };
        return icons[key] || "";
    },

    normalizePvzText(text) {
        return String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
    },

    getPvzHintMask(word, revealCount = 1) {
        let shown = 0;
        return String(word || "").trim().split(/\s+/).map(part =>
            part.split("").map(ch => {
                if (!/[a-z0-9]/i.test(ch)) return ch;
                shown++;
                return shown <= revealCount ? ch : "_";
            }).join(" ")
        ).join("   ");
    },

    stopVocabPvzGame() {
        const g = this.pvzGame;
        if (g && g.rafId && typeof cancelAnimationFrame === "function") {
            cancelAnimationFrame(g.rafId);
        }
        if (g) g.rafId = null;
    },

    pickNextPvzWord(g) {
        if (!g || !g.words.length) return null;
        if (!g.wordDeck.length) {
            g.wordDeck = [...g.words];
            for (let i = g.wordDeck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [g.wordDeck[i], g.wordDeck[j]] = [g.wordDeck[j], g.wordDeck[i]];
            }
        }
        g.currentWord = g.wordDeck.pop();
        g.hintReveal = 1;
        return g.currentWord;
    },

    initVocabPvzState(topic, diffKey) {
        this.stopVocabPvzGame();
        const mode = this.PVZ_DIFFICULTY[diffKey] ? diffKey : (this.pvzGame?.speedMode || "normal");
        const words = [...(topic?.words || [])].filter(w => w && w.word);
        const cfg = this.PVZ_DIFFICULTY[mode];
        const grid = Array.from({ length: this.PVZ_ROWS }, () => Array(this.PVZ_COLS).fill(null));
        const mowers = Array.from({ length: this.PVZ_ROWS }, (_, row) => ({
            row, x: this.PVZ_LAWN_X - 42, active: false, used: false
        }));

        const cooldowns = {};
        Object.keys(this.PVZ_PLANTS).forEach(k => { cooldowns[k] = 0; });

        this.pvzGame = {
            topicId: topic?.id || "",
            topicTitle: topic?.name || "TOEIC Garden",
            status: "idle",
            paused: false,
            speedMult: 1,
            speedMode: mode,
            elapsed: 0,
            sun: 100,
            totalSunEarned: 0,
            selectedTool: null,
            cooldowns,
            grid,
            mowers,
            zombies: [],
            projectiles: [],
            suns: [],
            particles: [],
            effects: [],
            words,
            wordDeck: [],
            currentWord: null,
            hintReveal: 1,
            typedCount: 0,
            combo: 0,
            maxCombo: 0,
            totalZombies: Math.max(cfg.totalZ, words.length),
            spawnedZombies: 0,
            killedZombies: 0,
            hoverCell: null,
            rafId: null,
            lastTs: 0,
            spawnTimer: 1.8,
            skySunTimer: 6.5,
            nextUid: 1,
            feedback: ""
        };
        this.pickNextPvzWord(this.pvzGame);
    },

    getPvzActiveDeck() {
        const valid = (this.pvzDeck || []).filter(k => this.PVZ_PLANTS[k]);
        return valid.length ? valid.slice(0, this.PVZ_MAX_DECK) : ["peashooter", "sunflower", "wallnut", "potatomine"];
    },

    togglePvzDeckPlant(key) {
        if (!this.PVZ_PLANTS[key]) return;
        if (!Array.isArray(this.pvzDeck)) this.pvzDeck = [];
        const idx = this.pvzDeck.indexOf(key);
        if (idx >= 0) {
            this.pvzDeck.splice(idx, 1);
        } else {
            if (this.pvzDeck.length >= this.PVZ_MAX_DECK) {
                this.showToast?.(`Đã chọn đủ ${this.PVZ_MAX_DECK} cây! Bấm vào cây trên Seed Bank để bỏ bớt.`);
                return;
            }
            this.pvzDeck.push(key);
        }
        this.renderVocabulary(document.getElementById("app-main"));
    },

    resetPvzDefaultDeck() {
        this.pvzDeck = ["peashooter", "sunflower", "wallnut", "potatomine", "snowpea", "cherrybomb"];
        this.renderVocabulary(document.getElementById("app-main"));
    },

    openPvzSeedMenu() {
        const topic = this.getActiveVocabTopic?.();
        const mode = this.pvzGame?.speedMode || "normal";
        this.initVocabPvzState(topic, mode);
        this.renderVocabulary(document.getElementById("app-main"));
    },

    setPvzSpeedMode(mode) {
        if (!this.PVZ_DIFFICULTY[mode] || !this.pvzGame) return;
        this.pvzGame.speedMode = mode;
        const topic = this.getActiveVocabTopic?.();
        if (topic) this.initVocabPvzState(topic, mode);
        this.renderVocabulary(document.getElementById("app-main"));
    },

    startVocabPvzGame() {
        const topic = this.getActiveVocabTopic ? this.getActiveVocabTopic() : null;
        const mode = this.pvzGame?.speedMode || "normal";
        if (topic) this.initVocabPvzState(topic, mode);
        const g = this.pvzGame;
        if (!g || !g.words.length) return;
        g.status = "playing";
        g.lastTs = 0;
        this.bindPvzGlobalTyping();
        this.spawnPvzZombie("basic");
        this.renderVocabulary(document.getElementById("app-main"));
        setTimeout(() => {
            this.drawPvzCanvas();
            this.updatePvzHud();
            document.getElementById("pvz-input")?.focus();
        }, 20);
        if (typeof requestAnimationFrame === "function") {
            g.rafId = requestAnimationFrame((ts) => this.pvzLoop(ts));
        }
    },

    selectPvzTool(tool) {
        const g = this.pvzGame;
        if (!g || g.status !== "playing") return;
        if (tool !== "shovel") {
            const cfg = this.PVZ_PLANTS[tool];
            if (!cfg || g.sun < cfg.cost || g.cooldowns[tool] > 0) return;
        }
        g.selectedTool = g.selectedTool === tool ? null : tool;
        this.updatePvzHud();
        this.drawPvzCanvas();
        document.getElementById("pvz-input")?.focus();
    },

    togglePvzSpeedMult() {
        const g = this.pvzGame;
        if (!g || g.status !== "playing") return;
        g.speedMult = g.speedMult === 1 ? 2 : 1;
        this.updatePvzHud();
        document.getElementById("pvz-input")?.focus();
    },

    togglePvzPause() {
        const g = this.pvzGame;
        if (!g || g.status !== "playing") return;
        g.paused = !g.paused;
        g.lastTs = 0;
        this.updatePvzHud();
        this.drawPvzCanvas();
        if (!g.paused) {
            document.getElementById("pvz-input")?.focus();
            if (typeof requestAnimationFrame === "function" && !g.rafId) {
                g.rafId = requestAnimationFrame((ts) => this.pvzLoop(ts));
            }
        }
    },

    plantPvzAt(row, col, type) {
        const g = this.pvzGame;
        if (!g || row < 0 || row >= this.PVZ_ROWS || col < 0 || col >= this.PVZ_COLS) return false;
        const cfg = this.PVZ_PLANTS[type];
        if (!cfg || g.grid[row][col] || g.sun < cfg.cost || g.cooldowns[type] > 0) return false;
        g.sun -= cfg.cost;
        g.cooldowns[type] = cfg.cd;
        g.grid[row][col] = {
            uid: g.nextUid++,
            type,
            row,
            col,
            hp: cfg.hp,
            maxHp: cfg.hp,
            timer: type === "sunflower" ? 3.5 : ((type === "peashooter" || type === "snowpea" || type === "repeater") ? 0.6 : 0),
            age: 0,
            armed: type !== "potatomine",
            burstLeft: 0,
            burstTimer: 0,
            chewTimer: 0,
            recoil: 0,
            flash: 0,
            blinkPhase: Math.random() * 6
        };
        g.selectedTool = null;
        return true;
    },

    spawnPvzZombie(forceKind) {
        const g = this.pvzGame;
        if (!g || g.spawnedZombies >= g.totalZombies) return false;
        const idx = g.spawnedZombies++;
        const cfg = this.PVZ_DIFFICULTY[g.speedMode] || this.PVZ_DIFFICULTY.normal;
        let kind = forceKind || "basic";
        if (!forceKind) {
            if (idx === Math.floor(g.totalZombies * 0.5)) kind = "flag";
            else if (idx >= 3 && Math.random() < 0.35) kind = "cone";
        }
        const hp = kind === "cone" ? 200 : (kind === "flag" ? 130 : 100);
        const speed = cfg.zSpeed * (kind === "flag" ? 1.25 : 1) + Math.random() * 2;
        const row = Math.floor(Math.random() * this.PVZ_ROWS);
        g.zombies.push({
            uid: g.nextUid++,
            kind,
            row,
            x: this.PVZ_CANVAS_W - 18,
            hp,
            maxHp: hp,
            speed,
            eating: false,
            hitFlash: 0,
            slowUntil: 0,
            walkPhase: Math.random() * 6
        });
        return true;
    },

    spawnPvzParticles(x, y, color, count = 6, speed = 90, size = 3.5) {
        const g = this.pvzGame;
        if (!g) return;
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = speed * (0.4 + Math.random() * 0.7);
            g.particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 40,
                color,
                size: size * (0.7 + Math.random() * 0.6),
                life: 0.45 + Math.random() * 0.25,
                maxLife: 0.7
            });
        }
    },

    addPvzEffect(x, y, text, color = "#fde047", ring = false) {
        const g = this.pvzGame;
        if (!g) return;
        g.effects.push({ x, y, text, color, ring, life: 0.85, maxLife: 0.85 });
    },

    stepPvz(rawDt) {
        const g = this.pvzGame;
        if (!g || g.status !== "playing" || g.paused) return;
        const dt = Math.min(0.1, Math.max(0.001, rawDt)) * g.speedMult;
        g.elapsed = (g.elapsed || 0) + dt;

        Object.keys(g.cooldowns).forEach(k => {
            if (g.cooldowns[k] > 0) g.cooldowns[k] = Math.max(0, g.cooldowns[k] - dt);
        });

        g.skySunTimer -= dt;
        if (g.skySunTimer <= 0) {
            g.skySunTimer = 8.5 + Math.random() * 3;
            g.suns.push({
                uid: g.nextUid++,
                x: this.PVZ_LAWN_X + 60 + Math.random() * (this.PVZ_COLS * this.PVZ_CELL_W - 120),
                y: 26,
                targetY: this.PVZ_LAWN_Y + 55 + Math.random() * (this.PVZ_ROWS * this.PVZ_CELL_H - 95),
                vy: 42,
                life: 8,
                value: 25
            });
        }

        for (let i = g.suns.length - 1; i >= 0; i--) {
            const s = g.suns[i];
            if (s.y < s.targetY) s.y = Math.min(s.targetY, s.y + s.vy * dt);
            s.life -= dt;
            if (s.life <= 2.5) {
                g.sun += s.value;
                g.totalSunEarned += s.value;
                this.addPvzEffect(s.x, s.y - 10, `+${s.value}`, "#fde047");
                g.suns.splice(i, 1);
            }
        }

        // Cập nhật cây 5x9
        for (let r = 0; r < this.PVZ_ROWS; r++) {
            const rowHasZombie = g.zombies.some(z => z.row === r && z.x > this.PVZ_LAWN_X);
            for (let c = 0; c < this.PVZ_COLS; c++) {
                const p = g.grid[r][c];
                if (!p) continue;
                p.age += dt;
                if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 5);
                if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 4);
                const px = this.PVZ_LAWN_X + c * this.PVZ_CELL_W + this.PVZ_CELL_W * 0.5;
                const py = this.PVZ_LAWN_Y + r * this.PVZ_CELL_H + this.PVZ_CELL_H * 0.55;

                if (p.type === "peashooter" || p.type === "snowpea" || p.type === "repeater") {
                    if (p.burstLeft > 0) {
                        p.burstTimer -= dt;
                        if (p.burstTimer <= 0) {
                            p.burstLeft--;
                            p.recoil = 1;
                            g.projectiles.push({ row: r, x: px + 24, y: py - 14, vx: 300, dmg: 20, kind: "pea" });
                        }
                    }
                    p.timer -= dt;
                    if (p.timer <= 0 && rowHasZombie) {
                        const ahead = g.zombies.some(z => z.row === r && z.x >= px - 10);
                        if (ahead) {
                            const cfg = this.PVZ_PLANTS[p.type];
                            p.timer = cfg.shootEvery;
                            p.recoil = 1;
                            const kind = p.type === "snowpea" ? "ice" : "pea";
                            g.projectiles.push({ row: r, x: px + 24, y: py - 14, vx: 300, dmg: 20, kind });
                            if (p.type === "repeater") {
                                p.burstLeft = 1;
                                p.burstTimer = 0.18;
                            }
                        }
                    }
                } else if (p.type === "cherrybomb") {
                    if (p.age >= this.PVZ_PLANTS.cherrybomb.fuseTime) {
                        g.grid[r][c] = null;
                        g.zombies.forEach(oz => {
                            if (Math.abs(oz.row - r) <= 1 && Math.abs(oz.x - px) <= this.PVZ_CELL_W * 1.65) {
                                oz.hp -= 500;
                            }
                        });
                        this.spawnPvzParticles(px, py, "#ef4444", 16, 210, 5.5);
                        this.spawnPvzParticles(px, py, "#fde047", 10, 170, 4.5);
                        this.addPvzEffect(px, py - 14, "KABOOM!", "#ef4444", true);
                    }
                } else if (p.type === "chomper") {
                    if (p.chewTimer > 0) {
                        p.chewTimer = Math.max(0, p.chewTimer - dt);
                    } else {
                        const prey = g.zombies
                            .filter(z => z.row === r && z.hp > 0 && z.x >= px - 12 && z.x <= px + this.PVZ_CELL_W * 1.15)
                            .sort((a, b) => a.x - b.x)[0];
                        if (prey) {
                            prey.hp = 0;
                            p.chewTimer = this.PVZ_PLANTS.chomper.chewTime;
                            p.recoil = 1;
                            this.spawnPvzParticles(px + 20, py - 8, "#c084fc", 8, 95, 3.5);
                            this.addPvzEffect(px + 12, py - 24, "CHOMP!", "#d8b4fe");
                        }
                    }
                } else if (p.type === "sunflower") {
                    p.timer -= dt;
                    if (p.timer < 0.8 && p.timer > 0) p.flash = 0.8;
                    if (p.timer <= 0) {
                        p.timer = this.PVZ_PLANTS.sunflower.sunEvery;
                        g.suns.push({
                            uid: g.nextUid++,
                            x: px + (Math.random() * 24 - 12),
                            y: py - 24,
                            targetY: py + 10,
                            vy: 30,
                            life: 7.5,
                            value: 25
                        });
                    }
                } else if (p.type === "potatomine" && !p.armed) {
                    if (p.age >= this.PVZ_PLANTS.potatomine.armTime) p.armed = true;
                }
            }
        }

        // Đạn bay & va chạm Zombie
        for (let i = g.projectiles.length - 1; i >= 0; i--) {
            const b = g.projectiles[i];
            b.x += b.vx * dt;
            if (b.x > this.PVZ_CANVAS_W + 20) {
                g.projectiles.splice(i, 1);
                continue;
            }
            const hit = g.zombies
                .filter(z => z.row === b.row && Math.abs(z.x - b.x) < 26)
                .sort((a, z2) => a.x - z2.x)[0];
            if (hit) {
                hit.hp -= b.dmg;
                hit.hitFlash = 0.14;
                if (b.kind === "super") {
                    this.spawnPvzParticles(b.x, b.y, "#fde047", 12, 130, 4.2);
                    this.addPvzEffect(b.x, b.y - 10, `-${b.dmg}!`, "#facc15");
                } else if (b.kind === "ice") {
                    hit.slowUntil = g.elapsed + 4;
                    this.spawnPvzParticles(b.x, b.y, "#7dd3fc", 7, 85, 3.2);
                } else {
                    this.spawnPvzParticles(b.x, b.y, "#4ade80", 6, 80, 3);
                }
                g.projectiles.splice(i, 1);
            }
        }

        // Cập nhật Zombie
        for (let i = g.zombies.length - 1; i >= 0; i--) {
            const z = g.zombies[i];
            if (z.hp <= 0) {
                const zy = this.PVZ_LAWN_Y + z.row * this.PVZ_CELL_H + this.PVZ_CELL_H * 0.54;
                this.spawnPvzParticles(z.x, zy - 10, "#84cc16", 8, 95, 3.5);
                g.zombies.splice(i, 1);
                g.killedZombies++;
                continue;
            }
            if (z.hitFlash > 0) z.hitFlash -= dt;

            const slowMul = g.elapsed < (z.slowUntil || 0) ? 0.5 : 1;
            const col = Math.floor((z.x - 14 - this.PVZ_LAWN_X) / this.PVZ_CELL_W);
            const plant = (col >= 0 && col < this.PVZ_COLS) ? g.grid[z.row][col] : null;
            if (plant) {
                if (plant.type === "potatomine" && plant.armed) {
                    const blastX = this.PVZ_LAWN_X + col * this.PVZ_CELL_W + this.PVZ_CELL_W * 0.5;
                    const blastY = this.PVZ_LAWN_Y + z.row * this.PVZ_CELL_H + this.PVZ_CELL_H * 0.5;
                    g.grid[z.row][col] = null;
                    g.zombies.forEach(oz => {
                        if (oz.row === z.row && Math.abs(oz.x - blastX) < 70) oz.hp = 0;
                    });
                    this.spawnPvzParticles(blastX, blastY, "#f97316", 14, 170, 5);
                    this.spawnPvzParticles(blastX, blastY, "#78350f", 8, 130, 4);
                    this.addPvzEffect(blastX, blastY - 14, "SPUDOW!", "#ef4444", true);
                    continue;
                }
                z.eating = true;
                plant.hp -= 28 * slowMul * dt;
                if (Math.random() < dt * 4) {
                    const py = this.PVZ_LAWN_Y + z.row * this.PVZ_CELL_H + this.PVZ_CELL_H * 0.55;
                    this.spawnPvzParticles(z.x - 14, py, "#4ade80", 2, 45, 2.5);
                }
                if (plant.hp <= 0) g.grid[z.row][col] = null;
            } else {
                z.eating = false;
                z.x -= z.speed * slowMul * dt;
            }

            if (z.x <= this.PVZ_LAWN_X - 4) {
                const mower = g.mowers[z.row];
                if (mower && !mower.used && !mower.active) {
                    mower.active = true;
                    g.feedback = `<span class="text-amber-300 font-bold">Máy cắt cỏ hàng ${z.row + 1} đã kích hoạt!</span>`;
                } else if (!mower || mower.used) {
                    this.finishPvzGame("lost");
                    return;
                }
            }
        }

        for (let i = g.zombies.length - 1; i >= 0; i--) {
            if (g.zombies[i].hp <= 0) {
                g.zombies.splice(i, 1);
                g.killedZombies++;
            }
        }

        // Máy cắt cỏ
        g.mowers.forEach(m => {
            if (!m.active) return;
            m.x += 420 * dt;
            if (Math.random() < dt * 20) {
                const my = this.PVZ_LAWN_Y + m.row * this.PVZ_CELL_H + this.PVZ_CELL_H * 0.56;
                this.spawnPvzParticles(m.x - 16, my + 4, "#e2e8f0", 1, 35, 3.5);
            }
            for (let i = g.zombies.length - 1; i >= 0; i--) {
                const z = g.zombies[i];
                if (z.row === m.row && Math.abs(z.x - m.x) < 34) {
                    g.zombies.splice(i, 1);
                    g.killedZombies++;
                }
            }
            if (m.x > this.PVZ_CANVAS_W + 30) {
                m.active = false;
                m.used = true;
            }
        });

        // Particles & Effects
        for (let i = g.particles.length - 1; i >= 0; i--) {
            const pt = g.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vy += 180 * dt;
            pt.life -= dt;
            if (pt.life <= 0) g.particles.splice(i, 1);
        }
        for (let i = g.effects.length - 1; i >= 0; i--) {
            g.effects[i].y -= 24 * dt;
            g.effects[i].life -= dt;
            if (g.effects[i].life <= 0) g.effects.splice(i, 1);
        }

        // Sinh Zombie tiếp theo
        if (g.spawnedZombies < g.totalZombies) {
            const cfg = this.PVZ_DIFFICULTY[g.speedMode] || this.PVZ_DIFFICULTY.normal;
            g.spawnTimer -= dt;
            if (g.spawnTimer <= 0 || g.zombies.length === 0) {
                this.spawnPvzZombie();
                const progress = g.spawnedZombies / g.totalZombies;
                g.spawnTimer = Math.max(1.8, cfg.spawnBase * (1 - progress * 0.45));
            }
        }

        if (g.spawnedZombies >= g.totalZombies && g.zombies.length === 0) {
            this.finishPvzGame("won");
        }
    },

    pvzLoop(ts) {
        const g = this.pvzGame;
        if (!g || g.status !== "playing" || g.paused) {
            if (g) g.rafId = null;
            return;
        }
        if (!document.getElementById("pvz-canvas")) {
            this.stopVocabPvzGame();
            return;
        }
        if (!g.lastTs) g.lastTs = ts;
        const dt = (ts - g.lastTs) / 1000;
        g.lastTs = ts;

        this.stepPvz(dt);
        if (g.status !== "playing") return;

        this.drawPvzCanvas();
        this.updatePvzHud();
        g.rafId = requestAnimationFrame((nextTs) => this.pvzLoop(nextTs));
    },

    finishPvzGame(status) {
        const g = this.pvzGame;
        if (!g) return;
        this.stopVocabPvzGame();
        g.status = status;
        this.renderVocabulary(document.getElementById("app-main"));
    },

    getPvzCanvasCoords(event) {
        const canvas = document.getElementById("pvz-canvas");
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return {
            x: (event.clientX - rect.left) * (this.PVZ_CANVAS_W / rect.width),
            y: (event.clientY - rect.top) * (this.PVZ_CANVAS_H / rect.height)
        };
    },

    onPvzCanvasMove(event) {
        const g = this.pvzGame;
        if (!g || g.status !== "playing") return;
        const pt = this.getPvzCanvasCoords(event);
        if (!pt) return;
        const col = Math.floor((pt.x - this.PVZ_LAWN_X) / this.PVZ_CELL_W);
        const row = Math.floor((pt.y - this.PVZ_LAWN_Y) / this.PVZ_CELL_H);
        g.hoverCell = (row >= 0 && row < this.PVZ_ROWS && col >= 0 && col < this.PVZ_COLS) ? { row, col } : null;
    },

    onPvzCanvasLeave() {
        if (this.pvzGame) this.pvzGame.hoverCell = null;
    },

    onPvzCanvasClick(event) {
        const g = this.pvzGame;
        if (!g || g.status !== "playing" || g.paused) return;
        const pt = this.getPvzCanvasCoords(event);
        if (!pt) return;

        for (let i = g.suns.length - 1; i >= 0; i--) {
            const s = g.suns[i];
            if (Math.hypot(pt.x - s.x, pt.y - s.y) <= 28) {
                g.sun += s.value;
                g.totalSunEarned += s.value;
                this.addPvzEffect(s.x, s.y - 10, `+${s.value}`, "#fde047");
                g.suns.splice(i, 1);
                this.updatePvzHud();
                this.drawPvzCanvas();
                document.getElementById("pvz-input")?.focus();
                return;
            }
        }

        const col = Math.floor((pt.x - this.PVZ_LAWN_X) / this.PVZ_CELL_W);
        const row = Math.floor((pt.y - this.PVZ_LAWN_Y) / this.PVZ_CELL_H);
        if (row < 0 || row >= this.PVZ_ROWS || col < 0 || col >= this.PVZ_COLS) return;

        if (g.selectedTool === "shovel") {
            if (g.grid[row][col]) {
                g.grid[row][col] = null;
                g.selectedTool = null;
                g.feedback = `<span class="text-slate-200 font-semibold">Đã đào bỏ cây ở hàng ${row + 1}, cột ${col + 1}.</span>`;
            }
        } else if (g.selectedTool && this.PVZ_PLANTS[g.selectedTool]) {
            if (this.plantPvzAt(row, col, g.selectedTool)) {
                g.feedback = `<span class="text-emerald-300 font-bold">Đã trồng cây! Tiếp tục gõ từ để kiếm thêm Sun nhé.</span>`;
            } else if (g.grid[row][col]) {
                g.feedback = `<span class="text-amber-300 font-semibold">Ô này đã có cây rồi!</span>`;
            }
        }
        this.updatePvzHud();
        this.drawPvzCanvas();
        document.getElementById("pvz-input")?.focus();
    },

    bindPvzGlobalTyping() {
        if (this._pvzKeysBound || typeof document === "undefined") return;
        this._pvzKeysBound = true;
        document.addEventListener("keydown", (e) => {
            const g = this.pvzGame;
            if (!g || g.status !== "playing" || g.paused) return;
            const inp = document.getElementById("pvz-input");
            if (!inp) return;
            const active = document.activeElement;
            if (active && (["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName) || active.isContentEditable)) return;
            if (e.ctrlKey || e.altKey || e.metaKey) return;
            if (e.key.length === 1 || e.key === "Backspace") inp.focus();
        });
    },

    renderPvzWordSlots(typedValue = "") {
        const slotsEl = document.getElementById("pvz-word-slots");
        const g = this.pvzGame;
        if (!slotsEl || !g?.currentWord) return;
        const target = String(g.currentWord.word || "");
        const typed = String(typedValue || "");
        let letterIdx = 0;
        let html = "";
        for (let i = 0; i < target.length; i++) {
            const ch = target[i];
            const tCh = typed[i];
            if (ch === " ") {
                html += `<span class="inline-block w-2.5">${tCh && tCh !== " " ? '<span class="text-rose-300 bg-rose-500/40 px-0.5 rounded">' + this.escapeHtml(tCh) + "</span>" : "&nbsp;"}</span>`;
                continue;
            }
            if (/[a-z0-9]/i.test(ch)) letterIdx++;
            if (tCh !== undefined) {
                if (tCh.toLowerCase() === ch.toLowerCase()) {
                    html += `<span class="text-emerald-300 font-extrabold">${this.escapeHtml(ch)}</span>`;
                } else {
                    html += `<span class="text-rose-200 bg-rose-500/45 rounded px-0.5 font-extrabold">${this.escapeHtml(tCh)}</span>`;
                }
            } else if (letterIdx <= g.hintReveal) {
                html += `<span class="text-amber-300/90 font-bold">${this.escapeHtml(ch)}</span>`;
            } else {
                html += `<span class="text-slate-400">_</span>`;
            }
        }
        slotsEl.innerHTML = html;
    },

    onPvzInput(input) {
        const g = this.pvzGame;
        if (!g || g.status !== "playing" || g.paused || !g.currentWord) return;
        const raw = input?.value || "";
        this.renderPvzWordSlots(raw);
        const val = this.normalizePvzText(raw);
        if (!val || val !== this.normalizePvzText(g.currentWord.word)) return;

        const word = g.currentWord;
        if (input) input.value = "";
        g.combo++;
        if (g.combo > g.maxCombo) g.maxCombo = g.combo;
        g.typedCount++;

        const bonus = Math.min(25, (g.combo - 1) * 5);
        const earned = 50 + bonus;
        g.sun += earned;
        g.totalSunEarned += earned;

        if (String(word.id || "").startsWith("w")) {
            this.playVocabAudio?.(word.id, word.word);
        } else {
            this.speakText?.(word.word);
        }

        const target = [...g.zombies].sort((a, b) => a.x - b.x)[0];
        if (target) {
            const y = this.PVZ_LAWN_Y + target.row * this.PVZ_CELL_H + this.PVZ_CELL_H * 0.44;
            g.projectiles.push({ row: target.row, x: this.PVZ_LAWN_X + 12, y, vx: 520, dmg: 60, kind: "super" });
            g.feedback = `<span class="text-emerald-300 font-bold">Chính xác <b>${this.escapeHtml(word.word)}</b>! +${earned}☀️ &amp; bắn đạn vàng!</span>`;
        } else {
            g.feedback = `<span class="text-emerald-300 font-bold">Chính xác <b>${this.escapeHtml(word.word)}</b>! +${earned}☀️</span>`;
        }

        this.pickNextPvzWord(g);
        this.updatePvzHud();
        this.drawPvzCanvas();
    },

    onPvzKeyDown(event, input) {
        if (event.key === "Enter") {
            event.preventDefault();
            this.revealPvzHint();
            input?.focus();
        }
    },

    revealPvzHint() {
        const g = this.pvzGame;
        if (!g || g.status !== "playing" || !g.currentWord) return;
        g.hintReveal = Math.min(String(g.currentWord.word || "").length, g.hintReveal + 1);
        g.combo = 0;
        this.updatePvzHud();
        document.getElementById("pvz-input")?.focus();
    },

    skipPvzWord() {
        const g = this.pvzGame;
        if (!g || g.status !== "playing") return;
        const skipped = g.currentWord;
        g.combo = 0;
        this.pickNextPvzWord(g);
        g.feedback = skipped
            ? `<span class="text-slate-300">Đổi từ (trước đó: <b>${this.escapeHtml(skipped.word)}</b>)</span>`
            : "";
        const inp = document.getElementById("pvz-input");
        if (inp) { inp.value = ""; inp.focus(); }
        this.updatePvzHud();
    },

    updatePvzHud() {
        const g = this.pvzGame;
        if (!g) return;
        const sunEl = document.getElementById("pvz-sun");
        if (sunEl) sunEl.textContent = String(g.sun);

        this.getPvzActiveDeck().forEach(k => {
            const cfg = this.PVZ_PLANTS[k];
            const card = document.getElementById(`pvz-card-${k}`);
            const cdEl = document.getElementById(`pvz-cd-${k}`);
            if (!card || !cfg) return;
            const ready = g.sun >= cfg.cost && g.cooldowns[k] <= 0;
            const selected = g.selectedTool === k;
            card.className = `relative overflow-hidden px-2.5 py-1 rounded-xl border-2 border-t-4 text-left transition flex items-center gap-1.5 min-w-[104px] ${
                selected ? "border-amber-300 bg-amber-100 ring-2 ring-amber-400" :
                ready ? "border-emerald-900/50 bg-[#eef7e6] hover:bg-white cursor-pointer shadow-sm" :
                "border-slate-700/40 bg-slate-200/75 opacity-60 cursor-not-allowed"
            }`;
            if (cdEl) {
                const pct = cfg.cd ? Math.round((g.cooldowns[k] / cfg.cd) * 100) : 0;
                cdEl.style.height = `${pct}%`;
            }
        });

        const shovelBtn = document.getElementById("pvz-shovel-btn");
        if (shovelBtn) {
            shovelBtn.className = `px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold transition flex items-center gap-1 ${
                g.selectedTool === "shovel" ? "border-amber-300 bg-amber-100 text-slate-900 ring-2 ring-amber-400" : "border-amber-950/40 bg-amber-50 hover:bg-white text-slate-800"
            }`;
        }
        const speedBtn = document.getElementById("pvz-speed-btn");
        if (speedBtn) {
            speedBtn.className = `px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold transition ${
                g.speedMult === 2 ? "bg-amber-400 border-amber-200 text-slate-950" : "bg-sky-500 border-sky-300 text-white hover:bg-sky-400"
            }`;
            speedBtn.textContent = g.speedMult === 2 ? "⏩ 2x" : "▶ 1x";
        }
        const pauseBtn = document.getElementById("pvz-pause-btn");
        if (pauseBtn) pauseBtn.textContent = g.paused ? "▶ Tiếp" : "⏸ Dừng";

        const waveBar = document.getElementById("pvz-wave-bar");
        const waveText = document.getElementById("pvz-wave-text");
        const pct = g.totalZombies ? Math.min(100, Math.round((g.killedZombies / g.totalZombies) * 100)) : 0;
        if (waveBar) waveBar.style.width = `${pct}%`;
        if (waveText) waveText.textContent = `${g.killedZombies}/${g.totalZombies}`;

        const meanEl = document.getElementById("pvz-word-meaning");
        const posEl = document.getElementById("pvz-word-pos");
        const fbEl = document.getElementById("pvz-feedback");
        if (g.currentWord) {
            if (meanEl) meanEl.textContent = g.currentWord.meaning || "";
            if (posEl) posEl.textContent = g.currentWord.pos ? `(${g.currentWord.pos})` : "";
            this.renderPvzWordSlots(document.getElementById("pvz-input")?.value || "");
        }
        if (fbEl) {
            fbEl.innerHTML = g.feedback || "Gõ thẳng từ tiếng Anh (+50☀️ &amp; bắn đạn vàng)";
        }
    },

    buildPvzBgCanvas() {
        const W = this.PVZ_CANVAS_W;
        const H = this.PVZ_CANVAS_H;
        const lx = this.PVZ_LAWN_X;
        const ly = this.PVZ_LAWN_Y;
        const cw = this.PVZ_CELL_W;
        const ch = this.PVZ_CELL_H;

        const drawBg = (ctx) => {
            // 1. Sân lát gạch đá bên trái & mái nhà mép trái
            const tileGrad = ctx.createLinearGradient(0, 0, lx, 0);
            tileGrad.addColorStop(0, "#9e988e");
            tileGrad.addColorStop(0.25, "#c5bfb3");
            tileGrad.addColorStop(1, "#b4aea2");
            ctx.fillStyle = tileGrad;
            ctx.fillRect(0, 0, lx, H);

            // Mạch gạch đá + thảm cửa WELCOME
            ctx.strokeStyle = "rgba(92,85,74,0.35)";
            ctx.lineWidth = 1.2;
            for (let y = ly; y < ly + this.PVZ_ROWS * ch; y += 37) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(lx, y); ctx.stroke();
            }
            for (let x = 24; x < lx; x += 38) {
                ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x, ly + this.PVZ_ROWS * ch); ctx.stroke();
            }
            // Mái nhà mép trái
            ctx.fillStyle = "#7c2d12";
            ctx.fillRect(0, 0, 22, H);
            ctx.fillStyle = "#9a3412";
            for (let y = 10; y < H; y += 28) {
                ctx.fillRect(2, y, 17, 20);
            }
            // Thảm cửa WELCOME
            ctx.fillStyle = "#78350f";
            this.pvzRoundRect(ctx, 26, ly + 170, 26, 56, 4);
            ctx.fill();
            ctx.strokeStyle = "#d97706"; ctx.lineWidth = 1.5; ctx.stroke();

            // 2. Bàn cờ cỏ 5x9 với gradient tự nhiên + ngọn cỏ chi tiết
            for (let r = 0; r < this.PVZ_ROWS; r++) {
                for (let c = 0; c < this.PVZ_COLS; c++) {
                    const x0 = lx + c * cw;
                    const y0 = ly + r * ch;
                    const isLight = (r + c) % 2 === 0;
                    const cg = ctx.createLinearGradient(x0, y0, x0, y0 + ch);
                    if (isLight) {
                        cg.addColorStop(0, "#75be3b");
                        cg.addColorStop(1, "#5ea32b");
                    } else {
                        cg.addColorStop(0, "#61a82e");
                        cg.addColorStop(1, "#4e8e22");
                    }
                    ctx.fillStyle = cg;
                    ctx.fillRect(x0, y0, cw, ch);

                    // Vài ngọn cỏ mảnh cố định theo ô
                    ctx.strokeStyle = isLight ? "rgba(190,242,100,0.45)" : "rgba(132,204,22,0.4)";
                    ctx.lineWidth = 1.3;
                    for (let k = 0; k < 3; k++) {
                        const gx = x0 + 14 + ((r * 23 + c * 41 + k * 19) % (cw - 24));
                        const gy = y0 + 18 + ((r * 37 + c * 13 + k * 29) % (ch - 26));
                        ctx.beginPath();
                        ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6);
                        ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 5);
                        ctx.stroke();
                    }
                }
            }

            // Viền cỏ đổ bóng dọc mép trên & trái
            const topShadow = ctx.createLinearGradient(0, ly, 0, ly + 10);
            topShadow.addColorStop(0, "rgba(0,0,0,0.28)");
            topShadow.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = topShadow;
            ctx.fillRect(lx, ly, this.PVZ_COLS * cw, 10);

            // 3. Hàng rào gỗ & bụi cây phía trên
            ctx.fillStyle = "#854d0e";
            ctx.fillRect(0, 0, W, ly);
            for (let x = 6; x < W; x += 26) {
                ctx.fillStyle = "#a16207";
                ctx.fillRect(x, 2, 18, ly - 4);
                ctx.fillStyle = "#713f12";
                ctx.fillRect(x + 15, 2, 3, ly - 4);
            }
            for (let x = 14; x < W; x += 42) {
                ctx.fillStyle = "#166534";
                ctx.beginPath(); ctx.arc(x, ly - 2, 18, Math.PI, 0); ctx.fill();
                ctx.fillStyle = "#22c55e";
                ctx.beginPath(); ctx.arc(x + 14, ly - 1, 14, Math.PI, 0); ctx.fill();
            }

            // 4. Dải đất đáy nâu đậm (nền cho HUD gõ từ)
            const dirtGrad = ctx.createLinearGradient(0, ly + this.PVZ_ROWS * ch, 0, H);
            dirtGrad.addColorStop(0, "#5c4028");
            dirtGrad.addColorStop(1, "#3b2616");
            ctx.fillStyle = dirtGrad;
            ctx.fillRect(0, ly + this.PVZ_ROWS * ch, W, H - (ly + this.PVZ_ROWS * ch));
            // Rìa cỏ rủ xuống mép đất
            ctx.fillStyle = "#4d7c0f";
            for (let x = lx; x < lx + this.PVZ_COLS * cw; x += 18) {
                ctx.beginPath(); ctx.arc(x + 9, ly + this.PVZ_ROWS * ch, 6, 0, Math.PI); ctx.fill();
            }
        };

        if (typeof document !== "undefined" && typeof document.createElement === "function") {
            const off = document.createElement("canvas");
            if (off && typeof off.getContext === "function") {
                off.width = W;
                off.height = H;
                const octx = off.getContext("2d");
                if (octx) {
                    drawBg(octx);
                    this._pvzBgCache = off;
                    return off;
                }
            }
        }
        return drawBg;
    },

    drawPvzCanvas() {
        const canvas = document.getElementById("pvz-canvas");
        const g = this.pvzGame;
        if (!canvas || !g || !canvas.getContext) return;
        const ctx = canvas.getContext("2d");
        const t = Date.now() / 1000;
        const W = this.PVZ_CANVAS_W;
        const H = this.PVZ_CANVAS_H;
        const lx = this.PVZ_LAWN_X;
        const ly = this.PVZ_LAWN_Y;
        const cw = this.PVZ_CELL_W;
        const ch = this.PVZ_CELL_H;

        ctx.clearRect(0, 0, W, H);

        if (!this._pvzBgCache) this._pvzBgCache = this.buildPvzBgCanvas();
        if (typeof this._pvzBgCache === "function") {
            this._pvzBgCache(ctx);
        } else if (this._pvzBgCache && typeof ctx.drawImage === "function") {
            ctx.drawImage(this._pvzBgCache, 0, 0);
        }

        // Highlight ô hover + Ghost preview cây khi đang cầm cây
        if (g.hoverCell && g.selectedTool) {
            const { row, col } = g.hoverCell;
            const hx = lx + col * cw;
            const hy = ly + row * ch;
            const occupied = Boolean(g.grid[row][col]);
            ctx.fillStyle = g.selectedTool === "shovel"
                ? (occupied ? "rgba(239,68,68,0.34)" : "rgba(148,163,184,0.22)")
                : (occupied ? "rgba(239,68,68,0.28)" : "rgba(254,240,138,0.28)");
            ctx.fillRect(hx + 2, hy + 2, cw - 4, ch - 4);
            ctx.strokeStyle = occupied && g.selectedTool !== "shovel" ? "#fca5a5" : "#fef08a";
            ctx.lineWidth = 2;
            ctx.strokeRect(hx + 2, hy + 2, cw - 4, ch - 4);

            if (g.selectedTool !== "shovel" && !occupied && this.PVZ_PLANTS[g.selectedTool]) {
                ctx.save();
                ctx.globalAlpha = 0.55;
                this.drawPvzPlant(ctx, {
                    uid: 0, type: g.selectedTool, hp: 100, maxHp: 100,
                    armed: true, recoil: 0, flash: 0, blinkPhase: 0
                }, hx + cw * 0.5, hy + ch * 0.58, t);
                ctx.restore();
            }
        }

        // 5 Máy cắt cỏ đỏ chi tiết
        g.mowers.forEach(m => {
            if (m.used) return;
            const my = ly + m.row * ch + ch * 0.58;
            ctx.save();
            ctx.translate(m.x, my);
            ctx.fillStyle = "rgba(0,0,0,0.22)";
            ctx.beginPath(); ctx.ellipse(0, 14, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
            // Tay cầm kim loại
            ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-24, -22); ctx.lineTo(-29, -22); ctx.stroke();
            // Thân đỏ gradient
            const mg = ctx.createLinearGradient(-16, -13, 16, 8);
            mg.addColorStop(0, "#ef4444");
            mg.addColorStop(1, "#991b1b");
            ctx.fillStyle = mg;
            ctx.strokeStyle = "#450a0a"; ctx.lineWidth = 1.6;
            this.pvzRoundRect(ctx, -16, -11, 33, 18, 6); ctx.fill(); ctx.stroke();
            // Highlight trắng & khối động cơ
            ctx.fillStyle = "#334155";
            this.pvzRoundRect(ctx, -6, -16, 14, 7, 3); ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ctx.fillRect(-11, -8, 18, 3);
            // 2 bánh xe có tâm bạc
            [-10, 10].forEach(wx => {
                ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(wx, 8, 6.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(wx, 8, 2.5, 0, Math.PI * 2); ctx.fill();
            });
            ctx.restore();
        });

        // Vẽ cây trên lưới
        for (let r = 0; r < this.PVZ_ROWS; r++) {
            for (let c = 0; c < this.PVZ_COLS; c++) {
                const p = g.grid[r][c];
                if (!p) continue;
                const cx = lx + c * cw + cw * 0.5;
                const cy = ly + r * ch + ch * 0.58;
                this.drawPvzPlant(ctx, p, cx, cy, t);
            }
        }

        // Vẽ Zombie (sắp theo hàng)
        g.zombies.forEach(z => {
            const zy = ly + z.row * ch + ch * 0.54;
            this.drawPvzZombie(ctx, z, zy, t);
        });

        // Vẽ đạn (pea bóng loáng / đạn phụ trợ sao chổi vàng)
        g.projectiles.forEach(b => {
            ctx.save();
            if (b.kind === "super") {
                const tail = ctx.createLinearGradient(b.x - 28, b.y, b.x, b.y);
                tail.addColorStop(0, "rgba(250,204,21,0)");
                tail.addColorStop(1, "rgba(250,204,21,0.85)");
                ctx.fillStyle = tail;
                ctx.beginPath(); ctx.moveTo(b.x - 28, b.y); ctx.lineTo(b.x, b.y - 8); ctx.lineTo(b.x, b.y + 8); ctx.closePath(); ctx.fill();

                const sg = ctx.createRadialGradient(b.x - 2, b.y - 2, 2, b.x, b.y, 11);
                sg.addColorStop(0, "#fef9c3");
                sg.addColorStop(0.5, "#facc15");
                sg.addColorStop(1, "#ea580c");
                ctx.fillStyle = sg;
                ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else if (b.kind === "ice") {
                const ig = ctx.createRadialGradient(b.x - 2, b.y - 2, 1.5, b.x, b.y, 8.5);
                ig.addColorStop(0, "#f0f9ff");
                ig.addColorStop(0.55, "#7dd3fc");
                ig.addColorStop(1, "#0284c7");
                ctx.fillStyle = ig;
                ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "rgba(255,255,255,0.85)";
                ctx.beginPath(); ctx.arc(b.x - 2.5, b.y - 2.5, 2.2, 0, Math.PI * 2); ctx.fill();
            } else {
                const pg = ctx.createRadialGradient(b.x - 2, b.y - 2, 1.5, b.x, b.y, 8);
                pg.addColorStop(0, "#bbf7d0");
                pg.addColorStop(0.55, "#4ade80");
                pg.addColorStop(1, "#15803d");
                ctx.fillStyle = pg;
                ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "rgba(255,255,255,0.75)";
                ctx.beginPath(); ctx.arc(b.x - 2.5, b.y - 2.5, 2, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        });

        // Mặt trời lung linh 2 lớp tia
        g.suns.forEach(s => {
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.fillStyle = "rgba(253,224,71,0.22)";
            ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
            ctx.save();
            ctx.rotate(t * 0.9);
            ctx.fillStyle = "#f59e0b";
            for (let k = 0; k < 10; k++) {
                ctx.rotate((Math.PI * 2) / 10);
                ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(4, -14); ctx.lineTo(0, -23); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
            const sunG = ctx.createRadialGradient(-3, -3, 2, 0, 0, 14);
            sunG.addColorStop(0, "#fef9c3");
            sunG.addColorStop(0.65, "#fde047");
            sunG.addColorStop(1, "#f59e0b");
            ctx.fillStyle = sunG;
            ctx.strokeStyle = "#b45309"; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        });

        // Particles
        g.particles.forEach(pt => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        // Effects (chữ + vòng sóng nổ)
        g.effects.forEach(ef => {
            const p = Math.max(0, ef.life / ef.maxLife);
            ctx.save();
            ctx.globalAlpha = p;
            if (ef.ring) {
                ctx.strokeStyle = "#f97316";
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(ef.x, ef.y + 12, (1 - p) * 65 + 10, 0, Math.PI * 2); ctx.stroke();
            }
            if (ef.text) {
                ctx.font = "900 16px sans-serif";
                ctx.textAlign = "center";
                ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3.5;
                ctx.strokeText(ef.text, ef.x, ef.y);
                ctx.fillStyle = ef.color;
                ctx.fillText(ef.text, ef.x, ef.y);
            }
            ctx.restore();
        });

        if (g.paused) {
            ctx.fillStyle = "rgba(15, 23, 42, 0.48)";
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 28px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("TẠM DỪNG", W / 2, H / 2);
        }
    },

    drawPvzPlant(ctx, p, cx, cy, t) {
        const bob = Math.sin(t * 4 + p.uid) * 2.2;
        const recoilShift = (p.recoil || 0) * 4;
        ctx.save();
        ctx.translate(cx, cy + bob);
        ctx.fillStyle = "rgba(0,0,0,0.24)";
        ctx.beginPath(); ctx.ellipse(0, 21, 19, 6, 0, 0, Math.PI * 2); ctx.fill();

        if (p.type === "peashooter") {
            // 4 lá đế có gân lá
            ctx.fillStyle = "#16a34a"; ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.4;
            [[-12, 16, -0.35], [11, 16, 0.35], [-6, 19, -0.15], [6, 19, 0.15]].forEach(([lx, ly, rot]) => {
                ctx.beginPath(); ctx.ellipse(lx, ly, 9.5, 4.5, rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
            // Thân cong mềm
            ctx.strokeStyle = "#15803d"; ctx.lineWidth = 5.5; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(0, 17); ctx.quadraticCurveTo(-5, 6, -2 - recoilShift * 0.4, -4); ctx.stroke();
            // Chồi lá sau gáy
            ctx.fillStyle = "#22c55e";
            ctx.beginPath(); ctx.ellipse(-16 - recoilShift, -17, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Đầu cầu gradient + nòng súng
            const hg = ctx.createRadialGradient(-6 - recoilShift, -17, 2, -2 - recoilShift, -13, 17);
            hg.addColorStop(0, "#86efac");
            hg.addColorStop(0.6, "#4ade80");
            hg.addColorStop(1, "#16a34a");
            ctx.fillStyle = hg; ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(-2 - recoilShift, -13, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            this.pvzRoundRect(ctx, 8 - recoilShift, -19.5, 16, 13, 4.5); ctx.fill(); ctx.stroke();
            // Lòng nòng & mắt long lanh
            ctx.fillStyle = "#052e16";
            ctx.beginPath(); ctx.ellipse(23 - recoilShift, -13, 2.8, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#0f172a";
            ctx.beginPath(); ctx.arc(3 - recoilShift, -16, 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fff";
            ctx.beginPath(); ctx.arc(3.8 - recoilShift, -17, 1.1, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === "sunflower") {
            if (p.flash > 0) {
                ctx.fillStyle = `rgba(253,224,71,${(p.flash * 0.45).toFixed(2)})`;
                ctx.beginPath(); ctx.arc(0, -10, 26, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = "#16a34a"; ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(-10, 17, 9, 4.2, -0.3, 0, Math.PI * 2); ctx.ellipse(10, 17, 9, 4.2, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#15803d"; ctx.lineWidth = 5; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(3, 7, 0, -2); ctx.stroke();

            // 12 cánh hoa 2 lớp
            const spin = Math.sin(t * 1.5 + p.uid) * 0.08;
            for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2 + spin;
                ctx.fillStyle = k % 2 === 0 ? "#facc15" : "#eab308";
                ctx.strokeStyle = "#a16207"; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.ellipse(Math.cos(a) * 14.5, -10 + Math.sin(a) * 14.5, 6.5, 3.8, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            const fg = ctx.createRadialGradient(-3, -13, 2, 0, -10, 13);
            fg.addColorStop(0, "#b45309");
            fg.addColorStop(1, "#78350f");
            ctx.fillStyle = fg; ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, -10, 11.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Má hồng & mắt chớp
            ctx.fillStyle = "rgba(251,113,133,0.45)";
            ctx.beginPath(); ctx.arc(-6, -9, 2.2, 0, Math.PI * 2); ctx.arc(6, -9, 2.2, 0, Math.PI * 2); ctx.fill();
            const blink = Math.sin(t * 2 + (p.blinkPhase || 0)) > 0.96;
            if (blink) {
                ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-2, -12); ctx.moveTo(2, -12); ctx.lineTo(6, -12); ctx.stroke();
            } else {
                ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(-4, -12, 1.8, 0, Math.PI * 2); ctx.arc(4, -12, 1.8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-3.5, -12.6, 0.7, 0, Math.PI * 2); ctx.arc(4.5, -12.6, 0.7, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, -9, 5, 0.25, Math.PI - 0.25); ctx.stroke();
        } else if (p.type === "wallnut") {
            const ratio = p.hp / p.maxHp;
            const wg = ctx.createRadialGradient(-6, -8, 3, 0, 0, 22);
            wg.addColorStop(0, "#fbbf24");
            wg.addColorStop(0.55, "#d97706");
            wg.addColorStop(1, "#92400e");
            ctx.fillStyle = wg; ctx.strokeStyle = "#451a03"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(0, 0, 18.5, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Mắt to biểu cảm
            ctx.fillStyle = "#fff"; ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(-6, -6, 4.3, 0, Math.PI * 2); ctx.arc(6, -6, 4.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.beginPath(); ctx.arc(-5, -6, 2, 0, Math.PI * 2); ctx.arc(7, -6, 2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.6;
            ctx.beginPath();
            if (ratio > 0.65) ctx.arc(0, 3, 5.5, 0.2, Math.PI - 0.2);
            else ctx.arc(0, 8, 5, Math.PI + 0.3, -0.3);
            ctx.stroke();
            if (ratio < 0.7) {
                ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(-11, 2); ctx.lineTo(-4, 7); ctx.lineTo(3, 3); ctx.stroke();
            }
            if (ratio < 0.4) {
                ctx.fillStyle = "#38bdf8";
                ctx.beginPath(); ctx.ellipse(12, -13, 2, 3.5, 0.2, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(4, -14); ctx.lineTo(10, -8); ctx.stroke();
            }
        } else if (p.type === "potatomine") {
            ctx.fillStyle = "#78350f"; ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(0, 14, 21, 8.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            const rise = p.armed ? 0 : 7;
            const mg = ctx.createRadialGradient(-4, rise, 2, 0, 4 + rise, 15);
            mg.addColorStop(0, p.armed ? "#f5deb3" : "#cbb38f");
            mg.addColorStop(1, p.armed ? "#b0895a" : "#7c6548");
            ctx.fillStyle = mg; ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(0, 4 + rise, 15, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.beginPath(); ctx.arc(-4.5, 3 + rise, 2, 0, Math.PI * 2); ctx.arc(4.5, 3 + rise, 2, 0, Math.PI * 2); ctx.fill();
            if (p.armed) {
                ctx.strokeStyle = "#475569"; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -16); ctx.stroke();
                const blinkRed = Math.sin(t * 10) > 0;
                if (blinkRed) {
                    ctx.fillStyle = "rgba(239,68,68,0.35)";
                    ctx.beginPath(); ctx.arc(0, -18, 9, 0, Math.PI * 2); ctx.fill();
                }
                ctx.fillStyle = blinkRed ? "#ef4444" : "#fca5a5";
                ctx.strokeStyle = "#991b1b"; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.arc(0, -18, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        } else if (p.type === "snowpea" || p.type === "repeater") {
            const isIce = p.type === "snowpea";
            ctx.fillStyle = isIce ? "#0284c7" : "#15803d"; ctx.strokeStyle = isIce ? "#0c4a6e" : "#14532d"; ctx.lineWidth = 1.4;
            [[-12, 16, -0.35], [11, 16, 0.35], [-6, 19, -0.15], [6, 19, 0.15]].forEach(([lx, ly, rot]) => {
                ctx.beginPath(); ctx.ellipse(lx, ly, 9.5, 4.5, rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
            ctx.strokeStyle = isIce ? "#0369a1" : "#166534"; ctx.lineWidth = 5.5; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(0, 17); ctx.quadraticCurveTo(-5, 6, -2 - recoilShift * 0.4, -4); ctx.stroke();
            // Chồi lá sau gáy (2 gai nhọn cho Repeater, tinh thể cho Snow Pea)
            ctx.fillStyle = isIce ? "#bae6fd" : "#16a34a";
            ctx.beginPath(); ctx.ellipse(-16 - recoilShift, -17, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (!isIce) {
                ctx.beginPath(); ctx.ellipse(-17 - recoilShift, -10, 5.5, 2.8, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            const hg = ctx.createRadialGradient(-6 - recoilShift, -17, 2, -2 - recoilShift, -13, 17);
            if (isIce) { hg.addColorStop(0, "#e0f2fe"); hg.addColorStop(0.6, "#7dd3fc"); hg.addColorStop(1, "#0284c7"); }
            else { hg.addColorStop(0, "#4ade80"); hg.addColorStop(0.6, "#22c55e"); hg.addColorStop(1, "#15803d"); }
            ctx.fillStyle = hg; ctx.strokeStyle = isIce ? "#0c4a6e" : "#14532d"; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(-2 - recoilShift, -13, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            this.pvzRoundRect(ctx, 8 - recoilShift, -19.5, 16, 13, 4.5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = isIce ? "#082f49" : "#052e16";
            ctx.beginPath(); ctx.ellipse(23 - recoilShift, -13, 2.8, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(3 - recoilShift, -16, 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(3.8 - recoilShift, -17, 1.1, 0, Math.PI * 2); ctx.fill();
            if (!isIce) {
                ctx.strokeStyle = "#052e16"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(-2 - recoilShift, -21); ctx.lineTo(7 - recoilShift, -18.5); ctx.stroke();
            }
        } else if (p.type === "cherrybomb") {
            const swell = 1 + Math.min(0.28, (p.age || 0) * 0.35);
            ctx.scale(swell, swell);
            ctx.strokeStyle = "#15803d"; ctx.lineWidth = 3; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-2, -16, 2, -22); ctx.quadraticCurveTo(8, -14, 10, 2); ctx.stroke();
            ctx.fillStyle = "#22c55e";
            ctx.beginPath(); ctx.ellipse(6, -19, 6, 3, 0.3, 0, Math.PI * 2); ctx.fill();
            [[-9, 6, 11], [9, 8, 10.5]].forEach(([bx, by, br]) => {
                const cg = ctx.createRadialGradient(bx - 3, by - 4, 2, bx, by, br);
                cg.addColorStop(0, "#fca5a5"); cg.addColorStop(0.5, "#ef4444"); cg.addColorStop(1, "#991b1b");
                ctx.fillStyle = cg; ctx.strokeStyle = "#450a0a"; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = "#450a0a"; ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(bx - 4, by - 4); ctx.lineTo(bx + 4, by - 2); ctx.stroke();
            });
        } else if (p.type === "chomper") {
            const chewing = (p.chewTimer || 0) > 0;
            ctx.fillStyle = "#16a34a"; ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(-10, 17, 9, 4.2, -0.3, 0, Math.PI * 2); ctx.ellipse(10, 17, 9, 4.2, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#15803d"; ctx.lineWidth = 5; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(0, 17); ctx.quadraticCurveTo(-4, 6, -1 - recoilShift * 0.4, -4); ctx.stroke();
            const chg = ctx.createRadialGradient(-4, -14, 2, 0, -10, 18);
            chg.addColorStop(0, "#d8b4fe"); chg.addColorStop(0.6, "#9333ea"); chg.addColorStop(1, "#581c87");
            ctx.fillStyle = chg; ctx.strokeStyle = "#3b0764"; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(-2, -10, chewing ? 16 : 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            if (!chewing) {
                ctx.fillStyle = "#881337";
                ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(18, -20); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#ffffff";
                ctx.beginPath(); ctx.moveTo(7, -14); ctx.lineTo(10, -10); ctx.lineTo(13, -17); ctx.moveTo(7, -6); ctx.lineTo(10, -10); ctx.lineTo(13, -3); ctx.fill();
            } else {
                ctx.strokeStyle = "#3b0764"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(3, -10); ctx.lineTo(13, -10); ctx.stroke();
            }
        }
        ctx.restore();
    },

    drawPvzZombie(ctx, z, zy, t) {
        const g = this.pvzGame;
        const slowed = (g?.elapsed || 0) < (z.slowUntil || 0);
        const phase = t * (slowed ? 3 : 6) + (z.walkPhase || 0);
        const step = z.eating ? 0 : Math.sin(phase) * 4;
        const wobble = z.eating ? Math.sin(t * (slowed ? 7 : 15)) * 3 : Math.abs(Math.cos(phase)) * 2;
        ctx.save();
        ctx.translate(z.x, zy - wobble);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath(); ctx.ellipse(0, 24 + wobble, 17, 5.5, 0, 0, Math.PI * 2); ctx.fill();

        // 2 chân bước luân phiên + giày nâu
        ctx.strokeStyle = "#334155"; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-4, 13); ctx.lineTo(-5 - step, 23); ctx.moveTo(4, 13); ctx.lineTo(5 + step, 23); ctx.stroke();
        ctx.fillStyle = "#451a03";
        ctx.beginPath(); ctx.ellipse(-7 - step, 23, 5, 2.5, 0, 0, Math.PI * 2); ctx.ellipse(3 + step, 23, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();

        // Áo vest nâu + cổ sơ mi + cà vạt đỏ
        ctx.fillStyle = z.hitFlash > 0 ? "#fef08a" : "#78350f";
        ctx.strokeStyle = "#292524"; ctx.lineWidth = 1.6;
        this.pvzRoundRect(ctx, -10, -5, 20, 20, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(5, -5); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(2, -3); ctx.lineTo(2.5, 10); ctx.lineTo(0, 13); ctx.lineTo(-2.5, 10); ctx.closePath(); ctx.fill();

        // Tay vươn ra trước
        const armSwing = z.eating ? Math.sin(t * 15) * 4 : Math.sin(phase) * 2;
        ctx.fillStyle = z.hitFlash > 0 ? "#fef08a" : "#86efac";
        ctx.strokeStyle = "#365314"; ctx.lineWidth = 1.3;
        this.pvzRoundRect(ctx, -22, -2 + armSwing, 14, 5.5, 2.5); ctx.fill(); ctx.stroke();

        // Đầu xanh xám có khối sáng tối + mắt to-nhỏ kiểu PvZ
        const zg = ctx.createRadialGradient(-4, -20, 2, 0, -16, 14);
        zg.addColorStop(0, z.hitFlash > 0 ? "#fef9c3" : (slowed ? "#bae6fd" : "#cbd5e1"));
        zg.addColorStop(1, z.hitFlash > 0 ? "#fde047" : (slowed ? "#0284c7" : "#64748b"));
        ctx.fillStyle = zg; ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, -17, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Miệng há có răng trắng
        ctx.fillStyle = "#450a0a";
        ctx.beginPath(); ctx.ellipse(-3, -10, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillRect(-6, -12, 2.5, 2); ctx.fillRect(-1, -12, 2.5, 2);

        // Hai mắt vàng to-nhỏ hài hước
        ctx.fillStyle = "#fef08a"; ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(-5.5, -19, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(3.5, -19.5, 2.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath(); ctx.arc(-6.2, -19, 1.4, 0, Math.PI * 2); ctx.arc(2.8, -19.5, 1.2, 0, Math.PI * 2); ctx.fill();

        // Nón cam nếu là Conehead còn > 100 máu
        if (z.kind === "cone" && z.hp > 100) {
            const cg = ctx.createLinearGradient(-12, -45, 12, -25);
            cg.addColorStop(0, "#fb923c");
            cg.addColorStop(1, "#c2410c");
            ctx.fillStyle = cg; ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(12, -26); ctx.lineTo(1, -48); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#ffedd5"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-7, -33); ctx.lineTo(7, -33); ctx.stroke();
        }
        // Cờ đỏ hình não nếu là Flag Zombie
        if (z.kind === "flag") {
            ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(-17, 6); ctx.lineTo(-17, -45); ctx.stroke();
            const wave = Math.sin(t * 7) * 2;
            ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-17, -45);
            ctx.quadraticCurveTo(-28, -47 + wave, -39, -44 - wave);
            ctx.lineTo(-39, -30 - wave);
            ctx.quadraticCurveTo(-28, -32 + wave, -17, -30);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#fbcfe8";
            ctx.beginPath(); ctx.arc(-28, -37.5, 4, 0, Math.PI * 2); ctx.fill();
        }
        // Thanh máu gọn
        if (z.hp < z.maxHp) {
            ctx.fillStyle = "rgba(15,23,42,0.85)"; ctx.fillRect(-16, -36, 32, 4.5);
            ctx.fillStyle = "#22c55e"; ctx.fillRect(-15, -35, 30 * Math.max(0, z.hp / z.maxHp), 2.5);
        }
        ctx.restore();
    },

    renderVocabGameTab(topic) {
        if (!topic?.words?.length) return "";
        if (!this.pvzGame || this.pvzGame.topicId !== topic.id) {
            this.initVocabPvzState(topic, this.pvzGame?.speedMode || "normal");
        }
        const g = this.pvzGame;

        if (g.status === "idle") {
            const deck = Array.isArray(this.pvzDeck) ? this.pvzDeck.filter(k => this.PVZ_PLANTS[k]) : [];
            const allKeys = Object.keys(this.PVZ_PLANTS);
            return `
                <div class="max-w-[920px] mx-auto bg-[#5c3a21] rounded-3xl border-4 border-[#3e2412] p-3 sm:p-4 shadow-xl space-y-3">
                    <!-- Seed Bank đang chọn (6 ô) -->
                    <div class="bg-gradient-to-b from-[#8b5732] to-[#6e4223] border-2 border-[#4d2d16] rounded-2xl p-2.5 space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100 px-1">
                            <span class="font-extrabold uppercase tracking-wider"><i class="fa-solid fa-seedling text-lime-300 mr-1.5"></i>Seed Bank của bạn (${deck.length}/${this.PVZ_MAX_DECK} cây)</span>
                            <button type="button" onclick="app.resetPvzDefaultDeck()" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold transition">↻ Bộ mặc định</button>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <div class="px-2.5 py-1.5 rounded-xl bg-amber-100 border-2 border-amber-500 text-center min-w-[64px] flex items-center gap-1.5">
                                ${this.getPvzIconSvg("sun")}
                                <div class="leading-tight">
                                    <div class="text-[9px] font-extrabold text-amber-800 uppercase">Sun</div>
                                    <div class="text-sm font-extrabold text-slate-900">100</div>
                                </div>
                            </div>
                            ${Array.from({ length: this.PVZ_MAX_DECK }, (_, idx) => {
                                const k = deck[idx];
                                const cfg = k ? this.PVZ_PLANTS[k] : null;
                                if (!cfg) {
                                    return `<div class="min-w-[104px] h-[46px] rounded-xl border-2 border-dashed border-amber-200/35 bg-black/20 flex items-center justify-center text-xs font-bold text-amber-200/50">Ô ${idx + 1}</div>`;
                                }
                                return `
                                    <button type="button" style="border-top-color:${cfg.topColor}" onclick="app.togglePvzDeckPlant('${k}')" title="Bấm để bỏ cây này khỏi Seed Bank" class="relative px-2.5 py-1 rounded-xl border-2 border-t-4 border-emerald-900/50 bg-[#eef7e6] hover:bg-rose-50 text-left transition flex items-center gap-1.5 min-w-[104px] group">
                                        ${this.getPvzIconSvg(k)}
                                        <div class="leading-tight">
                                            <div class="text-[11px] font-extrabold text-slate-900">${cfg.name}</div>
                                            <div class="text-[10px] font-extrabold text-amber-700">${cfg.cost} Sun</div>
                                        </div>
                                        <span class="absolute top-0.5 right-1 text-[10px] font-extrabold text-rose-500 opacity-0 group-hover:opacity-100">&times;</span>
                                    </button>
                                `;
                            }).join("")}
                        </div>
                    </div>

                    <!-- Bảng Chọn Cây (Choose Your Seeds) -->
                    <div class="bg-[#3d2616] border-2 border-[#2a190d] rounded-2xl p-3 sm:p-4 space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 class="text-sm sm:text-base font-extrabold text-amber-300 uppercase tracking-wide">Choose Your Seeds — Chọn tối đa ${this.PVZ_MAX_DECK} cây</h3>
                                <p class="text-[11px] text-amber-100/80">Gõ đúng từ tiếng Anh trong trận để kiếm <strong>+50 Sun</strong> trồng cây &amp; bắn đạn vàng phụ trợ.</p>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            ${allKeys.map(k => {
                                const cfg = this.PVZ_PLANTS[k];
                                const picked = deck.includes(k);
                                return `
                                    <button type="button" style="border-top-color:${cfg.topColor}" onclick="app.togglePvzDeckPlant('${k}')" class="relative p-2.5 rounded-2xl border-2 border-t-4 text-left transition flex flex-col justify-between gap-1.5 ${picked ? "bg-emerald-950/60 border-emerald-400/70 opacity-75" : "bg-[#f4f8ee] hover:bg-white border-amber-900/40 shadow-sm"}">
                                        <div class="flex items-center gap-2">
                                            ${this.getPvzIconSvg(k)}
                                            <div class="min-w-0">
                                                <div class="text-xs font-extrabold ${picked ? "text-emerald-200" : "text-slate-900"} truncate">${cfg.name}</div>
                                                <div class="text-[11px] font-extrabold ${picked ? "text-amber-300" : "text-amber-700"}">${cfg.cost} Sun</div>
                                            </div>
                                        </div>
                                        <div class="text-[10px] leading-snug ${picked ? "text-emerald-100/80" : "text-slate-600"}">${cfg.desc}</div>
                                        ${picked ? '<span class="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-300"><i class="fa-solid fa-circle-check"></i> Đã chọn</span>' : '<span class="text-[10px] font-bold text-indigo-600">+ Thêm vào túi</span>'}
                                    </button>
                                `;
                            }).join("")}
                        </div>

                        <!-- Chọn độ khó & LET'S ROCK! -->
                        <div class="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                            <div class="flex flex-wrap items-center gap-1.5">
                                ${Object.entries(this.PVZ_DIFFICULTY).map(([k, v]) => `
                                    <button type="button" onclick="app.setPvzSpeedMode('${k}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${g.speedMode === k ? "bg-amber-400 text-slate-950 border-amber-200" : "bg-white/10 text-amber-100 border-white/15 hover:bg-white/20"}">
                                        ${v.label} (${v.totalZ} Z)
                                    </button>
                                `).join("")}
                            </div>
                            <button type="button" ${deck.length === 0 ? "disabled" : ""} onclick="app.startVocabPvzGame()" class="px-6 py-2.5 rounded-xl text-sm font-extrabold shadow-md transition flex items-center gap-2 ${deck.length ? "bg-gradient-to-r from-lime-500 to-emerald-600 hover:from-lime-400 hover:to-emerald-500 text-slate-950 cursor-pointer" : "bg-slate-600 text-slate-300 cursor-not-allowed"}">
                                <i class="fa-solid fa-play"></i> LET'S ROCK! (${topic.words.length} từ)
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        if (g.status === "won" || g.status === "lost") {
            const won = g.status === "won";
            return `
                <div class="bg-white rounded-3xl border ${won ? "border-emerald-200" : "border-rose-200"} p-6 sm:p-8 shadow-sm text-center space-y-5">
                    <div class="w-16 h-16 rounded-2xl ${won ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"} flex items-center justify-center mx-auto text-3xl">
                        <i class="fa-solid ${won ? "fa-trophy" : "fa-skull"}"></i>
                    </div>
                    <div>
                        <h3 class="text-2xl font-extrabold text-slate-900">${won ? "Chiến thắng! Khu vườn an toàn!" : "Zombie đã vào tới nhà!"}</h3>
                        <p class="text-sm text-slate-600 mt-1.5">
                            Đã gõ đúng: <strong class="text-brand-600">${g.typedCount} từ</strong> •
                            Tổng Sun kiếm được: <strong class="text-amber-600">${g.totalSunEarned}</strong> •
                            Hạ: <strong>${g.killedZombies}/${g.totalZombies}</strong> Zombie •
                            Combo cao nhất: <strong class="text-emerald-600">x${g.maxCombo}</strong>
                        </p>
                    </div>
                    <div class="flex flex-wrap justify-center gap-3">
                        <button type="button" onclick="app.startVocabPvzGame()" class="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm transition">
                            <i class="fa-solid fa-rotate mr-1.5"></i>Chơi ván mới
                        </button>
                        <button type="button" onclick="app.setVocabLessonTab('theory')" class="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition">
                            Quay lại Học thẻ
                        </button>
                    </div>
                </div>
            `;
        }

        const plantKeys = this.getPvzActiveDeck();

        return `
            <div class="max-w-[920px] mx-auto bg-[#5c3a21] rounded-3xl border-4 border-[#3e2412] p-2.5 sm:p-3 shadow-xl space-y-2">
                <!-- Seed Bank Bar -->
                <div class="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-[#8b5732] to-[#6e4223] border-2 border-[#4d2d16] rounded-2xl p-2 shadow-inner">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <div class="px-2.5 py-1 rounded-xl bg-amber-100 border-2 border-amber-500 text-center min-w-[66px] shadow-sm flex items-center gap-1.5">
                            ${this.getPvzIconSvg("sun")}
                            <div class="leading-tight">
                                <div class="text-[9px] font-extrabold text-amber-800 uppercase">Sun</div>
                                <div id="pvz-sun" class="text-sm font-extrabold text-slate-900">${g.sun}</div>
                            </div>
                        </div>
                        ${plantKeys.map((k, idx) => {
                            const cfg = this.PVZ_PLANTS[k];
                            return `
                                <button id="pvz-card-${k}" type="button" style="border-top-color:${cfg.topColor}" onclick="app.selectPvzTool('${k}')" class="relative overflow-hidden px-2.5 py-1 rounded-xl border-2 border-t-4 text-left transition flex items-center gap-1.5 min-w-[104px] bg-[#eef7e6]">
                                    <div id="pvz-cd-${k}" class="absolute inset-x-0 bottom-0 bg-slate-900/45 pointer-events-none" style="height:0%"></div>
                                    <span class="relative z-10">${this.getPvzIconSvg(k)}</span>
                                    <div class="relative z-10 leading-tight">
                                        <div class="text-[11px] font-extrabold text-slate-900">${cfg.name}</div>
                                        <div class="text-[10px] font-extrabold text-amber-700">${cfg.cost} Sun</div>
                                    </div>
                                    <span class="absolute top-0.5 right-1 text-[9px] font-extrabold text-slate-400">${idx + 1}</span>
                                </button>
                            `;
                        }).join("")}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button id="pvz-shovel-btn" type="button" onclick="app.selectPvzTool('shovel')" title="Đào bỏ cây" class="px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1">${this.getPvzIconSvg("shovel")}<span>Xẻng</span></button>
                        <button id="pvz-speed-btn" type="button" onclick="app.togglePvzSpeedMult()" class="px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold">▶ 1x</button>
                        <button id="pvz-pause-btn" type="button" onclick="app.togglePvzPause()" class="px-2.5 py-1.5 rounded-xl border-2 border-amber-200 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold">⏸ Dừng</button>
                        <button type="button" onclick="app.openPvzSeedMenu()" class="px-2.5 py-1.5 rounded-xl border-2 border-emerald-200 bg-emerald-100 hover:bg-white text-emerald-900 text-xs font-extrabold">🌱 Đổi cây</button>
                        <button type="button" onclick="app.startVocabPvzGame()" class="px-2.5 py-1.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-extrabold">↻ Chơi lại</button>
                    </div>
                </div>

                <!-- Sân cỏ 5x9 Canvas + HUD Gõ Từ nổi ở dải đất đáy -->
                <div class="relative rounded-2xl overflow-hidden border-2 border-[#3e2412] bg-[#4d3826]">
                    <canvas id="pvz-canvas" width="${this.PVZ_CANVAS_W}" height="${this.PVZ_CANVAS_H}"
                        onmousemove="app.onPvzCanvasMove(event)"
                        onmouseleave="app.onPvzCanvasLeave()"
                        onclick="app.onPvzCanvasClick(event)"
                        class="w-full h-auto block cursor-pointer"></canvas>

                    <div class="sm:absolute sm:inset-x-2.5 sm:bottom-2 z-20 rounded-b-xl sm:rounded-2xl bg-slate-950/88 backdrop-blur-md border-t sm:border border-amber-300/40 px-3.5 py-2 text-white shadow-xl space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-baseline gap-2 min-w-0">
                                <span id="pvz-word-meaning" class="text-sm sm:text-base font-extrabold text-amber-300 truncate"></span>
                                <span id="pvz-word-pos" class="text-[11px] text-slate-300 font-semibold shrink-0"></span>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                <span id="pvz-feedback" class="hidden md:inline text-[11px] text-slate-300"></span>
                                <button type="button" onclick="app.revealPvzHint()" class="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 border border-amber-300/30 text-[11px] font-bold transition">💡 Gợi ý</button>
                                <button type="button" onclick="app.skipPvzWord()" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 text-[11px] font-bold transition">↻ Đổi từ</button>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2.5">
                            <div id="pvz-word-slots" class="font-mono text-base sm:text-lg tracking-[0.18em] px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 min-w-[160px]"></div>
                            <input id="pvz-input" type="text" autocomplete="off" spellcheck="false" placeholder="Gõ từ tại đây..." oninput="app.onPvzInput(this)" onkeydown="app.onPvzKeyDown(event, this)" class="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-white/95 focus:bg-white border-2 border-emerald-400 focus:border-amber-300 outline-none text-sm font-extrabold text-slate-900" />
                            <div class="hidden sm:flex items-center gap-2 text-[11px] font-bold text-amber-100 shrink-0">
                                <span id="pvz-wave-text">0/${g.totalZombies}</span>
                                <div class="w-20 h-2.5 rounded-full bg-slate-800 border border-white/20 overflow-hidden">
                                    <div id="pvz-wave-bar" class="h-full bg-lime-400 transition-all" style="width:0%"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
});
