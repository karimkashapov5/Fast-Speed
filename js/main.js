import { CARS, drawDetailedCar } from './cars.js';
import { TRACKS, generateTrackPickups, drawTrack } from './tracks.js';
import { Racer, resolveCarCollisions } from './carPhysics.js';
import { GarageManager } from './garage.js';
import { SoundEngine } from './sound.js';
import { QuestsManager } from './quests.js';
import { YandexManager } from './yandex.js';

class FastSpeedGame {
    constructor() {
        this.yandex = new YandexManager();
        this.sound = new SoundEngine();
        this.state = this.yandex.getDefaultState();

        this.selectedTrackId = 0;
        this.racers = [];
        this.pickups = [];
        this.skidMarks = [];
        this.particles = [];

        this.isRacing = false;
        this.isPaused = false;
        this.countdownActive = false;
        this.raceTime = 0;
        this.lastFrameTime = 0;
        this.lastRewardEarned = 0;
        this.rewardDoubled = false;

        this.camera = { x: 0, y: 0, shake: 0 };
        this.input = { left: false, right: false, gas: false, brake: false, nitro: false };

        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.init();
    }

    async init() {
        await this.yandex.init();
        this.state = await this.yandex.loadProgress();

        this.garage = new GarageManager(
            this.state,
            () => this.saveAndRefreshUI(),
            (carId) => this.startTestDrive(carId),
            this.sound
        );

        this.quests = new QuestsManager(
            this.state,
            () => this.saveAndRefreshUI(),
            this.garage,
            this.sound
        );

        this.bindUI();
        this.bindControls();
        this.handleResize();
        window.addEventListener('resize', () => this.handleResize());

        this.refreshMenuUI();
        requestAnimationFrame((t) => this.loop(t));
    }

    saveAndRefreshUI() {
        this.yandex.saveProgress(this.state);
        this.refreshMenuUI();
    }

    refreshMenuUI() {
        const coinsEl = document.getElementById('menu-coins');
        const cupsEl = document.getElementById('menu-cups');
        const countEl = document.getElementById('unlocked-count');
        if (coinsEl) coinsEl.textContent = this.state.coins;
        if (cupsEl) cupsEl.textContent = this.state.cups;
        if (countEl) countEl.textContent = this.state.unlockedCars.length;
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const target = document.getElementById(screenId);
        if (target) target.classList.add('active');

        if (screenId === 'garage-screen') {
            this.garage.open();
        } else {
            this.garage.close();
        }

        if (screenId === 'quests-screen') {
            this.quests.render();
        }
    }

