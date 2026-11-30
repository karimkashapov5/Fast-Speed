// Прокачанная графика трасс: стартовая арка F1, декорации биомов, зрители, маршал и бонусы

export const TRACKS = [
    {
        id: 0,
        name: 'Городское кольцо',
        reward: 300,
        botSkill: 0.78,
        bgColor: '#1a3326',
        roadColor: '#282c34',
        curbA: '#ef4444',
        curbB: '#f8fafc',
        roadWidth: 235,
        theme: 'city',
        waypoints: [
            { x: 0, y: 0 },
            { x: 900, y: 0 },
            { x: 1450, y: 350 },
            { x: 1450, y: 950 },
            { x: 950, y: 1300 },
            { x: 250, y: 1300 },
            { x: -350, y: 950 },
            { x: -350, y: 350 }
        ]
    },
    {
        id: 1,
        name: 'Пустынный каньон',
        reward: 600,
        botSkill: 0.88,
        bgColor: '#85532b',
        roadColor: '#3b342e',
        curbA: '#f59e0b',
        curbB: '#1e293b',
        roadWidth: 210,
        theme: 'desert',
        waypoints: [
            { x: 0, y: 0 },
            { x: 1000, y: -120 },
            { x: 1650, y: 250 },
            { x: 1300, y: 720 },
            { x: 1750, y: 1200 },
            { x: 1100, y: 1600 },
            { x: 450, y: 1200 },
            { x: -150, y: 1550 },
            { x: -600, y: 950 },
            { x: -450, y: 320 }
        ]
    },
    {
        id: 2,
        name: 'Ночной неон',
        reward: 1000,
        botSkill: 0.97,
        bgColor: '#070912',
        roadColor: '#121624',
        curbA: '#00f3ff',
        curbB: '#ff2a6d',
        roadWidth: 220,
        theme: 'neon',
        waypoints: [
            { x: 0, y: 0 },
            { x: 1200, y: 0 },
            { x: 1850, y: 420 },
            { x: 1600, y: 1100 },
            { x: 1950, y: 1650 },
            { x: 1150, y: 1950 },
            { x: 550, y: 1450 },
            { x: -100, y: 1900 },
            { x: -750, y: 1300 },
            { x: -550, y: 500 }
        ]
    }
];

// Кэш декораций вокруг каждой трассы, чтобы не генерировать заново каждый кадр
const sceneryCache = new Map();

function getTrackScenery(track) {
    if (sceneryCache.has(track.id)) return sceneryCache.get(track.id);

    const items = [];
    const pts = track.waypoints;
    const minDistFromRoad = track.roadWidth * 0.88;

    // Расставляем декорации по сетке вокруг трассы
    for (let x = -1100; x <= 2300; x += 190) {
        for (let y = -500; y <= 2300; y += 190) {
            const jx = x + Math.sin(x * 0.13 + y) * 55;
            const jy = y + Math.cos(y * 0.17 - x) * 55;

            let tooClose = false;
            for (let i = 0; i < pts.length; i++) {
                const a = pts[i];
                const b = pts[(i + 1) % pts.length];
                if (distToSeg(jx, jy, a.x, a.y, b.x, b.y) < minDistFromRoad) {
                    tooClose = true;
                    break;
                }
            }
            if (!tooClose) {
                const variant = Math.abs(Math.floor(Math.sin(jx * 0.05 + jy * 0.03) * 10)) % 3;
                items.push({ x: jx, y: jy, variant, scale: 0.85 + (variant * 0.18) });
            }
        }
    }

    sceneryCache.set(track.id, items);
    return items;
}

function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function generateTrackPickups(track) {
    const pickups = [];
    const pts = track.waypoints;
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const angle = Math.atan2(b.y - a.y, b.x - a.x);

        if (i % 3 === 0) {
            pickups.push({ type: 'coin', x: mx, y: my, active: true });
        } else if (i % 3 === 1) {
            pickups.push({ type: 'nitro', x: mx, y: my, active: true });
        } else {
            pickups.push({ type: 'boost', x: mx, y: my, angle, active: true });
        }
    }
    return pickups;
}

