import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Truck, Package, ArrowRight, RotateCcw, LogOut } from "lucide-react";
import { getLanesForOperation, getVacioSideOptions, ContainerSize } from "@/components/terminal/constants";

export type OperationType =
  | "deposito_vacios"
  | "importacion_llenos"
  | "retiro_vacio"
  | "exportacion_llenos";

interface OperationPanelProps {
  onRouteGenerate: (lane: string, operation: OperationType, containerSize?: ContainerSize) => void;
  onClear: () => void;
  onShowExit: () => void;
  currentOperation: OperationType | null;
  currentLane: string | null;
  routeCompleted: boolean;
}

export const OPERATIONS: { value: OperationType; label: string; description: string; icon: typeof Truck }[] = [
  {
    value: "deposito_vacios",
    label: "Depósito de Vacíos",
    description: "Inspección de vacíos → carril asignado",
    icon: Package,
  },
  {
    value: "importacion_llenos",
    label: "Importación de Llenos",
    description: "Buffer (carril de espera) → carril asignado",
    icon: Truck,
  },
  {
    value: "retiro_vacio",
    label: "Retiro de Vacío",
    description: "Directo al carril asignado",
    icon: ArrowRight,
  },
  {
    value: "exportacion_llenos",
    label: "Exportación de Llenos",
    description: "Directo al carril asignado",
    icon: MapPin,
  },
];

const OperationPanel = ({
  onRouteGenerate, onClear, onShowExit,
  currentOperation, currentLane,
  routeCompleted,
}: OperationPanelProps) => {
  const [selectedOperation, setSelectedOperation] = useState<OperationType | "">("");
  const [selectedLane, setSelectedLane] = useState("");
  const [containerSize, setContainerSize] = useState<ContainerSize | "">("");

  const availableLanes = selectedOperation ? getLanesForOperation(selectedOperation) : [];
  const sideOptions = selectedLane ? getVacioSideOptions(selectedLane) : null;
  const isVacioOp = selectedOperation === 'deposito_vacios' || selectedOperation === 'retiro_vacio';

  // Reset lane when operation changes
  useEffect(() => {
    setSelectedLane("");
    setContainerSize("");
  }, [selectedOperation]);

  // Reset container size when lane changes
  useEffect(() => {
    setContainerSize("");
  }, [selectedLane]);

  const handleGenerate = () => {
    if (selectedOperation && selectedLane) {
      const size = isVacioOp && sideOptions && containerSize ? containerSize as ContainerSize : undefined;
      onRouteGenerate(selectedLane, selectedOperation as OperationType, size);
    }
  };

  const canGenerate = selectedOperation && selectedLane && (!isVacioOp || !sideOptions || containerSize);
  const opInfo = OPERATIONS.find((o) => o.value === currentOperation);

  return (
    <div className="space-y-3">
      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Truck className="w-4 h-4 text-primary" />
            Operación
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Tipo de operación</label>
            <Select value={selectedOperation} onValueChange={(v) => setSelectedOperation(v as OperationType)}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Seleccionar operación..." />
              </SelectTrigger>
              <SelectContent>
                {OPERATIONS.map((op) => (
                  <SelectItem key={op.value} value={op.value}>
                    <span className="font-medium text-sm">{op.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedOperation && (
              <p className="text-[11px] text-muted-foreground mt-1">
                {OPERATIONS.find((o) => o.value === selectedOperation)?.description}
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Carril asignado</label>
            <Select value={selectedLane} onValueChange={setSelectedLane} disabled={!selectedOperation}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Seleccionar carril..." />
              </SelectTrigger>
              <SelectContent>
                {availableLanes.map((lane) => (
                  <SelectItem key={lane} value={lane}>
                    {lane}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* L/S container size selector for vacío operations */}
          {isVacioOp && sideOptions && (
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Tamaño de contenedor</label>
              <Select value={containerSize} onValueChange={(v) => setContainerSize(v as ContainerSize)}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Seleccionar tamaño..." />
                </SelectTrigger>
                <SelectContent>
                  {sideOptions.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s === 'L' ? 'Large (L)' : 'Small (S)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex gap-2">
            <Button onClick={handleGenerate} disabled={!canGenerate} className="flex-1 text-sm" size="sm">
              <MapPin className="w-3.5 h-3.5 mr-1.5" />
              Trazar Ruta
            </Button>
            <Button variant="outline" onClick={onClear} size="sm">
              Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Current operation info */}
      {currentOperation && currentLane && opInfo && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-3 pb-3">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default" className="text-[10px]">
                {opInfo.label}
              </Badge>
              <Badge variant="secondary" className="text-[10px] font-mono">
                Carril {currentLane}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{opInfo.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Next operation flow */}
      {routeCompleted && (
        <Card className="border-accent/40 bg-accent/5">
          <CardContent className="pt-3 pb-3 space-y-2">
            <p className="text-sm font-medium text-foreground">¿Hay otra operación?</p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="default"
                className="flex-1 text-xs gap-1"
                onClick={() => {
                  onClear();
                  setSelectedOperation("");
                  setSelectedLane("");
                  setContainerSize("");
                }}
              >
                <RotateCcw className="w-3 h-3" />
                Sí, nueva operación
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-xs gap-1"
                onClick={onShowExit}
              >
                <LogOut className="w-3 h-3" />
                No, mostrar salida
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default OperationPanel;
