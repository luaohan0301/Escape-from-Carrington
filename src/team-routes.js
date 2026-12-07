export const CAPTAIN = 7;

// All routes cross the car park along y=222, between the bus and the van.
export const TEAM_ROSTER = [
  { number: 9, look: 1, start: { x: 270, y: 169 }, slot: { x: 354, y: 235 },
    route: [{ x: 270, y: 222 }, { x: 354, y: 222 }] },
  { number: 8, look: 2, start: { x: 264, y: 233 }, slot: { x: 367, y: 249 },
    route: [{ x: 264, y: 222 }, { x: 367, y: 222 }] },
  { number: 4, look: 3, start: { x: 340, y: 173 }, slot: { x: 365, y: 235 },
    route: [{ x: 285, y: 173 }, { x: 285, y: 222 }, { x: 365, y: 222 }] },
  { number: 6, look: 4, start: { x: 440, y: 219 }, slot: { x: 354, y: 249 },
    route: [{ x: 440, y: 222 }, { x: 354, y: 222 }] },
];
export const VAN_DOOR = { x: 384, y: 247 };
export function boardingPath(slot, index) {
  return [{ x: 378, y: slot.y + (index % 2) }, VAN_DOOR];
}

export const TEAM_SIZE = TEAM_ROSTER.length + 1;
