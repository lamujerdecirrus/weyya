export const MAP_WIDTH = 620;
export const MAP_HEIGHT = 660;
export const LANE_H = 18;
export const LANE_GAP = 14;
export const STEP = LANE_H + LANE_GAP;
export const LANE_START_Y = 45;

export const COL_C = { x: 22, w: 128 };
export const COL_B = { x: 190, w: 128 };
export const COL_A = { x: 372, w: 128 };

export const ROAD_X = {
  left: 14,
  cb: 170,
  ba: 345,
  right: 508,
};

export const FERRO_X = 595;

export const rowY = (row: number) => LANE_START_Y + (row - 1) * STEP;
export const rowCenterY = (row: number) => rowY(row) + LANE_H / 2;
export const gapAboveRow = (row: number) => rowY(row) - LANE_GAP / 2;

export const MUELLE = { x: 15, y: 3, w: 500, h: 26 };
export const BOTTOM_ROAD_Y = 528;
export const START_POS = { x: 30, y: 570 };
export const OCR_POS = { x: 195, y: 548 };
export const ENTRADA_POS = { x: 420, y: 548 };

// Inspection zone: in front of CFA, same size as CFO
export const INSPECTION_ZONE = { x: 365, y: 558, w: 55, h: 30 };

// F lanes: 1F-3F span rows 1-9, 4F-5F span rows 10-14, wider and more separated
export const F_LANES = [
  { name: '3F', x: 512, y: rowY(1), w: 22, h: rowY(9) + LANE_H - rowY(1) },
  { name: '2F', x: 540, y: rowY(1), w: 22, h: rowY(9) + LANE_H - rowY(1) },
  { name: '1F', x: 568, y: rowY(1), w: 22, h: rowY(9) + LANE_H - rowY(1) },
  { name: '5F', x: 512, y: rowY(10), w: 22, h: rowY(14) + LANE_H - rowY(10) },
  { name: '4F', x: 540, y: rowY(10), w: 22, h: rowY(14) + LANE_H - rowY(10) },
];

export const BUILDINGS = [
  { name: 'CFO', x: 210, y: 610, w: 55, h: 30, color: 'hsl(210, 15%, 65%)' },
  { name: 'CFO', x: 270, y: 610, w: 55, h: 30, color: 'hsl(210, 15%, 65%)' },
  { name: 'CFA', x: 340, y: 595, w: 140, h: 45, color: 'hsl(120, 40%, 50%)' },
  { name: 'CFS', x: 500, y: 610, w: 38, h: 28, color: 'hsl(120, 35%, 45%)' },
  { name: 'CFR', x: 542, y: 610, w: 38, h: 28, color: 'hsl(265, 40%, 50%)' },
];

export const WC_POSITIONS = [
  { x: 25, y: 590 },
  { x: 172, y: rowY(9) + 5 },
  { x: 430, y: rowY(14) + 25 },
];

// Arrows between rows: 2-3, 4-5, 6-7, 8-9, 11-12
export const ARROW_GAP_ROWS = [3, 5, 7, 9, 12];

export interface LaneDef {
  name: string;
  row: number;
  col: 'C' | 'B' | 'A';
  special?: 'reefer' | 'parking' | 'espera';
  label?: string;
  vacioOnly?: boolean;
  exportOnly?: boolean;
}

export const LANES: LaneDef[] = [];

// Column C: rows 1-14
for (let i = 1; i <= 14; i++) {
  const special = i === 13 ? 'espera' as const : undefined;
  const vacioOnly = i === 14;
  const exportOnly = i >= 1 && i <= 3;
  LANES.push({
    name: `${i}C`, row: i, col: 'C', special,
    label: special === 'espera' ? 'Carril de Espera' : undefined,
    vacioOnly, exportOnly,
  });
}

// Column B: rows 1-14
for (let i = 1; i <= 14; i++) {
  let special: LaneDef['special'];
  let label: string | undefined;
  if (i === 9) { special = 'reefer'; label = 'REEFERS 9B'; }
  else if (i === 10) { special = 'parking'; label = 'ESTACIONAMIENTO 10B'; }
  else if (i === 13) { special = 'espera'; label = 'Carril de Espera'; }
  const vacioOnly = i === 14;
  const exportOnly = i >= 1 && i <= 3;
  LANES.push({ name: `${i}B`, row: i, col: 'B', special, label, vacioOnly, exportOnly });
}

