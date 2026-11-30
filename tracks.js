// 3 уникальные трассы, живые зрители, маршал с флагом и бонусы на дороге

export const TRACKS = [
    {
        id: 0,
        name: 'Городское кольцо',
        reward: 300,
        botSkill: 0.78,
        bgColor: '#1e3a2f',
        roadColor: '#2d333b',
        curbA: '#ef4444',
        curbB: '#ffffff',
        roadWidth: 230,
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
        bgColor: '#784b2a',
        roadColor: '#3f3832',
        curbA: '#f59e0b',
        curbB: '#1f2937',
        roadWidth: 205,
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
        bgColor: '#090b14',
        roadColor: '#151928',
        curbA: '#00f3ff',
        curbB: '#ff2a6d',
        roadWidth: 215,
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

// Генерация бонусов (монет, канистр нитро и буст-панелей) вдоль трассы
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
            pickups.push({ type: 'coin', x: mx, y: my, active: true, timer: 0 });
        } else if (i % 3 === 1) {
            pickups.push({ type: 'nitro', x: mx, y: my, active: true, timer: 0 });
        } else {
            pickups.push({ type: 'boost', x: mx, y: my, angle, active: true, timer: 0 });
        }
    }
    return pickups;
}

// Рисуем нормального человечка (маршал или зритель) с головой, торсом, руками и ногами
function drawHuman(ctx, x, y, shirtColor, wavePhase = 0, hasFlag = false) {
    ctx.save();
    ctx.translate(x, y);

    // Ноги
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-3, 6);
    ctx.lineTo(-4, 15);
    ctx.moveTo(3, 6);
    ctx.lineTo(4, 15);
    ctx.stroke();

    // Торс
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.roundRect(-6, -6, 12, 13, 3);
    ctx.fill();

    // Руки
    const armLift = Math.sin(wavePhase) * 7;
    ctx.strokeStyle = shirtColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-12, -8 + armLift);
    ctx.moveTo(6, -3);
    ctx.lineTo(12, -10 - armLift);
    ctx.stroke();

    // Голова и волосы
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(0, -11, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, -12.5, 5, Math.PI, Math.PI * 2);
    ctx.fill();

    // Клетчатый флаг в руке у маршала
    if (hasFlag) {
        ctx.save();
        ctx.translate(12, -10 - armLift);
        ctx.rotate(-0.4 + Math.sin(wavePhase * 1.5) * 0.35);
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -22);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -22, 14, 10);
        ctx.fillStyle = '#111111';
        ctx.fillRect(0, -22, 7, 5);
        ctx.fillRect(7, -17, 7, 5);
        ctx.restore();
    }

    ctx.restore();
}

// Отрисовка всей трассы, трибун, маршала и бонусов
export function drawTrack(ctx, track, pickups, timeSec) {
    const pts = track.waypoints;

    // 1. Внешний поребрик
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();

    ctx.lineWidth = track.roadWidth + 26;
    ctx.strokeStyle = track.curbA;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([28, 28]);
    ctx.lineWidth = track.roadWidth + 26;
    ctx.strokeStyle = track.curbB;
    ctx.stroke();
    ctx.restore();

    // 2. Асфальтовое полотно
    ctx.lineWidth = track.roadWidth;
    ctx.strokeStyle = track.roadColor;
    ctx.stroke();

    // 3. Осевая пунктирная разметка
    ctx.save();
    ctx.setLineDash([22, 26]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();
    ctx.restore();

    // 4. Стартовая финишная черта и маршал с флагом
    const startP = pts[0];
    const nextP = pts[1];
    const startAngle = Math.atan2(nextP.y - startP.y, nextP.x - startP.x);

    ctx.save();
    ctx.translate(startP.x, startP.y);
    ctx.rotate(startAngle);
    const halfW = track.roadWidth / 2;
    const sq = 16;
    for (let y = -halfW; y < halfW; y += sq) {
        const row = Math.floor((y + halfW) / sq);
        ctx.fillStyle = row % 2 === 0 ? '#ffffff' : '#111111';
        ctx.fillRect(-sq, y, sq, sq);
        ctx.fillStyle = row % 2 === 0 ? '#111111' : '#ffffff';
        ctx.fillRect(0, y, sq, sq);
    }
    ctx.restore();

    // Трибуна со зрителями у стартовой линии
    const tribX = startP.x + 180;
    const tribY = startP.y - track.roadWidth / 2 - 58;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tribX - 20, tribY - 18, 220, 38);
    ctx.strokeStyle = track.curbA;
    ctx.lineWidth = 2;
    ctx.strokeRect(tribX - 20, tribY - 18, 220, 38);

    const fanColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#ec4899'];
    for (let i = 0; i < 6; i++) {
        drawHuman(ctx, tribX + i * 36, tribY, fanColors[i], timeSec * 6 + i, false);
    }

    // Маршал у края трассы машет флагом
    drawHuman(ctx, startP.x + 25, startP.y - track.roadWidth / 2 - 24, '#facc15', timeSec * 7, true);

    // 5. Отрисовка бонусов на трассе
    for (const item of pickups) {
        if (!item.active) continue;
        ctx.save();
        ctx.translate(item.x, item.y);

        if (item.type === 'coin') {
            const pulse = 1 + Math.sin(timeSec * 6) * 0.12;
            ctx.scale(pulse, pulse);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.fillStyle = '#78350f';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', 0, 1);
        } else if (item.type === 'nitro') {
            ctx.fillStyle = '#06b6d4';
            ctx.beginPath();
            ctx.roundRect(-10, -15, 20, 30, 5);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-4, -19, 8, 4);
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('N2O', 0, 4);
        } else if (item.type === 'boost') {
            ctx.rotate(item.angle);
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 4;
            for (let k = -12; k <= 12; k += 12) {
                ctx.beginPath();
                ctx.moveTo(k - 6, -12);
                ctx.lineTo(k + 6, 0);
                ctx.lineTo(k - 6, 12);
                ctx.stroke();
            }
        }
        ctx.restore();
    }
}
