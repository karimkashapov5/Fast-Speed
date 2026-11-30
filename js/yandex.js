const STORAGE_KEY = 'fast_speed_save_v1';

export class YandexManager {
    constructor() {
        this.ysdk = null;
        this.player = null;
        this.lb = null;
        this.isReady = false;
    }

    async init() {
        if (typeof window.YaGames === 'undefined') {
            return false;
        }
        try {
            this.ysdk = await window.YaGames.init();
            this.isReady = true;

            if (this.ysdk.features && this.ysdk.features.LoadingAPI) {
                this.ysdk.features.LoadingAPI.ready();
            }

            try {
                this.player = await this.ysdk.getPlayer({ scopes: false });
            } catch (_) {
                this.player = null;
            }

            try {
                this.lb = await this.ysdk.getLeaderboards();
            } catch (_) {
                this.lb = null;
            }

            return true;
        } catch (_) {
            this.isReady = false;
            return false;
        }
    }

    getDefaultState() {
        return {
            coins: 500,
            cups: 0,
            selectedCar: 0,
            unlockedCars:,
            upgrades: {
                0: { speed: 1, grip: 1, nitro: 1 }
            },
            stats: {
                wins: 0,
                driftSec: 0,
                trackCoins: 0,
                racesPlayed: 0
            },
            claimedQuests: [],
            lastWheelDate: ''
        };
    }

    async loadProgress() {
        const def = this.getDefaultState();
        let localData = null;

        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) localData = JSON.parse(raw);
        } catch (_) {}

        if (this.player) {
            try {
                const cloudData = await this.player.getData();
                if (cloudData && typeof cloudData.coins === 'number') {
                    return { ...def, ...localData, ...cloudData };
                }
            } catch (_) {}
        }

        return localData ? { ...def, ...localData } : def;
    }

    async saveProgress(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {}

        if (this.player) {
            try {
                await this.player.setData(state, true);
            } catch (_) {}
        }
    }

    async submitLeaderboardScore(cups) {
        if (!this.lb) return;
        try {
            await this.lb.setLeaderboardScore('cups_leaderboard', Math.floor(cups));
        } catch (_) {}
    }

    showFullscreenAd(onClosed) {
        if (!this.ysdk || !this.ysdk.adv) {
            if (onClosed) onClosed();
            return;
        }
        try {
            this.ysdk.adv.showFullscreenAdv({
                callbacks: {
                    onClose: () => { if (onClosed) onClosed(); },
                    onError: () => { if (onClosed) onClosed(); }
                }
            });
        } catch (_) {
            if (onClosed) onClosed();
        }
    }

    showRewardedAd(onRewarded, onError) {
        // На GitHub Pages (вне Яндекса) сразу выдаём награду для удобного теста
        if (!this.ysdk || !this.ysdk.adv) {
            if (onRewarded) onRewarded();
            return;
        }

        let rewarded = false;
        try {
            this.ysdk.adv.showRewardedVideo({
                callbacks: {
                    onRewarded: () => {
                        rewarded = true;
                    },
                    onClose: () => {
                        if (rewarded && onRewarded) onRewarded();
                        else if (!rewarded && onError) onError();
                    },
                    onError: () => {
                        if (onError) onError();
                    }
                }
            });
        } catch (_) {
            if (onError) onError();
        }
    }

    gameplayStart() {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
            try { this.ysdk.features.GameplayAPI.start(); } catch (_) {}
        }
    }

    gameplayStop() {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
            try { this.ysdk.features.GameplayAPI.stop(); } catch (_) {}
        }
    }
}