// Column A: rows 1-14
for (let i = 1; i <= 14; i++) {
  const special = i === 9 ? 'reefer' as const : undefined;
  const label = special === 'reefer' ? 'REEFERS 9A' : undefined;
  const vacioOnly = [14, 13, 12, 10, 8].includes(i);
  const exportOnly = i >= 1 && i <= 3;
  LANES.push({ name: `${i}A`, row: i, col: 'A', special, label, vacioOnly, exportOnly });
}

export const VACIO_LANE_NAMES = ['14C', '14B', '14A', '13A', '12A', '10A', '8A', '1F', '2F', '3F', '4F', '5F'];

export type ContainerSize = 'L' | 'S';

export interface VacioApproach {
  gapRow?: number;
  side?: 'left' | 'right';
}

export interface VacioLaneSides {
  L?: VacioApproach;
  S?: VacioApproach;
  single?: VacioApproach;
}

export const VACIO_LANE_SIDES: Record<string, VacioLaneSides> = {
  '14C': { L: { gapRow: 14 }, S: { gapRow: 15 } },
  '14B': { L: { gapRow: 14 }, S: { gapRow: 15 } },
  '14A': { L: { gapRow: 15 }, S: { gapRow: 14 } },
  '13A': { L: { gapRow: 14 }, S: { gapRow: 13 } },
  '12A': { L: { gapRow: 12 }, S: { gapRow: 13 } },
  '10A': { single: { gapRow: 10 } },
  '8A':  { single: { gapRow: 9 } },
  '1F': { L: { side: 'right' }, S: { side: 'left' } },
  '2F': { single: { side: 'left' } },
  '3F': { single: { side: 'left' } },
  '4F': { L: { side: 'right' }, S: { side: 'left' } },
  '5F': { L: { side: 'right' }, S: { side: 'left' } },
};

export function getColDef(col: string) {
  if (col === 'C') return COL_C;
  if (col === 'B') return COL_B;
  return COL_A;
}

export function getLaneColor(col: string, row: number, special?: string): string {
  if (special === 'reefer') return 'hsl(210, 10%, 65%)';
  if (special === 'parking') return 'hsl(210, 12%, 70%)';
  if (special === 'espera') return 'hsl(185, 55%, 62%)';
  const alt = row % 2 === 0;
  if (col === 'C') {
    if (row >= 14) return alt ? 'hsl(210, 58%, 48%)' : 'hsl(210, 55%, 53%)';
    return alt ? 'hsl(105, 48%, 42%)' : 'hsl(92, 52%, 47%)';
  }
  if (col === 'B') {
    if (row >= 14) return alt ? 'hsl(210, 58%, 48%)' : 'hsl(210, 55%, 53%)';
    return alt ? 'hsl(36, 78%, 48%)' : 'hsl(28, 80%, 52%)';
  }
  if (row >= 10) return alt ? 'hsl(18, 76%, 52%)' : 'hsl(12, 73%, 56%)';
  return alt ? 'hsl(215, 60%, 48%)' : 'hsl(210, 56%, 54%)';
}

export function getLanesForOperation(operation: string): string[] {
  switch (operation) {
    case 'deposito_vacios':
    case 'retiro_vacio':
      return VACIO_LANE_NAMES;
    case 'importacion_llenos':
      return LANES.filter(l => !l.special && !l.vacioOnly && !l.exportOnly && l.row > 1).map(l => l.name);
    case 'exportacion_llenos':
      return LANES.filter(l => !l.special && !l.vacioOnly).map(l => l.name);
    default:
      return LANES.filter(l => !l.special && l.row > 1).map(l => l.name);
  }
}

export function getVacioSideOptions(lane: string): ('L' | 'S')[] | null {
  const sides = VACIO_LANE_SIDES[lane];
  if (!sides) return null;
  if (sides.single) return null;
  const options: ('L' | 'S')[] = [];
  if (sides.L) options.push('L');
  if (sides.S) options.push('S');
  return options.length > 0 ? options : null;
}

export const ASSIGNABLE_LANES = LANES.filter(l => !l.special && l.row > 1).map(l => l.name);
