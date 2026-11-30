export class QuestsManager {
    constructor(state, onSave, garage, sound = null) {
        this.state = state;
        this.onSave = onSave;
        this.garage = garage;
        this.sound = sound;
        this.isSpinning = false;

        this.questTemplates = [
            { id: 'win_races', title: '🏆 Победить в гонках', target: 3, reward: 450, statKey: 'wins' },
            { id: 'drift_sec', title: '💨 Дрифтовать (сек.)', target: 15, reward: 350, statKey: 'driftSec' },
            { id: 'collect_coins', title: '💰 Собрать монет на трассе', target: 250, reward: 400, statKey: 'trackCoins' },
            { id: 'buy_cars', title: '🏎️ Собрать машин в гараже', target: 3, reward: 800, statKey: 'carsCount' },
            { id: 'play_races', title: '🏁 Завершить заездов', target: 5, reward: 500, statKey: 'racesPlayed' }
        ];

        this.ensureState();
        this.bindEvents();
    }

    ensureState() {
        if (!this.state.stats) {
            this.state.stats = {
                wins: 0,
                driftSec: 0,
                trackCoins: 0,
                racesPlayed: 0
            };
        }
        if (!this.state.claimedQuests) {
            this.state.claimedQuests = [];
        }
        if (typeof this.state.lastWheelDate !== 'string') {
            this.state.lastWheelDate = '';
        }
    }

    bindEvents() {
        const spinBtn = document.getElementById('btn-spin-wheel');
        if (spinBtn) {
            spinBtn.addEventListener('click', () => this.spinWheel());
        }
    }

    recordRaceStats({ won, driftTime, coinsPicked }) {
        this.ensureState();
        this.state.stats.racesPlayed += 1;
        if (won) this.state.stats.wins += 1;
        this.state.stats.driftSec += Math.round(driftTime || 0);
        this.state.stats.trackCoins += Math.round(coinsPicked || 0);
        this.onSave();
    }

    getQuestProgress(q) {
        if (q.statKey === 'carsCount') {
            return this.state.unlockedCars.length;
        }
        return this.state.stats[q.statKey] || 0;
    }

    claimQuest(questId) {
        const q = this.questTemplates.find(item => item.id === questId);
        if (!q || this.state.claimedQuests.includes(questId)) return;

        const current = this.getQuestProgress(q);
        if (current < q.target) return;

        this.state.claimedQuests.push(questId);
        this.state.coins += q.reward;
        if (this.sound) this.sound.playPickup('coin');
        this.onSave();
        this.render();
    }

    canSpinToday() {
        const today = new Date().toISOString().slice(0, 10);
        return this.state.lastWheelDate !== today;
    }

    spinWheel() {
        if (this.isSpinning || !this.canSpinToday()) return;

        this.isSpinning = true;
        const statusEl = document.getElementById('wheel-status');
        const spinBtn = document.getElementById('btn-spin-wheel');
        if (spinBtn) spinBtn.disabled = true;

        const prizes = [
            { label: '+250 💰 Монет', apply: () => { this.state.coins += 250; } },
            { label: '+500 💰 Монет', apply: () => { this.state.coins += 500; } },
            { label: '+1000 💰 Джекпот!', apply: () => { this.state.coins += 1000; } },
            {
                label: '⚡ Бесплатный тюнинг!',
                apply: () => {
                    const ok = this.garage && this.garage.applyRandomFreeUpgrade();
                    if (!ok) this.state.coins += 400;
                }
            }
        ];

        let ticks = 0;
        const maxTicks = 18;
        const interval = setInterval(() => {
            const temp = prizes[ticks % prizes.length];
            if (statusEl) statusEl.textContent = `🎲 ${temp.label}`;
            if (this.sound) this.sound.playCountdown(false);
            ticks++;

            if (ticks >= maxTicks) {
                clearInterval(interval);
                const wonPrize = prizes[Math.floor(Math.random() * prizes.length)];
                wonPrize.apply();

                this.state.lastWheelDate = new Date().toISOString().slice(0, 10);
                this.isSpinning = false;
                if (this.sound) this.sound.playFinish(true);
                this.onSave();
                this.render();
                if (statusEl) statusEl.textContent = `🎉 Выпало: ${wonPrize.label}`;
            }
        }, 90);
    }

    render() {
        this.ensureState();
        const coinsEl = document.getElementById('quests-coins');
        if (coinsEl) coinsEl.textContent = this.state.coins;

        const spinBtn = document.getElementById('btn-spin-wheel');
        const statusEl = document.getElementById('wheel-status');
        if (spinBtn) {
            if (this.canSpinToday()) {
                spinBtn.disabled = false;
                spinBtn.textContent = 'КРУТИТЬ БЕСПЛАТНО';
                spinBtn.style.opacity = '1';
            } else {
                spinBtn.disabled = true;
                spinBtn.textContent = 'ПРИХОДИ ЗАВТРА';
                spinBtn.style.opacity = '0.55';
                if (statusEl && !this.isSpinning) {
                    statusEl.textContent = 'Сегодня приз уже получен! Ждём завтра.';
                }
            }
        }

        const listEl = document.getElementById('quests-list');
        if (!listEl) return;
        listEl.innerHTML = '';

        this.questTemplates.forEach(q => {
            const current = Math.min(q.target, this.getQuestProgress(q));
            const done = current >= q.target;
            const claimed = this.state.claimedQuests.includes(q.id);

            const row = document.createElement('div');
            row.className = 'quest-item';

            let btnHtml = '';
            if (claimed) {
                btnHtml = `<span style="color:#00ff88;font-weight:800;">✅ Получено</span>`;
            } else if (done) {
                btnHtml = `<button class="btn-ad" style="width:auto;padding:8px 12px;font-size:12px;">Забрать +${q.reward} 💰</button>`;
            } else {
                btnHtml = `<span style="color:#9aa5b8;font-weight:700;">${current} / ${q.target}</span>`;
            }

            row.innerHTML = `
                <div>
                    <div style="font-weight:800;margin-bottom:4px;">${q.title}</div>
                    <small style="color:#ffcc00;">Награда: +${q.reward} 💰</small>
                </div>
                <div>${btnHtml}</div>
            `;

            if (done && !claimed) {
                const btn = row.querySelector('button');
                if (btn) btn.addEventListener('click', () => this.claimQuest(q.id));
            }

            listEl.appendChild(row);
        });
    }
  }
