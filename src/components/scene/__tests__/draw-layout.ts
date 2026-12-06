// The layout as the drawing code uses it: in the draw space of its frame (layout-space.ts `toDrawSpace`), where the drawing code's default `P` is right and a wide
// shop's edges are frame.x0 and frame.x0 + frame.width. Identical to `layout` for the first three footprints (one screen). Every budget test goes through this, so a
// budget checks the room the player sees (v5.18 card V2).
import { layout as plan, type Layout } from '../layout';
import { toDrawSpace } from '../layout-space';
import type { SceneFrame } from '../projection';

// the names the budget tests take from here; add one when a test needs it (an `export *` would clash with the `layout` below)
export {
  BACK_ROW_Y,
  BAY_COL_MIN,
  CHAIR_WAY_HALF_W,
  COUNTER_LANE_Y,
  COUNTER_STAFF_STEP,
  DRIVER_DROP_PT,
  DRIVER_NEAR_X,
  DRIVER_QUEUE_PITCH,
  DRIVER_SPOTS,
  FEET_IN,
  FIGURE_HALF_W,
  FRONT_ROW_Y,
  GROUP_GAP,
  LEDGE_Y,
  MIN_OVEN_W,
  MORE_TAG_DRIVER_AIR,
  MORE_TAG_GAP,
  MORE_TAG_Z,
  MORE_TAG_Z_ALONE,
  NEAR_ROW_Y,
  OVEN_BAY,
  PATIO_HALF_W,
  PATIO_SEAT,
  PATIO_Y,
  PILASTER_RIGHT,
  PILL_LAYER_Y,
  PROP_HALF_W,
  PROP_Y,
  QUEUE_PITCH,
  QUEUE_SPOTS,
  QUEUE_Y,
  ROOM_W,
  SEAT,
  SIGN_HALF_W,
  SIGN_Y,
  STOOL_Y,
  TABLE_PITCH,
  TABLE_SET_HALF,
  TAG_MARGIN,
  TREE_Y,
  VEHICLE_HALF_W,
  WAIT_TAG_Z,
  canopyBox,
  moreTagAt,
  moreTagRect,
  ovenPlan,
  secondVehicleShift,
  waitTagAt,
  waitTagRect,
  waitTagWidth,
} from '../layout';
export type { Layout };
export function layout(
  fp: number,
  ovenCount: number,
  cookCount: number,
  staffCount: number,
  tableCount: number,
  driverSlots: number,
  plants = 0,
  frame?: SceneFrame,
  mirrored = false,
): Layout {
  return toDrawSpace(plan(fp, ovenCount, cookCount, staffCount, tableCount, driverSlots, plants, frame, mirrored));
}