    bindUI() {
        document.querySelectorAll('.track-card').forEach(card => {
            card.addEventListener('click', () => {
                document.querySelectorAll('.track-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                this.selectedTrackId = Number(card.dataset.track) || 0;
                this.sound.playPickup('coin');
            });
        });

        const soundBtn = document.getElementById('btn-sound');
        if (soundBtn) {
            soundBtn.addEventListener('click', () => {
                const muted = this.sound.toggleMute();
                soundBtn.textContent = muted ? '🔇' : '🔊';
            });
        }

        document.getElementById('btn-start-race').addEventListener('click', () => {
            this.startRace(this.state.selectedCar);
        });
        document.getElementById('btn-open-garage').addEventListener('click', () => {
            this.showScreen('garage-screen');
        });
        document.getElementById('btn-close-garage').addEventListener('click', () => {
            this.showScreen('main-menu');
        });
        document.getElementById('btn-open-quests').addEventListener('click', () => {
            this.showScreen('quests-screen');
        });
        document.getElementById('btn-close-quests').addEventListener('click', () => {
            this.showScreen('main-menu');
        });

        document.getElementById('btn-pause').addEventListener('click', () => {
            if (!this.isRacing) return;
            this.isPaused = true;
            this.sound.stopRaceAudio();
            this.yandex.gameplayStop();
            document.getElementById('pause-modal').classList.add('active');
        });

        document.getElementById('btn-resume').addEventListener('click', () => {
            this.isPaused = false;
            document.getElementById('pause-modal').classList.remove('active');
            if (!this.countdownActive) {
                this.sound.startRaceAudio();
                this.yandex.gameplayStart();
            }
        });

        document.getElementById('btn-quit-race').addEventListener('click', () => {
            this.isRacing = false;
            this.isPaused = false;
            this.sound.stopRaceAudio();
            this.yandex.gameplayStop();
            document.getElementById('pause-modal').classList.remove('active');
            this.showScreen('main-menu');
        });

        document.getElementById('btn-double-reward').addEventListener('click', () => {
            if (this.rewardDoubled) return;
            this.yandex.showRewardedAd(() => {
                this.rewardDoubled = true;
                this.state.coins += this.lastRewardEarned;
                this.saveAndRefreshUI();
                document.getElementById('finish-reward').textContent = this.lastRewardEarned * 2;
                const dblBtn = document.getElementById('btn-double-reward');
                dblBtn.textContent = '✅ НАГРАДА УДВОЕНА!';
                dblBtn.disabled = true;
                this.sound.playPickup('boost');
            });
        });

        document.getElementById('btn-finish-menu').addEventListener('click', () => {
            document.getElementById('finish-modal').classList.remove('active');
            this.yandex.showFullscreenAd(() => {
                this.showScreen('main-menu');
            });
        });
    }

    bindControls() {
        const bindTouch = (id, key) => {
            const el = document.getElementById(id);
            if (!el) return;
            const on = (e) => {
                e.preventDefault();
                this.input[key] = true;
                el.classList.add('pressed');
            };
            const off = (e) => {
                e.preventDefault();
                this.input[key] = false;
                el.classList.remove('pressed');
            };
            el.addEventListener('pointerdown', on);
            el.addEventListener('pointerup', off);
            el.addEventListener('pointerleave', off);
            el.addEventListener('pointercancel', off);
        };

        bindTouch('btn-left', 'left');
        bindTouch('btn-right', 'right');
        bindTouch('btn-gas', 'gas');
        bindTouch('btn-brake', 'brake');
        bindTouch('btn-nitro', 'nitro');

        window.addEventListener('keydown', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = true;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = true;
            if (e.code === 'ArrowUp' || e.code === 'KeyW') this.input.gas = true;
            if (e.code === 'ArrowDown' || e.code === 'KeyS') this.input.brake = true;
            if (e.code === 'Space' || e.code === 'ShiftLeft') this.input.nitro = true;
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = false;
            if (e.code === 'ArrowUp' || e.code === 'KeyW') this.input.gas = false;
            if (e.code === 'ArrowDown' || e.code === 'KeyS') this.input.brake = false;
            if (e.code === 'Space' || e.code === 'ShiftLeft') this.input.nitro = false;
        });
    }

    handleResize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    startTestDrive(carId) {
        this.yandex.showRewardedAd(() => {
            this.startRace(carId);
        });
    }

    startRace(playerCarId) {
        const track = TRACKS[this.selectedTrackId] || TRACKS[0];
        this.pickups = generateTrackPickups(track);
        this.skidMarks = [];
        this.particles = [];
        this.raceTime = 0;
        this.isPaused = false;
        this.isRacing = true;

        const playerCar = this.garage.getTunedCarData(playerCarId);
        const startP = track.waypoints[0];
        const nextP = track.waypoints[1];
        const startAngle = Math.atan2(nextP.y - startP.y, nextP.x - startP.x);

        const baseBotIdx = Math.min(CARS.length - 1, this.selectedTrackId * 2 + 1);
        const botIds = [
            Math.max(0, baseBotIdx - 1),
            baseBotIdx,
            Math.min(CARS.length - 1, baseBotIdx + 1)
        ];

        this.racers = [
            new Racer(playerCar, true, 0, 1.0),
            new Racer(CARS[botIds[0]], false, -45, track.botSkill * 0.96),
            new Racer(CARS[botIds[1]], false, 45, track.botSkill),
            new Racer(CARS[botIds[2]], false, -20, track.botSkill * 1.03)
        ];

        const fx = Math.cos(startAngle);
        const fy = Math.sin(startAngle);
        const rx = -fy;
        const ry = fx;

        this.racers.forEach((r, idx) => {
            const row = Math.floor(idx / 2);
            const col = idx % 2 === 0 ? -34 : 34;
            const backDist = 55 + row * 68;
            r.reset(
                startP.x - fx * backDist + rx * col,
                startP.y - fy * backDist + ry * col,
