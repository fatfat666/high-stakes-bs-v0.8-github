/* ============================================================================
           HIGH STAKES BS: CYBER-LEAGUE MANAGER (v0.8)
           2-Lane MOBA Tactical Esports Management & Fraud Detection Engine
        ============================================================================ */

        // --- EXPANDED WEB AUDIO SYNTHESIZER (NO EXTERNAL URLS) ---
        const AudioEngine = {
            enabled: true,
            ctx: null,
            init() {
                if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
                    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
                }
            },
            playTone(freq, type = 'sine', dur = 0.12, vol = 0.08, slideTo = null) {
                if (!this.enabled) return;
                try {
                    this.init();
                    if (!this.ctx) return;
                    if (this.ctx.state === 'suspended') this.ctx.resume();
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = type;
                    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
                    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + dur);
                    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start();
                    osc.stop(this.ctx.currentTime + dur);
                } catch (e) {}
            },
            click() { this.playTone(620, 'triangle', 0.06, 0.06, 840); },
            targetLock() { this.playTone(440, 'square', 0.09, 0.06, 980); },
            capture() { this.playTone(523.25, 'sine', 0.22, 0.09, 783.99); },
            buzzer() { this.playTone(150, 'sawtooth', 0.35, 0.14, 95); },
            card() { this.playTone(380, 'triangle', 0.16, 0.08, 720); },
            laser() { this.playTone(880, 'sawtooth', 0.055, 0.025, 290); },
            towerDestroy() {
                this.playTone(140, 'sawtooth', 0.45, 0.14, 42);
                setTimeout(() => this.playTone(220, 'square', 0.3, 0.09, 65), 80);
            },
            minionWave() { this.playTone(330, 'triangle', 0.18, 0.05, 495); },
            ultimate() {
                this.playTone(392, 'sawtooth', 0.28, 0.11, 784);
                setTimeout(() => this.playTone(587.33, 'sine', 0.32, 0.10, 1174.66), 70);
            },
            heartbeat() {
                this.playTone(85, 'sine', 0.12, 0.12, 48);
                setTimeout(() => this.playTone(75, 'sine', 0.14, 0.10, 42), 140);
            }
        };

        // --- DIFFICULTY PRESETS ---
        const DIFFICULTIES = {
            rookie: { label: 'Rookie Circuit', startCash: 35000, lives: 4, enemyScaleStep: 0.06, heatMult: 0.85 },
            pro: { label: 'Pro Division', startCash: 25000, lives: 3, enemyScaleStep: 0.085, heatMult: 1.0 },
            underground: { label: 'High-Stakes Underground', startCash: 18000, lives: 2, enemyScaleStep: 0.11, heatMult: 1.2 }
        };

        // --- CLASS DEFINITIONS & VECTOR ICON HELPERS ---
        const CLASSES = {
            Vanguard: {
                name: 'Vanguard',
                role: 'Frontline Tank',
                ultName: 'Aegis Firewall',
                baseHp: 510,
                baseDmg: 25,
                range: 0.18,
                color: '#38bdf8',
                desc: 'High armor hull that absorbs heavy fire and anchors lane relays.'
            },
            Striker: {
                name: 'Striker',
                role: 'Agile Skirmisher',
                ultName: 'Phase Dash',
                baseHp: 320,
                baseDmg: 35,
                range: 0.23,
                color: '#34d399',
                desc: 'Fast lane flanker with rapid burst damage and high mobility.'
            },
            Sniper: {
                name: 'Sniper',
                role: 'Long-Range Marksman',
                ultName: 'Railgun Piercer',
                baseHp: 265,
                baseDmg: 58,
                range: 0.42,
                color: '#f472b6',
                desc: 'Fragile backline railgunner with massive critical strike potential.'
            },
            Tactician: {
                name: 'Tactician',
                role: 'Support & Nano-Medic',
                ultName: 'Nano-Overdrive',
                baseHp: 355,
                baseDmg: 23,
                range: 0.28,
                color: '#fbbf24',
                desc: 'Periodically emits healing pulses to nearby damaged teammates.'
            }
        };

        function getClassSvg(clsName, sizeClass = 'w-4 h-4') {
            if (clsName === 'Vanguard') {
                return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"></polygon></svg>`;
            }
            if (clsName === 'Striker') {
                return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 22 12 12 22 2 12 12 2"></polygon></svg>`;
            }
            if (clsName === 'Sniper') {
                return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 3 22 20 2 20 12 3"></polygon></svg>`;
            }
            return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon></svg>`;
        }

        // --- 2-LANE MOBA MAP TEMPLATES ---
        const MOBA_MAPS = [
            {
                name: 'NEON RIFT (SIEGE TOWERS)',
                bgTint: '#060c18',
                gridColor: 'rgba(6, 182, 212, 0.07)',
                jungleBlocks: [
                    { x: 0.14, y: 0.41, w: 0.11, h: 0.18 },
                    { x: 0.33, y: 0.41, w: 0.13, h: 0.18 },
                    { x: 0.54, y: 0.41, w: 0.13, h: 0.18 },
                    { x: 0.75, y: 0.41, w: 0.11, h: 0.18 }
                ],
                bridges: [0.29, 0.50, 0.71],
                covers: [
                    { x: 0.25, y: 0.15, w: 0.022, h: 0.14 },
                    { x: 0.728, y: 0.15, w: 0.022, h: 0.14 },
                    { x: 0.25, y: 0.71, w: 0.022, h: 0.14 },
                    { x: 0.728, y: 0.71, w: 0.022, h: 0.14 }
                ],
                towers: [
                    { id: 'T1', code: 'ALLY TOP', lane: 'TOP', team: 1, x: 0.33, y: 0.23, hp: 900, maxHp: 900 },
                    { id: 'T2', code: 'RIVAL TOP', lane: 'TOP', team: -1, x: 0.67, y: 0.23, hp: 900, maxHp: 900 },
                    { id: 'T3', code: 'ALLY BOT', lane: 'BOT', team: 1, x: 0.33, y: 0.77, hp: 900, maxHp: 900 },
                    { id: 'T4', code: 'RIVAL BOT', lane: 'BOT', team: -1, x: 0.67, y: 0.77, hp: 900, maxHp: 900 }
                ],
                speedPads: [
                    { x: 0.29, y: 0.50, r: 0.042 },
                    { x: 0.71, y: 0.50, r: 0.042 }
                ],
                medStations: [
                    { x: 0.50, y: 0.23 },
                    { x: 0.50, y: 0.50 },
                    { x: 0.50, y: 0.77 }
                ]
            },
            {
                name: 'REACTOR CANYON (SIEGE TOWERS)',
                bgTint: '#06101d',
                gridColor: 'rgba(56, 189, 248, 0.08)',
                jungleBlocks: [
                    { x: 0.16, y: 0.40, w: 0.16, h: 0.20 },
                    { x: 0.41, y: 0.40, w: 0.18, h: 0.20 },
                    { x: 0.68, y: 0.40, w: 0.16, h: 0.20 }
                ],
                bridges: [0.365, 0.635],
                covers: [
                    { x: 0.485, y: 0.14, w: 0.025, h: 0.15 },
                    { x: 0.485, y: 0.71, w: 0.025, h: 0.15 }
                ],
                towers: [
                    { id: 'T1', code: 'ALLY TOP', lane: 'TOP', team: 1, x: 0.31, y: 0.22, hp: 950, maxHp: 950 },
                    { id: 'T2', code: 'RIVAL TOP', lane: 'TOP', team: -1, x: 0.69, y: 0.22, hp: 950, maxHp: 950 },
                    { id: 'T3', code: 'ALLY BOT', lane: 'BOT', team: 1, x: 0.31, y: 0.78, hp: 950, maxHp: 950 },
                    { id: 'T4', code: 'RIVAL BOT', lane: 'BOT', team: -1, x: 0.69, y: 0.78, hp: 950, maxHp: 950 }
                ],
                speedPads: [
                    { x: 0.22, y: 0.23, r: 0.042 },
                    { x: 0.22, y: 0.77, r: 0.042 }
                ],
                medStations: [
                    { x: 0.50, y: 0.23 },
                    { x: 0.50, y: 0.50 },
                    { x: 0.50, y: 0.77 }
                ]
            }
        ];

        // --- STRATEGY CARDS (STANDARD + ILLEGAL BLACK MARKET) ---
        const STANDARD_CARDS = [
            {
                id: 'overclock',
                name: 'Overclock Adrenaline',
                isIllegal: false,
                cost: 4000,
                desc: '+30% Movement & Fire Speed for entire squad for 7s.',
                play: (st) => {
                    st.buffs.overclock = Math.max(st.buffs.overclock, 7.0);
                    addBattleLog('STRATEGY', 'Overclock Adrenaline active (+30% SPD/Fire Rate for 7s).', 'text-cyan-300');
                }
            },
            {
                id: 'nanorepair',
                name: 'Nano-Repair Surge',
                isIllegal: false,
                cost: 4500,
                desc: 'Restores +195 HP to all living squad members immediately.',
                play: (st) => {
                    st.allies.forEach(a => {
                        if (a.hp > 0) {
                            a.hp = Math.min(a.maxHp, a.hp + 195);
                            spawnFloatingText(a.x, a.y - 0.03, '+195', '#34d399');
                        }
                    });
                    addBattleLog('STRATEGY', 'Nano-Repair Surge healed active squad for +195 HP.', 'text-emerald-300');
                }
            },
            {
                id: 'killbox',
                name: 'Kill-Box Focus',
                isIllegal: false,
                cost: 5000,
                desc: '+35% Weapon Damage & +25% Crit Chance for 7s.',
                play: (st) => {
                    st.buffs.killbox = Math.max(st.buffs.killbox, 7.0);
                    addBattleLog('STRATEGY', 'Kill-Box Focus engaged (+35% DMG & Crit for 7s).', 'text-amber-300');
                }
            },
            {
                id: 'electrolyte',
                name: 'Electrolyte Boost',
                isIllegal: false,
                cost: 4000,
                desc: 'Clears -30% Tiredness across your active squad instantly.',
                play: (st) => {
                    st.allies.forEach(a => {
                        a.tiredness = Math.max(0, a.tiredness - 30);
                        recalcAllyStats(a);
                    });
                    addBattleLog('STRATEGY', 'Electrolyte Boost reduced squad Tiredness by 30%.', 'text-cyan-300');
                }
            },
            {
                id: 'emp_pulse',
                name: 'Arena EMP Pulse',
                isIllegal: false,
                cost: 5500,
                desc: 'Deals 65 EMP DMG and slows all enemies by 40% for 4.5s.',
                play: (st) => {
                    st.enemies.forEach(e => {
                        if (e.hp > 0) {
                            e.hp = Math.max(0, e.hp - 65);
                            e.slowTimer = Math.max(e.slowTimer, 4.5);
                            spawnFloatingText(e.x, e.y - 0.03, '-65 EMP', '#38bdf8');
                            if (e.hp <= 0) handleUnitDowned(e, false);
                        }
                    });
                    addBattleLog('STRATEGY', 'Arena EMP Pulse shocked & slowed all enemies!', 'text-sky-300');
                }
            },
            {
                id: 'holo_smoke',
                name: 'Holo-Smoke Veil',
                isIllegal: false,
                cost: 4800,
                desc: 'Grants 55% Evasion to all allies for 6s.',
                play: (st) => {
                    st.buffs.smoke = Math.max(st.buffs.smoke, 6.0);
                    addBattleLog('STRATEGY', 'Holo-Smoke Veil deployed (55% Evasion for 6s).', 'text-indigo-300');
                }
            }
        ];

        const ILLEGAL_CARDS = [
            {
                id: 'kernel_aim',
                name: 'KERNEL_AIM.EXE',
                isIllegal: true,
                riskLabel: 'MED RISK',
                cost: 9500,
                heat: 28,
                desc: 'ILLEGAL: +85% Damage & 100% Critical Hits for 6.5s.',
                play: (st) => {
                    st.buffs.illAim = Math.max(st.buffs.illAim, 6.5);
                    addBattleLog('EXPLOIT', 'KERNEL_AIM.EXE injected (+85% DMG & guaranteed Crits)!', 'text-rose-400');
                }
            },
            {
                id: 'lag_switch',
                name: 'LAG_SWITCH.SYS',
                isIllegal: true,
                riskLabel: 'HIGH RISK',
                cost: 11000,
                heat: 35,
                desc: 'ILLEGAL: Freezes all enemy units in packet-loss stasis for 4.0s.',
                play: (st) => {
                    st.enemies.forEach(e => {
                        if (e.hp > 0) e.stunTimer = Math.max(e.stunTimer, 4.0);
                    });
                    addBattleLog('EXPLOIT', 'LAG_SWITCH.SYS flooded rival router (4s Freeze)!', 'text-rose-400');
                }
            },
            {
                id: 'ghost_spoof',
                name: 'GHOST_SPOOF.DLL',
                isIllegal: true,
                riskLabel: 'MED RISK',
                cost: 10500,
                heat: 30,
                desc: 'ILLEGAL: Allies turn untargetable (95% dodge) & regen +65 HP/s for 5.5s.',
                play: (st) => {
                    st.buffs.illGhost = Math.max(st.buffs.illGhost, 5.5);
                    addBattleLog('EXPLOIT', 'GHOST_SPOOF.DLL masked ally hitboxes & regened +65 HP/s!', 'text-rose-400');
                }
            },
            {
                id: 'stim_inject',
                name: 'STIM_INJECT.BIN',
                isIllegal: true,
                riskLabel: 'LOW RISK',
                cost: 8500,
                heat: 22,
                desc: 'ILLEGAL: Wipes 100% Tiredness & grants +60% Move/Fire Speed for 8s.',
                play: (st) => {
                    st.allies.forEach(a => { a.tiredness = 0; recalcAllyStats(a); });
                    st.buffs.illStim = Math.max(st.buffs.illStim, 8.0);
                    addBattleLog('EXPLOIT', 'STIM_INJECT.BIN wiped 100% Tiredness (+60% SPD/Fire Rate)!', 'text-rose-400');
                }
            },
            {
                id: 'chrono_desync',
                name: 'CHRONO_DESYNC.ROM',
                isIllegal: true,
                riskLabel: 'HIGH RISK',
                cost: 13500,
                heat: 38,
                desc: 'ILLEGAL: Instantly revives all downed allies at 100% HP & restores +150 HP to squad.',
                play: (st) => {
                    st.allies.forEach((a, idx) => {
                        const isTop = idx % 2 === 0;
                        const laneY = isTop ? 0.20 + (idx * 0.04) : 0.74 + ((idx - 1) * 0.04);
                        if (a.hp <= 0) {
                            a.hp = a.maxHp;
                            a.x = 0.11;
                            a.y = laneY;
                            a.respawnTimer = 0;
                            a.stunTimer = 0;
                        } else {
                            a.hp = Math.min(a.maxHp, a.hp + 150);
                        }
                    });
                    addBattleLog('EXPLOIT', 'CHRONO_DESYNC.ROM bypassed revive timers & restored squad HP!', 'text-rose-400');
                }
            }
        ];

        const ALL_CARD_MAP = {};
        [...STANDARD_CARDS, ...ILLEGAL_CARDS].forEach(c => ALL_CARD_MAP[c.id] = c);

        // --- MANAGER PASSIVES ---
        const MANAGER_PASSIVES = [
            { id: 'regen_clk', name: 'Neural Deck Cycler', cost: 6500, maxLvl: 3, desc: 'Reduces Strategy Card regeneration time by 1.5s per rank.' },
            { id: 'bio_gel', name: 'Cryo-Recovery Pods', cost: 6000, maxLvl: 3, desc: 'Reduces Tiredness buildup during matches by 15% per rank.' },
            { id: 'bounty_net', name: 'League Whistleblower', cost: 7500, maxLvl: 3, desc: 'Increases successful CALL BS! bounties by +$3,500 per rank.' },
            { id: 'obfuscator', name: 'Packet Obfuscator [ILLEGAL]', cost: 9000, maxLvl: 3, isIllegal: true, desc: 'Reduces Rival Coach Suspicion gained from illegal cards by 22% per rank.' }
        ];

        // --- CHEAT SIGNATURES FOR BS CALLS ---
        const CHEAT_TYPES = [
            { id: 'AIMBOT', label: 'Aimbot / APM Macro Spike', desc: 'APM exceeds 580+ with snappy aim laser & rapid burst.' },
            { id: 'DMG_HACK', label: '2.4x Damage Packet Injection', desc: 'Unsigned packets multiplying weapon output.' },
            { id: 'WALLHACK', label: 'Wallhack / Clip-Ray Vision', desc: 'Tracks and shoots targets directly through solid cover.' },
            { id: 'REGEN_HACK', label: 'Illegal HP Regen Script', desc: 'Unauthorized self-healing outside Tactician pulses.' }
        ];

        // --- 8 RIVAL TEAMS & COACH AI PERSONAS ---
        const RIVAL_TEAMS = [
            'NEON VORTEX', 'ZERO LATENCY', 'PHANTOM SYNDICATE', 'CHROME JACKALS',
            'OVERCLOCK ZERO', 'APEX GLITCH', 'VOID PROTOCOL', 'TITAN FINALISTS'
        ];

        const RIVAL_PERSONAS = [
            { title: 'AGGRESSIVE PUSHER', desc: 'Rushes lane Siege Towers early with relentless forward pressure.', speedMult: 1.12, fireMult: 1.05, heatDecayMult: 1.0 },
            { title: 'TRIGGER-HAPPY AUDITOR', desc: 'Monitors telemetry closely—your illegal cards generate +25% heat.', speedMult: 1.0, fireMult: 1.0, heatDecayMult: 0.65, heatGainMult: 1.25 },
            { title: 'DEFENSIVE TURTLE', desc: 'Reinforced Siege Towers (+20% HP) and disciplined lane holds.', speedMult: 0.92, fireMult: 1.08, towerHpMult: 1.20, heatDecayMult: 1.0 },
            { title: 'HEAVY OVERCLOCKER', desc: 'Deploys +1 extra cheater slot with rapid burst fire rates.', speedMult: 1.05, fireMult: 1.15, extraCheater: true, heatDecayMult: 1.1 },
            { title: 'BRIDGE SKIRMISHER', desc: 'High mobility rotations across center bridges and med stations.', speedMult: 1.18, fireMult: 1.02, heatDecayMult: 1.0 },
            { title: 'TELEMETRY PARANOID', desc: 'Suspicion cools down 40% slower—time your black-market exploits carefully.', speedMult: 1.04, fireMult: 1.08, heatDecayMult: 0.60 },
            { title: 'DAEMON HUNTER', desc: 'Prioritizes mid-lane pressure and high-damage railgun volleys.', speedMult: 1.08, fireMult: 1.14, heatDecayMult: 0.95 },
            { title: 'CHAMPIONSHIP DYNASTY', desc: 'Elite all-around macro, reinforced structures, and strict anti-cheat.', speedMult: 1.12, fireMult: 1.15, towerHpMult: 1.15, heatGainMult: 1.20, heatDecayMult: 0.75 }
        ];

        const PROSPECT_NAMES = [
            'KAI "ZERO"', 'NOVA_X', 'VEX', 'CIPHER', 'JINX-7', 'ECHO', 'BLITZ',
            'RAVEN', 'ORION', 'PULSE', 'SPECTRE', 'KRONOS', 'VALKYRIE', 'GLITCH'
        ];

        // --- GLOBAL GAME STATE ---
        const state = {
            difficulty: 'pro',
            onMainMenu: true,
            round: 1,
            maxRounds: 8,
            cash: 25000,
            lives: 3,
            morale: 100,
            wins: 0,
            bsCaughtCount: 0,
            illegalUsedTotal: 0,
            illegalUsedThisMatch: 0,
            nextMatchEnemyBoost: 0,
            nextMatchAllyDmgBonus: 0,
            hqTab: 'roster',
            ruleTab: 0,

            // Roster & Deck
            roster: [],
            marketPool: [],
            scoutingMarketIdx: null,
            scoutingRosterIdx: 0,
            deck: ['overclock', 'nanorepair', 'killbox', 'electrolyte'],
            drawPile: [],
            discardPile: [],
            hand: [],
            handRegenTimer: 0,
            passives: { regen_clk: 0, bio_gel: 0, bounty_net: 0, obfuscator: 0 },

            // Live Match State
            inBattle: false,
            paused: false,
            timeoutActive: false,
            timeoutCharges: 2,
            matchTime: 90.0,
            scoreAlly: 0,
            scoreEnemy: 0,
            selectedAllyIdx: -1, // -1 = entire squad
            inspectedEnemyIdx: 0,
            suspicion: 0,
            heartbeatTimer: 0,
            laserSoundTimer: 0,
            currentMap: null,
            currentPersona: RIVAL_PERSONAS[0],
            jungleBlocks: [],
            bridges: [],
            covers: [],
            towers: [],
            cores: [],
            minions: [],
            minionWaveTimer: 3.0,
            speedPads: [],
            medStations: [],
            allies: [],
            enemies: [],
            projectiles: [],
            particles: [],
            floatingTexts: [],
            railgunBeams: [],
            logs: [],
            buffs: { overclock: 0, killbox: 0, smoke: 0, illAim: 0, illGhost: 0, illStim: 0, daemonOverdrive: 0 },

            // Neutral Jungle Boss (Overlord Daemon)
            daemonBoss: null,
            daemonSpawned: false,

            // Counter-Audit Defense QTE
            counterAuditActive: false,
            counterAuditUsedThisMatch: false,
            counterAuditTimer: 3.0,
            counterAuditClicks: 0,

            // BS Modal Selection
            bsSelectedTarget: 0,
            bsSelectedCheat: 'AIMBOT',

            // Press Conference Queue
            pressQuestions: [],
            pressIdx: 0
        };

        // --- INITIALIZATION ---
        function createPlayer(name, clsName, reaction, gameSense) {
            return {
                id: 'p_' + Math.random().toString(36).slice(2, 8),
                name,
                cls: clsName,
                reaction,
                gameSense,
                tiredness: 0,
                salary: Math.round((reaction + gameSense) * 38)
            };
        }

        function initNewSeason() {
            const preset = DIFFICULTIES[state.difficulty] || DIFFICULTIES.pro;
            state.onMainMenu = false;
            document.getElementById('main-menu-view').classList.add('hidden');

            state.round = 1;
            state.cash = preset.startCash;
            state.lives = preset.lives;
            state.morale = 100;
            state.wins = 0;
            state.bsCaughtCount = 0;
            state.illegalUsedTotal = 0;
            state.nextMatchEnemyBoost = 0;
            state.nextMatchAllyDmgBonus = 0;
            state.passives = { regen_clk: 0, bio_gel: 0, bounty_net: 0, obfuscator: 0 };
            state.deck = ['overclock', 'nanorepair', 'killbox', 'electrolyte'];
            state.drawPile = [];
            state.discardPile = [];
            state.hand = [];

            state.roster = [
                createPlayer('KAI "ZERO"', 'Vanguard', 76, 82),
                createPlayer('NOVA_X', 'Striker', 86, 74),
                createPlayer('CIPHER', 'Sniper', 84, 88),
                createPlayer('ECHO', 'Tactician', 74, 85)
            ];

            generateMarketPool();
            startMatchRound();
        }

        function returnToMainMenu() {
            state.inBattle = false;
            state.paused = false;
            state.timeoutActive = false;
            state.counterAuditActive = false;
            state.onMainMenu = true;
            document.getElementById('battle-view').classList.add('hidden');
            document.getElementById('hq-view').classList.add('hidden');
            document.getElementById('hq-view').classList.remove('flex');
            document.getElementById('bs-modal').classList.add('hidden');
            document.getElementById('press-modal').classList.add('hidden');
            document.getElementById('gameover-modal').classList.add('hidden');
            document.getElementById('counter-audit-overlay').classList.add('hidden');
            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('main-menu-view').classList.remove('hidden');
        }

        function generateMarketPool() {
            state.marketPool = [];
            const clsKeys = Object.keys(CLASSES);
            for (let i = 0; i < 4; i++) {
                const name = PROSPECT_NAMES[Math.floor(Math.random() * PROSPECT_NAMES.length)] + '-' + (10 + Math.floor(Math.random() * 89));
                const cls = clsKeys[i % clsKeys.length];
                const boost = Math.min(14, state.round * 2);
                const r = Math.min(98, 64 + boost + Math.floor(Math.random() * 20));
                const g = Math.min(98, 64 + boost + Math.floor(Math.random() * 20));
                state.marketPool.push(createPlayer(name, cls, r, g));
            }
        }

        // --- STAT SCALING & DUO SYNERGY HELPERS ---
        function getLaneDuoSynergy(unit) {
            if (!state.inBattle || !state.allies) return { rangeBonus: 0, speedBonus: 0, label: '' };
            const laneAllies = state.allies.filter(a => a.hp > 0 && a.assignedLane === unit.assignedLane);
            const hasVanguard = laneAllies.some(a => a.cls === 'Vanguard');
            const hasSniper = laneAllies.some(a => a.cls === 'Sniper');
            const hasStriker = laneAllies.some(a => a.cls === 'Striker');
            const hasTactician = laneAllies.some(a => a.cls === 'Tactician');

            let rangeBonus = 0;
            let speedBonus = 0;
            let tags = [];
            if (hasVanguard && hasSniper && unit.cls === 'Sniper') {
                rangeBonus = 0.10;
                tags.push('SPOTTER +10% RNG');
            }
            if (hasStriker && hasTactician && (unit.cls === 'Striker' || unit.cls === 'Tactician')) {
                speedBonus = 0.10;
                tags.push('VANGUARD PACE +10% SPD');
            }
            return { rangeBonus, speedBonus, label: tags.join(' • ') };
        }

        function getEffectiveStats(player, tempStim = false) {
            const fatigueFactor = tempStim ? 1.0 : Math.max(0.45, 1 - (player.tiredness / 100) * 0.55);
            const moraleFactor = 0.92 + (state.morale / 100) * 0.14;
            const effReaction = Math.round(player.reaction * fatigueFactor * moraleFactor);
            const effSense = Math.round(player.gameSense * fatigueFactor * moraleFactor);

            const clsData = CLASSES[player.cls];
            const maxHp = Math.round(clsData.baseHp + effSense * 1.4);
            const moveSpeed = 0.046 + (effReaction / 100) * 0.050;
            const fireCd = Math.max(0.95, 2.45 - (effReaction / 100) * 1.15);
            const dmg = Math.round((clsData.baseDmg + effSense * 0.22) * (1 + state.nextMatchAllyDmgBonus));
            const critChance = Math.min(0.45, 0.06 + (effSense / 100) * 0.24);

            return { effReaction, effSense, maxHp, moveSpeed, fireCd, dmg, critChance, range: clsData.range };
        }

        function recalcAllyStats(unit) {
            const tempStim = state.buffs.illStim > 0;
            const st = getEffectiveStats(unit.profile, tempStim);
            const synergy = getLaneDuoSynergy(unit);
            const hpRatio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
            unit.maxHp = st.maxHp;
            if (unit.hp > 0) unit.hp = Math.min(unit.maxHp, Math.max(1, Math.round(unit.maxHp * hpRatio)));
            unit.moveSpeed = st.moveSpeed * (1 + synergy.speedBonus);
            unit.fireCd = st.fireCd;
            unit.dmg = st.dmg;
            unit.critChance = st.critChance;
            unit.range = st.range * (1 + synergy.rangeBonus);
            unit.synergyLabel = synergy.label;
        }

        // --- FLOATING COMBAT TEXT HELPER ---
        function spawnFloatingText(x, y, text, color = '#ffffff') {
            state.floatingTexts.push({
                x: x + (Math.random() - 0.5) * 0.02,
                y,
                text,
                color,
                life: 0.95,
                maxLife: 0.95
            });
            if (state.floatingTexts.length > 35) state.floatingTexts.shift();
        }

        // --- START MATCH ROUND ---
        function startMatchRound() {
            const preset = DIFFICULTIES[state.difficulty] || DIFFICULTIES.pro;
            document.getElementById('hq-view').classList.add('hidden');
            document.getElementById('hq-view').classList.remove('flex');
            document.getElementById('battle-view').classList.remove('hidden');

            state.inBattle = true;
            state.paused = false;
            state.timeoutActive = false;
            state.counterAuditActive = false;
            state.counterAuditUsedThisMatch = false;
            state.timeoutCharges = 2;
            state.matchTime = 90.0;
            state.scoreAlly = 0;
            state.scoreEnemy = 0;
            state.selectedAllyIdx = -1;
            state.inspectedEnemyIdx = 0;
            state.suspicion = 0;
            state.heartbeatTimer = 0;
            state.laserSoundTimer = 0;
            state.illegalUsedThisMatch = 0;
            state.projectiles = [];
            state.particles = [];
            state.floatingTexts = [];
            state.railgunBeams = [];
            state.logs = [];
            state.buffs = { overclock: 0, killbox: 0, smoke: 0, illAim: 0, illGhost: 0, illStim: 0, daemonOverdrive: 0 };
            state.daemonBoss = null;
            state.daemonSpawned = false;

            document.getElementById('pause-overlay').classList.add('hidden');
            document.getElementById('counter-audit-overlay').classList.add('hidden');

            // Assign Rival Coach AI Persona
            const persona = RIVAL_PERSONAS[(state.round - 1) % RIVAL_PERSONAS.length];
            state.currentPersona = persona;
            document.getElementById('rival-persona-title').textContent = persona.title;
            document.getElementById('rival-persona-desc').textContent = persona.desc;

            // Select rotating 2-Lane MOBA Map
            const mapTpl = MOBA_MAPS[(state.round - 1) % MOBA_MAPS.length];
            state.currentMap = mapTpl;
            state.jungleBlocks = mapTpl.jungleBlocks.map(b => ({ ...b }));
            state.bridges = [...mapTpl.bridges];
            state.covers = mapTpl.covers.map(c => ({ ...c, hp: 360, maxHp: 360 }));
            const towerMult = persona.towerHpMult || 1.0;
            state.towers = mapTpl.towers.map(t => ({
                ...t,
                hp: t.team === -1 ? Math.round(t.hp * towerMult) : t.hp,
                maxHp: t.team === -1 ? Math.round(t.maxHp * towerMult) : t.maxHp,
                turretCd: 1.4
            }));
            state.cores = [
                { id: 'CORE_ALLY', code: 'ALLY CORE', team: 1, x: 0.07, y: 0.50, hp: 1600, maxHp: 1600, turretCd: 1.3 },
                { id: 'CORE_RIVAL', code: 'RIVAL CORE', team: -1, x: 0.93, y: 0.50, hp: 1600, maxHp: 1600, turretCd: 1.3 }
            ];
            state.minions = [];
            state.minionWaveTimer = 2.0;
            state.speedPads = mapTpl.speedPads.map(p => ({ ...p }));
            state.medStations = mapTpl.medStations.map(m => ({ ...m, active: true, respawnTimer: 0 }));

            // Deploy exact contracted roster count (1 to 4) split across Top & Bottom Lanes
            state.allies = state.roster.map((player, idx) => {
                const isTop = idx % 2 === 0;
                const laneY = isTop ? (idx === 0 ? 0.19 : 0.28) : (idx === 1 ? 0.72 : 0.81);
                const st = getEffectiveStats(player, false);
                return {
                    idx,
                    isAlly: true,
                    profile: player,
                    name: player.name,
                    cls: player.cls,
                    assignedLane: isTop ? 'TOP' : 'BOT',
                    x: 0.11,
                    y: laneY,
                    targetX: null,
                    targetY: null,
                    focusEnemyIdx: null,
                    focusTowerId: null,
                    stance: 'ATTACK',
                    hp: st.maxHp,
                    maxHp: st.maxHp,
                    moveSpeed: st.moveSpeed,
                    fireCd: st.fireCd,
                    dmg: st.dmg,
                    critChance: st.critChance,
                    range: st.range,
                    attackTimer: 0.5 + idx * 0.25,
                    healPulseTimer: 4.5,
                    ultCharge: 35,
                    aegisTimer: 0,
                    synergyLabel: '',
                    deaths: 0,
                    respawnTimer: 0,
                    respawnMax: 12.0,
                    speedBoostTimer: 0,
                    stunTimer: 0,
                    slowTimer: 0
                };
            });
            state.allies.forEach(a => recalcAllyStats(a));

            // Generate 4 Rival Units split across Top & Bottom Lanes
            const rivalName = RIVAL_TEAMS[(state.round - 1) % RIVAL_TEAMS.length];
            document.getElementById('match-opponent-name').textContent = `VS. ${rivalName} (R${state.round})`;
            document.getElementById('arena-map-name').textContent = `MAP: ${mapTpl.name}`;

            const enemyClasses = ['Vanguard', 'Striker', 'Sniper', 'Tactician'];
            const cheaterSlot1 = Math.floor(Math.random() * 4);
            const cheaterSlot2 = (state.round >= 4 || persona.extraCheater) && Math.random() < 0.65 ? (cheaterSlot1 + 2) % 4 : -1;

            state.enemies = enemyClasses.map((cls, idx) => {
                const isTop = idx % 2 === 0;
                const laneY = isTop ? (idx === 0 ? 0.19 : 0.28) : (idx === 1 ? 0.72 : 0.81);
                const scale = 1 + (state.round - 1) * preset.enemyScaleStep + state.nextMatchEnemyBoost;
                const clsData = CLASSES[cls];
                let cheat = null;
                if (idx === cheaterSlot1 || idx === cheaterSlot2) {
                    cheat = CHEAT_TYPES[Math.floor(Math.random() * CHEAT_TYPES.length)].id;
                }
                return {
                    idx,
                    isAlly: false,
                    code: `E${idx + 1}`,
                    name: `${rivalName.split(' ')[0]}_0${idx + 1}`,
                    cls,
                    cheat,
                    assignedLane: isTop ? 'TOP' : 'BOT',
                    x: 0.89,
                    y: laneY,
                    hp: Math.round(clsData.baseHp * scale),
                    maxHp: Math.round(clsData.baseHp * scale),
                    moveSpeed: (0.048 + Math.random() * 0.022) * (1 + (state.round - 1) * 0.02) * (persona.speedMult || 1.0),
                    fireCd: Math.max(1.0, (1.85 - state.round * 0.05) / (persona.fireMult || 1.0)),
                    dmg: Math.round(clsData.baseDmg * scale),
                    range: clsData.range,
                    attackTimer: 0.6 + idx * 0.25,
                    healPulseTimer: 5.0,
                    regenParticleTimer: 0,
                    deaths: 0,
                    respawnTimer: 0,
                    respawnMax: 12.0,
                    speedBoostTimer: 0,
                    stunTimer: 0,
                    slowTimer: 0
                };
            });

            state.nextMatchEnemyBoost = 0;
            state.nextMatchAllyDmgBonus = 0;

            if (!Array.isArray(state.deck) || state.deck.length === 0) {
                state.deck = ['overclock', 'nanorepair', 'killbox', 'electrolyte'];
            }
            state.drawPile = [...state.deck];
            shuffleArray(state.drawPile);
            state.discardPile = [];
            state.hand = [];
            state.handRegenTimer = 0;

            for (let i = 0; i < 3; i++) {
                drawCardIntoHand();
            }

            spawnMinionWave();
            addBattleLog('SYSTEM', `Round ${state.round} live on ${mapTpl.name}. Overlord Daemon spawns at center at 60.0s!`, 'text-cyan-400');
            if (state.difficulty === 'underground') {
                addBattleLog('MODIFIER', 'Fog of War active: Opposite lane rivals masked without ally vision.', 'text-amber-300');
            }
            renderStrategyHand();
            updateAllHUD();
        }

        function spawnMinionWave() {
            AudioEngine.minionWave();
            const waveScale = 1 + (state.round - 1) * 0.08;
            const allyDaemonBonus = state.buffs.daemonOverdrive > 0 ? 1.35 : 1.0;
            ['TOP', 'BOT'].forEach(lane => {
                const baseY = lane === 'TOP' ? 0.23 : 0.77;
                for (let i = 0; i < 2; i++) {
                    const offsetY = (i === 0 ? -0.025 : 0.025);
                    state.minions.push({
                        team: 1,
                        lane,
                        x: 0.12 - i * 0.02,
                        y: baseY + offsetY,
                        hp: Math.round(130 * waveScale * allyDaemonBonus),
                        maxHp: Math.round(130 * waveScale * allyDaemonBonus),
                        dmg: Math.round(11 * waveScale * allyDaemonBonus),
                        range: 0.12,
                        moveSpeed: 0.052,
                        attackTimer: 0.4 + i * 0.2
                    });
                    state.minions.push({
                        team: -1,
                        lane,
                        x: 0.88 + i * 0.02,
                        y: baseY + offsetY,
                        hp: Math.round(130 * waveScale),
                        maxHp: Math.round(130 * waveScale),
                        dmg: Math.round(11 * waveScale),
                        range: 0.12,
                        moveSpeed: 0.052,
                        attackTimer: 0.4 + i * 0.2
                    });
                }
            });
        }

        function isCoreExposed(team) {
            return state.towers.some(t => t.team === team && t.hp <= 0);
        }

        function shuffleArray(arr) {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        }

        function drawCardIntoHand() {
            if (state.hand.length >= 3) return false;
            if (!Array.isArray(state.deck) || state.deck.length === 0) {
                state.deck = ['overclock', 'nanorepair', 'killbox', 'electrolyte'];
            }
            if (!Array.isArray(state.drawPile) || state.drawPile.length === 0) {
                if (Array.isArray(state.discardPile) && state.discardPile.length > 0) {
                    state.drawPile = [...state.discardPile];
                    state.discardPile = [];
                } else {
                    state.drawPile = [...state.deck];
                }
                shuffleArray(state.drawPile);
            }
            const nextCardId = state.drawPile.pop();
            if (nextCardId && ALL_CARD_MAP[nextCardId]) {
                state.hand.push(nextCardId);
                return true;
            }
            return false;
        }

        function getCardRegenDuration() {
            return Math.max(4.5, 10.0 - state.passives.regen_clk * 1.5);
        }

        // --- CLASS ULTIMATE ABILITIES ([F] HOTKEY OR ROSTER BUTTON) ---
        function triggerUnitUltimate(idx) {
            if (!state.inBattle || state.paused || state.timeoutActive || state.counterAuditActive) return;
            const u = state.allies[idx];
            if (!u || u.hp <= 0 || u.ultCharge < 100) return;

            u.ultCharge = 0;
            AudioEngine.ultimate();

            if (u.cls === 'Vanguard') {
                u.aegisTimer = 3.5;
                spawnParticles(u.x, u.y, '#38bdf8', 18);
                spawnFloatingText(u.x, u.y - 0.04, 'AEGIS FIREWALL!', '#38bdf8');
                addBattleLog('ULTIMATE', `${u.name} deployed Aegis Firewall (blocks projectiles for 3.5s)!`, 'text-sky-300');
            } else if (u.cls === 'Striker') {
                let dashTarget = null;
                if (u.focusEnemyIdx !== null && state.enemies[u.focusEnemyIdx] && state.enemies[u.focusEnemyIdx].hp > 0) {
                    dashTarget = state.enemies[u.focusEnemyIdx];
                } else {
                    dashTarget = findNearestTarget(u, state.enemies);
                }
                const dirX = dashTarget ? (dashTarget.x - u.x) : 1;
                const dirY = dashTarget ? (dashTarget.y - u.y) : 0;
                const dist = Math.max(0.001, Math.hypot(dirX, dirY));
                const step = Math.min(0.14, dist * 0.75);
                spawnParticles(u.x, u.y, '#34d399', 14);
                moveUnitWithObstacles(u, u.x + (dirX / dist) * step, u.y + (dirY / dist) * step, step);
                u.attackTimer = 0;
                spawnParticles(u.x, u.y, '#34d399', 14);
                spawnFloatingText(u.x, u.y - 0.04, 'PHASE DASH!', '#34d399');
                addBattleLog('ULTIMATE', `${u.name} executed Phase Dash & reset attack cooldown!`, 'text-emerald-300');
            } else if (u.cls === 'Sniper') {
                let target = null;
                if (u.focusEnemyIdx !== null && state.enemies[u.focusEnemyIdx] && state.enemies[u.focusEnemyIdx].hp > 0) {
                    target = state.enemies[u.focusEnemyIdx];
                } else {
                    target = findNearestTarget(u, state.enemies) || (state.daemonBoss && state.daemonBoss.hp > 0 ? state.daemonBoss : null);
                }
                const ang = target ? Math.atan2(target.y - u.y, target.x - u.x) : 0;
                const endX = Math.max(0.02, Math.min(0.98, u.x + Math.cos(ang) * 0.75));
                const endY = Math.max(0.04, Math.min(0.96, u.y + Math.sin(ang) * 0.75));
                state.railgunBeams.push({ x1: u.x, y1: u.y, x2: endX, y2: endY, life: 0.45 });

                const pierceDmg = Math.round(u.dmg * 2.2);
                const hitPool = [...state.enemies, ...(state.daemonBoss && state.daemonBoss.hp > 0 ? [state.daemonBoss] : [])];
                hitPool.forEach(en => {
                    if (en.hp <= 0) return;
                    const d = pointToSegmentDist(en.x, en.y, u.x, u.y, endX, endY);
                    if (d < 0.045) {
                        en.hp = Math.max(0, en.hp - pierceDmg);
                        spawnParticles(en.x, en.y, '#f472b6', 14);
                        spawnFloatingText(en.x, en.y - 0.04, `PIERCE -${pierceDmg}!`, '#f472b6');
                        if (en === state.daemonBoss && en.hp <= 0) handleDaemonDefeated(true);
                        else if (en !== state.daemonBoss && en.hp <= 0) handleUnitDowned(en, false);
                    }
                });
                addBattleLog('ULTIMATE', `${u.name} fired Railgun Piercer through cover barriers!`, 'text-pink-300');
            } else if (u.cls === 'Tactician') {
                const burstHeal = 140 + Math.round(u.profile.gameSense * 0.5);
                state.allies.forEach(a => {
                    if (a.hp > 0) {
                        a.hp = Math.min(a.maxHp, a.hp + burstHeal);
                        a.slowTimer = 0;
                        a.stunTimer = 0;
                        spawnParticles(a.x, a.y, '#fbbf24', 12);
                        spawnFloatingText(a.x, a.y - 0.04, `+${burstHeal} CLEANSE`, '#fbbf24');
                    }
                });
                addBattleLog('ULTIMATE', `${u.name} triggered Nano-Overdrive (+${burstHeal} AoE Heal & Cleanse)!`, 'text-amber-300');
            }

            updateAllHUD();
        }

        function pointToSegmentDist(px, py, x1, y1, x2, y2) {
            const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
            if (l2 === 0) return Math.hypot(px - x1, py - y1);
            let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
            t = Math.max(0, Math.min(1, t));
            return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
        }

        // --- SCROLLABLE FIXED-HEIGHT COMMS FEED ---
        function addBattleLog(tag, msg, colorClass = 'text-slate-300') {
            state.logs.push({ tag, msg, colorClass, time: state.matchTime.toFixed(1) });
            if (state.logs.length > 60) state.logs.shift();
            const feed = document.getElementById('battle-log-feed');
            if (!feed) return;

            const wasAtBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 28;
            feed.innerHTML = state.logs.map(l => `
                <div class="leading-snug border-b border-slate-900/90 pb-0.5">
                    <span class="text-slate-500">[${l.time}s]</span>
                    <span class="font-bold ${l.colorClass}">[${l.tag}]</span>
                    <span class="text-slate-300">${l.msg}</span>
                </div>
            `).join('');

            if (wasAtBottom) {
                feed.scrollTop = feed.scrollHeight;
            }
        }

        function showToast(title, body, borderCol = 'border-cyan-500') {
            const box = document.getElementById('toast-box');
            const el = document.createElement('div');
            el.className = `bg-slate-900/95 border-l-4 ${borderCol} border border-slate-700 rounded-lg p-3 shadow-xl text-xs transition-all duration-300`;
            el.innerHTML = `<div class="font-bold text-white">${title}</div><div class="text-slate-300 mt-0.5">${body}</div>`;
            box.appendChild(el);
            setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3400);
        }

        // --- 2-LANE BRIDGE NAVIGATION HELPER ---
        function getLaneRoutedWaypoint(unit, goalX, goalY) {
            const unitInTop = unit.y < 0.40;
            const unitInBot = unit.y > 0.60;
            const goalInTop = goalY < 0.40;
            const goalInBot = goalY > 0.60;

            if ((unitInTop && goalInBot) || (unitInBot && goalInTop)) {
                let bestBridge = state.bridges[0] || 0.50;
                let bestDist = 999;
                for (const bx of state.bridges) {
                    const d = Math.abs(unit.x - bx) + Math.abs(goalX - bx);
                    if (d < bestDist) {
                        bestDist = d;
                        bestBridge = bx;
                    }
                }
                if (Math.abs(unit.x - bestBridge) > 0.03) {
                    return { x: bestBridge, y: unitInTop ? 0.36 : 0.64 };
                }
                return { x: bestBridge, y: goalInBot ? 0.64 : 0.36 };
            }
            return { x: goalX, y: goalY };
        }

        // --- FOG OF WAR VISIBILITY CHECK (HIGH-STAKES UNDERGROUND) ---
        function isEnemyVisibleInFog(enemy) {
            if (state.difficulty !== 'underground') return true;
            const eInTop = enemy.y < 0.50;
            // Check ally units, standing ally towers, or ally minions in same lane or within vision radius
            for (const a of state.allies) {
                if (a.hp > 0) {
                    if ((a.y < 0.50) === eInTop) return true;
                    if (Math.hypot(a.x - enemy.x, a.y - enemy.y) < 0.24) return true;
                }
            }
            for (const t of state.towers) {
                if (t.team === 1 && t.hp > 0 && (t.y < 0.50) === eInTop) return true;
            }
            for (const m of state.minions) {
                if (m.team === 1 && m.hp > 0 && (m.y < 0.50) === eInTop) return true;
            }
            return false;
        }

        // --- NEUTRAL BOSS (OVERLORD DAEMON) HANDLER ---
        function handleDaemonDefeated(byAlly) {
            if (!state.daemonBoss) return;
            AudioEngine.towerDestroy();
            spawnParticles(0.50, 0.50, '#a855f7', 30);
            if (byAlly) {
                state.scoreAlly += 250;
                state.buffs.daemonOverdrive = 12.0;
                spawnFloatingText(0.50, 0.46, 'DAEMON SLAIN! +250 PTS', '#c084fc');
                addBattleLog('BOSS SLAIN', 'OVERLORD DAEMON DEFEATED! +250 PTS & 12s Daemon Overdrive (+25% DMG)!', 'text-purple-300');
            } else {
                state.scoreEnemy += 250;
                spawnFloatingText(0.50, 0.46, 'RIVALS CLAIMED DAEMON!', '#fb7185');
                addBattleLog('WARNING', 'Rivals landed the killing blow on Overlord Daemon (+250 PTS)!', 'text-rose-400');
            }
            state.daemonBoss = null;
        }

        // --- SIMULATION UPDATE STEP ---
        function updateBattleSimulation(dt) {
            if (!state.inBattle || state.paused || state.timeoutActive) return;

            // Counter-Audit Defense QTE Countdown
            if (state.counterAuditActive) {
                state.counterAuditTimer -= dt;
                const pct = Math.max(0, (state.counterAuditTimer / 3.0) * 100);
                document.getElementById('counter-audit-timer-bar').style.width = `${pct}%`;
                document.getElementById('counter-audit-progress').textContent = `LOGS WIPED: ${state.counterAuditClicks} / 6 (${Math.max(0, state.counterAuditTimer).toFixed(1)}s)`;
                if (state.counterAuditTimer <= 0) {
                    state.counterAuditActive = false;
                    document.getElementById('counter-audit-overlay').classList.add('hidden');
                    triggerRivalCounterBS();
                }
                return;
            }

            state.matchTime = Math.max(0, state.matchTime - dt);
            if (state.matchTime <= 0) {
                concludeMatch(state.scoreAlly >= state.scoreEnemy, false);
                return;
            }

            // Spawn Neutral Jungle Boss (Overlord Daemon) at 60.0s mark
            if (!state.daemonSpawned && state.matchTime <= 60.0) {
                state.daemonSpawned = true;
                const bossHp = Math.round(1400 * (1 + (state.round - 1) * 0.1));
                state.daemonBoss = {
                    id: 'OVERLORD_DAEMON',
                    code: 'OVERLORD DAEMON',
                    x: 0.50,
                    y: 0.50,
                    hp: bossHp,
                    maxHp: bossHp,
                    attackTimer: 1.5
                };
                AudioEngine.ultimate();
                spawnParticles(0.50, 0.50, '#a855f7', 24);
                addBattleLog('JUNGLE BOSS', 'OVERLORD DAEMON spawned at center intersection! Slay for +250 PTS & Overdrive!', 'text-purple-400');
            }

            // Heartbeat pulse when Rival Suspicion > 75%
            if (state.suspicion > 75) {
                state.heartbeatTimer -= dt;
                if (state.heartbeatTimer <= 0) {
                    state.heartbeatTimer = 1.1;
                    AudioEngine.heartbeat();
                }
            }

            if (state.laserSoundTimer > 0) state.laserSoundTimer -= dt;

            // Decay active card buffs
            Object.keys(state.buffs).forEach(k => {
                if (state.buffs[k] > 0) state.buffs[k] = Math.max(0, state.buffs[k] - dt);
            });

            // Decay Railgun beams & Floating Combat Texts
            for (let i = state.railgunBeams.length - 1; i >= 0; i--) {
                state.railgunBeams[i].life -= dt;
                if (state.railgunBeams[i].life <= 0) state.railgunBeams.splice(i, 1);
            }
            for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
                const ft = state.floatingTexts[i];
                ft.y -= dt * 0.035;
                ft.life -= dt;
                if (ft.life <= 0) state.floatingTexts.splice(i, 1);
            }

            // Regenerate Strategy Hand up to 3 cards
            if (state.hand.length < 3) {
                const regenDur = getCardRegenDuration();
                state.handRegenTimer += dt;
                if (state.handRegenTimer >= regenDur) {
                    state.handRegenTimer = 0;
                    if (drawCardIntoHand()) {
                        renderStrategyHand();
                        updateAllHUD();
                    }
                }
            } else {
                state.handRegenTimer = 0;
            }

            // Cool down rival suspicion slowly (modified by Rival Coach AI Persona)
            if (state.suspicion > 0) {
                const decayMult = state.currentPersona.heatDecayMult || 1.0;
                state.suspicion = Math.max(0, state.suspicion - dt * 1.4 * decayMult);
            }

            // Update Overlord Daemon Boss attacks
            if (state.daemonBoss && state.daemonBoss.hp > 0) {
                const boss = state.daemonBoss;
                boss.attackTimer -= dt;
                if (boss.attackTimer <= 0) {
                    const nearbyUnits = [...state.allies, ...state.enemies].filter(u => u.hp > 0 && Math.hypot(u.x - boss.x, u.y - boss.y) <= 0.16);
                    if (nearbyUnits.length > 0) {
                        boss.attackTimer = 1.6;
                        const target = nearbyUnits[0];
                        const dist = Math.max(0.001, Math.hypot(target.x - boss.x, target.y - boss.y));
                        state.projectiles.push({
                            x: boss.x, y: boss.y,
                            vx: ((target.x - boss.x) / dist) * 0.42,
                            vy: ((target.y - boss.y) / dist) * 0.42,
                            dmg: 34, isCrit: false, fromAlly: false, fromBoss: true, ignoresCover: false,
                            color: '#c084fc', life: 0.85
                        });
                    }
                }
            }

            // Periodic Cyber-Minion Wave Spawner
            state.minionWaveTimer -= dt;
            if (state.minionWaveTimer <= 0) {
                state.minionWaveTimer = 18.0;
                spawnMinionWave();
                addBattleLog('WAVES', 'Cyber-Minion reinforcements deployed in Top & Bot lanes.', 'text-slate-400');
            }

            // Update Cyber-Minions
            for (let i = state.minions.length - 1; i >= 0; i--) {
                const m = state.minions[i];
                if (m.hp <= 0) {
                    state.minions.splice(i, 1);
                    continue;
                }
                const isAllyM = m.team === 1;
                const oppMinions = state.minions.filter(o => o.team !== m.team && o.hp > 0);
                const oppUnits = isAllyM ? state.enemies : state.allies;
                const oppTowers = state.towers.filter(t => t.team !== m.team && t.hp > 0 && t.lane === m.lane);
                const oppCore = state.cores.find(c => c.team !== m.team && c.hp > 0 && isCoreExposed(c.team));

                let target = findNearestTarget(m, oppMinions);
                if (!target || Math.hypot(target.x - m.x, target.y - m.y) > 0.16) {
                    const unitCand = findNearestTarget(m, oppUnits);
                    if (unitCand && Math.hypot(unitCand.x - m.x, unitCand.y - m.y) <= 0.16) {
                        target = unitCand;
                    } else if (oppTowers.length > 0) {
                        target = oppTowers[0];
                    } else if (oppCore) {
                        target = oppCore;
                    }
                }

                const goalX = target ? target.x : (isAllyM ? 0.90 : 0.10);
                const goalY = target ? target.y : (m.lane === 'TOP' ? 0.23 : 0.77);

                if (!target || Math.hypot(goalX - m.x, goalY - m.y) > m.range * 0.85) {
                    const routed = getLaneRoutedWaypoint(m, goalX, goalY);
                    moveUnitWithObstacles(m, routed.x, routed.y, m.moveSpeed * dt);
                }

                m.attackTimer -= dt;
                if (target && m.attackTimer <= 0 && Math.hypot(target.x - m.x, target.y - m.y) <= m.range) {
                    m.attackTimer = 1.25;
                    const dist = Math.max(0.001, Math.hypot(target.x - m.x, target.y - m.y));
                    state.projectiles.push({
                        x: m.x, y: m.y,
                        vx: ((target.x - m.x) / dist) * 0.42,
                        vy: ((target.y - m.y) / dist) * 0.42,
                        dmg: m.dmg, isCrit: false, fromAlly: isAllyM, ignoresCover: false,
                        color: isAllyM ? '#7dd3fc' : '#fda4af', life: 0.75
                    });
                }
            }

            // Update 2-Lane MOBA Destructible Siege Towers
            state.towers.forEach(tower => {
                if (tower.hp <= 0) return;

                if (tower.team === 1) {
                    state.scoreAlly += dt * 4.5;
                    tower.turretCd -= dt;
                    if (tower.turretCd <= 0) {
                        const enemyMinions = state.minions.filter(m => m.team === -1 && m.hp > 0);
                        const mTarget = findNearestTarget(tower, enemyMinions);
                        const target = (mTarget && Math.hypot(mTarget.x - tower.x, mTarget.y - tower.y) <= 0.17)
                            ? mTarget
                            : findNearestTarget(tower, state.enemies);
                        if (target && Math.hypot(target.x - tower.x, target.y - tower.y) <= 0.17) {
                            tower.turretCd = 1.55;
                            const dist = Math.max(0.001, Math.hypot(target.x - tower.x, target.y - tower.y));
                            state.projectiles.push({
                                x: tower.x, y: tower.y,
                                vx: ((target.x - tower.x) / dist) * 0.44,
                                vy: ((target.y - tower.y) / dist) * 0.44,
                                dmg: 26, isCrit: false, fromAlly: true, ignoresCover: false, color: '#38bdf8', life: 0.9
                            });
                        }
                    }
                } else {
                    state.scoreEnemy += dt * 4.5;
                    tower.turretCd -= dt;
                    if (tower.turretCd <= 0) {
                        const allyMinions = state.minions.filter(m => m.team === 1 && m.hp > 0);
                        const mTarget = findNearestTarget(tower, allyMinions);
                        const target = (mTarget && Math.hypot(mTarget.x - tower.x, mTarget.y - tower.y) <= 0.17)
                            ? mTarget
                            : findNearestTarget(tower, state.allies);
                        if (target && Math.hypot(target.x - tower.x, target.y - tower.y) <= 0.17) {
                            tower.turretCd = 1.55;
                            const dist = Math.max(0.001, Math.hypot(target.x - tower.x, target.y - tower.y));
                            state.projectiles.push({
                                x: tower.x, y: tower.y,
                                vx: ((target.x - tower.x) / dist) * 0.44,
                                vy: ((target.y - tower.y) / dist) * 0.44,
                                dmg: 26, isCrit: false, fromAlly: false, ignoresCover: false, color: '#fb7185', life: 0.9
                            });
                        }
                    }
                }
            });

            // Update Main Core Nexuses
            state.cores.forEach(core => {
                if (core.hp <= 0 || !isCoreExposed(core.team)) return;
                core.turretCd -= dt;
                if (core.turretCd <= 0) {
                    const foes = core.team === 1
                        ? [...state.minions.filter(m => m.team === -1 && m.hp > 0), ...state.enemies]
                        : [...state.minions.filter(m => m.team === 1 && m.hp > 0), ...state.allies];
                    const target = findNearestTarget(core, foes);
                    if (target && Math.hypot(target.x - core.x, target.y - core.y) <= 0.19) {
                        core.turretCd = 1.25;
                        const dist = Math.max(0.001, Math.hypot(target.x - core.x, target.y - core.y));
                        state.projectiles.push({
                            x: core.x, y: core.y,
                            vx: ((target.x - core.x) / dist) * 0.46,
                            vy: ((target.y - core.y) / dist) * 0.46,
                            dmg: 32, isCrit: false, fromAlly: core.team === 1, ignoresCover: false,
                            color: core.team === 1 ? '#22d3ee' : '#fb7185', life: 0.95
                        });
                    }
                }
            });

            // Update Med Stations
            state.medStations.forEach(med => {
                if (!med.active) {
                    med.respawnTimer -= dt;
                    if (med.respawnTimer <= 0) med.active = true;
                } else {
                    const allLiving = [...state.allies, ...state.enemies].filter(u => u.hp > 0 && u.hp < u.maxHp);
                    for (const u of allLiving) {
                        if (Math.hypot(u.x - med.x, u.y - med.y) < 0.042) {
                            u.hp = Math.min(u.maxHp, u.hp + 175);
                            med.active = false;
                            med.respawnTimer = 12.0;
                            spawnParticles(med.x, med.y, '#10b981', 12);
                            spawnFloatingText(u.x, u.y - 0.03, '+175 MED', '#10b981');
                            break;
                        }
                    }
                }
            });

            // Update Allies
            const fatigueScale = Math.max(0.4, 1 - state.passives.bio_gel * 0.15);
            state.allies.forEach(ally => {
                if (ally.hp <= 0) {
                    ally.respawnTimer -= dt;
                    if (ally.respawnTimer <= 0) {
                        const isTop = ally.assignedLane === 'TOP';
                        ally.hp = ally.maxHp;
                        ally.x = 0.11;
                        ally.y = isTop ? 0.22 : 0.78;
                        ally.targetX = null;
                        ally.targetY = null;
                        addBattleLog('RESPAWN', `${ally.name} deployed back to ${ally.assignedLane} lane!`, 'text-cyan-300');
                    }
                    return;
                }

                ally.profile.tiredness = Math.min(100, ally.profile.tiredness + dt * 0.48 * fatigueScale);
                ally.ultCharge = Math.min(100, (ally.ultCharge || 0) + dt * 3.8);
                recalcAllyStats(ally);

                if (ally.aegisTimer > 0) ally.aegisTimer -= dt;
                if (ally.speedBoostTimer > 0) ally.speedBoostTimer -= dt;
                if (ally.slowTimer > 0) ally.slowTimer -= dt;

                state.speedPads.forEach(pad => {
                    if (Math.hypot(ally.x - pad.x, ally.y - pad.y) <= pad.r) {
                        ally.speedBoostTimer = 2.5;
                    }
                });

                if (state.buffs.illGhost > 0) {
                    ally.hp = Math.min(ally.maxHp, ally.hp + 65 * dt);
                }

                if (ally.cls === 'Tactician') {
                    ally.healPulseTimer -= dt;
                    if (ally.healPulseTimer <= 0) {
                        ally.healPulseTimer = 4.2;
                        const healAmt = 55 + Math.round(ally.profile.gameSense * 0.35);
                        state.allies.forEach(teammate => {
                            if (teammate.hp > 0 && teammate.hp < teammate.maxHp && Math.hypot(teammate.x - ally.x, teammate.y - ally.y) < 0.24) {
                                teammate.hp = Math.min(teammate.maxHp, teammate.hp + healAmt);
                                spawnFloatingText(teammate.x, teammate.y - 0.03, `+${healAmt}`, '#34d399');
                            }
                        });
                        spawnParticles(ally.x, ally.y, '#fbbf24', 10);
                    }
                }

                let speedMult = 1.0;
                if (state.buffs.overclock > 0) speedMult += 0.30;
                if (state.buffs.illStim > 0) speedMult += 0.60;
                if (ally.speedBoostTimer > 0) speedMult += 0.45;
                if (ally.slowTimer > 0) speedMult *= 0.60;
                const curSpeed = ally.moveSpeed * speedMult;

                let goalX = ally.x;
                let goalY = ally.y;

                if (ally.focusEnemyIdx !== null) {
                    const fEnemy = state.enemies[ally.focusEnemyIdx];
                    if (!fEnemy || fEnemy.hp <= 0) ally.focusEnemyIdx = null;
                }
                if (ally.focusTowerId !== null) {
                    const fStructure = [...state.towers, ...state.cores, ...(state.daemonBoss ? [state.daemonBoss] : [])].find(t => t.id === ally.focusTowerId);
                    if (!fStructure || fStructure.hp <= 0) ally.focusTowerId = null;
                }

                if (ally.targetX !== null && ally.targetY !== null) {
                    goalX = ally.targetX;
                    goalY = ally.targetY;
                    if (Math.hypot(goalX - ally.x, goalY - ally.y) < 0.015) {
                        ally.targetX = null;
                        ally.targetY = null;
                    }
                } else if (ally.focusEnemyIdx !== null && state.enemies[ally.focusEnemyIdx]) {
                    const targetE = state.enemies[ally.focusEnemyIdx];
                    const d = Math.hypot(targetE.x - ally.x, targetE.y - ally.y);
                    if (d > ally.range * 0.85) {
                        goalX = targetE.x;
                        goalY = targetE.y;
                    }
                } else if (ally.focusTowerId !== null) {
                    const targetT = [...state.towers, ...state.cores, ...(state.daemonBoss ? [state.daemonBoss] : [])].find(t => t.id === ally.focusTowerId);
                    if (targetT && targetT.hp > 0) {
                        const d = Math.hypot(targetT.x - ally.x, targetT.y - ally.y);
                        if (d > ally.range * 0.85) {
                            goalX = targetT.x;
                            goalY = targetT.y;
                        }
                    }
                } else {
                    const isTop = ally.assignedLane === 'TOP';
                    const laneY = isTop ? (ally.idx === 0 ? 0.19 : 0.28) : (ally.idx === 1 ? 0.72 : 0.81);
                    if (ally.stance === 'RETREAT') {
                        goalX = 0.11;
                        goalY = laneY;
                    } else if (ally.stance === 'PUSH') {
                        const laneTowers = state.towers.filter(t => t.team === -1 && t.hp > 0 && t.lane === ally.assignedLane);
                        const rivalCore = state.cores.find(c => c.team === -1 && c.hp > 0 && isCoreExposed(-1));
                        const nextObj = laneTowers[0] || rivalCore || state.towers.find(t => t.team === -1 && t.hp > 0);
                        if (nextObj) {
                            if (Math.hypot(nextObj.x - ally.x, nextObj.y - ally.y) > ally.range * 0.85) {
                                goalX = nextObj.x;
                                goalY = nextObj.y;
                            }
                        } else {
                            goalX = 0.80;
                            goalY = laneY;
                        }
                    } else if (ally.stance === 'ATTACK') {
                        const nearest = findNearestTarget(ally, state.enemies);
                        if (nearest && Math.hypot(nearest.x - ally.x, nearest.y - ally.y) < 0.36) {
                            if (Math.hypot(nearest.x - ally.x, nearest.y - ally.y) > ally.range * 0.85) {
                                goalX = nearest.x;
                                goalY = nearest.y;
                            }
                        } else {
                            const laneTowers = state.towers.filter(t => t.team === -1 && t.hp > 0 && t.lane === ally.assignedLane);
                            const rivalCore = state.cores.find(c => c.team === -1 && c.hp > 0 && isCoreExposed(-1));
                            const nextObj = laneTowers[0] || rivalCore || state.towers.find(t => t.team === -1 && t.hp > 0);
                            if (nextObj && Math.hypot(nextObj.x - ally.x, nextObj.y - ally.y) > ally.range * 0.85) {
                                goalX = nextObj.x;
                                goalY = nextObj.y;
                            }
                        }
                    }
                }

                const routed = getLaneRoutedWaypoint(ally, goalX, goalY);
                moveUnitWithObstacles(ally, routed.x, routed.y, curSpeed * dt);

                let fireMult = 1.0;
                if (state.buffs.overclock > 0) fireMult += 0.30;
                if (state.buffs.illStim > 0) fireMult += 0.60;
                ally.attackTimer -= dt * fireMult;

                if (ally.attackTimer <= 0) {
                    let target = null;
                    if (ally.focusEnemyIdx !== null && state.enemies[ally.focusEnemyIdx] && state.enemies[ally.focusEnemyIdx].hp > 0) {
                        const fTarget = state.enemies[ally.focusEnemyIdx];
                        if (Math.hypot(fTarget.x - ally.x, fTarget.y - ally.y) <= ally.range) {
                            target = fTarget;
                        }
                    }
                    if (!target && ally.focusTowerId !== null) {
                        const fStruct = [...state.towers, ...state.cores, ...(state.daemonBoss ? [state.daemonBoss] : [])].find(t => t.id === ally.focusTowerId && t.hp > 0);
                        if (fStruct && Math.hypot(fStruct.x - ally.x, fStruct.y - ally.y) <= ally.range) {
                            target = fStruct;
                        }
                    }
                    if (!target) {
                        const cand = findNearestTarget(ally, state.enemies);
                        if (cand && Math.hypot(cand.x - ally.x, cand.y - ally.y) <= ally.range) {
                            target = cand;
                        }
                    }
                    if (!target && state.daemonBoss && state.daemonBoss.hp > 0) {
                        if (Math.hypot(state.daemonBoss.x - ally.x, state.daemonBoss.y - ally.y) <= ally.range) {
                            target = state.daemonBoss;
                        }
                    }
                    if (!target) {
                        const enemyStructs = [
                            ...state.towers.filter(t => t.team === -1 && t.hp > 0),
                            ...state.cores.filter(c => c.team === -1 && c.hp > 0 && isCoreExposed(-1))
                        ];
                        const candStruct = findNearestTarget(ally, enemyStructs);
                        if (candStruct && Math.hypot(candStruct.x - ally.x, candStruct.y - ally.y) <= ally.range) {
                            target = candStruct;
                        }
                    }
                    if (!target) {
                        const enemyMinions = state.minions.filter(m => m.team === -1 && m.hp > 0);
                        const candMinion = findNearestTarget(ally, enemyMinions);
                        if (candMinion && Math.hypot(candMinion.x - ally.x, candMinion.y - ally.y) <= ally.range) {
                            target = candMinion;
                        }
                    }
                    if (target) {
                        ally.attackTimer = ally.fireCd;
                        ally.ultCharge = Math.min(100, (ally.ultCharge || 0) + 9);
                        fireProjectile(ally, target, true);
                    }
                }
            });

            // Update Enemies
            state.enemies.forEach(enemy => {
                if (enemy.hp <= 0) {
                    enemy.respawnTimer -= dt;
                    if (enemy.respawnTimer <= 0) {
                        const isTop = enemy.assignedLane === 'TOP';
                        enemy.hp = enemy.maxHp;
                        enemy.x = 0.89;
                        enemy.y = isTop ? 0.22 : 0.78;
                    }
                    return;
                }

                if (enemy.stunTimer > 0) {
                    enemy.stunTimer -= dt;
                    return;
                }
                if (enemy.speedBoostTimer > 0) enemy.speedBoostTimer -= dt;
                if (enemy.slowTimer > 0) enemy.slowTimer -= dt;

                // REGEN_HACK Telemetry Visual Clue (faint floating '+' particles outside Tactician pulses)
                if (enemy.cheat === 'REGEN_HACK' && enemy.hp < enemy.maxHp) {
                    enemy.hp = Math.min(enemy.maxHp, enemy.hp + 26 * dt);
                    enemy.regenParticleTimer = (enemy.regenParticleTimer || 0) - dt;
                    if (enemy.regenParticleTimer <= 0) {
                        enemy.regenParticleTimer = 0.75;
                        spawnFloatingText(enemy.x, enemy.y - 0.025, '+', '#4ade80');
                    }
                }

                state.speedPads.forEach(pad => {
                    if (Math.hypot(enemy.x - pad.x, enemy.y - pad.y) <= pad.r) {
                        enemy.speedBoostTimer = 2.5;
                    }
                });

                if (enemy.cls === 'Tactician') {
                    enemy.healPulseTimer -= dt;
                    if (enemy.healPulseTimer <= 0) {
                        enemy.healPulseTimer = 4.8;
                        state.enemies.forEach(teammate => {
                            if (teammate.hp > 0 && Math.hypot(teammate.x - enemy.x, teammate.y - enemy.y) < 0.22) {
                                teammate.hp = Math.min(teammate.maxHp, teammate.hp + 48);
                            }
                        });
                    }
                }

                let speedMult = 1.0;
                if (enemy.speedBoostTimer > 0) speedMult += 0.45;
                if (enemy.slowTimer > 0) speedMult *= 0.60;

                const nearestAlly = findNearestTarget(enemy, state.allies);
                const allyTowers = state.towers.filter(t => t.team === 1 && t.hp > 0);
                const allyCore = state.cores.find(c => c.team === 1 && c.hp > 0 && isCoreExposed(1));
                const laneObj = allyTowers.find(t => t.lane === enemy.assignedLane) || allyTowers[0] || allyCore;

                let goalX = 0.22;
                let goalY = enemy.assignedLane === 'TOP' ? 0.23 : 0.77;

                if (nearestAlly && Math.hypot(nearestAlly.x - enemy.x, nearestAlly.y - enemy.y) < 0.32) {
                    if (Math.hypot(nearestAlly.x - enemy.x, nearestAlly.y - enemy.y) > enemy.range * 0.82) {
                        goalX = nearestAlly.x;
                        goalY = nearestAlly.y;
                    } else {
                        goalX = enemy.x;
                        goalY = enemy.y;
                    }
                } else if (laneObj) {
                    if (Math.hypot(laneObj.x - enemy.x, laneObj.y - enemy.y) > enemy.range * 0.82) {
                        goalX = laneObj.x;
                        goalY = laneObj.y;
                    } else {
                        goalX = enemy.x;
                        goalY = enemy.y;
                    }
                }

                const routed = getLaneRoutedWaypoint(enemy, goalX, goalY);
                moveUnitWithObstacles(enemy, routed.x, routed.y, enemy.moveSpeed * speedMult * dt);

                const aimFireMult = enemy.cheat === 'AIMBOT' ? 1.45 : 1.0;
                enemy.attackTimer -= dt * aimFireMult;
                if (enemy.attackTimer <= 0) {
                    const effectiveRange = enemy.cheat === 'WALLHACK' ? enemy.range * 1.25 : enemy.range;
                    let target = null;
                    if (nearestAlly && Math.hypot(nearestAlly.x - enemy.x, nearestAlly.y - enemy.y) <= effectiveRange) {
                        target = nearestAlly;
                    } else if (state.daemonBoss && state.daemonBoss.hp > 0 && Math.hypot(state.daemonBoss.x - enemy.x, state.daemonBoss.y - enemy.y) <= effectiveRange) {
                        target = state.daemonBoss;
                    } else if (laneObj && Math.hypot(laneObj.x - enemy.x, laneObj.y - enemy.y) <= effectiveRange) {
                        target = laneObj;
                    } else {
                        const allyMinions = state.minions.filter(m => m.team === 1 && m.hp > 0);
                        const candM = findNearestTarget(enemy, allyMinions);
                        if (candM && Math.hypot(candM.x - enemy.x, candM.y - enemy.y) <= effectiveRange) {
                            target = candM;
                        }
                    }
                    if (target) {
                        enemy.attackTimer = enemy.fireCd;
                        fireProjectile(enemy, target, false);
                    }
                }
            });

            // Update Projectiles, Cover, Boss & Siege Tower Collisions
            for (let i = state.projectiles.length - 1; i >= 0; i--) {
                const p = state.projectiles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;

                if (p.life <= 0 || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
                    state.projectiles.splice(i, 1);
                    continue;
                }

                // Vanguard Aegis Firewall Shield Block
                if (!p.fromAlly) {
                    let blockedByAegis = false;
                    for (const a of state.allies) {
                        if (a.hp > 0 && a.aegisTimer > 0 && Math.hypot(a.x - p.x, a.y - p.y) < 0.045) {
                            spawnParticles(p.x, p.y, '#38bdf8', 5);
                            spawnFloatingText(a.x, a.y - 0.03, 'BLOCKED', '#38bdf8');
                            blockedByAegis = true;
                            break;
                        }
                    }
                    if (blockedByAegis) {
                        state.projectiles.splice(i, 1);
                        continue;
                    }
                }

                if (!p.ignoresCover) {
                    let hitCover = false;
                    for (let cIdx = state.covers.length - 1; cIdx >= 0; cIdx--) {
                        const cov = state.covers[cIdx];
                        if (cov.hp > 0 && p.x >= cov.x && p.x <= cov.x + cov.w && p.y >= cov.y && p.y <= cov.y + cov.h) {
                            cov.hp = Math.max(0, cov.hp - p.dmg);
                            spawnParticles(p.x, p.y, '#94a3b8', 4);
                            if (cov.hp <= 0) {
                                addBattleLog('ARENA', 'Destructible lane barrier shattered!', 'text-amber-400');
                            }
                            hitCover = true;
                            break;
                        }
                    }
                    if (hitCover) {
                        state.projectiles.splice(i, 1);
                        continue;
                    }
                }

                // Check Overlord Daemon Boss hits
                if (state.daemonBoss && state.daemonBoss.hp > 0 && !p.fromBoss) {
                    const boss = state.daemonBoss;
                    if (Math.hypot(boss.x - p.x, boss.y - p.y) < 0.042) {
                        boss.hp = Math.max(0, boss.hp - p.dmg);
                        spawnParticles(boss.x, boss.y, '#c084fc', 6);
                        if (p.isCrit) spawnFloatingText(boss.x, boss.y - 0.04, 'CRIT!', '#fde047');
                        if (boss.hp <= 0) {
                            handleDaemonDefeated(p.fromAlly);
                        }
                        state.projectiles.splice(i, 1);
                        continue;
                    }
                }

                // Check Siege Tower hits
                let hitTower = false;
                for (const tower of state.towers) {
                    if (tower.hp <= 0) continue;
                    const isOpposingTower = (p.fromAlly && tower.team === -1) || (!p.fromAlly && tower.team === 1);
                    if (isOpposingTower && Math.hypot(tower.x - p.x, tower.y - p.y) < 0.032) {
                        tower.hp = Math.max(0, tower.hp - p.dmg);
                        spawnParticles(tower.x, tower.y, p.color, 6);
                        if (tower.hp <= 0) {
                            AudioEngine.towerDestroy();
                            spawnParticles(tower.x, tower.y, tower.team === 1 ? '#38bdf8' : '#fb7185', 22);
                            if (tower.team === -1) {
                                state.scoreAlly += 320;
                                addBattleLog('SIEGE', `DESTROYED ${tower.code} TOWER! (+320 PTS)`, 'text-cyan-300');
                            } else {
                                state.scoreEnemy += 320;
                                addBattleLog('WARNING', `${tower.code} TOWER DESTROYED BY RIVALS! (+320 PTS)`, 'text-rose-400');
                            }
                        }
                        hitTower = true;
                        break;
                    }
                }
                if (hitTower) {
                    state.projectiles.splice(i, 1);
                    continue;
                }

                // Check Exposed Main Core Nexus hits
                let hitCore = false;
                for (const core of state.cores) {
                    if (core.hp <= 0 || !isCoreExposed(core.team)) continue;
                    const isOpposingCore = (p.fromAlly && core.team === -1) || (!p.fromAlly && core.team === 1);
                    if (isOpposingCore && Math.hypot(core.x - p.x, core.y - p.y) < 0.042) {
                        core.hp = Math.max(0, core.hp - p.dmg);
                        spawnParticles(core.x, core.y, p.color, 7);
                        if (core.hp <= 0) {
                            AudioEngine.towerDestroy();
                            spawnParticles(core.x, core.y, core.team === 1 ? '#38bdf8' : '#fb7185', 32);
                            if (core.team === -1) {
                                state.scoreAlly += 750;
                                addBattleLog('CORE BREACH', 'RIVAL MAIN CORE DEMOLISHED! INSTANT VICTORY!', 'text-cyan-300');
                                concludeMatch(true, false);
                            } else {
                                state.scoreEnemy += 750;
                                addBattleLog('CORE LOST', 'ALLIED MAIN CORE DESTROYED BY RIVALS!', 'text-rose-400');
                                concludeMatch(false, false);
                            }
                            return;
                        }
                        hitCore = true;
                        break;
                    }
                }
                if (hitCore) {
                    state.projectiles.splice(i, 1);
                    continue;
                }

                // Check Cyber-Minion hits
                let hitMinion = false;
                for (const m of state.minions) {
                    if (m.hp <= 0) continue;
                    const isOpposingM = (p.fromAlly && m.team === -1) || (!p.fromAlly && m.team === 1);
                    if (isOpposingM && Math.hypot(m.x - p.x, m.y - p.y) < 0.018) {
                        m.hp = Math.max(0, m.hp - p.dmg);
                        spawnParticles(m.x, m.y, p.color, 3);
                        if (m.hp <= 0) {
                            if (p.fromAlly) state.scoreAlly += 15;
                            else state.scoreEnemy += 15;
                        }
                        hitMinion = true;
                        break;
                    }
                }
                if (hitMinion) {
                    state.projectiles.splice(i, 1);
                    continue;
                }

                const targets = p.fromAlly ? state.enemies : state.allies;
                let hitUnit = false;
                for (const u of targets) {
                    if (u.hp <= 0) continue;
                    if (Math.hypot(u.x - p.x, u.y - p.y) < 0.025) {
                        if (!p.fromAlly) {
                            let dodge = 0;
                            if (state.buffs.smoke > 0) dodge = Math.max(dodge, 0.55);
                            if (state.buffs.illGhost > 0) dodge = Math.max(dodge, 0.95);
                            if (Math.random() < dodge) {
                                spawnParticles(u.x, u.y, '#818cf8', 5);
                                spawnFloatingText(u.x, u.y - 0.03, 'EVADED', '#a5b4fc');
                                hitUnit = true;
                                break;
                            }
                        }

                        u.hp = Math.max(0, u.hp - p.dmg);
                        spawnParticles(u.x, u.y, p.color, p.isCrit ? 9 : 5);
                        if (p.isCrit) {
                            spawnFloatingText(u.x, u.y - 0.035, 'CRIT!', '#fde047');
                        }
                        if (u.hp <= 0) {
                            handleUnitDowned(u, u.isAlly);
                        }
                        hitUnit = true;
                        break;
                    }
                }
                if (hitUnit) {
                    state.projectiles.splice(i, 1);
                }
            }

            // Update Particles
            for (let i = state.particles.length - 1; i >= 0; i--) {
                const pt = state.particles[i];
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                pt.life -= dt;
                if (pt.life <= 0) state.particles.splice(i, 1);
            }
        }

        function findNearestTarget(unit, list) {
            let best = null;
            let bestDist = 999;
            for (const cand of list) {
                if (cand.hp <= 0) continue;
                const d = Math.hypot(cand.x - unit.x, cand.y - unit.y);
                if (d < bestDist) {
                    bestDist = d;
                    best = cand;
                }
            }
            return best;
        }

        function moveUnitWithObstacles(unit, destX, destY, step) {
            const dx = destX - unit.x;
            const dy = destY - unit.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.002) return;

            let nx = unit.x + (dx / dist) * Math.min(step, dist);
            let ny = unit.y + (dy / dist) * Math.min(step, dist);

            for (const jb of state.jungleBlocks) {
                const pad = 0.016;
                if (nx > jb.x - pad && nx < jb.x + jb.w + pad && ny > jb.y - pad && ny < jb.y + jb.h + pad) {
                    nx = unit.x + (dx >= 0 ? step * 0.75 : -step * 0.75);
                    ny = unit.y;
                    break;
                }
            }

            for (const cov of state.covers) {
                if (cov.hp <= 0) continue;
                const pad = 0.018;
                if (nx > cov.x - pad && nx < cov.x + cov.w + pad && ny > cov.y - pad && ny < cov.y + cov.h + pad) {
                    ny = unit.y + (unit.y < cov.y + cov.h / 2 ? -step : step);
                    nx = unit.x;
                    break;
                }
            }

            unit.x = Math.max(0.04, Math.min(0.96, nx));
            unit.y = Math.max(0.07, Math.min(0.93, ny));
        }

        function fireProjectile(attacker, target, fromAlly) {
            const dx = target.x - attacker.x;
            const dy = target.y - attacker.y;
            const dist = Math.max(0.001, Math.hypot(dx, dy));
            const speed = 0.44;

            if (state.laserSoundTimer <= 0) {
                state.laserSoundTimer = 0.14;
                AudioEngine.laser();
            }

            let dmg = attacker.dmg;
            let isCrit = false;

            if (fromAlly) {
                let critChance = attacker.critChance;
                if (state.buffs.daemonOverdrive > 0) {
                    dmg *= 1.25;
                }
                if (state.buffs.killbox > 0) {
                    dmg *= 1.35;
                    critChance += 0.25;
                }
                if (state.buffs.illAim > 0) {
                    dmg *= 1.85;
                    critChance = 1.0;
                }
                if (Math.random() < critChance) {
                    dmg *= 1.5;
                    isCrit = true;
                }
            } else {
                if (attacker.cheat === 'DMG_HACK') dmg *= 2.4;
                if (attacker.cheat === 'AIMBOT') {
                    dmg *= 1.35;
                    isCrit = true;
                }
            }

            state.projectiles.push({
                x: attacker.x,
                y: attacker.y,
                vx: (dx / dist) * speed,
                vy: (dy / dist) * speed,
                dmg: Math.round(dmg),
                isCrit,
                fromAlly,
                ignoresCover: !fromAlly && attacker.cheat === 'WALLHACK',
                color: fromAlly ? (isCrit ? '#fde047' : '#22d3ee') : '#fb7185',
                life: 1.4
            });
        }

        function handleUnitDowned(unit, isAlly) {
            unit.deaths += 1;
            unit.respawnTimer = unit.respawnMax + (unit.deaths - 1) * 1.5;
            spawnParticles(unit.x, unit.y, isAlly ? '#38bdf8' : '#f43f5e', 16);

            if (isAlly) {
                state.scoreEnemy += 120;
                addBattleLog('DOWNED', `${unit.name} eliminated! Revive beacon in ${unit.respawnTimer.toFixed(1)}s.`, 'text-rose-400');
            } else {
                state.scoreAlly += 120;
                addBattleLog('TAKEDOWN', `Eliminated rival ${unit.code} (${unit.cls})! (+120 PTS)`, 'text-emerald-400');
            }
        }

        function spawnParticles(x, y, color, count) {
            for (let i = 0; i < count; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 0.03 + Math.random() * 0.09;
                state.particles.push({
                    x, y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    color,
                    life: 0.35 + Math.random() * 0.25
                });
            }
        }

        // --- PLAY STRATEGY CARD ---
        function playStrategyCard(handIdx) {
            if (!state.inBattle || state.paused || state.timeoutActive || state.counterAuditActive) return;
            const cardId = state.hand[handIdx];
            if (!cardId) return;
            const card = ALL_CARD_MAP[cardId];
            if (!card) return;

            AudioEngine.card();
            card.play(state);
            const [consumedId] = state.hand.splice(handIdx, 1);
            if (consumedId) state.discardPile.push(consumedId);

            if (card.isIllegal) {
                const preset = DIFFICULTIES[state.difficulty] || DIFFICULTIES.pro;
                const personaHeatMult = state.currentPersona.heatGainMult || 1.0;
                state.illegalUsedTotal += 1;
                state.illegalUsedThisMatch += 1;
                const obfMult = Math.max(0.34, 1 - state.passives.obfuscator * 0.22);
                const heatAdded = Math.round(card.heat * obfMult * preset.heatMult * personaHeatMult);
                state.suspicion = Math.min(100, state.suspicion + heatAdded);
                showToast('EXPLOIT INJECTED', `${card.name} active! Rival Suspicion +${heatAdded}%.`, 'border-rose-500');

                if (state.suspicion >= 100) {
                    if (!state.counterAuditUsedThisMatch) {
                        startCounterAuditEvent();
                    } else {
                        setTimeout(() => triggerRivalCounterBS(), 350);
                    }
                }
            }

            renderStrategyHand();
            updateAllHUD();
        }

        // --- COUNTER-AUDIT DEFENSE EVENT (ONCE PER MATCH AT 100% SUSPICION) ---
        function startCounterAuditEvent() {
            state.counterAuditUsedThisMatch = true;
            state.counterAuditActive = true;
            state.counterAuditTimer = 3.0;
            state.counterAuditClicks = 0;
            AudioEngine.buzzer();
            document.getElementById('counter-audit-overlay').classList.remove('hidden');
            addBattleLog('ALERT', 'Rival Coach initiated telemetry audit! Scramble logs within 3.0s!', 'text-rose-400');
        }

        function advanceCounterAuditWipe() {
            if (!state.counterAuditActive) return;
            AudioEngine.click();
            state.counterAuditClicks += 1;
            if (state.counterAuditClicks >= 6) {
                state.counterAuditActive = false;
                state.suspicion = 55;
                document.getElementById('counter-audit-overlay').classList.add('hidden');
                AudioEngine.capture();
                showToast('LOGS SCRAMBLED!', 'Telemetry wiped in time! Rival Suspicion dropped to 55%.', 'border-emerald-500');
                addBattleLog('EVADED AUDIT', 'Packet logs scrambled! Rival audit deflected (-45% Suspicion).', 'text-emerald-300');
                updateAllHUD();
            }
        }

        function triggerRivalCounterBS() {
            if (!state.inBattle) return;
            AudioEngine.buzzer();
            state.inBattle = false;
            state.lives = Math.max(0, state.lives - 1);
            state.cash = Math.max(0, state.cash - 6000);
            state.morale = Math.max(20, state.morale - 20);
            showToast('BUSTED BY RIVAL COACH!', 'Opposing coach slammed CALL BS! Instant forfeit & -$6,000 fine!', 'border-rose-600');
            openPressConference(false, true, 'BUSTED FOR ILLEGAL TELEMETRY');
        }

        // --- CALL BS REFEREE AUDIT ---
        function openBsModal() {
            if (!state.inBattle || state.counterAuditActive) return;
            AudioEngine.buzzer();
            state.paused = true;
            state.bsSelectedTarget = state.inspectedEnemyIdx;
            renderBsModalOptions();
            document.getElementById('bs-modal').classList.remove('hidden');
        }

        function renderBsModalOptions() {
            const tGrid = document.getElementById('bs-target-grid');
            tGrid.innerHTML = state.enemies.map((e, i) => `
                <button data-bs-target="${i}" class="p-2 rounded-lg border text-left text-xs font-mono-tech transition ${state.bsSelectedTarget === i ? 'bg-rose-500/20 border-rose-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'}">
                    <div class="font-bold">${e.code} • ${e.cls}</div>
                    <div class="text-[10px] opacity-75">${e.name}</div>
                </button>
            `).join('');

            const cGrid = document.getElementById('bs-cheat-grid');
            cGrid.innerHTML = CHEAT_TYPES.map(c => `
                <button data-bs-cheat="${c.id}" class="p-2 rounded-lg border text-left text-xs transition ${state.bsSelectedCheat === c.id ? 'bg-rose-500/20 border-rose-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'}">
                    <div class="font-bold">${c.label}</div>
                    <div class="text-[10px] opacity-75 mt-0.5">${c.desc}</div>
                </button>
            `).join('');

            tGrid.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => { state.bsSelectedTarget = Number(btn.dataset.bsTarget); renderBsModalOptions(); };
            });
            cGrid.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => { state.bsSelectedCheat = btn.dataset.bsCheat; renderBsModalOptions(); };
            });
        }

        function submitBsCharge() {
            document.getElementById('bs-modal').classList.add('hidden');
            const target = state.enemies[state.bsSelectedTarget];
            if (target && target.cheat === state.bsSelectedCheat) {
                const bounty = 8500 + state.round * 1500 + state.passives.bounty_net * 3500;
                state.cash += bounty;
                state.bsCaughtCount += 1;
                state.morale = Math.min(100, state.morale + 10);
                AudioEngine.capture();
                showToast('BS CONFIRMED! CHEATER BANNED', `${target.code} busted for ${state.bsSelectedCheat}! Bounty +$${bounty.toLocaleString()}.`, 'border-emerald-500');
                concludeMatch(true, true, `${target.code} DISQUALIFIED (${state.bsSelectedCheat})`);
            } else {
                state.lives = Math.max(0, state.lives - 1);
                state.cash = Math.max(0, state.cash - 4000);
                state.morale = Math.max(20, state.morale - 12);
                showToast('FALSE BS CALL!', `League audit cleared ${target.code}. Lost 1 Integrity Heart & -$4,000.`, 'border-rose-500');
                updateAllHUD();
                if (state.lives <= 0) {
                    triggerGameOver(false, 'Your managerial license was revoked after losing all League Integrity Hearts.');
                } else {
                    state.paused = false;
                }
            }
        }

        // --- CONCLUDE MATCH & POST-GAME PRESS CONFERENCE ---
        function concludeMatch(won, viaBs, customSub = '') {
            state.inBattle = false;
            state.paused = false;

            const basePrize = won ? (6500 + state.round * 1400) : 2200;
            state.cash += basePrize;
            if (won) {
                state.wins += 1;
                state.morale = Math.min(100, state.morale + 6);
            } else {
                state.morale = Math.max(20, state.morale - 8);
                if (!viaBs && state.suspicion < 100) {
                    state.lives = Math.max(0, state.lives - 1);
                }
            }

            updateAllHUD();

            if (state.lives <= 0) {
                triggerGameOver(false, 'Eliminated from the Cyber-League after running out of Integrity Hearts.');
                return;
            }

            const headline = viaBs
                ? `FORFEIT WIN — ${customSub}`
                : won
                    ? `ROUND ${state.round} VICTORY (+$${basePrize.toLocaleString()})`
                    : `ROUND ${state.round} DEFEAT (+$${basePrize.toLocaleString()} CONSOLATION)`;

            openPressConference(won, viaBs, headline);
        }

        function openPressConference(won, viaBs, headline) {
            document.getElementById('press-match-headline').textContent = headline;
            document.getElementById('press-result-banner').innerHTML = `
                Final Score: <span class="text-cyan-400 font-bold">${Math.round(state.scoreAlly)}</span> vs <span class="text-rose-400 font-bold">${Math.round(state.scoreEnemy)}</span> •
                Illegal Scripts Flagged: <span class="text-amber-300 font-bold">${state.illegalUsedThisMatch}</span> •
                Current Funds: <span class="text-emerald-400 font-bold">$${state.cash.toLocaleString()}</span>
            `;

            const q1 = won
                ? {
                    outlet: 'CYBER-SPORTS WEEKLY',
                    text: 'Dominant lane control across both relays today. How do you explain your squad’s sudden burst of tactical efficiency?',
                    choices: [
                        { label: 'TRUTHFUL / HUMBLE: "Strict scrim drills and disciplined lane rotations."', type: 'truth' },
                        { label: 'HYPE / TRASH-TALK: "Nobody in this league can match our raw mechanics!"', type: 'hype' },
                        { label: 'MEDIA BLUFF: "We played with zero custom macros—100% pure organic inputs."', type: 'bluff' }
                    ]
                }
                : {
                    outlet: 'ESPORTS INSIDER',
                    text: 'A tough stumble on the main stage. Critics are questioning your roster’s stamina and bridge rotations—what went wrong?',
                    choices: [
                        { label: 'TRUTHFUL / HUMBLE: "We mismanaged fatigue and take full responsibility."', type: 'truth' },
                        { label: 'HYPE / TRASH-TALK: "Enjoy the fluke win—next round we sweep the bracket."', type: 'hype' },
                        { label: 'MEDIA BLUFF: "Server lag spikes sabotaged our comms—league logs prove it."', type: 'bluff' }
                    ]
                };

            const q2 = {
                outlet: 'UNDERGROUND WIRE',
                text: 'Anonymous packet sniffers reported unusual sub-millisecond spikes during lane skirmishes. Care to comment before the league closes the log?',
                choices: [
                    { label: 'TRUTHFUL / HUMBLE: "Our analysts will submit full hardware telemetry for review."', type: 'truth' },
                    { label: 'HYPE / TRASH-TALK: "Tell rival coaches to stop crying and upgrade their reaction times."', type: 'hype' },
                    { label: 'MEDIA BLUFF: "Those spikes came strictly from the opposing booth’s overclocked rigs!"', type: 'bluff' }
                ]
            };

            state.pressQuestions = [q1, q2];
            state.pressIdx = 0;
            renderPressQuestion();
            document.getElementById('press-modal').classList.remove('hidden');
        }

        function renderPressQuestion() {
            const q = state.pressQuestions[state.pressIdx];
            document.getElementById('press-q-counter').textContent = `QUESTION ${state.pressIdx + 1} / ${state.pressQuestions.length}`;
            document.getElementById('press-reporter-name').textContent = q.outlet;
            document.getElementById('press-question-text').textContent = `"${q.text}"`;

            const list = document.getElementById('press-choices-list');
            list.innerHTML = q.choices.map((ch, idx) => `
                <button data-press-choice="${idx}" class="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-left text-xs font-semibold text-slate-200 transition">
                    ${ch.label}
                </button>
            `).join('');

            list.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => resolvePressChoice(q.choices[Number(btn.dataset.pressChoice)]);
            });
        }

        function resolvePressChoice(choice) {
            AudioEngine.click();
            if (choice.type === 'truth') {
                state.cash += 2500;
                state.roster.forEach(p => p.tiredness = Math.max(0, p.tiredness - 12));
                showToast('SPONSOR BONUS', 'Humility praised! +$2,500 & -12% Squad Tiredness.', 'border-emerald-500');
            } else if (choice.type === 'hype') {
                state.cash += 4500;
                state.nextMatchAllyDmgBonus += 0.12;
                state.nextMatchEnemyBoost += 0.08;
                showToast('VIRAL SOUND-BITE', '+$4,500 sponsor hype & +12% next-round DMG (rivals enraged +8%)!', 'border-amber-500');
            } else if (choice.type === 'bluff') {
                const caughtLying = state.illegalUsedThisMatch > 0 && Math.random() < (0.45 + state.illegalUsedThisMatch * 0.2);
                if (caughtLying) {
                    state.cash = Math.max(0, state.cash - 4500);
                    state.morale = Math.max(20, state.morale - 15);
                    showToast('PRESS CALLED BS!', 'Journalists exposed telemetry logs! -$4,500 PR fine & -15% Morale.', 'border-rose-500');
                } else {
                    state.cash += 6500;
                    state.morale = Math.min(100, state.morale + 8);
                    showToast('BLUFF SUCCEEDED!', 'Media bought your spin! Massive +$6,500 sponsor payout.', 'border-cyan-400');
                }
            }

            updateAllHUD();
            state.pressIdx += 1;
            if (state.pressIdx < state.pressQuestions.length) {
                renderPressQuestion();
            } else {
                document.getElementById('press-modal').classList.add('hidden');
                if (state.round >= state.maxRounds) {
                    triggerGameOver(true, 'You conquered all 8 rounds of the Cyber-League Finals!');
                } else {
                    enterLockerRoomHQ();
                }
            }
        }

        // --- LOCKER ROOM HQ ---
        function enterLockerRoomHQ() {
            state.round += 1;
            generateMarketPool();
            document.getElementById('battle-view').classList.add('hidden');
            document.getElementById('hq-view').classList.remove('hidden');
            document.getElementById('hq-view').classList.add('flex');
            document.getElementById('next-round-num').textContent = state.round;
            updateAllHUD();
            renderHqTab();
        }

        function renderHqDeckShredderHtml() {
            return `
                <div class="mt-4 bg-slate-950/90 border border-slate-800 rounded-xl p-3.5">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div>
                            <span class="text-[10px] font-mono-tech uppercase tracking-widest text-amber-400">DECK OPTIMIZER // $2,000 PER TRIM</span>
                            <h4 class="text-xs sm:text-sm font-extrabold text-white">Strategy Deck Card Shredder (${state.deck.length} Cards Active — Min 3)</h4>
                        </div>
                        <span class="text-[10px] font-mono-tech text-slate-400">Tighter decks cycle your best cards faster</span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        ${state.deck.map((cid, idx) => {
                            const c = ALL_CARD_MAP[cid];
                            if (!c) return '';
                            return `
                                <div class="p-2.5 rounded-lg border flex items-center justify-between gap-2 ${c.isIllegal ? 'illegal-card' : 'bg-slate-900 border-slate-800'}">
                                    <div class="min-w-0">
                                        <div class="text-xs font-bold truncate ${c.isIllegal ? 'text-rose-300 font-mono-tech' : 'text-cyan-300'}">${c.name}</div>
                                        <div class="text-[10px] text-slate-400 truncate">${c.isIllegal ? 'Illegal Exploit' : 'Standard Play'}</div>
                                    </div>
                                    ${state.deck.length > 3 ? `
                                        <button data-shred-idx="${idx}" class="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-[10px] font-mono-tech font-bold text-rose-200 shrink-0 transition">
                                            SHRED ($2K)
                                        </button>
                                    ` : '<span class="text-[9px] font-mono-tech text-slate-500">MIN 3</span>'}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        function renderHqTab() {
            document.querySelectorAll('.hq-tab-btn').forEach(btn => {
                const active = btn.dataset.hqTab === state.hqTab;
                btn.className = `hq-tab-btn py-2.5 px-3 rounded-lg border font-bold text-xs transition text-left ${
                    active
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`;
            });

            const container = document.getElementById('hq-tab-content');

            if (state.hqTab === 'roster') {
                container.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div>
                            <h3 class="text-sm font-bold text-white">Contracted Active Squad (${state.roster.length} / 4 Slots)</h3>
                            <p class="text-xs text-slate-400">Assign classes, run 1-click Training Drills (+3 Stat / +15% Tiredness), or rest players.</p>
                        </div>
                        <button id="btn-rest-all" class="px-3.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-xs font-bold text-emerald-300">
                            Team Cryo-Spa (-40% Tiredness All) — $3,000
                        </button>
                    </div>
                    <div class="mb-3 bg-cyan-950/30 border border-cyan-500/30 rounded-lg px-3 py-2 text-[11px] font-mono-tech text-cyan-200 flex flex-wrap justify-between gap-2">
                        <span>DUO SYNERGIES (SAME LANE):</span>
                        <span>• Vanguard + Sniper = +10% Sniper Range • Striker + Tactician = +10% Duo Move Speed</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        ${state.roster.map((p, idx) => {
                            const st = getEffectiveStats(p, false);
                            const laneLabel = idx % 2 === 0 ? 'TOP LANE' : 'BOT LANE';
                            return `
                                <div class="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-3">
                                    <div class="flex items-start justify-between">
                                        <div class="flex items-center gap-2.5">
                                            <div class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-cyan-400">
                                                ${getClassSvg(p.cls, 'w-5 h-5')}
                                            </div>
                                            <div>
                                                <div class="flex items-center gap-2">
                                                    <span class="font-bold text-sm text-white">${p.name}</span>
                                                    <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">${laneLabel}</span>
                                                </div>
                                                <div class="text-[11px] font-mono-tech text-slate-400">HP: ${st.maxHp} • DMG: ${st.dmg} • TIRED: ${Math.round(p.tiredness)}%</div>
                                            </div>
                                        </div>
                                        ${state.roster.length > 1 ? `<button data-decontract="${idx}" class="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-[10px] font-mono-tech text-rose-300">DE-CONTRACT</button>` : '<span class="text-[10px] font-mono-tech text-slate-500">MIN 1</span>'}
                                    </div>
                                    <div class="grid grid-cols-2 gap-2 text-[11px] font-mono-tech bg-slate-900/70 p-2 rounded-lg">
                                        <div class="flex items-center justify-between">
                                            <span>REA: <strong class="text-cyan-300">${p.reaction}</strong> (${st.effReaction})</span>
                                            <button data-train="${idx}:reaction" class="px-1.5 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/40 text-[9px] font-bold text-cyan-200">+3 ($2.5K)</button>
                                        </div>
                                        <div class="flex items-center justify-between">
                                            <span>SNS: <strong class="text-amber-300">${p.gameSense}</strong> (${st.effSense})</span>
                                            <button data-train="${idx}:gameSense" class="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-[9px] font-bold text-amber-200">+3 ($2.5K)</button>
                                        </div>
                                    </div>
                                    <div>
                                        <div class="text-[10px] font-mono-tech text-slate-400 mb-1">ASSIGN CLASS ROLE:</div>
                                        <div class="grid grid-cols-4 gap-1">
                                            ${Object.keys(CLASSES).map(cKey => `
                                                <button data-set-class="${idx}:${cKey}" class="py-1 px-1.5 rounded text-[10px] font-bold border transition ${p.cls === cKey ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600'}">
                                                    ${cKey}
                                                </button>
                                            `).join('')}
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;

                const restBtn = document.getElementById('btn-rest-all');
                if (restBtn) {
                    restBtn.onclick = () => {
                        if (state.cash < 3000) return showToast('INSUFFICIENT FUNDS', 'Need $3,000 for Team Cryo-Spa.', 'border-rose-500');
                        state.cash -= 3000;
                        state.roster.forEach(p => p.tiredness = Math.max(0, p.tiredness - 40));
                        updateAllHUD();
                        renderHqTab();
                        showToast('RECOVERY COMPLETE', 'All contracted players recovered -40% Tiredness.', 'border-emerald-500');
                    };
                }

                container.querySelectorAll('[data-train]').forEach(btn => {
                    btn.onclick = () => {
                        const [iStr, statKey] = btn.dataset.train.split(':');
                        const p = state.roster[Number(iStr)];
                        if (!p) return;
                        if (state.cash < 2500) return showToast('INSUFFICIENT FUNDS', 'Need $2,500 for Training Drill.', 'border-rose-500');
                        if (p[statKey] >= 99) return showToast('STAT MAXED', `${p.name} has already reached 99 in that attribute.`, 'border-amber-500');
                        state.cash -= 2500;
                        p[statKey] = Math.min(99, p[statKey] + 3);
                        p.tiredness = Math.min(100, p.tiredness + 15);
                        AudioEngine.click();
                        updateAllHUD();
                        renderHqTab();
                        showToast('DRILL COMPLETE', `${p.name} gained +3 ${statKey === 'reaction' ? 'Reaction' : 'Game Sense'} (+15% Tiredness).`, 'border-cyan-400');
                    };
                });

                container.querySelectorAll('[data-set-class]').forEach(btn => {
                    btn.onclick = () => {
                        const [iStr, cls] = btn.dataset.setClass.split(':');
                        state.roster[Number(iStr)].cls = cls;
                        renderHqTab();
                    };
                });

                container.querySelectorAll('[data-decontract]').forEach(btn => {
                    btn.onclick = () => {
                        const idx = Number(btn.dataset.decontract);
                        if (state.roster.length <= 1) return;
                        const removed = state.roster.splice(idx, 1)[0];
                        showToast('CONTRACT TERMINATED', `${removed.name} released from active roster.`, 'border-amber-500');
                        renderHqTab();
                    };
                });
            }

            else if (state.hqTab === 'market') {
                const isFull = state.roster.length >= 4;
                if (state.scoutingRosterIdx >= state.roster.length) state.scoutingRosterIdx = 0;
                const activeScout = state.scoutingMarketIdx !== null ? state.marketPool[state.scoutingMarketIdx] : null;
                const compareCurrent = isFull ? state.roster[state.scoutingRosterIdx] : null;

                let comparisonPanelHtml = '';
                if (isFull && activeScout && compareCurrent) {
                    const curSt = getEffectiveStats(compareCurrent, false);
                    const newSt = getEffectiveStats(activeScout, false);
                    const fee = Math.round(activeScout.salary * 0.55);
                    const formatDelta = (diff, suffix = '') => {
                        if (diff > 0) return `<span class="text-emerald-400 font-bold">+${diff}${suffix}</span>`;
                        if (diff < 0) return `<span class="text-rose-400 font-bold">${diff}${suffix}</span>`;
                        return `<span class="text-slate-500">0${suffix}</span>`;
                    };

                    comparisonPanelHtml = `
                        <div class="mb-4 bg-slate-950 border-2 border-cyan-500/50 rounded-2xl p-4 shadow-xl">
                            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5 mb-3">
                                <div>
                                    <span class="text-[10px] font-mono-tech uppercase tracking-widest text-cyan-400">HEAD-TO-HEAD SCOUTING COMPARISON</span>
                                    <h4 class="text-sm font-extrabold text-white">Select Active Roster Slot to Replace</h4>
                                </div>
                                <button id="btn-cancel-scout" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-mono-tech text-slate-300">[CLOSE COMPARISON]</button>
                            </div>

                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-3">
                                ${state.roster.map((rp, rIdx) => `
                                    <button data-scout-slot="${rIdx}" class="p-2 rounded-lg border text-left transition ${rIdx === state.scoutingRosterIdx ? 'bg-cyan-500/20 border-cyan-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'}">
                                        <div class="text-[10px] font-mono-tech text-cyan-300">SLOT [${rIdx + 1}] • ${rp.cls}</div>
                                        <div class="text-xs font-bold truncate">${rp.name}</div>
                                    </button>
                                `).join('')}
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
                                <div class="bg-slate-900/90 border border-rose-500/30 rounded-xl p-3">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">CURRENT PLAYER (OUT)</span>
                                        <span class="text-xs font-mono-tech text-slate-400">${compareCurrent.cls}</span>
                                    </div>
                                    <div class="text-base font-extrabold text-white mb-2">${compareCurrent.name}</div>
                                    <div class="space-y-1 text-xs font-mono-tech text-slate-300">
                                        <div class="flex justify-between"><span>REACTION:</span><span>${compareCurrent.reaction}</span></div>
                                        <div class="flex justify-between"><span>GAME SENSE:</span><span>${compareCurrent.gameSense}</span></div>
                                        <div class="flex justify-between"><span>MAX HP:</span><span>${curSt.maxHp}</span></div>
                                        <div class="flex justify-between"><span>WEAPON DMG:</span><span>${curSt.dmg}</span></div>
                                        <div class="flex justify-between"><span>TIREDNESS:</span><span>${Math.round(compareCurrent.tiredness)}%</span></div>
                                    </div>
                                </div>

                                <div class="bg-slate-900/90 border border-emerald-500/40 rounded-xl p-3 flex flex-col justify-between">
                                    <div>
                                        <div class="flex items-center justify-between mb-2">
                                            <span class="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">NEW PROSPECT (IN)</span>
                                            <span class="text-xs font-mono-tech text-cyan-300">${activeScout.cls}</span>
                                        </div>
                                        <div class="text-base font-extrabold text-white mb-2">${activeScout.name}</div>
                                        <div class="space-y-1 text-xs font-mono-tech text-slate-200">
                                            <div class="flex justify-between"><span>REACTION:</span><span>${activeScout.reaction} (${formatDelta(activeScout.reaction - compareCurrent.reaction)})</span></div>
                                            <div class="flex justify-between"><span>GAME SENSE:</span><span>${activeScout.gameSense} (${formatDelta(activeScout.gameSense - compareCurrent.gameSense)})</span></div>
                                            <div class="flex justify-between"><span>MAX HP:</span><span>${newSt.maxHp} (${formatDelta(newSt.maxHp - curSt.maxHp)})</span></div>
                                            <div class="flex justify-between"><span>WEAPON DMG:</span><span>${newSt.dmg} (${formatDelta(newSt.dmg - curSt.dmg)})</span></div>
                                            <div class="flex justify-between"><span>TIREDNESS:</span><span class="text-emerald-400">0% (FRESH)</span></div>
                                        </div>
                                    </div>
                                    <button id="btn-confirm-replace" class="mt-3 w-full py-2 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-lg transition">
                                        CONFIRM REPLACEMENT — $${fee.toLocaleString()}
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }

                container.innerHTML = `
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div>
                            <h3 class="text-sm font-bold text-white">Simplified Transfer & Scouting Market</h3>
                            <p class="text-xs text-slate-400">${isFull ? 'Roster is full (4/4). Click SCOUT & REPLACE on any prospect for a side-by-side stat delta breakdown.' : 'Open roster slot available! Sign any prospect with 1 click.'}</p>
                        </div>
                        <span class="text-xs font-mono-tech px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-cyan-300">ROSTER: ${state.roster.length} / 4</span>
                    </div>
                    ${comparisonPanelHtml}
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        ${state.marketPool.map((m, idx) => {
                            const isSelected = state.scoutingMarketIdx === idx;
                            return `
                                <div class="bg-slate-950 border ${isSelected ? 'border-cyan-400 ring-1 ring-cyan-400/40' : 'border-slate-800'} rounded-xl p-3.5 flex flex-col justify-between gap-2.5 transition">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <span class="text-cyan-400">${getClassSvg(m.cls, 'w-5 h-5')}</span>
                                            <div>
                                                <div class="font-bold text-sm text-white">${m.name}</div>
                                                <div class="text-[11px] font-mono-tech text-cyan-400">${m.cls} • ${CLASSES[m.cls].role}</div>
                                            </div>
                                        </div>
                                        <div class="text-right font-mono-tech">
                                            <div class="text-xs font-bold text-emerald-400">$${(isFull ? Math.round(m.salary * 0.55) : m.salary).toLocaleString()}</div>
                                            <div class="text-[10px] text-slate-500">${isFull ? 'REPLACE FEE' : 'SIGNING FEE'}</div>
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-2 gap-2 text-xs font-mono-tech bg-slate-900 p-2 rounded">
                                        <div>REACTION: <span class="text-white font-bold">${m.reaction}</span></div>
                                        <div>GAME SENSE: <span class="text-white font-bold">${m.gameSense}</span></div>
                                    </div>
                                    ${!isFull ? `
                                        <button data-sign="${idx}" class="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition">
                                            SIGN PROSPECT ($${m.salary.toLocaleString()})
                                        </button>
                                    ` : `
                                        <button data-open-scout="${idx}" class="w-full py-2 px-3 rounded-lg ${isSelected ? 'bg-cyan-500 text-slate-950 font-extrabold' : 'bg-slate-800 hover:bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold'} text-xs uppercase tracking-wider transition">
                                            ${isSelected ? 'COMPARING BELOW...' : 'SCOUT & REPLACE'}
                                        </button>
                                    `}
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;

                container.querySelectorAll('[data-sign]').forEach(btn => {
                    btn.onclick = () => {
                        const idx = Number(btn.dataset.sign);
                        const prospect = state.marketPool[idx];
                        if (state.cash < prospect.salary) return showToast('INSUFFICIENT FUNDS', 'Not enough cash for signing fee.', 'border-rose-500');
                        state.cash -= prospect.salary;
                        state.roster.push(prospect);
                        state.marketPool.splice(idx, 1);
                        state.scoutingMarketIdx = null;
                        updateAllHUD();
                        renderHqTab();
                        showToast('PLAYER SIGNED', `${prospect.name} joined your squad!`, 'border-emerald-500');
                    };
                });

                container.querySelectorAll('[data-open-scout]').forEach(btn => {
                    btn.onclick = () => {
                        AudioEngine.click();
                        state.scoutingMarketIdx = Number(btn.dataset.openScout);
                        renderHqTab();
                    };
                });

                const cancelScoutBtn = document.getElementById('btn-cancel-scout');
                if (cancelScoutBtn) {
                    cancelScoutBtn.onclick = () => {
                        state.scoutingMarketIdx = null;
                        renderHqTab();
                    };
                }

                container.querySelectorAll('[data-scout-slot]').forEach(btn => {
                    btn.onclick = () => {
                        AudioEngine.click();
                        state.scoutingRosterIdx = Number(btn.dataset.scoutSlot);
                        renderHqTab();
                    };
                });

                const confirmReplaceBtn = document.getElementById('btn-confirm-replace');
                if (confirmReplaceBtn && activeScout && compareCurrent) {
                    confirmReplaceBtn.onclick = () => {
                        const fee = Math.round(activeScout.salary * 0.55);
                        if (state.cash < fee) return showToast('INSUFFICIENT FUNDS', `Need $${fee.toLocaleString()} for transfer balance.`, 'border-rose-500');
                        state.cash -= fee;
                        const mIdx = state.scoutingMarketIdx;
                        const rIdx = state.scoutingRosterIdx;
                        state.roster[rIdx] = activeScout;
                        state.marketPool[mIdx] = compareCurrent;
                        state.scoutingMarketIdx = null;
                        updateAllHUD();
                        renderHqTab();
                        showToast('ROSTER UPDATED', `Signed ${activeScout.name} to replace ${compareCurrent.name}!`, 'border-cyan-400');
                    };
                }
            }

            else if (state.hqTab === 'coach') {
                const legitPassives = MANAGER_PASSIVES.filter(p => !p.isIllegal);
                container.innerHTML = `
                    <div class="bg-slate-950/90 border border-cyan-500/30 rounded-xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                                    <line x1="7" y1="9" x2="17" y2="15"></line>
                                    <circle cx="8" cy="15" r="1.5"></circle>
                                    <path d="M15 9l2 1-1 2"></path>
                                </svg>
                            </div>
                            <div>
                                <span class="text-[10px] font-mono-tech uppercase tracking-widest text-cyan-400">WAR-ROOM TACTICAL DESK // APPROVED PLAYBOOK</span>
                                <h3 class="text-sm sm:text-base font-extrabold text-white">Rival Coach Shop — Playbook Sheets & Coaching Clipboard</h3>
                            </div>
                        </div>
                        <span class="text-xs font-mono-tech px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-300">DECK SIZE: ${state.deck.length} CARDS</span>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div class="lg:col-span-7">
                            <div class="flex items-center justify-between mb-2.5">
                                <h4 class="text-xs font-mono-tech font-bold uppercase tracking-wider text-cyan-300">Annotated Tactical Playbook Sheets</h4>
                                <span class="text-[10px] font-mono-tech text-slate-400">ZERO HEAT • LEAGUE LEGAL</span>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                ${STANDARD_CARDS.map((c, idx) => `
                                    <div class="playbook-sheet border border-cyan-500/35 hover:border-cyan-400 rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-md transition">
                                        <div>
                                            <div class="flex items-center justify-between border-b border-cyan-500/20 pb-1.5 mb-1.5">
                                                <span class="text-[9px] font-mono-tech text-cyan-400/80">PLAYSHEET #0${idx + 1}</span>
                                                <svg class="w-4 h-4 text-cyan-400/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                    <circle cx="6" cy="18" r="2"></circle>
                                                    <path d="M8 17 Q14 14 18 7"></path>
                                                    <polyline points="14 7 18 7 18 11"></polyline>
                                                </svg>
                                            </div>
                                            <div class="text-xs font-extrabold text-white">${c.name}</div>
                                            <p class="text-[11px] text-slate-300 mt-1 leading-snug">${c.desc}</p>
                                        </div>
                                        <button data-buy-card="${c.id}" class="w-full py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-xs font-mono-tech font-extrabold text-cyan-200 flex items-center justify-between transition">
                                            <span>DRAFT TO PLAYBOOK</span>
                                            <span>+$${c.cost.toLocaleString()}</span>
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <div class="lg:col-span-5">
                            <div class="bg-[#111827] border-2 border-amber-500/40 rounded-2xl p-4 pt-6 relative shadow-xl mt-2 lg:mt-0">
                                <div class="absolute -top-3 left-1/2 -translate-x-1/2 w-28 h-5 rounded-md bg-gradient-to-b from-slate-300 to-slate-500 border border-slate-700 shadow flex items-center justify-center">
                                    <div class="w-12 h-1.5 rounded-full bg-slate-800"></div>
                                </div>
                                <div class="text-center border-b border-slate-800 pb-2 mb-3">
                                    <span class="text-[10px] font-mono-tech uppercase tracking-widest text-amber-400">HEAD COACH CLIPBOARD</span>
                                    <h4 class="text-sm font-extrabold text-white">Season Manager Passives</h4>
                                </div>
                                <div class="space-y-2.5">
                                    ${legitPassives.map(p => {
                                        const lvl = state.passives[p.id];
                                        const cost = p.cost + lvl * 2500;
                                        return `
                                            <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                                                <div class="flex items-center justify-between">
                                                    <span class="text-xs font-bold text-amber-300">${p.name}</span>
                                                    <span class="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30">RANK ${lvl}/${p.maxLvl}</span>
                                                </div>
                                                <p class="text-[11px] text-slate-400 leading-snug">${p.desc}</p>
                                                ${lvl < p.maxLvl ? `
                                                    <button data-buy-passive="${p.id}:${cost}" class="w-full py-1.5 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-xs font-mono-tech font-extrabold text-amber-200 transition">
                                                        SIGN UPGRADE — $${cost.toLocaleString()}
                                                    </button>
                                                ` : '<div class="text-center text-[11px] font-mono-tech text-emerald-400 font-bold py-1">CERTIFICATION MAXED</div>'}
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                    ${renderHqDeckShredderHtml()}
                `;
                bindShopButtons(container);
            }

            else if (state.hqTab === 'shady') {
                const obf = MANAGER_PASSIVES.find(p => p.id === 'obfuscator');
                const obfLvl = state.passives.obfuscator;
                const obfCost = obf.cost + obfLvl * 3500;

                container.innerHTML = `
                    <div class="bg-[#060911] border-2 border-rose-500/50 rounded-2xl overflow-hidden shadow-2xl">
                        <div class="bg-slate-950 border-b border-rose-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                                <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                                <span class="ml-2 text-xs font-mono-tech font-bold text-rose-400">ROOT@BLACK-BRIEFCASE:~/EXPLOITS$</span>
                            </div>
                            <span class="text-[10px] font-mono-tech text-slate-400">WARNING: SPIKES RIVAL SUSPICION METER</span>
                        </div>

                        <div class="p-4">
                            <p class="text-xs text-slate-300 mb-3 font-mono-tech">
                                > Click any executable payload (<span class="text-rose-400">.EXE / .DLL / .SYS / .BIN / .ROM</span>) inside the open briefcase drive to compile it into your Strategy Deck.
                            </p>

                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                                ${ILLEGAL_CARDS.map(c => {
                                    const ext = c.name.split('.')[1] || 'EXE';
                                    return `
                                        <div class="illegal-card border rounded-xl p-3 flex flex-col justify-between gap-2.5">
                                            <div>
                                                <div class="flex items-start justify-between gap-2 mb-1.5">
                                                    <div class="flex items-center gap-2">
                                                        <div class="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-500/50 flex items-center justify-center text-rose-300 font-mono-tech text-[10px] font-extrabold shrink-0">
                                                            .${ext}
                                                        </div>
                                                        <div class="text-xs font-mono-tech font-extrabold text-rose-200 break-all">${c.name}</div>
                                                    </div>
                                                </div>
                                                <span class="inline-block text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-500/50 mb-1.5">${c.riskLabel} (+${c.heat}% HEAT)</span>
                                                <div class="text-[11px] text-slate-300 leading-snug">${c.desc}</div>
                                            </div>
                                            <button data-buy-card="${c.id}" class="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-mono-tech font-extrabold text-white shadow flex items-center justify-between transition">
                                                <span>INJECT TO DECK</span>
                                                <span>$${c.cost.toLocaleString()}</span>
                                            </button>
                                        </div>
                                    `;
                                }).join('')}
                            </div>

                            <div class="bg-slate-950/90 border border-rose-500/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div class="text-[10px] font-mono-tech text-rose-400 uppercase">BRIEFCASE HARDWARE BAY // STEALTH MODULE</div>
                                    <div class="text-xs font-bold text-rose-200">${obf.name} <span class="font-mono-tech text-slate-400">(Rank ${obfLvl}/${obf.maxLvl})</span></div>
                                    <div class="text-[11px] text-slate-400">${obf.desc}</div>
                                </div>
                                ${obfLvl < obf.maxLvl ? `
                                    <button data-buy-passive="obfuscator:${obfCost}" class="px-4 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/60 text-xs font-mono-tech font-extrabold text-rose-200 transition">
                                        INSTALL MODULE — $${obfCost.toLocaleString()}
                                    </button>
                                ` : '<span class="text-xs font-mono-tech text-emerald-400 font-bold">MODULE MAXED</span>'}
                            </div>
                        </div>
                    </div>
                    ${renderHqDeckShredderHtml()}
                `;
                bindShopButtons(container);
            }
        }

        function bindShopButtons(container) {
            container.querySelectorAll('[data-buy-card]').forEach(btn => {
                btn.onclick = () => {
                    const card = ALL_CARD_MAP[btn.dataset.buyCard];
                    if (state.cash < card.cost) return showToast('INSUFFICIENT FUNDS', `Need $${card.cost.toLocaleString()}.`, 'border-rose-500');
                    state.cash -= card.cost;
                    state.deck.push(card.id);
                    updateAllHUD();
                    renderHqTab();
                    showToast('ADDED TO DECK', `${card.name} added to your Strategy Deck (${state.deck.length} total).`, card.isIllegal ? 'border-rose-500' : 'border-cyan-400');
                };
            });

            container.querySelectorAll('[data-buy-passive]').forEach(btn => {
                btn.onclick = () => {
                    const [id, costStr] = btn.dataset.buyPassive.split(':');
                    const cost = Number(costStr);
                    if (state.cash < cost) return showToast('INSUFFICIENT FUNDS', `Need $${cost.toLocaleString()}.`, 'border-rose-500');
                    state.cash -= cost;
                    state.passives[id] += 1;
                    updateAllHUD();
                    renderHqTab();
                    showToast('UPGRADE INSTALLED', 'Coaching passive upgraded!', 'border-amber-400');
                };
            });

            container.querySelectorAll('[data-shred-idx]').forEach(btn => {
                btn.onclick = () => {
                    const idx = Number(btn.dataset.shredIdx);
                    if (state.deck.length <= 3) return showToast('MINIMUM DECK SIZE', 'You must keep at least 3 cards in your deck.', 'border-amber-500');
                    if (state.cash < 2000) return showToast('INSUFFICIENT FUNDS', 'Need $2,000 to shred a card.', 'border-rose-500');
                    const removedId = state.deck.splice(idx, 1)[0];
                    const removedCard = ALL_CARD_MAP[removedId];
                    state.cash -= 2000;
                    AudioEngine.click();
                    updateAllHUD();
                    renderHqTab();
                    showToast('CARD SHREDDED', `Removed ${removedCard ? removedCard.name : removedId} from your deck.`, 'border-amber-400');
                };
            });
        }

        // --- COMPLETE 5-SECTION RULE BOOK CONTENT ---
        const RULE_SECTIONS = [
            {
                title: '01. 2-Lane MOBA Battlefield & Controls',
                html: `
                    <p>Matches run for <strong class="text-amber-300">90.0 seconds</strong> across a 2-Lane MOBA arena (<strong class="text-cyan-300">Top Lane</strong> and <strong class="text-cyan-300">Bottom Lane</strong>) separated by a central jungle wall with bridge crossings.</p>
                    <ul class="list-disc pl-5 space-y-1.5">
                        <li><strong class="text-white">Squad Selection:</strong> Press <code class="text-cyan-300">[1–4]</code> or click a player hull/roster card to isolate one unit. Press <code class="text-cyan-300">[ESC]</code> or <code class="text-cyan-300">[SPACE]</code> to command all 4 players.</li>
                        <li><strong class="text-white">Movement & Focus Fire:</strong> <strong>Left-Click</strong> anywhere on the arena to issue a move waypoint (units automatically path through bridges). <strong>Right-Click</strong> an enemy unit, Siege Tower, Overlord Daemon, or exposed Core Nexus to lock focus fire.</li>
                        <li><strong class="text-white">Stances & Pause:</strong> Use <code class="text-cyan-300">[Q]</code> Attack, <code class="text-cyan-300">[W]</code> Push, <code class="text-cyan-300">[E]</code> Hold, <code class="text-cyan-300">[R]</code> Retreat, and <code class="text-cyan-300">[P]</code> to pause/unpause.</li>
                    </ul>
                `
            },
            {
                title: '02. Squad Classes, Ultimates & Revives',
                html: `
                    <p>Each unit builds <strong class="text-amber-300">Ultimate Charge</strong> during combat. When at <code class="text-amber-300">100%</code>, press <code class="text-cyan-300">[F]</code> or click the unit's <strong>ULT READY</strong> button:</p>
                    <ul class="list-disc pl-5 space-y-1.5">
                        <li><strong class="text-sky-400">Vanguard (Aegis Firewall):</strong> Frontline tank that projects an energy shield blocking incoming enemy projectiles for <code class="text-white">3.5s</code>.</li>
                        <li><strong class="text-emerald-400">Striker (Phase Dash):</strong> Agile flanker that teleports toward your target and immediately resets its attack cooldown.</li>
                        <li><strong class="text-pink-400">Sniper (Railgun Piercer):</strong> Long-range marksman firing a high-velocity railgun beam that pierces cover barriers and hits all enemies in a line.</li>
                        <li><strong class="text-amber-400">Tactician (Nano-Overdrive):</strong> Support medic whose ultimate triggers a massive AoE burst heal and cleanses stuns and slows.</li>
                        <li><strong class="text-white">Revive Beacons & Duo Synergies:</strong> Downed units respawn at base after a revive timer. Pairing <em>Vanguard + Sniper</em> in the same lane grants <code class="text-cyan-300">+10% Range</code>; <em>Striker + Tactician</em> grants <code class="text-emerald-300">+10% Move Speed</code>.</li>
                    </ul>
                `
            },
            {
                title: '03. Fatigue, Timeouts & Overlord Daemon',
                html: `
                    <p>Active play accumulates <strong class="text-amber-300">Tiredness</strong>, reducing effective Reaction and Game Sense stats during a match and across rounds.</p>
                    <ul class="list-disc pl-5 space-y-1.5">
                        <li><strong class="text-white">Tactical Timeouts:</strong> You have <code class="text-amber-300">2 Timeout Charges</code> per match. Calling a Timeout freezes the arena and reduces squad Tiredness by <strong class="text-emerald-400">-45%</strong>.</li>
                        <li><strong class="text-purple-400">Overlord Daemon (60.0s Boss):</strong> At the <code class="text-white">60.0s</code> mark, the Overlord Daemon spawns at the center intersection. Landing the killing blow awards <strong class="text-purple-300">+250 PTS</strong> and a 12-second <strong>Daemon Overdrive</strong> buff (<code class="text-white">+25% DMG</code> & empowered Cyber-Minions).</li>
                        <li><strong class="text-white">HQ Training & Cryo-Spa:</strong> Between rounds, run Training Drills (<code class="text-white">+3 Stat / +15% Tiredness</code>) or buy a Team Cryo-Spa (<code class="text-emerald-300">-40% Tiredness</code>).</li>
                    </ul>
                `
            },
            {
                title: '04. Strategy Deck & Tech Lab (Programmer)',
                html: `
                    <p>You hold up to <strong class="text-cyan-300">3 Strategy Cards</strong> at once (<code class="text-cyan-300">[Z / X / C]</code> hotkeys). Playing a card cycles a new card from your deck.</p>
                    <ul class="list-disc pl-5 space-y-1.5">
                        <li><strong class="text-white">Standard Cards & Card Shredder:</strong> Purchased in the Rival Coach Shop with zero heat. You can also pay <code class="text-amber-300">$2,000</code> in HQ to shred unwanted cards for tighter deck cycling.</li>
                        <li><strong class="text-rose-400">Illegal Overclocked Cards & Counter-Audit:</strong> Sold by the <strong>Programmer</strong> in Tab 4 of HQ. Spikes <strong class="text-rose-400">Rival Coach Suspicion</strong>. At <code class="text-rose-400">100%</code> Suspicion, you get one 3-second <strong>SCRAMBLE TELEMETRY</strong> defense event per match to evade an instant forfeit!</li>
                    </ul>
                `
            },
            {
                title: '05. Calling BS!, Siege Towers & Core Breach',
                html: `
                    <p>In every match, 1–2 enemy players run illegal cheats. Click <code class="text-rose-300">E1–E4</code> on the right panel to audit waveforms and visual clues:</p>
                    <ul class="list-disc pl-5 space-y-1.5">
                        <li><strong class="text-white">Destructible Siege Towers & Core Nexus:</strong> Each lane has Allied and Rival Siege Towers (<strong class="text-emerald-400">+320 PTS</strong> on kill). Destroying either Rival Tower exposes the <strong class="text-rose-400">Rival Main Core</strong>—demolishing it wins the match instantly!</li>
                        <li><strong class="text-white">Visual & Waveform Cheat Clues:</strong> Watch for <strong>Aimbot</strong> (600+ APM & snappy target laser lines), <strong>2.4x Damage Injection</strong> (Packet errors), <strong>Wallhack</strong> (shots passing straight through intact barriers), and <strong>Illegal HP Regen</strong> (floating green <code class="text-emerald-400">+</code> particles).</li>
                    </ul>
                `
            }
        ];

        function openRuleBook(tabIdx = 0) {
            state.ruleTab = tabIdx;
            if (state.inBattle) state.paused = true;
            renderRuleTab();
            document.getElementById('rules-modal').classList.remove('hidden');
        }

        function renderRuleTab() {
            document.querySelectorAll('.rule-tab-btn').forEach((btn, i) => {
                btn.className = `rule-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    i === state.ruleTab ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
                }`;
            });
            const sec = RULE_SECTIONS[state.ruleTab] || RULE_SECTIONS[0];
            document.getElementById('rule-tab-body').innerHTML = `
                <h4 class="text-base font-extrabold text-white">${sec.title}</h4>
                ${sec.html}
            `;
        }

        // --- HUD & UI RENDERERS ---
        function updateAllHUD() {
            document.getElementById('hud-round').textContent = `${state.round} / ${state.maxRounds}`;
            document.getElementById('hud-cash').textContent = `$${state.cash.toLocaleString()}`;
            document.getElementById('hud-morale').textContent = `${state.morale}%`;

            const preset = DIFFICULTIES[state.difficulty] || DIFFICULTIES.pro;
            const livesEl = document.getElementById('hud-lives');
            livesEl.innerHTML = Array.from({ length: preset.lives }).map((_, i) => `
                <svg class="w-4 h-4 ${i < state.lives ? 'text-rose-500 fill-rose-500' : 'text-slate-700'}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
            `).join('');

            if (!state.inBattle) return;

            document.getElementById('score-ally').textContent = Math.round(state.scoreAlly);
            document.getElementById('score-enemy').textContent = Math.round(state.scoreEnemy);
            document.getElementById('match-clock').textContent = `${state.matchTime.toFixed(1)}s`;
            document.getElementById('timeout-charges').textContent = `${state.timeoutCharges} LEFT`;

            const pauseBtn = document.getElementById('btn-pause-match');
            if (pauseBtn) {
                pauseBtn.textContent = state.paused ? 'RESUME [P]' : 'PAUSE [P]';
                pauseBtn.className = `px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition ${
                    state.paused
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-cyan-300'
                }`;
            }

            const susp = Math.round(state.suspicion);
            document.getElementById('suspicion-text').textContent = `${susp}%`;
            document.getElementById('suspicion-bar').style.width = `${susp}%`;

            const regenPct = state.hand.length >= 3 ? 100 : Math.min(100, (state.handRegenTimer / getCardRegenDuration()) * 100);
            document.getElementById('card-regen-bar').style.width = `${regenPct}%`;
            const deckCountEl = document.getElementById('deck-pile-count');
            if (deckCountEl) deckCountEl.textContent = state.deck.length;

            const buffBar = document.getElementById('active-buffs-bar');
            if (buffBar) {
                const buffDefs = [
                    { key: 'daemonOverdrive', label: 'DAEMON OVERDRIVE', cls: 'bg-purple-950/90 border-purple-400 text-purple-200' },
                    { key: 'overclock', label: 'OVERCLOCK', cls: 'bg-cyan-950/90 border-cyan-400 text-cyan-200' },
                    { key: 'killbox', label: 'KILL-BOX', cls: 'bg-amber-950/90 border-amber-400 text-amber-200' },
                    { key: 'smoke', label: 'HOLO-SMOKE', cls: 'bg-indigo-950/90 border-indigo-400 text-indigo-200' },
                    { key: 'illAim', label: 'KERNEL_AIM', cls: 'bg-rose-950/90 border-rose-500 text-rose-200' },
                    { key: 'illGhost', label: 'GHOST_SPOOF', cls: 'bg-rose-950/90 border-rose-500 text-rose-200' },
                    { key: 'illStim', label: 'STIM_INJECT', cls: 'bg-rose-950/90 border-rose-500 text-rose-200' }
                ];
                buffBar.innerHTML = buffDefs
                    .filter(b => state.buffs[b.key] > 0)
                    .map(b => `<span class="px-2 py-0.5 rounded border text-[10px] font-mono-tech font-bold ${b.cls}">${b.label} ${state.buffs[b.key].toFixed(1)}s</span>`)
                    .join('');
            }

            const selStatus = document.getElementById('selection-status');
            const floatPill = document.getElementById('floating-all-pill');
            if (state.selectedAllyIdx === -1) {
                selStatus.textContent = `ENTIRE SQUAD (${state.allies.length}/${state.allies.length})`;
                floatPill.classList.add('hidden');
            } else {
                const u = state.allies[state.selectedAllyIdx];
                selStatus.textContent = `ISOLATED: [${state.selectedAllyIdx + 1}] ${u ? u.name : ''}`;
                document.getElementById('isolated-unit-label').textContent = `CONTROLLING: [${state.selectedAllyIdx + 1}] ${u ? u.name : ''}`;
                floatPill.classList.remove('hidden');
            }

            renderAllyRosterHUD();
            renderEnemyInspectionHUD();
            updateStanceButtonsHUD();
        }

        function renderAllyRosterHUD() {
            const list = document.getElementById('ally-roster-list');
            list.innerHTML = state.allies.map((u, idx) => {
                const isSelected = state.selectedAllyIdx === idx;
                const hpPct = Math.max(0, (u.hp / u.maxHp) * 100);
                const ultPct = Math.min(100, Math.round(u.ultCharge || 0));
                const ultReady = ultPct >= 100 && u.hp > 0;
                const tired = Math.round(u.profile.tiredness);
                const spdDisplay = Math.round(u.moveSpeed * 1000);
                let focusTag = '';
                if (u.focusEnemyIdx !== null && state.enemies[u.focusEnemyIdx]) {
                    focusTag = `LOCK: ${state.enemies[u.focusEnemyIdx].code}`;
                } else if (u.focusTowerId) {
                    const tw = [...state.towers, ...state.cores, ...(state.daemonBoss ? [state.daemonBoss] : [])].find(t => t.id === u.focusTowerId);
                    if (tw && tw.hp > 0) focusTag = `SIEGE: ${tw.lane || 'TARGET'}`;
                }

                return `
                    <div data-select-ally="${idx}" class="p-2.5 rounded-xl border cursor-pointer transition ${
                        isSelected
                            ? 'bg-cyan-500/15 border-cyan-400 shadow-md'
                            : 'bg-slate-950/90 border-slate-800 hover:border-slate-600'
                    }">
                        <div class="flex items-center justify-between mb-1">
                            <div class="flex items-center gap-1.5">
                                <span class="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono-tech font-bold text-cyan-300">[${idx + 1}]</span>
                                <span class="text-cyan-400">${getClassSvg(u.cls, 'w-3.5 h-3.5')}</span>
                                <span class="text-xs font-bold text-white truncate max-w-[95px]">${u.name}</span>
                            </div>
                            <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded ${focusTag ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-slate-900 text-slate-300'}">${focusTag || u.stance}</span>
                        </div>

                        ${u.hp > 0 ? `
                            <div class="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mb-1">
                                <div class="h-full bg-emerald-400 transition-all duration-150" style="width: ${hpPct}%"></div>
                            </div>
                            <div class="flex justify-between text-[10px] font-mono-tech text-slate-400">
                                <span>HP ${Math.round(u.hp)}/${u.maxHp}</span>
                                <span class="${tired > 60 ? 'text-rose-400' : 'text-amber-300'}">TIRED ${tired}%</span>
                            </div>
                            <div class="flex justify-between items-center text-[9px] font-mono-tech text-slate-500 mt-0.5">
                                <span>${u.assignedLane} • SPD ${spdDisplay}</span>
                                ${ultReady ? `
                                    <button type="button" data-trigger-ult="${idx}" class="px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[9px] animate-pulse">
                                        ULT [F]: ${CLASSES[u.cls].ultName.toUpperCase()}
                                    </button>
                                ` : `<span class="text-amber-400/80">ULT ${ultPct}%</span>`}
                            </div>
                            ${u.synergyLabel ? `<div class="text-[9px] font-mono-tech text-cyan-300 mt-0.5">${u.synergyLabel}</div>` : ''}
                        ` : `
                            <div class="bg-rose-950/50 border border-rose-500/40 rounded px-2 py-1 text-center font-mono-tech text-[11px] font-bold text-rose-300">
                                REVIVING IN ${u.respawnTimer.toFixed(1)}s
                            </div>
                        `}
                    </div>
                `;
            }).join('');

            list.querySelectorAll('[data-select-ally]').forEach(el => {
                el.onclick = () => {
                    AudioEngine.click();
                    const idx = Number(el.dataset.selectAlly);
                    state.selectedAllyIdx = state.selectedAllyIdx === idx ? -1 : idx;
                    updateAllHUD();
                };
            });

            list.querySelectorAll('[data-trigger-ult]').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    triggerUnitUltimate(Number(btn.dataset.triggerUlt));
                };
            });
        }

        function renderEnemyInspectionHUD() {
            const grid = document.getElementById('enemy-roster-grid');
            grid.innerHTML = state.enemies.map((e, idx) => {
                const active = state.inspectedEnemyIdx === idx;
                return `
                    <button data-inspect-enemy="${idx}" class="p-2 rounded-lg border text-left transition ${
                        active ? 'bg-rose-500/20 border-rose-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }">
                        <div class="flex items-center justify-between text-xs font-mono-tech font-bold">
                            <span>${e.code}</span>
                            <span class="text-[10px]">${e.hp > 0 ? Math.round(e.hp) + ' HP' : 'DOWN'}</span>
                        </div>
                        <div class="text-[10px] text-slate-400 truncate">${e.cls} • ${e.assignedLane}</div>
                    </button>
                `;
            }).join('');

            grid.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => {
                    AudioEngine.click();
                    state.inspectedEnemyIdx = Number(btn.dataset.inspectEnemy);
                    renderEnemyInspectionHUD();
                };
            });
        }

        function updateStanceButtonsHUD() {
            const targetUnit = state.selectedAllyIdx === -1 ? state.allies[0] : state.allies[state.selectedAllyIdx];
            const activeStance = targetUnit ? targetUnit.stance : 'ATTACK';

            document.querySelectorAll('.stance-btn').forEach(btn => {
                const isAct = btn.dataset.stance === activeStance;
                btn.className = `stance-btn px-2 py-1.5 rounded border text-xs font-bold font-mono-tech flex items-center justify-between transition ${
                    isAct
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`;
            });
        }

        function renderStrategyHand() {
            const handCountEl = document.getElementById('hand-count');
            const grid = document.getElementById('strategy-hand-grid');
            if (!handCountEl || !grid) return;

            handCountEl.textContent = `${state.hand.length} / 3`;
            const hotkeys = ['Z', 'X', 'C'];

            if (state.hand.length === 0) {
                grid.innerHTML = `<div class="col-span-3 py-5 text-center text-xs font-mono-tech text-slate-500 border border-dashed border-slate-800 rounded-lg">REGENERATING STRATEGY CARDS...</div>`;
                return;
            }

            grid.innerHTML = state.hand.map((cardId, idx) => {
                const c = ALL_CARD_MAP[cardId];
                if (!c) return '';
                const hk = hotkeys[idx] || '';
                return `
                    <button type="button" data-play-card="${idx}" class="p-2.5 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                        c.isIllegal
                            ? 'illegal-card text-rose-100'
                            : 'bg-slate-950 hover:bg-slate-800/90 border-slate-700 hover:border-cyan-400 text-slate-200'
                    }">
                        <div class="flex items-center justify-between gap-1 mb-1">
                            <span class="text-xs font-extrabold ${c.isIllegal ? 'text-rose-300 font-mono-tech' : 'text-cyan-300'}">${c.name}</span>
                            <div class="flex items-center gap-1 shrink-0">
                                ${c.isIllegal ? `<span class="text-[9px] font-mono-tech px-1 rounded bg-rose-500/30 text-rose-200">+${c.heat}% HEAT</span>` : ''}
                                <span class="text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">[${hk}]</span>
                            </div>
                        </div>
                        <p class="text-[11px] text-slate-300 leading-snug mb-1.5">${c.desc}</p>
                        <div class="text-[10px] font-mono-tech font-bold uppercase ${c.isIllegal ? 'text-rose-400' : 'text-cyan-400'}">CLICK OR [${hk}] TO DEPLOY</div>
                    </button>
                `;
            }).join('');

            grid.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => playStrategyCard(Number(btn.dataset.playCard));
            });
        }

        function setSquadStance(stance) {
            if (!state.inBattle) return;
            AudioEngine.click();
            if (state.selectedAllyIdx === -1) {
                state.allies.forEach(u => {
                    u.stance = stance;
                    u.targetX = null;
                    u.targetY = null;
                    u.focusEnemyIdx = null;
                    u.focusTowerId = null;
                });
            } else if (state.allies[state.selectedAllyIdx]) {
                const u = state.allies[state.selectedAllyIdx];
                u.stance = stance;
                u.targetX = null;
                u.targetY = null;
                u.focusEnemyIdx = null;
                u.focusTowerId = null;
            }
            updateStanceButtonsHUD();
        }

        // --- 2-LANE MOBA CANVAS RENDERING ---
        function drawArenaCanvas() {
            const canvas = document.getElementById('arena-canvas');
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
                canvas.width = Math.floor(rect.width);
                canvas.height = Math.floor(rect.height);
            }
            const ctx = canvas.getContext('2d');
            const W = canvas.width;
            const H = canvas.height;
            if (W === 0 || H === 0 || !state.currentMap) return;

            ctx.fillStyle = state.currentMap.bgTint;
            ctx.fillRect(0, 0, W, H);

            ctx.strokeStyle = state.currentMap.gridColor;
            ctx.lineWidth = 1;
            const step = 34;
            for (let x = 0; x < W; x += step) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
            }
            for (let y = 0; y < H; y += step) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
            }

            // Highlight Top & Bottom MOBA Lane Corridors
            ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
            ctx.fillRect(W * 0.04, H * 0.08, W * 0.92, H * 0.30);
            ctx.fillRect(W * 0.04, H * 0.62, W * 0.92, H * 0.30);

            ctx.save();
            ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
            ctx.font = '800 13px "JetBrains Mono"';
            ctx.textAlign = 'center';
            ctx.fillText('TOP LANE', W * 0.50, H * 0.12);
            ctx.fillText('BOTTOM LANE', W * 0.50, H * 0.90);
            ctx.restore();

            // Central Jungle Divider Walls & Bridge Crossings
            state.jungleBlocks.forEach(jb => {
                const jx = jb.x * W, jy = jb.y * H, jw = jb.w * W, jh = jb.h * H;
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(jx, jy, jw, jh);
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1.8;
                ctx.strokeRect(jx, jy, jw, jh);

                ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(jx, jy); ctx.lineTo(jx + jw, jy + jh);
                ctx.moveTo(jx + jw, jy); ctx.lineTo(jx, jy + jh);
                ctx.stroke();
            });

            state.bridges.forEach(bx => {
                ctx.fillStyle = 'rgba(6, 182, 212, 0.22)';
                ctx.font = '700 8px "JetBrains Mono"';
                ctx.textAlign = 'center';
                ctx.fillText('BRIDGE', bx * W, H * 0.44);
            });

            // Spawn Bases
            ctx.fillStyle = 'rgba(6, 182, 212, 0.08)';
            ctx.fillRect(W * 0.03, H * 0.10, W * 0.08, H * 0.80);
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
            ctx.strokeRect(W * 0.03, H * 0.10, W * 0.08, H * 0.80);

            ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
            ctx.fillRect(W * 0.89, H * 0.10, W * 0.08, H * 0.80);
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
            ctx.strokeRect(W * 0.89, H * 0.10, W * 0.08, H * 0.80);

            // Render Main Core Nexuses
            state.cores.forEach(core => {
                if (core.hp <= 0) return;
                const cx = core.x * W, cy = core.y * H;
                const isAllyCore = core.team === 1;
                const exposed = isCoreExposed(core.team);

                ctx.save();
                ctx.fillStyle = isAllyCore ? '#083344' : '#4c0519';
                ctx.strokeStyle = exposed ? (isAllyCore ? '#22d3ee' : '#fb7185') : '#475569';
                ctx.lineWidth = exposed ? 2.6 : 1.5;
                ctx.beginPath();
                ctx.moveTo(cx, cy - 20);
                ctx.lineTo(cx + 20, cy);
                ctx.lineTo(cx, cy + 20);
                ctx.lineTo(cx - 20, cy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = exposed ? (isAllyCore ? '#67e8f9' : '#fda4af') : '#64748b';
                ctx.beginPath();
                ctx.arc(cx, cy, 6, 0, Math.PI * 2);
                ctx.fill();

                const barW = 42;
                const hpPct = Math.max(0, core.hp / core.maxHp);
                ctx.fillStyle = '#090d16';
                ctx.fillRect(cx - barW / 2, cy - 29, barW, 4);
                ctx.fillStyle = exposed ? (isAllyCore ? '#22d3ee' : '#fb7185') : '#64748b';
                ctx.fillRect(cx - barW / 2, cy - 29, barW * hpPct, 4);

                ctx.fillStyle = exposed ? '#f8fafc' : '#94a3b8';
                ctx.font = '800 7.5px "JetBrains Mono"';
                ctx.textAlign = 'center';
                ctx.fillText(exposed ? `${core.code}` : 'SHIELDED', cx, cy - 33);
                ctx.restore();
            });

            // Render Neutral Jungle Boss (Overlord Daemon)
            if (state.daemonBoss && state.daemonBoss.hp > 0) {
                const boss = state.daemonBoss;
                const bx = boss.x * W, by = boss.y * H;
                ctx.save();
                ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
                ctx.beginPath(); ctx.arc(bx, by, 28, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI / 3) * i;
                    const px = bx + Math.cos(a) * 19, py = by + Math.sin(a) * 19;
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fillStyle = '#3b0764';
                ctx.fill();
                ctx.stroke();

                const barW = 48;
                const hpPct = Math.max(0, boss.hp / boss.maxHp);
                ctx.fillStyle = '#090d16';
                ctx.fillRect(bx - barW / 2, by - 28, barW, 4.5);
                ctx.fillStyle = '#c084fc';
                ctx.fillRect(bx - barW / 2, by - 28, barW * hpPct, 4.5);

                ctx.fillStyle = '#e9d5ff';
                ctx.font = '800 8px "JetBrains Mono"';
                ctx.textAlign = 'center';
                ctx.fillText(`DAEMON (${Math.round(boss.hp)})`, bx, by - 32);
                ctx.restore();
            }

            // Render Cyber-Minion Squads
            state.minions.forEach(m => {
                if (m.hp <= 0) return;
                const mx = m.x * W, my = m.y * H;
                const isAllyM = m.team === 1;
                ctx.fillStyle = isAllyM ? '#38bdf8' : '#fb7185';
                ctx.beginPath();
                ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#090d16';
                ctx.lineWidth = 1.2;
                ctx.stroke();

                const barW = 14;
                const barH = 2.5;
                const hpPct = Math.max(0, Math.min(1, m.hp / (m.maxHp || 1)));
                ctx.fillStyle = '#090d16';
                ctx.fillRect(mx - barW / 2, my - 10, barW, barH);
                ctx.fillStyle = isAllyM ? '#10b981' : '#f43f5e';
                ctx.fillRect(mx - barW / 2, my - 10, barW * hpPct, barH);
            });

            // Speed Pads
            state.speedPads.forEach(pad => {
                const px = pad.x * W, py = pad.y * H, pr = pad.r * Math.min(W, H);
                ctx.beginPath();
                ctx.arc(px, py, pr, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.fillStyle = '#6ee7b7';
                ctx.font = '700 8px "JetBrains Mono"';
                ctx.textAlign = 'center';
                ctx.fillText('SPD', px, py + 3);
            });

            // Nano-Med Stations
            state.medStations.forEach(med => {
                const mx = med.x * W, my = med.y * H;
                if (med.active) {
                    ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
                    ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#10b981';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#10b981';
                    ctx.fillRect(mx - 5, my - 2, 10, 4);
                    ctx.fillRect(mx - 2, my - 5, 4, 10);
                } else {
                    ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
                    ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
                }
            });

            // 4 MOBA Destructible Siege Towers
            state.towers.forEach(tower => {
                const tx = tower.x * W;
                const ty = tower.y * H;

                if (tower.hp <= 0) {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath(); ctx.arc(tx, ty, 14, 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
                    ctx.font = '700 8px "JetBrains Mono"';
                    ctx.textAlign = 'center';
                    ctx.fillText('RUINED', tx, ty + 3);
                    ctx.restore();
                    return;
                }

                const isAllyTower = tower.team === 1;
                const rangePx = 0.17 * Math.min(W, H);

                ctx.beginPath();
                ctx.arc(tx, ty, rangePx, 0, Math.PI * 2);
                ctx.fillStyle = isAllyTower ? 'rgba(6, 182, 212, 0.05)' : 'rgba(244, 63, 94, 0.05)';
                ctx.fill();
                ctx.strokeStyle = isAllyTower ? 'rgba(34, 211, 238, 0.22)' : 'rgba(251, 113, 133, 0.22)';
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.fillStyle = isAllyTower ? '#0c4a6e' : '#881337';
                ctx.strokeStyle = isAllyTower ? '#22d3ee' : '#fb7185';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                for (let i = 0; i < 8; i++) {
                    const a = (Math.PI / 4) * i + Math.PI / 8;
                    const px = tx + Math.cos(a) * 16;
                    const py = ty + Math.sin(a) * 16;
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = isAllyTower ? '#67e8f9' : '#fda4af';
                ctx.beginPath();
                ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
                ctx.fill();

                const barW = 38;
                const hpPct = Math.max(0, tower.hp / tower.maxHp);
                ctx.fillStyle = '#090d16';
                ctx.fillRect(tx - barW / 2, ty - 26, barW, 4.5);
                ctx.fillStyle = isAllyTower ? '#22d3ee' : '#fb7185';
                ctx.fillRect(tx - barW / 2, ty - 26, barW * hpPct, 4.5);

                ctx.fillStyle = '#e2e8f0';
                ctx.font = '800 8px "JetBrains Mono"';
                ctx.textAlign = 'center';
                ctx.fillText(`${tower.code} (${Math.round(tower.hp)})`, tx, ty - 30);
            });

            // Destructible Cover Barriers
            state.covers.forEach(cov => {
                if (cov.hp <= 0) return;
                const cx = cov.x * W, cy = cov.y * H, cw = cov.w * W, ch = cov.h * H;
                const ratio = cov.hp / cov.maxHp;

                ctx.fillStyle = '#1e293b';
                ctx.fillRect(cx, cy, cw, ch);
                ctx.strokeStyle = ratio < 0.45 ? '#f59e0b' : '#475569';
                ctx.lineWidth = 2;
                ctx.strokeRect(cx, cy, cw, ch);

                if (ratio < 0.75) {
                    ctx.strokeStyle = '#94a3b8';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(cx + cw * 0.2, cy + ch * 0.2);
                    ctx.lineTo(cx + cw * 0.6, cy + ch * 0.5);
                    ctx.lineTo(cx + cw * 0.35, cy + ch * 0.85);
                    ctx.stroke();
                }

                ctx.fillStyle = '#090d16';
                ctx.fillRect(cx, cy - 6, cw, 3.5);
                ctx.fillStyle = ratio > 0.5 ? '#38bdf8' : '#f59e0b';
                ctx.fillRect(cx, cy - 6, cw * ratio, 3.5);
            });

            // Right-Click Focus Target Tether Lines & Crosshairs
            const focusedEnemySet = new Set();
            const focusedTowerSet = new Set();

            state.allies.forEach(u => {
                if (u.hp <= 0) return;
                if (u.focusEnemyIdx !== null && state.enemies[u.focusEnemyIdx] && state.enemies[u.focusEnemyIdx].hp > 0) {
                    const te = state.enemies[u.focusEnemyIdx];
                    focusedEnemySet.add(u.focusEnemyIdx);
                    ctx.save();
                    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
                    ctx.setLineDash([5, 4]);
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(u.x * W, u.y * H);
                    ctx.lineTo(te.x * W, te.y * H);
                    ctx.stroke();
                    ctx.restore();
                } else if (u.focusTowerId) {
                    const tt = [...state.towers, ...state.cores, ...(state.daemonBoss ? [state.daemonBoss] : [])].find(t => t.id === u.focusTowerId && t.hp > 0);
                    if (tt) {
                        focusedTowerSet.add(tt.id);
                        ctx.save();
                        ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
                        ctx.setLineDash([5, 4]);
                        ctx.lineWidth = 1.6;
                        ctx.beginPath();
                        ctx.moveTo(u.x * W, u.y * H);
                        ctx.lineTo(tt.x * W, tt.y * H);
                        ctx.stroke();
                        ctx.restore();
                    }
                }
            });

            focusedEnemySet.forEach(eIdx => {
                const te = state.enemies[eIdx];
                if (!te || te.hp <= 0) return;
                const tx = te.x * W, ty = te.y * H;
                ctx.save();
                ctx.strokeStyle = '#fb7185';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(tx, ty, 22, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(tx - 27, ty); ctx.lineTo(tx - 16, ty);
                ctx.moveTo(tx + 16, ty); ctx.lineTo(tx + 27, ty);
                ctx.moveTo(tx, ty - 27); ctx.lineTo(tx, ty - 16);
                ctx.moveTo(tx, ty + 16); ctx.lineTo(tx, ty + 27);
                ctx.stroke();
                ctx.restore();
            });

            focusedTowerSet.forEach(tId => {
                const tt = [...state.towers, ...state.cores, ...(state.daemonBoss ? [state.daemonBoss] : [])].find(t => t.id === tId);
                if (!tt || tt.hp <= 0) return;
                const tx = tt.x * W, ty = tt.y * H;
                ctx.save();
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 2.2;
                ctx.strokeRect(tx - 21, ty - 21, 42, 42);
                ctx.restore();
            });

            // Sniper Railgun Piercer Beams
            state.railgunBeams.forEach(beam => {
                ctx.save();
                ctx.strokeStyle = '#f472b6';
                ctx.lineWidth = Math.max(1.5, beam.life * 10);
                ctx.beginPath();
                ctx.moveTo(beam.x1 * W, beam.y1 * H);
                ctx.lineTo(beam.x2 * W, beam.y2 * H);
                ctx.stroke();
                ctx.restore();
            });

            // Draw Allied Units & Tactical Waypoints
            state.allies.forEach((u, idx) => {
                const ux = u.x * W, uy = u.y * H;

                if (u.hp > 0 && u.targetX !== null && u.targetY !== null) {
                    const wx = u.targetX * W, wy = u.targetY * H;
                    ctx.save();
                    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath(); ctx.moveTo(ux, uy); ctx.lineTo(wx, wy); ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.strokeStyle = '#22d3ee';
                    ctx.beginPath(); ctx.arc(wx, wy, 5, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }

                if (u.hp <= 0) {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath(); ctx.arc(ux, uy, 12, 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = '#38bdf8';
                    ctx.font = '700 9px "JetBrains Mono"';
                    ctx.textAlign = 'center';
                    ctx.fillText(`REV ${u.respawnTimer.toFixed(1)}s`, ux, uy + 3);
                    ctx.restore();
                    return;
                }

                if (state.selectedAllyIdx === idx || state.selectedAllyIdx === -1) {
                    ctx.strokeStyle = state.selectedAllyIdx === idx ? '#fde047' : 'rgba(34, 211, 238, 0.45)';
                    ctx.lineWidth = state.selectedAllyIdx === idx ? 2.5 : 1.2;
                    ctx.beginPath(); ctx.arc(ux, uy, 18, 0, Math.PI * 2); ctx.stroke();
                }

                // Vanguard Aegis Firewall Dome
                if (u.aegisTimer > 0) {
                    ctx.save();
                    ctx.strokeStyle = '#38bdf8';
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
                    ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.arc(ux, uy, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.restore();
                }

                drawClassHull(ctx, ux, uy, u.cls, '#0284c7', '#e0f2fe', u.speedBoostTimer > 0);
                drawUnitHealthBar(ctx, ux, uy, u.hp, u.maxHp, '#10b981', `[${idx + 1}] ${u.name}`);
            });

            // Draw Enemy Units (Respecting Fog of War on Underground Difficulty)
            state.enemies.forEach((e, idx) => {
                if (e.hp <= 0) return;
                if (!isEnemyVisibleInFog(e)) return;

                const ex = e.x * W, ey = e.y * H;

                if (state.inspectedEnemyIdx === idx) {
                    ctx.strokeStyle = '#fb7185';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(ex, ey, 19, 0, Math.PI * 2); ctx.stroke();
                }

                // AIMBOT Visual Telemetry Clue: Snappy target lock laser sightline
                if (e.cheat === 'AIMBOT') {
                    const nearestA = findNearestTarget(e, state.allies);
                    if (nearestA && Math.hypot(nearestA.x - e.x, nearestA.y - e.y) <= e.range * 1.15) {
                        ctx.save();
                        ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(ex, ey);
                        ctx.lineTo(nearestA.x * W, nearestA.y * H);
                        ctx.stroke();
                        ctx.restore();
                    }
                }

                drawClassHull(ctx, ex, ey, e.cls, '#be123c', '#ffe4e6', e.speedBoostTimer > 0);
                drawUnitHealthBar(ctx, ex, ey, e.hp, e.maxHp, '#f43f5e', e.code);

                if (e.stunTimer > 0) {
                    ctx.fillStyle = '#fde047';
                    ctx.font = '800 9px "JetBrains Mono"';
                    ctx.textAlign = 'center';
                    ctx.fillText('FROZEN', ex, ey + 24);
                }
            });

            // Fog of War Shading Overlay on Opposite Unscouted Lane (Underground Difficulty)
            if (state.difficulty === 'underground') {
                const topVisible = state.allies.some(a => a.hp > 0 && a.y < 0.50) || state.towers.some(t => t.team === 1 && t.hp > 0 && t.y < 0.50);
                const botVisible = state.allies.some(a => a.hp > 0 && a.y >= 0.50) || state.towers.some(t => t.team === 1 && t.hp > 0 && t.y >= 0.50);
                ctx.fillStyle = 'rgba(3, 7, 18, 0.58)';
                if (!topVisible) {
                    ctx.fillRect(W * 0.45, H * 0.08, W * 0.51, H * 0.30);
                }
                if (!botVisible) {
                    ctx.fillRect(W * 0.45, H * 0.62, W * 0.51, H * 0.30);
                }
            }

            // Projectiles (with WALLHACK glowing purple-red beam highlight)
            state.projectiles.forEach(p => {
                ctx.fillStyle = p.ignoresCover ? '#e879f9' : p.color;
                ctx.beginPath();
                ctx.arc(p.x * W, p.y * H, p.isCrit ? 4.4 : 3.2, 0, Math.PI * 2);
                ctx.fill();
            });

            // Particles
            state.particles.forEach(pt => {
                ctx.globalAlpha = Math.max(0, pt.life * 2);
                ctx.fillStyle = pt.color;
                ctx.beginPath();
                ctx.arc(pt.x * W, pt.y * H, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            });

            // Floating Combat Text Popups (CRIT!, +55, EVADED, etc.)
            state.floatingTexts.forEach(ft => {
                ctx.save();
                ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
                ctx.fillStyle = ft.color;
                ctx.font = '800 10px "JetBrains Mono"';
                ctx.textAlign = 'center';
                ctx.fillText(ft.text, ft.x * W, ft.y * H);
                ctx.restore();
            });
        }

        function drawClassHull(ctx, x, y, clsName, fillCol, strokeCol, hasSpeed) {
            ctx.save();
            ctx.fillStyle = fillCol;
            ctx.strokeStyle = hasSpeed ? '#34d399' : strokeCol;
            ctx.lineWidth = hasSpeed ? 2.5 : 1.8;

            ctx.beginPath();
            if (clsName === 'Vanguard') {
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI / 3) * i;
                    const px = x + Math.cos(a) * 13, py = y + Math.sin(a) * 13;
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
            } else if (clsName === 'Striker') {
                ctx.moveTo(x, y - 14);
                ctx.lineTo(x + 14, y);
                ctx.lineTo(x, y + 14);
                ctx.lineTo(x - 14, y);
            } else if (clsName === 'Sniper') {
                ctx.moveTo(x, y - 14);
                ctx.lineTo(x + 13, y + 11);
                ctx.lineTo(x - 13, y + 11);
            } else {
                const r = 12, c = 5;
                ctx.moveTo(x - r + c, y - r);
                ctx.lineTo(x + r - c, y - r);
                ctx.lineTo(x + r, y - r + c);
                ctx.lineTo(x + r, y + r - c);
                ctx.lineTo(x + r - c, y + r);
                ctx.lineTo(x - r + c, y + r);
                ctx.lineTo(x - r, y + r - c);
                ctx.lineTo(x - r, y - r + c);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        function drawUnitHealthBar(ctx, x, y, hp, maxHp, barCol, label) {
            const w = 32, h = 4;
            const pct = Math.max(0, Math.min(1, hp / maxHp));
            ctx.fillStyle = '#090d16';
            ctx.fillRect(x - w / 2, y - 22, w, h);
            ctx.fillStyle = barCol;
            ctx.fillRect(x - w / 2, y - 22, w * pct, h);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 9px "JetBrains Mono"';
            ctx.textAlign = 'center';
            ctx.fillText(label, x, y - 25);
        }

        // --- ANTI-CHEAT WAVEFORM TELEMETRY RENDERER ---
        function drawTelemetryWaveforms(timeSec) {
            const inspected = state.enemies[state.inspectedEnemyIdx];
            const isAimbot = inspected && inspected.cheat === 'AIMBOT' && inspected.hp > 0;
            const isDmgHack = inspected && inspected.cheat === 'DMG_HACK' && inspected.hp > 0;
            const isWallhack = inspected && inspected.cheat === 'WALLHACK' && inspected.hp > 0;

            const apmEl = document.getElementById('telemetry-apm-val');
            const pktEl = document.getElementById('telemetry-pkt-val');
            if (apmEl && inspected) {
                const apm = isAimbot ? Math.round(620 + Math.sin(timeSec * 18) * 65) : Math.round(235 + Math.sin(timeSec * 4) * 28);
                apmEl.textContent = `${apm} APM`;
                apmEl.className = isAimbot ? 'text-rose-400 font-bold' : 'text-cyan-400 font-bold';
            }
            if (pktEl && inspected) {
                if (isDmgHack || isWallhack) {
                    pktEl.textContent = isDmgHack ? 'ERR: 2.4x PAYLOAD' : 'ERR: CLIP-RAY PKT';
                    pktEl.className = 'text-rose-400 font-bold';
                } else {
                    pktEl.textContent = '99.4% OK';
                    pktEl.className = 'text-emerald-400 font-bold';
                }
            }

            const apmCvs = document.getElementById('apm-canvas');
            if (apmCvs) {
                const ctx = apmCvs.getContext('2d');
                const W = apmCvs.width = apmCvs.clientWidth || 240;
                const H = apmCvs.height = apmCvs.clientHeight || 48;
                ctx.clearRect(0, 0, W, H);
                ctx.strokeStyle = isAimbot ? '#f43f5e' : '#22d3ee';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                for (let x = 0; x < W; x += 4) {
                    const freq = isAimbot ? 0.35 : 0.08;
                    const amp = isAimbot ? H * 0.42 : H * 0.22;
                    const y = H / 2 + Math.sin(x * freq + timeSec * (isAimbot ? 22 : 6)) * amp;
                    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.stroke();
            }

            const pktCvs = document.getElementById('packet-canvas');
            if (pktCvs) {
                const ctx = pktCvs.getContext('2d');
                const W = pktCvs.width = pktCvs.clientWidth || 240;
                const H = pktCvs.height = pktCvs.clientHeight || 48;
                ctx.clearRect(0, 0, W, H);
                ctx.strokeStyle = (isDmgHack || isWallhack) ? '#fb7185' : '#10b981';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                for (let x = 0; x < W; x += 6) {
                    const spike = (isDmgHack || isWallhack) && ((x + Math.floor(timeSec * 40)) % 24 === 0) ? -H * 0.38 : Math.cos(x * 0.1 + timeSec * 5) * 6;
                    const y = H * 0.6 + spike;
                    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
        }

        // --- CANVAS MOUSE INTERACTION (LEFT-CLICK MOVE/SELECT, RIGHT-CLICK FOCUS TARGET) ---
        function setupArenaMouseControls() {
            const canvas = document.getElementById('arena-canvas');

            canvas.addEventListener('click', (e) => {
                if (!state.inBattle || state.paused || state.timeoutActive || state.counterAuditActive) return;
                const rect = canvas.getBoundingClientRect();
                const nx = (e.clientX - rect.left) / rect.width;
                const ny = (e.clientY - rect.top) / rect.height;

                for (let i = 0; i < state.allies.length; i++) {
                    const a = state.allies[i];
                    if (a.hp > 0 && Math.hypot(a.x - nx, a.y - ny) < 0.032) {
                        AudioEngine.click();
                        state.selectedAllyIdx = state.selectedAllyIdx === i ? -1 : i;
                        updateAllHUD();
                        return;
                    }
                }

                for (let i = 0; i < state.enemies.length; i++) {
                    const en = state.enemies[i];
                    if (en.hp > 0 && isEnemyVisibleInFog(en) && Math.hypot(en.x - nx, en.y - ny) < 0.035) {
                        AudioEngine.click();
                        state.inspectedEnemyIdx = i;
                        renderEnemyInspectionHUD();
                        return;
                    }
                }

                AudioEngine.click();
                if (state.selectedAllyIdx === -1) {
                    state.allies.forEach((a, idx) => {
                        if (a.hp > 0) {
                            const offY = (idx - 1.5) * 0.025;
                            a.targetX = Math.max(0.05, Math.min(0.95, nx));
                            a.targetY = Math.max(0.08, Math.min(0.92, ny + offY));
                            a.focusEnemyIdx = null;
                            a.focusTowerId = null;
                        }
                    });
                } else if (state.allies[state.selectedAllyIdx]) {
                    const u = state.allies[state.selectedAllyIdx];
                    u.targetX = Math.max(0.05, Math.min(0.95, nx));
                    u.targetY = Math.max(0.08, Math.min(0.92, ny));
                    u.focusEnemyIdx = null;
                    u.focusTowerId = null;
                }
            });

            canvas.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (!state.inBattle || state.paused || state.timeoutActive || state.counterAuditActive) return;
                const rect = canvas.getBoundingClientRect();
                const nx = (e.clientX - rect.left) / rect.width;
                const ny = (e.clientY - rect.top) / rect.height;

                // 1. Check Right-Click on Overlord Daemon Boss
                if (state.daemonBoss && state.daemonBoss.hp > 0 && Math.hypot(state.daemonBoss.x - nx, state.daemonBoss.y - ny) < 0.05) {
                    AudioEngine.targetLock();
                    if (state.selectedAllyIdx === -1) {
                        state.allies.forEach(a => {
                            if (a.hp > 0) {
                                a.focusEnemyIdx = null;
                                a.focusTowerId = state.daemonBoss.id;
                                a.targetX = null;
                                a.targetY = null;
                            }
                        });
                        addBattleLog('BOSS FOCUS', 'Entire squad locked onto OVERLORD DAEMON!', 'text-purple-300');
                    } else if (state.allies[state.selectedAllyIdx]) {
                        const u = state.allies[state.selectedAllyIdx];
                        u.focusEnemyIdx = null;
                        u.focusTowerId = state.daemonBoss.id;
                        u.targetX = null;
                        u.targetY = null;
                        addBattleLog('BOSS FOCUS', `${u.name} targeting OVERLORD DAEMON!`, 'text-purple-300');
                    }
                    updateAllHUD();
                    return;
                }

                // 2. Check Right-Click on Rival Siege Tower
                for (let i = 0; i < state.towers.length; i++) {
                    const tw = state.towers[i];
                    if (tw.team === -1 && tw.hp > 0 && Math.hypot(tw.x - nx, tw.y - ny) < 0.045) {
                        AudioEngine.targetLock();
                        if (state.selectedAllyIdx === -1) {
                            state.allies.forEach(a => {
                                if (a.hp > 0) {
                                    a.focusEnemyIdx = null;
                                    a.focusTowerId = tw.id;
                                    a.targetX = null;
                                    a.targetY = null;
                                }
                            });
                            addBattleLog('SIEGE ORDER', `Entire squad focusing ${tw.code} TOWER!`, 'text-amber-300');
                        } else if (state.allies[state.selectedAllyIdx]) {
                            const u = state.allies[state.selectedAllyIdx];
                            u.focusEnemyIdx = null;
                            u.focusTowerId = tw.id;
                            u.targetX = null;
                            u.targetY = null;
                            addBattleLog('SIEGE ORDER', `${u.name} focusing ${tw.code} TOWER!`, 'text-amber-300');
                        }
                        updateAllHUD();
                        return;
                    }
                }

                // 3. Check Right-Click on Exposed Rival Main Core
                const rivalCore = state.cores.find(c => c.team === -1 && c.hp > 0);
                if (rivalCore && Math.hypot(rivalCore.x - nx, rivalCore.y - ny) < 0.05) {
                    if (!isCoreExposed(-1)) {
                        showToast('CORE SHIELDED', 'Destroy either Rival Top or Bot Siege Tower first to expose the Rival Core!', 'border-amber-500');
                        return;
                    }
                    AudioEngine.targetLock();
                    if (state.selectedAllyIdx === -1) {
                        state.allies.forEach(a => {
                            if (a.hp > 0) {
                                a.focusEnemyIdx = null;
                                a.focusTowerId = rivalCore.id;
                                a.targetX = null;
                                a.targetY = null;
                            }
                        });
                        addBattleLog('CORE ASSAULT', 'Entire squad assaulting EXPOSED RIVAL MAIN CORE!', 'text-cyan-300');
                    } else if (state.allies[state.selectedAllyIdx]) {
                        const u = state.allies[state.selectedAllyIdx];
                        u.focusEnemyIdx = null;
                        u.focusTowerId = rivalCore.id;
                        u.targetX = null;
                        u.targetY = null;
                        addBattleLog('CORE ASSAULT', `${u.name} assaulting RIVAL MAIN CORE!`, 'text-cyan-300');
                    }
                    updateAllHUD();
                    return;
                }

                // 4. Check Right-Click on Enemy Unit
                let clickedEnemyIdx = -1;
                let bestDist = 0.045;
                state.enemies.forEach((en, idx) => {
                    if (en.hp <= 0 || !isEnemyVisibleInFog(en)) return;
                    const d = Math.hypot(en.x - nx, en.y - ny);
                    if (d < bestDist) {
                        bestDist = d;
                        clickedEnemyIdx = idx;
                    }
                });

                if (clickedEnemyIdx !== -1) {
                    AudioEngine.targetLock();
                    const targetEnemy = state.enemies[clickedEnemyIdx];
                    state.inspectedEnemyIdx = clickedEnemyIdx;

                    if (state.selectedAllyIdx === -1) {
                        state.allies.forEach(a => {
                            if (a.hp > 0) {
                                a.focusEnemyIdx = clickedEnemyIdx;
                                a.focusTowerId = null;
                                a.targetX = null;
                                a.targetY = null;
                            }
                        });
                        addBattleLog('FOCUS FIRE', `Entire squad locked onto ${targetEnemy.code} (${targetEnemy.cls})!`, 'text-rose-300');
                    } else if (state.allies[state.selectedAllyIdx]) {
                        const u = state.allies[state.selectedAllyIdx];
                        u.focusEnemyIdx = clickedEnemyIdx;
                        u.focusTowerId = null;
                        u.targetX = null;
                        u.targetY = null;
                        addBattleLog('FOCUS FIRE', `${u.name} locked onto ${targetEnemy.code} (${targetEnemy.cls})!`, 'text-rose-300');
                    }
                    updateAllHUD();
                }
            });
        }

        // --- KEYBOARD HOTKEYS ---
        function setupKeyboardHotkeys() {
            window.addEventListener('keydown', (e) => {
                if (state.onMainMenu) return;
                if (!document.getElementById('bs-modal').classList.contains('hidden')) return;
                if (!document.getElementById('rules-modal').classList.contains('hidden')) return;
                if (!document.getElementById('press-modal').classList.contains('hidden')) return;

                if (!state.inBattle) return;

                if (state.counterAuditActive) {
                    if (e.code === 'Space') {
                        e.preventDefault();
                        advanceCounterAuditWipe();
                    }
                    return;
                }

                const key = e.key.toUpperCase();
                if (key === 'P') {
                    e.preventDefault();
                    toggleMatchPause();
                    return;
                }

                if (key === '1' || key === '2' || key === '3' || key === '4') {
                    const idx = Number(key) - 1;
                    if (idx < state.allies.length) {
                        AudioEngine.click();
                        state.selectedAllyIdx = state.selectedAllyIdx === idx ? -1 : idx;
                        updateAllHUD();
                    }
                } else if (key === 'F') {
                    e.preventDefault();
                    if (state.selectedAllyIdx !== -1) {
                        triggerUnitUltimate(state.selectedAllyIdx);
                    } else {
                        const readyIdx = state.allies.findIndex(a => a.hp > 0 && (a.ultCharge || 0) >= 100);
                        if (readyIdx !== -1) {
                            triggerUnitUltimate(readyIdx);
                        } else {
                            showToast('ULTIMATE CHARGING', 'No squad member has reached 100% Ultimate Charge yet.', 'border-amber-500');
                        }
                    }
                } else if (e.key === 'Escape' || e.code === 'Space') {
                    e.preventDefault();
                    AudioEngine.click();
                    state.selectedAllyIdx = -1;
                    updateAllHUD();
                } else if (key === 'Q') {
                    setSquadStance('ATTACK');
                } else if (key === 'W') {
                    setSquadStance('PUSH');
                } else if (key === 'E') {
                    setSquadStance('HOLD');
                } else if (key === 'R') {
                    setSquadStance('RETREAT');
                } else if (key === 'Z') {
                    playStrategyCard(0);
                } else if (key === 'X') {
                    playStrategyCard(1);
                } else if (key === 'C') {
                    playStrategyCard(2);
                }
            });
        }

        function toggleMatchPause() {
            if (!state.inBattle || state.timeoutActive || state.counterAuditActive) return;
            AudioEngine.click();
            state.paused = !state.paused;
            const ov = document.getElementById('pause-overlay');
            if (state.paused) ov.classList.remove('hidden');
            else ov.classList.add('hidden');
            updateAllHUD();
        }

        // --- GAME OVER SCREEN ---
        function triggerGameOver(victory, reason) {
            state.inBattle = false;
            document.getElementById('gameover-title').textContent = victory ? 'CYBER-LEAGUE CHAMPIONS!' : 'SEASON TERMINATED';
            document.getElementById('gameover-title').className = `text-2xl font-extrabold uppercase tracking-wider mb-2 ${victory ? 'text-cyan-400' : 'text-rose-500'}`;
            document.getElementById('gameover-desc').textContent = reason;
            document.getElementById('gameover-stats').innerHTML = `
                <div>CIRCUIT DIFFICULTY: <span class="text-cyan-300 font-bold uppercase">${DIFFICULTIES[state.difficulty].label}</span></div>
                <div>ROUNDS COMPLETED: <span class="text-white font-bold">${state.round} / ${state.maxRounds}</span></div>
                <div>MATCH VICTORIES: <span class="text-emerald-400 font-bold">${state.wins}</span></div>
                <div>CHEATERS BUSTED (CALL BS): <span class="text-cyan-400 font-bold">${state.bsCaughtCount}</span></div>
                <div>ILLEGAL SCRIPTS DEPLOYED: <span class="text-rose-400 font-bold">${state.illegalUsedTotal}</span></div>
                <div>FINAL TREASURY: <span class="text-amber-300 font-bold">$${state.cash.toLocaleString()}</span></div>
            `;
            document.getElementById('gameover-modal').classList.remove('hidden');
        }

        // --- MAIN ANIMATION LOOP ---
        let lastFrameTs = performance.now();
        let hudSyncTimer = 0;

        function mainLoop(now) {
            const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
            lastFrameTs = now;

            if (state.inBattle) {
                updateBattleSimulation(dt);
                drawArenaCanvas();
                drawTelemetryWaveforms(now / 1000);

                hudSyncTimer += dt;
                if (hudSyncTimer >= 0.15) {
                    hudSyncTimer = 0;
                    updateAllHUD();
                }
            }

            requestAnimationFrame(mainLoop);
        }

        // --- DOM BINDINGS ---
        document.addEventListener('DOMContentLoaded', () => {
            document.querySelectorAll('.diff-btn').forEach(btn => {
                btn.onclick = () => {
                    AudioEngine.click();
                    state.difficulty = btn.dataset.diff;
                    document.querySelectorAll('.diff-btn').forEach(b => {
                        const active = b.dataset.diff === state.difficulty;
                        b.className = `diff-btn p-3 rounded-xl border text-left transition ${
                            active ? 'bg-cyan-500/15 border-cyan-400' : 'bg-slate-900 border-slate-800 hover:border-cyan-500/50'
                        }`;
                    });
                };
            });

            const toggleAudioUI = () => {
                AudioEngine.enabled = !AudioEngine.enabled;
                if (AudioEngine.enabled) AudioEngine.click();
                document.getElementById('menu-audio-label').textContent = `AUDIO: ${AudioEngine.enabled ? 'ON' : 'OFF'}`;
                document.getElementById('btn-hud-audio').textContent = `SFX: ${AudioEngine.enabled ? 'ON' : 'OFF'}`;
            };
            document.getElementById('btn-menu-audio').onclick = toggleAudioUI;
            document.getElementById('btn-hud-audio').onclick = toggleAudioUI;

            document.getElementById('btn-start-season').onclick = () => {
                AudioEngine.click();
                initNewSeason();
            };
            document.getElementById('btn-menu-rules').onclick = () => openRuleBook(0);
            document.getElementById('btn-return-menu').onclick = () => {
                AudioEngine.click();
                returnToMainMenu();
            };
            document.getElementById('btn-gameover-menu').onclick = () => {
                AudioEngine.click();
                returnToMainMenu();
            };

            document.getElementById('btn-select-all').onclick = () => { AudioEngine.click(); state.selectedAllyIdx = -1; updateAllHUD(); };
            document.getElementById('btn-floating-all').onclick = () => { AudioEngine.click(); state.selectedAllyIdx = -1; updateAllHUD(); };

            document.querySelectorAll('.stance-btn').forEach(btn => {
                btn.onclick = () => setSquadStance(btn.dataset.stance);
            });

            // Pause Buttons
            document.getElementById('btn-pause-match').onclick = toggleMatchPause;
            document.getElementById('btn-resume-pause').onclick = toggleMatchPause;

            // Counter-Audit Buttons
            document.getElementById('btn-wipe-logs').onclick = advanceCounterAuditWipe;
            document.getElementById('btn-bribe-audit').onclick = () => {
                if (!state.counterAuditActive) return;
                if (state.cash < 5000 || state.timeoutCharges < 1) {
                    return showToast('CANNOT BRIBE', 'Requires $5,000 Funds AND 1 Timeout Charge!', 'border-rose-500');
                }
                state.cash -= 5000;
                state.timeoutCharges -= 1;
                state.suspicion = 50;
                state.counterAuditActive = false;
                document.getElementById('counter-audit-overlay').classList.add('hidden');
                AudioEngine.capture();
                showToast('AUDIT SCRAMBLED', 'Paid $5,000 + 1 Timeout to corrupt the rival telemetry packet!', 'border-amber-400');
                updateAllHUD();
            };

            // Tactical Timeout
            document.getElementById('btn-timeout').onclick = () => {
                if (!state.inBattle || state.paused || state.timeoutActive || state.counterAuditActive) return;
                if (state.timeoutCharges <= 0) return showToast('NO TIMEOUTS LEFT', 'You have used both Tactical Timeouts this match.', 'border-amber-500');
                AudioEngine.click();
                state.timeoutCharges -= 1;
                state.timeoutActive = true;
                state.allies.forEach(a => {
                    a.profile.tiredness = Math.max(0, a.profile.tiredness - 45);
                    recalcAllyStats(a);
                });
                document.getElementById('timeout-overlay').classList.remove('hidden');
                addBattleLog('TIMEOUT', 'Tactical Timeout called! Squad Tiredness reduced by 45%.', 'text-amber-300');
                updateAllHUD();
            };

            document.getElementById('btn-resume-timeout').onclick = () => {
                AudioEngine.click();
                state.timeoutActive = false;
                document.getElementById('timeout-overlay').classList.add('hidden');
            };

            // Call BS Modal
            document.getElementById('btn-call-bs').onclick = openBsModal;
            document.getElementById('btn-close-bs').onclick = () => { document.getElementById('bs-modal').classList.add('hidden'); state.paused = false; };
            document.getElementById('btn-cancel-bs').onclick = () => { document.getElementById('bs-modal').classList.add('hidden'); state.paused = false; };
            document.getElementById('btn-submit-bs').onclick = submitBsCharge;

            // Rule Book Modal
            document.getElementById('btn-open-rules').onclick = () => openRuleBook(0);
            document.getElementById('btn-close-rules').onclick = () => {
                document.getElementById('rules-modal').classList.add('hidden');
                if (state.inBattle && document.getElementById('pause-overlay').classList.contains('hidden')) {
                    state.paused = false;
                }
            };
            document.querySelectorAll('.rule-tab-btn').forEach(btn => {
                btn.onclick = () => {
                    state.ruleTab = Number(btn.dataset.ruleTab);
                    renderRuleTab();
                };
            });

            // HQ Tabs & Next Round
            document.querySelectorAll('.hq-tab-btn').forEach(btn => {
                btn.onclick = () => {
                    AudioEngine.click();
                    state.hqTab = btn.dataset.hqTab;
                    renderHqTab();
                };
            });
            document.getElementById('btn-start-next-round').onclick = () => {
                AudioEngine.click();
                startMatchRound();
            };

            // Deck Inspector Modal
            document.getElementById('btn-inspect-deck').onclick = () => {
                AudioEngine.click();
                const body = document.getElementById('deck-modal-body');
                body.innerHTML = `
                    <div class="grid grid-cols-3 gap-2 mb-3 text-center font-mono-tech">
                        <div class="bg-slate-950 border border-slate-800 rounded-lg p-2">
                            <div class="text-[10px] text-slate-400">TOTAL DECK</div>
                            <div class="text-sm font-bold text-white">${state.deck.length}</div>
                        </div>
                        <div class="bg-slate-950 border border-slate-800 rounded-lg p-2">
                            <div class="text-[10px] text-slate-400">DRAW PILE</div>
                            <div class="text-sm font-bold text-cyan-300">${state.drawPile.length}</div>
                        </div>
                        <div class="bg-slate-950 border border-slate-800 rounded-lg p-2">
                            <div class="text-[10px] text-slate-400">DISCARD</div>
                            <div class="text-sm font-bold text-amber-300">${state.discardPile.length}</div>
                        </div>
                    </div>
                    <div class="space-y-1.5">
                        ${state.deck.map(cid => {
                            const c = ALL_CARD_MAP[cid];
                            if (!c) return '';
                            return `
                                <div class="p-2 rounded-lg border ${c.isIllegal ? 'illegal-card' : 'bg-slate-950 border-slate-800'} flex items-center justify-between gap-2">
                                    <div>
                                        <div class="font-bold ${c.isIllegal ? 'text-rose-300 font-mono-tech' : 'text-cyan-300'}">${c.name}</div>
                                        <div class="text-[11px] text-slate-400">${c.desc}</div>
                                    </div>
                                    <span class="text-[10px] font-mono-tech px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 shrink-0">${c.isIllegal ? 'ILLEGAL' : 'LEGAL'}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;
                document.getElementById('deck-modal').classList.remove('hidden');
            };
            document.getElementById('btn-close-deck').onclick = () => {
                document.getElementById('deck-modal').classList.add('hidden');
            };

            // Restart Season
            document.getElementById('btn-restart-game').onclick = () => {
                document.getElementById('gameover-modal').classList.add('hidden');
                initNewSeason();
            };

            setupArenaMouseControls();
            setupKeyboardHotkeys();
            requestAnimationFrame(mainLoop);
        });