// Детализированные объекты окружения для каждого биома
function drawSceneryItem(ctx, theme, item, timeSec) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.scale(item.scale, item.scale);

    if (theme === 'city') {
        // Тень дерева
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.arc(8, 10, 26, 0, Math.PI * 2);
        ctx.fill();

        // Ствол и многослойная листва
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(-4, -4, 8, 14);

        const greens = ['#15803d', '#16a34a', '#22c55e'];
        ctx.fillStyle = greens[item.variant];
        ctx.beginPath();
        ctx.arc(0, -4, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(-6, -10, 12, 0, Math.PI * 2);
        ctx.fill();
    } else if (theme === 'desert') {
        if (item.variant === 0) {
            // Скала с тенью
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(6, 8, 30, 20, 0.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#a16207';
            ctx.beginPath();
            ctx.moveTo(-26, 10);
            ctx.lineTo(-14, -22);
            ctx.lineTo(12, -26);
            ctx.lineTo(28, 8);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ca8a04';
            ctx.beginPath();
            ctx.moveTo(-14, -22);
            ctx.lineTo(12, -26);
            ctx.lineTo(2, -4);
            ctx.closePath();
            ctx.fill();
        } else {
            // Ветвистый кактус
            ctx.strokeStyle = '#15803d';
            ctx.lineCap = 'round';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(0, 16);
            ctx.lineTo(0, -18);
            ctx.moveTo(0, 2);
            ctx.lineTo(-12, 2);
            ctx.lineTo(-12, -9);
            ctx.moveTo(0, -3);
            ctx.lineTo(12, -3);
            ctx.lineTo(12, -13);
            ctx.stroke();
        }
    } else {
        // Ночной неон: кибер-башни с подсветкой окон
        const w = 52;
        const h = 52;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-w / 2, -h / 2, w, h);

        const neonColor = item.variant === 0 ? '#00f3ff' : item.variant === 1 ? '#ff2a6d' : '#a855f7';
        ctx.strokeStyle = neonColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(-w / 2, -h / 2, w, h);

        // Светящиеся окна на крыше
        ctx.fillStyle = neonColor;
        ctx.globalAlpha = 0.45 + Math.sin(timeSec * 3 + item.x) * 0.25;
        ctx.fillRect(-16, -16, 12, 12);
        ctx.fillRect(4, 4, 12, 12);
        ctx.globalAlpha = 1;
    }

    ctx.restore();
}

// Нормальный человечек (маршал с флагом или зритель)
function drawHuman(ctx, x, y, shirtColor, wavePhase = 0, hasFlag = false) {
    ctx.save();
    ctx.translate(x, y);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-3, 6);
    ctx.lineTo(-4, 15);
    ctx.moveTo(3, 6);
    ctx.lineTo(4, 15);
    ctx.stroke();

    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.roundRect(-6, -6, 12, 13, 3);
    ctx.fill();

    const armLift = Math.sin(wavePhase) * 7;
    ctx.strokeStyle = shirtColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-12, -8 + armLift);
    ctx.moveTo(6, -3);
    ctx.lineTo(12, -10 - armLift);
    ctx.stroke();

    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(0, -11, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, -12.5, 5, Math.PI, Math.PI * 2);
    ctx.fill();

    if (hasFlag) {
        ctx.save();
        ctx.translate(12, -10 - armLift);
        ctx.rotate(-0.4 + Math.sin(wavePhase * 1.5) * 0.35);
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -24);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -24, 16, 11);
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, -24, 8, 5.5);
        ctx.fillRect(8, -18.5, 8, 5.5);
        ctx.restore();
    }

    ctx.restore();
}

export function drawTrack(ctx, track, pickups, timeSec) {
    const pts = track.waypoints;

    // 1. Декорации вокруг трассы (деревья, скалы, неоновые здания)
    const scenery = getTrackScenery(track);
    for (const item of scenery) {
        drawSceneryItem(ctx, track.theme, item, timeSec);
    }

    // 2. Внешний поребрик и отбойники
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();

    // Тень под дорогой
    ctx.lineWidth = track.roadWidth + 38;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.stroke();

    ctx.lineWidth = track.roadWidth + 28;
    ctx.strokeStyle = track.curbA;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([28, 28]);
    ctx.lineWidth = track.roadWidth + 28;
    ctx.strokeStyle = track.curbB;
    ctx.stroke();
    ctx.restore();

    // 3. Основное асфальтовое полотно + накатанная траектория
    ctx.lineWidth = track.roadWidth;
    ctx.strokeStyle = track.roadColor;
    ctx.stroke();

    ctx.lineWidth = track.roadWidth * 0.58;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.stroke();

    // 4. Осевая пунктирная разметка
    ctx.save();
    ctx.setLineDash([34, 34]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = track.theme === 'neon' ? 'rgba(0, 243, 255, 0.45)' : 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();
    ctx.restore();

    // 5. Стартовая черта, арка Формулы-1 и маршал с флагом
    const startP = pts[0];
    const nextP = pts[1];
    const startAngle = Math.atan2(nextP.y - startP.y, nextP.x - startP.x);
