// База данных 7 уникальных машин и их детальная отрисовка

export const CARS = [
    {
        id: 0,
        name: 'Street Civic',
        price: 0,
        color: '#3b82f6',
        stripe: '#ffffff',
        bodyType: 'hatch',
        maxSpeed: 540,
        accel: 340,
        grip: 0.92,
        turnSpeed: 3.1,
        nitroPower: 1.35,
        nitroCapacity: 100
    },
    {
        id: 1,
        name: 'Drift Silvia S15',
        price: 600,
        color: '#f97316',
        stripe: '#111827',
        bodyType: 'coupe',
        maxSpeed: 600,
        accel: 380,
        grip: 0.88,
        turnSpeed: 3.4,
        nitroPower: 1.42,
        nitroCapacity: 115
    },
    {
        id: 2,
        name: 'Muscle Charger',
        price: 1300,
        color: '#dc2626',
        stripe: '#facc15',
        bodyType: 'muscle',
        maxSpeed: 660,
        accel: 430,
        grip: 0.90,
        turnSpeed: 3.0,
        nitroPower: 1.48,
        nitroCapacity: 125
    },
    {
        id: 3,
        name: 'Skyline GTR-34',
        price: 2200,
        color: '#06b6d4',
        stripe: '#0f172a',
        bodyType: 'sport',
        maxSpeed: 720,
        accel: 470,
        grip: 0.94,
        turnSpeed: 3.5,
        nitroPower: 1.55,
        nitroCapacity: 140
    },
    {
        id: 4,
        name: 'Viper GT3',
        price: 3500,
        color: '#10b981',
        stripe: '#ffffff',
        bodyType: 'gt',
        maxSpeed: 780,
        accel: 510,
        grip: 0.95,
        turnSpeed: 3.65,
        nitroPower: 1.62,
        nitroCapacity: 155
    },
    {
        id: 5,
        name: 'Cyber Aventador',
        price: 5200,
        color: '#a855f7',
        stripe: '#00f3ff',
        bodyType: 'super',
        maxSpeed: 850,
        accel: 560,
        grip: 0.96,
        turnSpeed: 3.8,
        nitroPower: 1.70,
        nitroCapacity: 175
    },
    {
        id: 6,
        name: 'Hyperion X-Proto',
        price: 8000,
        color: '#facc15',
        stripe: '#ff2a6d',
        bodyType: 'hyper',
        maxSpeed: 930,
        accel: 620,
        grip: 0.97,
        turnSpeed: 4.0,
        nitroPower: 1.82,
        nitroCapacity: 200
    }
];

// Детальная прорисовка автомобиля с видом сверху
export function drawDetailedCar(ctx, carData, state = {}) {
    const {
        x = 0,
        y = 0,
        angle = 0,
        steerAngle = 0,
        isBraking = false,
        isNitro = false,
        scale = 1
    } = state;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const w = 52;
    const h = 26;

    // 1. Тень под днищем
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 2, -h / 2 + 3, w + 4, h + 2, 8);
    ctx.fill();

    // 2. Колёса (передние поворачиваются)
    ctx.fillStyle = '#111';
    const wheelOffsets = [
        { wx: 15, wy: -h / 2 - 2, front: true },
        { wx: 15, wy: h / 2 - 2, front: true },
        { wx: -16, wy: -h / 2 - 2, front: false },
        { wx: -16, wy: h / 2 - 2, front: false }
    ];
    for (const wh of wheelOffsets) {
        ctx.save();
        ctx.translate(wh.wx, wh.wy + 2);
        if (wh.front) ctx.rotate(steerAngle * 0.45);
        ctx.fillRect(-6, -3, 12, 6);
        ctx.restore();
    }

    // 3. Пламя нитро из выхлопа
    if (isNitro) {
        const flicker = 14 + Math.random() * 14;
        ctx.fillStyle = '#00f3ff';
        ctx.beginPath();
        ctx.moveTo(-w / 2, -7);
        ctx.lineTo(-w / 2 - flicker, -5);
        ctx.lineTo(-w / 2, -3);
        ctx.moveTo(-w / 2, 7);
        ctx.lineTo(-w / 2 - flicker, 5);
        ctx.lineTo(-w / 2, 3);
        ctx.fill();
    }

    // 4. Основной кузов
    ctx.fillStyle = carData.color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 7);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.stroke();

    // 5. Гоночные полосы на капоте и крыше
    ctx.fillStyle = carData.stripe;
    ctx.fillRect(-w / 2 + 4, -3.5, w - 8, 2.5);
    ctx.fillRect(-w / 2 + 4, 1, w - 8, 2.5);

    // 6. Лобовое стекло с бликом
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(4, -h / 2 + 3);
    ctx.lineTo(14, -h / 2 + 5);
    ctx.lineTo(14, h / 2 - 5);
    ctx.lineTo(4, h / 2 - 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(7, -h / 2 + 6);
    ctx.lineTo(11, -2);
    ctx.stroke();

    // Заднее стекло
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-17, -h / 2 + 4);
    ctx.lineTo(-10, -h / 2 + 3);
    ctx.lineTo(-10, h / 2 - 3);
    ctx.lineTo(-17, h / 2 - 4);
    ctx.closePath();
    ctx.fill();

    // 7. Боковые зеркала
    ctx.fillStyle = carData.color;
    ctx.fillRect(8, -h / 2 - 3, 4, 3);
    ctx.fillRect(8, h / 2, 4, 3);

    // 8. Антикрыло (спойлер у спорткаров)
    if (carData.id >= 1) {
        ctx.fillStyle = '#111827';
        ctx.fillRect(-w / 2 - 2, -h / 2 + 1, 5, h - 2);
    }

    // 9. Передние фары и свет
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w / 2 - 3, -h / 2 + 3, 3, 5);
    ctx.fillRect(w / 2 - 3, h / 2 - 8, 3, 5);

    const lightGrad = ctx.createLinearGradient(w / 2, 0, w / 2 + 55, 0);
    lightGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
    lightGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = lightGrad;
    ctx.beginPath();
    ctx.moveTo(w / 2, -h / 2 + 3);
    ctx.lineTo(w / 2 + 55, -h / 2 - 12);
    ctx.lineTo(w / 2 + 55, h / 2 + 12);
    ctx.lineTo(w / 2, h / 2 - 3);
    ctx.closePath();
    ctx.fill();

    // 10. Задние стоп-сигналы
    ctx.fillStyle = isBraking ? '#ff0033' : '#7f1d1d';
    ctx.fillRect(-w / 2, -h / 2 + 3, 2.5, 6);
    ctx.fillRect(-w / 2, h / 2 - 9, 2.5, 6);

    ctx.restore();
}
