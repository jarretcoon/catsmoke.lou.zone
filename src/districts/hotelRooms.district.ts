// The hotel rooms Lou can rent on the true-size map (gameplay/hotelRooms.ts) and the homes he can buy (gameplay/homes.ts), and the machines by the doors of the towers that have no
// front desk of their own.
// A room is not built because somebody walks by under it: the front desk asks for it by name (stay.ts), and it stays while he is up there.
import { homeOf } from '../gameplay/homes.ts';
import { ALL_ROOMS, ROOM_ROWS } from '../gameplay/hotelRooms.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { makeTurn } from '../gameplay/turn.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildCheckin } from '../world/checkinKiosk';
import { buildCondo } from '../world/condo';
import { buildHotelRoom } from '../world/hotelRoom';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const ids = ALL_ROOMS.flatMap((r, i) => insideDistrict(registry, ROOM_ROWS[i], [homeOf(r.id) ? buildCondo(homeOf(r.id)!) : buildHotelRoom(r)], { vertices: 30000, geometryMB: 2, canvasMB: 5 }, { loadM: 0.01, keepM: 30 }));
  for (const r of ALL_ROOMS) {
    if (!r.kiosk) continue;
    const [x, z, yaw] = r.kiosk, quarter = ((Math.round(yaw / (Math.PI / 2)) + 4) % 4) as 0 | 1 | 2 | 3;
    const row = { id: `checkin-${r.id}`, rooms: [], turn: makeTurn({ from: [0, 0], to: [x, z], quarter }), bounds: { minX: x - 0.6, maxX: x + 0.6, minZ: z - 0.6, maxZ: z + 0.6 } };
    ids.push(...insideDistrict(registry, row, [buildCheckin(r)], { vertices: 700, geometryMB: 0.1, canvasMB: 1 }, { loadM: 60, keepM: 90 }));
  }
  return ids;
}
