import {
  rowCenterY, gapAboveRow, getColDef, ROAD_X, BOTTOM_ROAD_Y, START_POS,
  INSPECTION_ZONE, COL_B, F_LANES, VACIO_LANE_SIDES, FERRO_X,
  ContainerSize, VacioApproach
} from './constants';

export interface Point { x: number; y: number }

function isFLane(lane: string): boolean {
  return lane.endsWith('F');
}

function getVacioApproach(lane: string, containerSize?: ContainerSize): VacioApproach | undefined {
  const sides = VACIO_LANE_SIDES[lane];
  if (!sides) return undefined;
  if (sides.single) return sides.single;
  if (containerSize === 'L') return sides.L;
  if (containerSize === 'S') return sides.S;
  return sides.L;
}

// F-lane entry: always from the top to avoid crossing other F lanes
function routeToFLane(startPos: Point, fLaneName: string, _containerSize?: ContainerSize): Point[] {
  const fLane = F_LANES.find(f => f.name === fLaneName)!;
  const fCenterX = fLane.x + fLane.w / 2;
  const topY = fLane.y - 6;
  const destY = fLane.y + fLane.h / 2;

  const points: Point[] = [{ ...startPos }];

  if (startPos.y > BOTTOM_ROAD_Y) {
    points.push({ x: startPos.x, y: BOTTOM_ROAD_Y });
  } else if (startPos.y !== BOTTOM_ROAD_Y) {
    points.push({ x: startPos.x, y: BOTTOM_ROAD_Y });
  }

  // Go right on bottom road to right edge, up to top of F lane, across to F center, down
  points.push({ x: ROAD_X.right, y: BOTTOM_ROAD_Y });
  points.push({ x: ROAD_X.right, y: topY });
  points.push({ x: fCenterX, y: topY });
  points.push({ x: fCenterX, y: destY });

  return points;
}

// Route to a regular lane (A, B, C)
// B and C: enter via left edge then go RIGHT through gap (following traffic arrows)
// A: enter via BA road then go RIGHT to lane
function routeToLane(startPos: Point, lane: string, containerSize?: ContainerSize): Point[] {
  if (isFLane(lane)) return routeToFLane(startPos, lane, containerSize);

  const col = lane.slice(-1);
  const row = parseInt(lane.slice(0, -1));
  const colDef = getColDef(col);
  const laneCenter = colDef.x + colDef.w / 2;

  const vacioApproach = getVacioApproach(lane, containerSize);
  const approachGapRow = vacioApproach?.gapRow || row;
  const gap = gapAboveRow(approachGapRow);

  const points: Point[] = [{ ...startPos }];

  if (startPos.y > BOTTOM_ROAD_Y) {
    points.push({ x: startPos.x, y: BOTTOM_ROAD_Y });
  }

  if (col === 'A') {
    // Enter via BA road, go right to lane
    points.push({ x: ROAD_X.ba, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.ba, y: gap });
    points.push({ x: laneCenter, y: gap });
  } else {
    // B and C: go to left edge, up, then right through gap (following traffic)
    points.push({ x: ROAD_X.left, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.left, y: gap });
    points.push({ x: laneCenter, y: gap });
  }

  points.push({ x: laneCenter, y: rowCenterY(row) });
  return points;
}

// Route to inspection zone (now below bottom road, in front of CFA)
function routeToInspection(): Point[] {
  const inspCenter = {
    x: INSPECTION_ZONE.x + INSPECTION_ZONE.w / 2,
    y: INSPECTION_ZONE.y + INSPECTION_ZONE.h / 2,
  };
  return [
    { ...START_POS },
    { x: START_POS.x, y: BOTTOM_ROAD_Y },
    { x: inspCenter.x, y: BOTTOM_ROAD_Y },
    inspCenter,
  ];
}

// Route to buffer: enter via BA road (between Carril de Espera 13B and 13A)
function routeToBuffer(): Point[] {
  const bufferCenter = { x: COL_B.x + COL_B.w / 2, y: rowCenterY(13) };
  const gap13 = gapAboveRow(13);
  return [
    { ...START_POS },
    { x: START_POS.x, y: BOTTOM_ROAD_Y },
    { x: ROAD_X.ba, y: BOTTOM_ROAD_Y },
    { x: ROAD_X.ba, y: gap13 },
    { x: bufferCenter.x, y: gap13 },
    bufferCenter,
  ];
}

