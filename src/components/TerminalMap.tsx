import { useMemo } from "react";
import {
  MAP_WIDTH, MAP_HEIGHT, MUELLE, LANES, F_LANES,
  getColDef, getLaneColor, rowY, gapAboveRow,
  LANE_H, COL_C, COL_B, COL_A,
  ROAD_X, BOTTOM_ROAD_Y, START_POS,
  ENTRADA_POS, OCR_POS, ARROW_GAP_ROWS,
  INSPECTION_ZONE, BUILDINGS, WC_POSITIONS
} from "./terminal/constants";

interface TerminalMapProps {
  selectedLane: string | null;
  routePath: { x: number; y: number }[] | null;
  truckPos: { x: number; y: number; angle?: number } | null;
  showInspection: boolean;
  showBuffer: boolean;
}

const TerminalMap = ({ selectedLane, routePath, truckPos, showInspection, showBuffer }: TerminalMapProps) => {
  const routePathData = useMemo(() => {
    if (!routePath || routePath.length < 2) return "";
    return routePath.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  }, [routePath]);

  return (
    <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className="w-full h-full" style={{ maxHeight: "78vh" }}>
      <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="hsl(210, 16%, 90%)" rx="6" />

      {/* Muelle */}
      <rect x={MUELLE.x} y={MUELLE.y} width={MUELLE.w} height={MUELLE.h} fill="hsl(210, 25%, 68%)" rx="3" />
      <text x={MUELLE.x + MUELLE.w / 2} y={MUELLE.y + 17} textAnchor="middle" fill="hsl(210, 40%, 18%)" fontSize="12" fontWeight="bold" fontFamily="Space Grotesk">MUELLE</text>

      {/* Column labels */}
      <text x={COL_C.x + COL_C.w / 2} y={38} textAnchor="middle" fill="hsl(120, 35%, 28%)" fontSize="9" fontWeight="bold" fontFamily="Space Grotesk">COLUMNA C</text>
      <text x={COL_B.x + COL_B.w / 2} y={38} textAnchor="middle" fill="hsl(35, 55%, 30%)" fontSize="9" fontWeight="bold" fontFamily="Space Grotesk">COLUMNA B</text>
      <text x={COL_A.x + COL_A.w / 2} y={38} textAnchor="middle" fill="hsl(210, 55%, 30%)" fontSize="9" fontWeight="bold" fontFamily="Space Grotesk">COLUMNA A</text>

      {/* Vertical road guidelines */}
      {[ROAD_X.left, ROAD_X.cb, ROAD_X.ba, ROAD_X.right].map(x => (
        <line key={x} x1={x} y1={40} x2={x} y2={BOTTOM_ROAD_Y} stroke="hsl(210, 12%, 82%)" strokeWidth="1" strokeDasharray="4 3" />
      ))}

      {/* Red directional arrows in gaps */}
      {ARROW_GAP_ROWS.map(row => {
        const y = gapAboveRow(row);
        const positions = [
          COL_C.x + 25, COL_C.x + COL_C.w - 15,
          COL_B.x + 25, COL_B.x + COL_B.w - 15,
          COL_A.x + 25, COL_A.x + COL_A.w - 15,
        ];
        return positions.map(x => (
          <polygon key={`arr-${row}-${x}`} points={`${x},${y - 3} ${x + 8},${y} ${x},${y + 3}`} fill="hsl(0, 70%, 50%)" opacity="0.65" />
        ));
      })}

      {/* Lanes */}
      {LANES.map(lane => {
        const colDef = getColDef(lane.col);
        const y = rowY(lane.row);
        const isSelected = selectedLane === lane.name;
        const color = getLaneColor(lane.col, lane.row, lane.special);
        const displayLabel = lane.label || lane.name;
        const isBuffer = lane.special === 'espera' && showBuffer;

        return (
          <g key={lane.name}>
            <rect
              x={colDef.x} y={y} width={colDef.w} height={LANE_H}
              fill={color}
              stroke={isSelected ? "#fff" : isBuffer ? "hsl(185, 70%, 40%)" : "rgba(0,0,0,0.08)"}
              strokeWidth={isSelected ? 3 : isBuffer ? 2 : 0.5}
              rx="2" opacity={isSelected ? 1 : 0.88}
            />
            <text
              x={colDef.x + colDef.w / 2} y={y + LANE_H / 2 + 4}
              textAnchor="middle"
              fill={isSelected ? "#fff" : "hsl(0, 0%, 12%)"}
              fontSize={lane.special ? "7" : "9"}
              fontWeight={isSelected ? "bold" : "600"}
              fontFamily="JetBrains Mono"
            >{displayLabel}</text>
            {lane.special === 'espera' && (
              <>
                <line x1={colDef.x + 12} y1={y + LANE_H / 2} x2={colDef.x + colDef.w - 12} y2={y + LANE_H / 2} stroke="hsl(210, 50%, 35%)" strokeWidth="1" strokeDasharray="4 2" />
                <polygon points={`${colDef.x + 15},${y + LANE_H / 2 - 3} ${colDef.x + 9},${y + LANE_H / 2} ${colDef.x + 15},${y + LANE_H / 2 + 3}`} fill="hsl(210, 50%, 35%)" />
              </>
            )}
          </g>
        );
      })}

      {/* TTO label */}
      <text x={COL_B.x - 10} y={rowY(10) + LANE_H / 2 + 3} textAnchor="end" fill="hsl(0,0%,30%)" fontSize="7" fontWeight="bold">TTO</text>

      {/* F lanes */}
      {F_LANES.map(f => (
        <g key={f.name}>
          <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="hsl(20, 78%, 52%)" rx="2" opacity="0.85" />
          <text x={f.x + f.w / 2} y={f.y + f.h / 2 + 3} textAnchor="middle" fill="#fff" fontSize="7" fontWeight="bold" fontFamily="JetBrains Mono">{f.name}</text>
        </g>
      ))}

      {/* Bottom road */}
      <line x1={5} y1={BOTTOM_ROAD_Y} x2={560} y2={BOTTOM_ROAD_Y} stroke="hsl(45, 78%, 50%)" strokeWidth="3" strokeDasharray="10 5" />
      {[50, 150, 260, 370, 480].map(x => (
        <polygon key={x} points={`${x},${BOTTOM_ROAD_Y - 4} ${x + 9},${BOTTOM_ROAD_Y} ${x},${BOTTOM_ROAD_Y + 4}`} fill="hsl(210, 65%, 48%)" opacity="0.5" />
      ))}

      {/* USTED ESTÁ AQUÍ */}
      <g>
        <circle cx={START_POS.x} cy={START_POS.y} r="10" fill="hsl(0, 68%, 48%)" className="route-pulse" />
        <circle cx={START_POS.x} cy={START_POS.y} r="4" fill="#fff" />
        <text x={START_POS.x - 4} y={START_POS.y + 18} fill="hsl(0, 58%, 38%)" fontSize="7" fontWeight="bold" fontFamily="Space Grotesk">USTED ESTÁ AQUÍ</text>
      </g>

      {/* OCR */}
      <circle cx={OCR_POS.x} cy={OCR_POS.y} r="9" fill="hsl(140, 58%, 42%)" />
      <text x={OCR_POS.x} y={OCR_POS.y + 3} textAnchor="middle" fill="#fff" fontSize="7" fontWeight="bold">OCR</text>

      {/* ENTRADA */}
      <rect x={ENTRADA_POS.x - 28} y={ENTRADA_POS.y - 8} width={56} height={16} fill="hsl(45, 82%, 52%)" rx="3" />
      <text x={ENTRADA_POS.x} y={ENTRADA_POS.y + 4} textAnchor="middle" fill="hsl(0,0%,12%)" fontSize="8" fontWeight="bold" fontFamily="Space Grotesk">ENTRADA</text>

      {/* WC */}
      {WC_POSITIONS.map((wc, i) => (
        <g key={`wc-${i}`}>
          <rect x={wc.x - 8} y={wc.y - 6} width={16} height={12} fill="hsl(210, 60%, 50%)" rx="2" />
          <text x={wc.x} y={wc.y + 3} textAnchor="middle" fill="#fff" fontSize="6" fontWeight="bold">WC</text>
        </g>
      ))}

      {/* Inspection zone */}
      <rect
        x={INSPECTION_ZONE.x} y={INSPECTION_ZONE.y}
        width={INSPECTION_ZONE.w} height={INSPECTION_ZONE.h}
        fill={showInspection ? "hsl(210, 22%, 55%)" : "hsl(210, 15%, 73%)"}
        stroke={showInspection ? "hsl(0, 65%, 48%)" : "hsl(210, 10%, 65%)"}
        strokeWidth={showInspection ? 2.5 : 0.5} rx="3"
      />
      <text x={INSPECTION_ZONE.x + INSPECTION_ZONE.w / 2} y={INSPECTION_ZONE.y - 3} textAnchor="middle" fill="hsl(0,0%,15%)" fontSize="7" fontWeight="bold" fontFamily="Space Grotesk">INSPECCIÓN DE VACÍOS</text>

      {/* Buildings */}
      {BUILDINGS.map((b, i) => (
        <g key={`bld-${i}`}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.color} rx="3" stroke="rgba(0,0,0,0.1)" strokeWidth="0.5" />
          <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} textAnchor="middle" fill="#fff" fontSize="8" fontWeight="bold" fontFamily="Space Grotesk">{b.name}</text>
        </g>
      ))}

      {/* Route path */}
      {routePathData && (
        <>
          <path d={routePathData} fill="none" stroke="hsl(25, 100%, 60%)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.2" />
          <path d={routePathData} fill="none" stroke="hsl(25, 92%, 52%)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 4" className="route-dash" />
        </>
      )}

      {/* Truck marker with direction */}
      {truckPos && (
        <g className="truck-marker">
          <circle cx={truckPos.x} cy={truckPos.y} r="14" fill="hsl(25, 90%, 50%)" opacity="0.2" />
          <g transform={`translate(${truckPos.x}, ${truckPos.y}) rotate(${truckPos.angle ?? 0})`}>
            <polygon points="-6,-5 8,0 -6,5" fill="hsl(25, 90%, 50%)" stroke="#fff" strokeWidth="1.5" />
          </g>
        </g>
      )}
    </svg>
  );
};

export default TerminalMap;
