const RADIUS = 8;
const FORWARD_SPEED = 115;
const REVERSE_SPEED = 52;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function approach(value, target, amount) {
  return value + clamp(target - value, -amount, amount);
}

export function createVehicle({ x, y, angle }) {
  return { x, y, angle, speed: 0, vx: 0, vy: 0, durability: 100, impactCooldown: 0 };
}

function touchesSolid(x, y, solids) {
  return solids.some(rect => {
    const dx = x - clamp(x, rect.x, rect.x + rect.w);
    const dy = y - clamp(y, rect.y, rect.y + rect.h);
    return dx * dx + dy * dy < RADIUS * RADIUS;
  });
}

export function stepVehicle(car, { throttle, steer, handbrake }, seconds, solids, impactScale) {
  const steps = Math.max(1, Math.ceil(seconds * 100));
  const dt = seconds / steps;
  let struck = false;
  for (let i = 0; i < steps; i++) {
    car.impactCooldown = Math.max(0, car.impactCooldown - dt);
    const braking = throttle && car.speed * throttle < 0;
    const target = handbrake ? 0 : throttle > 0 ? FORWARD_SPEED : throttle < 0 ? -REVERSE_SPEED : 0;
    const acceleration = handbrake ? 154 : braking ? 225 : throttle ? 118 : 49;
    car.speed = approach(car.speed, target, acceleration * dt);
    if (Math.abs(car.speed) > 2) {
      const steering = clamp(Math.abs(car.speed) / 38, 0.32, 1);
      car.angle += steer * Math.sign(car.speed) * steering * (handbrake ? 4.2 : 2.7) * dt;
    }

    const grip = Math.min(1, (handbrake ? 3 : 12) * dt);
    car.vx += (Math.cos(car.angle) * car.speed - car.vx) * grip;
    car.vy += (Math.sin(car.angle) * car.speed - car.vy) * grip;
    const x = car.x + car.vx * dt;
    const y = car.y + car.vy * dt;
    const hitX = touchesSolid(x, car.y, solids);
    if (!hitX) car.x = x;
    const hitY = touchesSolid(car.x, y, solids);
    if (!hitY) car.y = y;
    if (!hitX && !hitY) continue;

    const impactSpeed = Math.hypot(hitX ? car.vx : 0, hitY ? car.vy : 0);
    if (!car.impactCooldown && impactSpeed > 9) {
      car.durability = Math.max(0, car.durability - Math.round((3 + impactSpeed * 0.12) * impactScale));
      car.impactCooldown = 0.48;
      struck = true;
    }
    if (hitX) car.vx *= -0.28;
    if (hitY) car.vy *= -0.28;
    car.speed *= 0.3;
  }
  return struck;
}

export function reachedGate(car, gate) {
  return Math.abs(car.x - gate.x) <= gate.size / 2 && Math.abs(car.y - gate.y) <= gate.size / 2;
}


export function advanceGate(car, gates, current) {
  return current < gates.length && reachedGate(car, gates[current]) ? current + 1 : current;
}
