// Физика движения, дрифт, следы шин, столкновения и умный ИИ ботов

export class Racer {
    constructor(carData, isPlayer = false, laneOffset = 0, skill = 0.85) {
        this.carData = carData;
        this.isPlayer = isPlayer;
        this.laneOffset = laneOffset;
        this.skill = skill;

        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;
        this.steerAngle = 0;

        this.nitro = carData.nitroCapacity;
        this.maxNitro = carData.nitroCapacity;
        this.isNitro = false;
        this.isBraking = false;
        this.isDrifting = false;
        this.boostTimer = 0;

        this.waypointIdx = 1;
        this.lap = 1;
        this.totalProgress = 0;
        this.finished = false;
        this.finishTime = 0;

        this.driftTime = 0;
        this.coinsCollected = 0;
    }

    reset(x, y, angle) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = angle;
        this.steerAngle = 0;
        this.nitro = this.maxNitro;
        this.waypointIdx = 1;
        this.lap = 1;
        this.totalProgress = 0;
        this.finished = false;
    }

    update(dt, input, track, pickups, skidMarks, sound) {
        const pts = track.waypoints;
        let throttle = 0;
        let steer = 0;
        let wantNitro = false;

        if (this.isPlayer && !this.finished) {
            throttle = (input.gas ? 1 : 0) - (input.brake ? 0.85 : 0);
            steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
            wantNitro = input.nitro;
        } else {
            const ai = this.computeAI(pts);
            throttle = ai.throttle;
            steer = ai.steer;
            wantNitro = ai.wantNitro;
        }

        this.isBraking = throttle < 0;
        this.steerAngle += (steer - this.steerAngle) * Math.min(1, dt * 12);

        if (wantNitro && this.nitro > 5 && throttle > 0) {
            this.isNitro = true;
            this.nitro = Math.max(0, this.nitro - dt * 32);
        } else {
            this.isNitro = false;
            this.nitro = Math.min(this.maxNitro, this.nitro + dt * 4);
        }

        if (this.boostTimer > 0) this.boostTimer -= dt;

        const fx = Math.cos(this.angle);
        const fy = Math.sin(this.angle);
        const rx = -fy;
        const ry = fx;

        let forwardSpeed = this.vx * fx + this.vy * fy;
        let lateralSpeed = this.vx * rx + this.vy * ry;

        let speedMult = 1;
        if (this.isNitro) speedMult *= this.carData.nitroPower;
        if (this.boostTimer > 0) speedMult *= 1.35;
        if (!this.isPlayer) speedMult *= this.skill;

        const maxSpd = this.carData.maxSpeed * speedMult;

        if (throttle > 0) {
            forwardSpeed += this.carData.accel * throttle * speedMult * dt;
        } else if (throttle < 0) {
            forwardSpeed += this.carData.accel * 1.3 * throttle * dt;
        } else {
            forwardSpeed *= Math.pow(0.45, dt);
        }

        forwardSpeed = Math.max(-maxSpd * 0.35, Math.min(maxSpd, forwardSpeed));

        const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 140);
        const reverseDir = forwardSpeed >= -5 ? 1 : -1;
        this.angle += this.steerAngle * this.carData.turnSpeed * speedFactor * reverseDir * dt;

        const gripFactor = Math.pow(1 - this.carData.grip, dt * 10);
        lateralSpeed *= gripFactor;

        this.isDrifting = Math.abs(lateralSpeed) > 65 && Math.abs(forwardSpeed) > 180;
        if (this.isDrifting) {
            this.driftTime += dt;
            this.nitro = Math.min(this.maxNitro, this.nitro + dt * 10);
            if (skidMarks && Math.random() < 0.75) {
                skidMarks.push({
                    x: this.x - fx * 18,
                    y: this.y - fy * 18,
                    alpha: 0.45
                });
            }
        }

        const newFx = Math.cos(this.angle);
        const newFy = Math.sin(this.angle);
        const newRx = -newFy;
        const newRy = newFx;

        this.vx = newFx * forwardSpeed + newRx * lateralSpeed;
        this.vy = newFy * forwardSpeed + newRy * lateralSpeed;

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        this.handleTrackBounds(pts, track.roadWidth, dt);
        this.updateWaypoints(pts, pickups);
        this.checkPickups(pickups, sound);
    }

    computeAI(pts) {
        const target = pts[this.waypointIdx];
        const nextTarget = pts[(this.waypointIdx + 1) % pts.length];

        const segAngle = Math.atan2(target.y - this.y, target.x - this.x);
        const tx = target.x - Math.sin(segAngle) * this.laneOffset;
        const ty = target.y + Math.cos(segAngle) * this.laneOffset;

        const desiredAngle = Math.atan2(ty - this.y, tx - this.x);
        let diff = desiredAngle - this.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const steer = Math.max(-1, Math.min(1, diff * 2.6));

        const a1 = Math.atan2(target.y - this.y, target.x - this.x);
        const a2 = Math.atan2(nextTarget.y - target.y, nextTarget.x - target.x);
        let turnSharpness = Math.abs(a2 - a1);
        if (turnSharpness > Math.PI) turnSharpness = Math.PI * 2 - turnSharpness;

        const dist = Math.hypot(tx - this.x, ty - this.y);
        let throttle = 1;
        if (dist < 260 && turnSharpness > 0.9 && Math.hypot(this.vx, this.vy) > 360) {
            throttle = 0.25;
        }

        const wantNitro = Math.abs(diff) < 0.15 && turnSharpness < 0.45 && this.nitro > 45;
        return { throttle, steer, wantNitro };
    }

    handleTrackBounds(pts, roadWidth, dt) {
        let minDist = Infinity;
        for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            const d = distToSegment(this.x, this.y, a.x, a.y, b.x, b.y);
            if (d < minDist) minDist = d;
        }

        const limit = roadWidth * 0.54;
        if (minDist > limit) {
            this.vx *= Math.pow(0.28, dt);
            this.vy *= Math.pow(0.28, dt);
        }
    }

    updateWaypoints(pts, pickups) {
        const target = pts[this.waypointIdx];
        const dist = Math.hypot(target.x - this.x, target.y - this.y);

        if (dist < 175) {
            this.waypointIdx = (this.waypointIdx + 1) % pts.length;
            if (this.waypointIdx === 1) {
                this.lap++;
                if (this.isPlayer && pickups) {
                    pickups.forEach(p => (p.active = true));
                }
            }
        }

        const nextPt = pts[this.waypointIdx];
        const distToNext = Math.hypot(nextPt.x - this.x, nextPt.y - this.y);
        const passed = this.waypointIdx === 0 ? pts.length : this.waypointIdx;
        this.totalProgress = this.lap * 10000 + passed * 1000 - distToNext;
    }

    checkPickups(pickups, sound) {
        if (!pickups) return;
        for (const item of pickups) {
            if (!item.active) continue;
            if (Math.hypot(item.x - this.x, item.y - this.y) < 38) {
                item.active = false;
                if (item.type === 'coin' && this.isPlayer) {
                    this.coinsCollected += 25;
                    if (sound) sound.playPickup('coin');
                } else if (item.type === 'nitro') {
                    this.nitro = Math.min(this.maxNitro, this.nitro + 45);
                    if (this.isPlayer && sound) sound.playPickup('nitro');
                } else if (item.type === 'boost') {
                    this.boostTimer = 1.4;
                    if (this.isPlayer && sound) sound.playPickup('boost');
                }
            }
        }
    }
}

function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function resolveCarCollisions(racers, sound) {
    const minDist = 36;
    for (let i = 0; i < racers.length; i++) {
        for (let j = i + 1; j < racers.length; j++) {
            const a = racers[i];
            const b = racers[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 0 && dist < minDist) {
                const overlap = (minDist - dist) * 0.5;
                const nx = dx / dist;
                const ny = dy / dist;

                a.x -= nx * overlap;
                a.y -= ny * overlap;
                b.x += nx * overlap;
                b.y += ny * overlap;

                const bounce = 90;
                a.vx -= nx * bounce;
                a.vy -= ny * bounce;
                b.vx += nx * bounce;
                b.vy += ny * bounce;

                if ((a.isPlayer || b.isPlayer) && sound) {
                    sound.playCrash();
                }
            }
        }
    }
}
