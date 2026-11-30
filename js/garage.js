import { CARS, drawDetailedCar } from './cars.js';

const CAR_CLASSES = ['D', 'C', 'B', 'A', 'S', 'S+', 'HYPER'];

export class GarageManager {
    constructor(state, onSave, onStartTestDrive, sound = null) {
        this.state = state;
        this.onSave = onSave;
        this.onStartTestDrive = onStartTestDrive;
        this.sound = sound;

        this.viewingId = state.selectedCar || 0;
        this.previewAnimId = null;
        this.purchaseFlash = 0;

        this.manualAngleOffset = 0;
        this.isDraggingPreview = false;
        this.lastDragX = 0;

        this.bindEvents();
    }

    bindEvents() {
        const actionBtn = document.getElementById('btn-car-action');
        if (actionBtn) {
            actionBtn.addEventListener('click', () => this.handleMainAction());
        }

        document.querySelectorAll('.tune-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.upgradeStat(btn.dataset.upgrade);
            });
        });

        const testBtn = document.getElementById('btn-test-drive');
        if (testBtn) {
            testBtn.addEventListener('click', () => {
                if (this.onStartTestDrive) {
                    this.onStartTestDrive(this.viewingId);
                }
            });
        }

        const canvas = document.getElementById('previewCanvas');
        if (canvas) {
            canvas.addEventListener('pointerdown', (e) => {
                this.isDraggingPreview = true;
                this.lastDragX = e.clientX;
            });
            window.addEventListener('pointermove', (e) => {
                if (!this.isDraggingPreview) return;
                const dx = e.clientX - this.lastDragX;
                this.manualAngleOffset += dx * 0.025;
                this.lastDragX = e.clientX;
            });
            window.addEventListener('pointerup', () => {
                this.isDraggingPreview = false;
            });
        }
    }

    open() {
        this.viewingId = this.state.selectedCar || 0;
        this.manualAngleOffset = 0;
        this.render();
        this.startPreviewLoop();
    }

    close() {
        if (this.previewAnimId) {
            cancelAnimationFrame(this.previewAnimId);
            this.previewAnimId = null;
        }
    }

    getTunedCarData(carId) {
        const base = CARS[carId] || CARS;
        const upg = this.state.upgrades[carId] || { speed: 1, grip: 1, nitro: 1 };

        const speedBonus = 1 + (upg.speed - 1) * 0.065;
        const gripBonus = (upg.grip - 1) * 0.013;
        const turnBonus = 1 + (upg.grip - 1) * 0.045;
        const nitroPowBonus = (upg.nitro - 1) * 0.065;
        const nitroCapBonus = 1 + (upg.nitro - 1) * 0.14;

        const maxSpeed = Math.round(base.maxSpeed * speedBonus);
        const accel = Math.round(base.accel * speedBonus);
        const zeroToHundred = +(340 / accel * 2.9).toFixed(1);

        return {
            ...base,
            maxSpeed,
            accel,
            zeroToHundred,
            grip: Math.min(0.99, +(base.grip + gripBonus).toFixed(3)),
            turnSpeed: +(base.turnSpeed * turnBonus).toFixed(2),
            nitroPower: +(base.nitroPower + nitroPowBonus).toFixed(2),
            nitroCapacity: Math.round(base.nitroCapacity * nitroCapBonus),
            upgradeLevelTotal: upg.speed + upg.grip + upg.nitro
        };
    }

    handleMainAction() {
        const car = CARS[this.viewingId];
        if (!car) return;

        const unlocked = this.state.unlockedCars.includes(car.id);

        if (unlocked) {
            if (this.state.selectedCar !== car.id) {
                this.state.selectedCar = car.id;
                if (this.sound) this.sound.playPickup('coin');
                this.onSave();
                this.render();
            }
        } else if (this.state.coins >= car.price) {
            this.state.coins -= car.price;
            this.state.unlockedCars.push(car.id);
            this.state.selectedCar = car.id;
            if (!this.state.upgrades[car.id]) {
                this.state.upgrades[car.id] = { speed: 1, grip: 1, nitro: 1 };
            }
            this.purchaseFlash = 1.0;
            if (this.sound) this.sound.playPickup('boost');
            this.onSave();
            this.render();
        } else {
            const btn = document.getElementById('btn-car-action');
            if (btn) {
                btn.style.transform = 'translateX(-6px)';
                setTimeout(() => (btn.style.transform = 'translateX(6px)'), 70);
                setTimeout(() => (btn.style.transform = 'translateX(0)'), 140);
            }
        }
    }

    upgradeStat(type) {
        if (!this.state.unlockedCars.includes(this.viewingId)) return;

        if (!this.state.upgrades[this.viewingId]) {
            this.state.upgrades[this.viewingId] = { speed: 1, grip: 1, nitro: 1 };
        }
        const upg = this.state.upgrades[this.viewingId];
        if (!upg[type] || upg[type] >= 5) return;

        const cost = upg[type] * 200;
        if (this.state.coins >= cost) {
            this.state.coins -= cost;
            upg[type]++;
            this.purchaseFlash = 0.75;
            if (this.sound) this.sound.playPickup('nitro');
            this.onSave();
            this.render();
        }
    }

    applyRandomFreeUpgrade() {
        const owned = this.state.unlockedCars;
        if (!owned.length) return false;

        const targetCarId = owned[Math.floor(Math.random() * owned.length)];
        if (!this.state.upgrades[targetCarId]) {
            this.state.upgrades[targetCarId] = { speed: 1, grip: 1, nitro: 1 };
        }
        const upg = this.state.upgrades[targetCarId];
        const keys = ['speed', 'grip', 'nitro'].filter(k => upg[k] < 5);
        if (!keys.length) return false;

        const chosenKey = keys[Math.floor(Math.random() * keys.length)];
        upg[chosenKey]++;
        this.onSave();
        this.render();
        return true;
    }

    render() {
        const car = CARS[this.viewingId] || CARS;
        const unlocked = this.state.unlockedCars.includes(car.id);
        const upg = this.state.upgrades[car.id] || { speed: 1, grip: 1, nitro: 1 };
        const tuned = this.getTunedCarData(car.id);

        const coinsEl = document.getElementById('garage-coins');
        if (coinsEl) coinsEl.textContent = this.state.coins;

        const nameEl = document.getElementById('car-name');
        if (nameEl) {
            const cls = CAR_CLASSES[car.id] || 'S';
            nameEl.textContent = `${car.name} • Класс ${cls} (0-100: ${tuned.zeroToHundred}с)`;
        }

        const speedPct = Math.min(100, Math.round((tuned.maxSpeed / 1200) * 100));
        const gripPct = Math.min(100, Math.round((tuned.turnSpeed / 4.9) * 100));
        const nitroPct = Math.min(100, Math.round((tuned.nitroCapacity / 310) * 100));

        const sSpeed = document.getElementById('stat-speed');
        const sGrip = document.getElementById('stat-grip');
        const sNitro = document.getElementById('stat-nitro');
        if (sSpeed) sSpeed.style.width = `${speedPct}%`;
        if (sGrip) sGrip.style.width = `${gripPct}%`;
        if (sNitro) sNitro.style.width = `${nitroPct}%`;

        ['speed', 'grip', 'nitro'].forEach(key => {
            const lvl = upg[key];
            const lvlEl = document.getElementById(`lvl-${key}`);
            const costEl = document.getElementById(`cost-${key}`);
            if (lvlEl) lvlEl.textContent = lvl;
            if (costEl) {
                if (!unlocked) {
                    costEl.textContent = '🔒 Закрыто';
                    costEl.style.color = '#9aa5b8';
                } else if (lvl >= 5) {
                    costEl.textContent = 'MAX ур.';
                    costEl.style.color = '#00ff88';
                } else {
                    const price = lvl * 200;
                    costEl.textContent = `${price} 💰`;
                    costEl.style.color = this.state.coins >= price ? '#ffcc00' : '#ff2a6d';
                }
            }
        });

        const actionBtn = document.getElementById('btn-car-action');
        const testBtn = document.getElementById('btn-test-drive');

        if (actionBtn && testBtn) {
            if (unlocked) {
                testBtn.style.display = 'none';
                if (this.state.selectedCar === car.id) {
                    actionBtn.textContent = '✅ ВЫБРАНО В ГОНКУ';
                    actionBtn.style.opacity = '0.85';
                } else {
                    actionBtn.textContent = 'ВЫБРАТЬ ЭТУ МАШИНУ';
                    actionBtn.style.opacity = '1';
                }
            } else {
                testBtn.style.display = 'block';
                actionBtn.textContent = `КУПИТЬ (${car.price} 💰)`;
                actionBtn.style.opacity = this.state.coins >= car.price ? '1' : '0.55';
            }
        }

        const listEl = document.getElementById('cars-list');
        if (listEl) {
            listEl.innerHTML = '';
            CARS.forEach(item => {
                const isUnl = this.state.unlockedCars.includes(item.id);
                const isSelected = this.state.selectedCar === item.id;
                const slot = document.createElement('div');
                slot.className = 'car-slot' +
                    (item.id === this.viewingId ? ' selected' : '') +
                    (!isUnl ? ' locked' : '');

                const cls = CAR_CLASSES[item.id] || 'S';
                const statusText = isUnl
                    ? (isSelected ? '🏁 В гонке' : '✓ В гараже')
                    : `🔒 ${item.price} 💰`;

                slot.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                        <span style="font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.12);">${cls}</span>
