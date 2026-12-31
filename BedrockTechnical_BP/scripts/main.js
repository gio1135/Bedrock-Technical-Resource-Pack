import { EquipmentSlot, MolangVariableMap, system, world } from '@minecraft/server';
import { isSlimeChunk } from './slime.js';

const CHECK_TICKS = 2;
const DRAW_TICKS = 10;
const FADE_SHARE = 0.2;
const SLIME_RADIUS = 6;
const SLIME_HEIGHT = 0.1;

const CHUNK_FACES = [
  { x: 8, y: 8, z: 0, direction: [0, 0, 1], face: 1 },
  { x: 16, y: 8, z: 8, direction: [-1, 0, 0], face: 2 },
  { x: 8, y: 8, z: 16, direction: [0, 0, -1], face: 3 },
  { x: 0, y: 8, z: 8, direction: [1, 0, 0], face: 4 },
  { x: 8, y: 16, z: 8, direction: [0, 1, 0], face: 0 },
  { x: 8, y: 0, z: 8, direction: [0, -1, 0], face: 5 },
];

function draw(player, particle, location, values = {}) {
  const variables = new MolangVariableMap();
  variables.setFloat('seconds', (DRAW_TICKS / 20) * (1 + FADE_SHARE));
  variables.setFloat('fade', (DRAW_TICKS / 20) * FADE_SHARE);
  for (const [name, value] of Object.entries(values)) variables.setFloat(name, value);
  try {
    player.spawnParticle(particle, location, variables);
  } catch {}
}

function drawChunk(player) {
  const { x, y, z } = player.location;
  const corner = [x, y, z].map((value) => Math.floor(value / 16) * 16);
  for (const { x: offsetX, y: offsetY, z: offsetZ, direction, face } of CHUNK_FACES) {
    draw(
      player,
      '32k:player_chunk',
      { x: corner[0] + offsetX, y: corner[1] + offsetY, z: corner[2] + offsetZ },
      { dir_x: direction[0], dir_y: direction[1], dir_z: direction[2], face },
    );
  }
}

function drawSlimeChunks(player) {
  const { x, y, z } = player.location;
  const centerX = Math.floor(x / 16);
  const centerZ = Math.floor(z / 16);
  for (let chunkX = centerX - SLIME_RADIUS; chunkX <= centerX + SLIME_RADIUS; chunkX++) {
    for (let chunkZ = centerZ - SLIME_RADIUS; chunkZ <= centerZ + SLIME_RADIUS; chunkZ++) {
      if (!isSlimeChunk(chunkX, chunkZ)) continue;
      draw(player, '32k:player_slime', { x: chunkX * 16 + 8, y: y + SLIME_HEIGHT, z: chunkZ * 16 + 8 });
    }
  }
}

const overlays = new Map();

function updateOverlay(player) {
  const equipment = player.getComponent('minecraft:equippable');
  if (!equipment) return;
  const holding = equipment.getEquipment(EquipmentSlot.Offhand)?.typeId === 'minecraft:nautilus_shell';
  const overlay = overlays.get(player.id) ?? { shown: false, holding: false, drawAt: 0 };
  overlays.set(player.id, overlay);
  if (holding && !overlay.holding) overlay.shown = !overlay.shown;
  overlay.holding = holding;

  if (!overlay.shown || system.currentTick < overlay.drawAt) return;
  overlay.drawAt = system.currentTick + DRAW_TICKS;
  drawChunk(player);
  if (player.dimension.id === 'minecraft:overworld') drawSlimeChunks(player);
}

world.afterEvents.playerLeave.subscribe(({ playerId }) => overlays.delete(playerId));

system.runInterval(() => {
  for (const player of world.getAllPlayers()) updateOverlay(player);
}, CHECK_TICKS);