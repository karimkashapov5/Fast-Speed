export class SoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.engineOsc = null;
        this.engineSubOsc = null;
        this.engineGain = null;
        this.engineFilter = null;
        this.driftGain = null;
        this.nitroGain = null;
        this.isRunning = false;
        this.lastGear = 1;
        this.musicTimer = null;
        this.beatStep = 0;
    }

    init() {
        if (this.ctx) {
            if (this.ctx.state === 'suspended') this.ctx.resume();
            return;
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        this.ctx = new AudioCtx();
        this.setupEngineNodes();
        this.setupDriftAndNitroNodes();
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.muted) {
            this.stopRaceAudio();
        }
        return this.muted;
    }

    setupEngineNodes() {
        if (!this.ctx) return;

        this.engineOsc = this.ctx.createOscillator();
        this.engineSubOsc = this.ctx.createOscillator();
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineGain = this.ctx.createGain();

        this.engineOsc.type = 'sawtooth';
        this.engineSubOsc.type = 'triangle';

        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 320;
        this.engineFilter.Q.value = 3.5;

        this.engineGain.gain.value = 0;

        this.engineOsc.connect(this.engineFilter);
        this.engineSubOsc.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.ctx.destination);

        this.engineOsc.start();
        this.engineSubOsc.start();
    }

    setupDriftAndNitroNodes() {
        if (!this.ctx) return;

        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const driftSource = this.ctx.createBufferSource();
        driftSource.buffer = noiseBuffer;
        driftSource.loop = true;

        const driftFilter = this.ctx.createBiquadFilter();
        driftFilter.type = 'bandpass';
        driftFilter.frequency.value = 1450;
        driftFilter.Q.value = 6.0;

        this.driftGain = this.ctx.createGain();
        this.driftGain.gain.value = 0;

        driftSource.connect(driftFilter);
        driftFilter.connect(this.driftGain);
        this.driftGain.connect(this.ctx.destination);
        driftSource.start();

        const nitroSource = this.ctx.createBufferSource();
        nitroSource.buffer = noiseBuffer;
        nitroSource.loop = true;

        const nitroFilter = this.ctx.createBiquadFilter();
        nitroFilter.type = 'bandpass';
        nitroFilter.frequency.value = 650;
        nitroFilter.Q.value = 2.2;

        this.nitroGain = this.ctx.createGain();
        this.nitroGain.gain.value = 0;

        nitroSource.connect(nitroFilter);
        nitroFilter.connect(this.nitroGain);
        this.nitroGain.connect(this.ctx.destination);
        nitroSource.start();
    }

    startRaceAudio() {
        this.init();
        if (!this.ctx || this.muted) return;
        this.isRunning = true;
        this.lastGear = 1;
        this.startSynthMusic();
    }

    stopRaceAudio() {
        this.isRunning = false;
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.05);
        if (this.driftGain) this.driftGain.gain.setTargetAtTime(0, now, 0.05);
        if (this.nitroGain) this.nitroGain.gain.setTargetAtTime(0, now, 0.05);
    }

    updateCarAudio(speed, maxSpeed, isDrifting, isNitro, carId = 0) {
        if (!this.ctx || this.muted || !this.isRunning) return;

        const now = this.ctx.currentTime;
        const speedRatio = Math.min(1.3, Math.max(0, speed / Math.max(1, maxSpeed)));

        // Имитация 6-ступенчатой коробки передач
        const gear = Math.min(6, Math.floor(speedRatio * 5.6) + 1);
        if (gear > this.lastGear) {
            this.playExhaustPop();
        }
        this.lastGear = gear;

        const gearProgress = (speedRatio * 5.6) % 1;
        const basePitch = 42 + carId * 6;
        const rpmFreq = basePitch + gearProgress * 95 + speedRatio * 45 + (isNitro ? 35 : 0);

        this.engineOsc.frequency.setTargetAtTime(rpmFreq, now, 0.04);
        this.engineSubOsc.frequency.setTargetAtTime(rpmFreq * 0.5, now, 0.04);
        this.engineFilter.frequency.setTargetAtTime(280 + speedRatio * 900 + (isNitro ? 500 : 0), now, 0.05);
        this.engineGain.gain.setTargetAtTime(0.08 + speedRatio * 0.06, now, 0.05);

        const targetDrift = isDrifting ? 0.075 : 0;
        this.driftGain.gain.setTargetAtTime(targetDrift, now, 0.04);

        const targetNitro = isNitro ? 0.11 : 0;
        this.nitroGain.gain.setTargetAtTime(targetNitro, now, 0.04);
    }

    playExhaustPop() {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);

        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playCountdown(isGo = false) {
        this.init();
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
        if (isGo) {
            osc.frequency.exponentialRampToValueAtTime(1174, now + 0.28);
        }

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.35 : 0.18));

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + (isGo ? 0.36 : 0.2));
    }

    playPickup(type = 'coin') {
        this.init();
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        if (type === 'coin') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(987, now);
            osc.frequency.setValueAtTime(1318, now + 0.07);
        } else if (type === 'nitro') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(960, now + 0.22);
        } else {
            osc.type = 'square';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(1200, now + 0.25);
        }

        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.27);
    }

    playCrash() {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.16);

        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
    }

    playFinish(isWin = true) {
        this.stopRaceAudio();
        if (!this.ctx || this.muted) return;
        const notes = isWin ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 349.23, 311.13, 261.63];
        notes.forEach((freq, idx) => {
            const now = this.ctx.currentTime + idx * 0.13;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.16, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.3);
        });
    }

    startSynthMusic() {
        if (this.musicTimer) clearInterval(this.musicTimer);
        const bassLine = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
        this.beatStep = 0;

        this.musicTimer = setInterval(() => {
            if (!this.ctx || this.muted || !this.isRunning) return;
            const now = this.ctx.currentTime;
            const freq = bassLine[this.beatStep % bassLine.length];
            this.beatStep++;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.045, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.19);
        }, 210);
    }
      }