// From inspection to lane
function routeFromInspectionToLane(lane: string, containerSize?: ContainerSize): Point[] {
  const inspCenter = {
    x: INSPECTION_ZONE.x + INSPECTION_ZONE.w / 2,
    y: INSPECTION_ZONE.y + INSPECTION_ZONE.h / 2,
  };

  if (isFLane(lane)) {
    const base: Point[] = [
      inspCenter,
      { x: inspCenter.x, y: BOTTOM_ROAD_Y },
    ];
    const fRoute = routeToFLane({ x: inspCenter.x, y: BOTTOM_ROAD_Y }, lane, containerSize);
    return [...base, ...fRoute.slice(1)];
  }

  const col = lane.slice(-1);
  const row = parseInt(lane.slice(0, -1));
  const colDef = getColDef(col);
  const laneCenter = colDef.x + colDef.w / 2;

  const vacioApproach = getVacioApproach(lane, containerSize);
  const approachGapRow = vacioApproach?.gapRow || row;
  const gap = gapAboveRow(approachGapRow);

  const points: Point[] = [inspCenter];

  if (col === 'A') {
    // Go up to bottom road, right to BA, up to gap, right to lane
    points.push({ x: inspCenter.x, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.ba, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.ba, y: gap });
    points.push({ x: laneCenter, y: gap });
  } else {
    // B and C: go up to bottom road, left to left edge, up to gap, right to lane
    points.push({ x: inspCenter.x, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.left, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.left, y: gap });
    points.push({ x: laneCenter, y: gap });
  }

  points.push({ x: laneCenter, y: rowCenterY(row) });
  return points;
}

// From buffer to lane: exit buffer via left (C edge), then navigate
function routeFromBufferToLane(lane: string, containerSize?: ContainerSize): Point[] {
  const bufferCenter = { x: COL_B.x + COL_B.w / 2, y: rowCenterY(13) };
  const gap13 = gapAboveRow(13);

  if (isFLane(lane)) {
    const base: Point[] = [
      bufferCenter,
      { x: bufferCenter.x, y: gap13 },
      { x: ROAD_X.left, y: gap13 },
      { x: ROAD_X.left, y: BOTTOM_ROAD_Y },
    ];
    const fRoute = routeToFLane({ x: ROAD_X.left, y: BOTTOM_ROAD_Y }, lane, containerSize);
    return [...base, ...fRoute.slice(1)];
  }

  const col = lane.slice(-1);
  const row = parseInt(lane.slice(0, -1));
  const colDef = getColDef(col);
  const laneCenter = colDef.x + colDef.w / 2;

  const vacioApproach = getVacioApproach(lane, containerSize);
  const approachGapRow = vacioApproach?.gapRow || row;
  const gap = gapAboveRow(approachGapRow);

  // Exit buffer to the left (C edge), then navigate following traffic
  const points: Point[] = [
    bufferCenter,
    { x: bufferCenter.x, y: gap13 },
    { x: ROAD_X.left, y: gap13 },
  ];

  if (col === 'A') {
    // Go down to bottom road, right to BA, up to gap, right to lane
    points.push({ x: ROAD_X.left, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.ba, y: BOTTOM_ROAD_Y });
    points.push({ x: ROAD_X.ba, y: gap });
    points.push({ x: laneCenter, y: gap });
  } else {
    // B and C: go up/down on left edge to the gap, then right (following traffic)
    points.push({ x: ROAD_X.left, y: gap });
    points.push({ x: laneCenter, y: gap });
  }

  points.push({ x: laneCenter, y: rowCenterY(row) });
  return points;
}

export function calculatePhaseRoutes(
  lane: string,
  operation: string,
  containerSize?: ContainerSize
): { phase1: Point[] | null; phase2: Point[] } {
  switch (operation) {
    case 'deposito_vacios':
      return {
        phase1: routeToInspection(),
        phase2: routeFromInspectionToLane(lane, containerSize),
      };
    case 'importacion_llenos':
      return {
        phase1: routeToBuffer(),
        phase2: routeFromBufferToLane(lane, containerSize),
      };
    default:
      return {
        phase1: null,
        phase2: routeToLane(START_POS, lane, containerSize),
      };
  }
}

// Exit route: go UP from lane to gap, then RIGHT (following traffic), then down to start
export function calculateExitRoute(lane: string): Point[] {
  if (isFLane(lane)) {
    const fLane = F_LANES.find(f => f.name === lane)!;
    const fCenterX = fLane.x + fLane.w / 2;
    const topY = fLane.y - 6;
    return [
      { x: fCenterX, y: fLane.y + fLane.h / 2 },
      { x: fCenterX, y: topY },
      { x: ROAD_X.right, y: topY },
      { x: ROAD_X.right, y: BOTTOM_ROAD_Y },
      { x: START_POS.x, y: BOTTOM_ROAD_Y },
      { ...START_POS },
    ];
  }

  const col = lane.slice(-1);
  const row = parseInt(lane.slice(0, -1));
  const colDef = getColDef(col);
  const laneCenter = colDef.x + colDef.w / 2;
  const gap = gapAboveRow(row);

  const points: Point[] = [
    { x: laneCenter, y: rowCenterY(row) },
    { x: laneCenter, y: gap },
  ];

  if (col === 'A') {
    // A is rightmost: go right to right road, down
    points.push({ x: ROAD_X.right, y: gap });
    points.push({ x: ROAD_X.right, y: BOTTOM_ROAD_Y });
  } else {
    // B and C: go right to BA road (following traffic direction), down
    points.push({ x: ROAD_X.ba, y: gap });
    points.push({ x: ROAD_X.ba, y: BOTTOM_ROAD_Y });
  }

  points.push(
    { x: START_POS.x, y: BOTTOM_ROAD_Y },
    { ...START_POS }
  );
  return points;
}
