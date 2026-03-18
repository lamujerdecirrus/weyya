import { useState, useCallback, useEffect, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Database, Shuffle, User, LogOut } from "lucide-react";
import TerminalMap from "@/components/TerminalMap";
import OperationPanel, { OperationType, OPERATIONS } from "@/components/OperationPanel";
import SqlSchema from "@/components/SqlSchema";
import WhatsAppPanel, { WhatsAppMessage } from "@/components/WhatsAppPanel";
import MockLogin, { MockUser } from "@/components/MockLogin";
import { calculatePhaseRoutes, calculateExitRoute, Point } from "@/components/terminal/routeUtils";
import { getLanesForOperation, getVacioSideOptions, VACIO_LANE_NAMES, ContainerSize } from "@/components/terminal/constants";

const MOCK_OPERATORS = [
  { name: "Juan Pérez", phone: "3121234567" },
  { name: "Carlos López", phone: "3122345678" },
  { name: "María García", phone: "3123456789" },
  { name: "Roberto Sánchez", phone: "3124567890" },
];

const OPERATION_KEYS: OperationType[] = ["deposito_vacios", "importacion_llenos", "retiro_vacio", "exportacion_llenos"];

type Phase = 'idle' | 'phase1_anim' | 'phase1_wait' | 'phase2_anim' | 'at_lane' | 'exit_anim' | 'done';

interface TruckPos { x: number; y: number; angle: number }

function getNow() {
  return new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}

function computeAngle(p1: Point, p2: Point): number {
  return Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
}

function useRouteAnimation(
  segment: Point[] | null,
  speed: number,
  onComplete: () => void
): TruckPos | null {
  const [pos, setPos] = useState<TruckPos | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const segRef = useRef(segment);

  useEffect(() => {
    segRef.current = segment;
    if (!segment || segment.length < 2) return;

    let totalDist = 0;
    const cumDists = [0];
    for (let i = 1; i < segment.length; i++) {
      totalDist += Math.hypot(segment[i].x - segment[i - 1].x, segment[i].y - segment[i - 1].y);
      cumDists.push(totalDist);
    }

    if (totalDist === 0) {
      setPos({ ...segment[0], angle: 0 });
      setTimeout(() => onCompleteRef.current(), 100);
      return;
    }

    const duration = (totalDist / speed) * 1000;
    const startTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      if (segRef.current !== segment) return;
      const t = Math.min((now - startTime) / duration, 1);
      const dist = t * totalDist;

      let idx = 0;
      for (let i = 1; i < cumDists.length; i++) {
        if (cumDists[i] >= dist) { idx = i - 1; break; }
        if (i === cumDists.length - 1) idx = i - 1;
      }

      const segDist = cumDists[idx + 1] - cumDists[idx];
      const segT = segDist > 0 ? (dist - cumDists[idx]) / segDist : 0;

      const x = segment[idx].x + (segment[idx + 1].x - segment[idx].x) * segT;
      const y = segment[idx].y + (segment[idx + 1].y - segment[idx].y) * segT;
      const angle = computeAngle(segment[idx], segment[idx + 1]);

      setPos({ x, y, angle });

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    const initAngle = computeAngle(segment[0], segment[1]);
    setPos({ ...segment[0], angle: initAngle });
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [segment, speed]);

  return pos;
}

const Index = () => {
  const [activeTab, setActiveTab] = useState("auto");
  const [phase, setPhase] = useState<Phase>('idle');
  const [currentLane, setCurrentLane] = useState<string | null>(null);
  const [currentOperation, setCurrentOperation] = useState<OperationType | null>(null);
  const [activeSegment, setActiveSegment] = useState<Point[] | null>(null);
  const [truckStaticPos, setTruckStaticPos] = useState<TruckPos | null>(null);
  const [showBuffer, setShowBuffer] = useState(false);
  const [showInspection, setShowInspection] = useState(false);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [msgIdCounter, setMsgIdCounter] = useState(1);
  const [loggedInUser, setLoggedInUser] = useState<MockUser | null>(null);
  const [autoOpType, setAutoOpType] = useState<OperationType | null>(null);
  const phase2Ref = useRef<Point[] | null>(null);
  const autoTriggered = useRef(false);

  const addBotMessage = useCallback((text: string) => {
    setMsgIdCounter(prev => {
      const newId = prev + 1;
      setMessages(msgs => [...msgs, { id: newId, from: 'bot', text, time: getNow() }]);
      return newId;
    });
  }, []);

  const startSimulation = useCallback((lane: string, operation: OperationType, operatorName: string, containerSize?: ContainerSize) => {
    setCurrentLane(lane);
    setCurrentOperation(operation);
    setTruckStaticPos(null);

    const { phase1, phase2 } = calculatePhaseRoutes(lane, operation, containerSize);
    phase2Ref.current = phase2;

    const opLabel = OPERATIONS.find(o => o.value === operation)?.label || operation;
    setShowInspection(operation === 'deposito_vacios');
    setShowBuffer(operation === 'importacion_llenos');

    const sizeLabel = containerSize ? ` (${containerSize === 'L' ? 'Large' : 'Small'})` : '';

    if (phase1) {
      const intermediate = operation === 'deposito_vacios' ? 'Inspección de Vacíos' : 'Buffer (Carril de Espera)';
      addBotMessage(`¡Hola ${operatorName}! 🚛\n\nOperación: ${opLabel}${sizeLabel}\nCarril asignado: ${lane}\n\n⚠️ Primero dirígete a: ${intermediate}\n🗺️ Sigue la ruta en el mapa.`);
      setActiveSegment(phase1);
      setPhase('phase1_anim');
    } else {
      addBotMessage(`¡Hola ${operatorName}! 🚛\n\nOperación: ${opLabel}${sizeLabel}\nCarril asignado: ${lane}\n\n📍 Dirígete al carril ${lane}.\n🗺️ Sigue la ruta en el mapa.`);
      setActiveSegment(phase2);
      setPhase('phase2_anim');
    }
  }, [addBotMessage]);

  const handleAnimComplete = useCallback(() => {
    if (phase === 'phase1_anim') {
      const seg = activeSegment;
      if (seg && seg.length >= 2) {
        const angle = computeAngle(seg[seg.length - 2], seg[seg.length - 1]);
        setTruckStaticPos({ ...seg[seg.length - 1], angle });
      }
      setActiveSegment(null);
      setPhase('phase1_wait');

      const msg = currentOperation === 'deposito_vacios'
        ? '✅ Has llegado a Inspección de Vacíos.\n⏳ Realizando trámite...'
        : '✅ Has llegado al Buffer.\n⏳ Esperando llamado interno...';
      addBotMessage(msg);

      setTimeout(() => {
        const msg2 = currentOperation === 'deposito_vacios'
          ? `📢 Inspección completada.\n📍 Ahora dirígete al carril ${currentLane}.`
          : `📢 Llamado interno recibido.\n📍 Ahora dirígete al carril ${currentLane}.`;
        addBotMessage(msg2);
        setActiveSegment(phase2Ref.current);
        setPhase('phase2_anim');
      }, 2500);
    } else if (phase === 'phase2_anim') {
      const seg = activeSegment;
      if (seg && seg.length >= 2) {
        const angle = computeAngle(seg[seg.length - 2], seg[seg.length - 1]);
        setTruckStaticPos({ ...seg[seg.length - 1], angle });
      }
      setActiveSegment(null);
      setPhase('at_lane');
      addBotMessage(`✅ Has llegado al carril ${currentLane}.\n📋 Operación completada.\n\n¿Hay otra operación por realizar?`);
    } else if (phase === 'exit_anim') {
      setActiveSegment(null);
      setTruckStaticPos(null);
      setPhase('done');
      addBotMessage('🚪 Has llegado a la salida. ¡Buen viaje! 👋');
    }
  }, [phase, currentOperation, currentLane, activeSegment, addBotMessage]);

  const animatedPos = useRouteAnimation(activeSegment, 45, handleAnimComplete);
  const truckPos = animatedPos || truckStaticPos;

  const startAutoAssignment = useCallback(() => {
    const operator = MOCK_OPERATORS[Math.floor(Math.random() * MOCK_OPERATORS.length)];
    let opType = autoOpType;
    if (!opType) {
      opType = OPERATION_KEYS[Math.floor(Math.random() * OPERATION_KEYS.length)];
      setAutoOpType(opType);
    }
    const lanes = getLanesForOperation(opType);
    const lane = lanes[Math.floor(Math.random() * lanes.length)];

    // For vacío ops, pick random container size if applicable
    let cSize: ContainerSize | undefined;
    if (opType === 'deposito_vacios' || opType === 'retiro_vacio') {
      const sideOpts = getVacioSideOptions(lane);
      if (sideOpts) {
        cSize = sideOpts[Math.floor(Math.random() * sideOpts.length)];
      }
    }

    startSimulation(lane, opType, operator.name, cSize);
  }, [autoOpType, startSimulation]);

  useEffect(() => {
    if (activeTab === 'auto' && !autoTriggered.current) {
      autoTriggered.current = true;
      startAutoAssignment();
    }
  }, [activeTab, startAutoAssignment]);

  const handleClear = useCallback(() => {
    setCurrentLane(null);
    setCurrentOperation(null);
    setActiveSegment(null);
    setTruckStaticPos(null);
    setShowBuffer(false);
    setShowInspection(false);
    setPhase('idle');
    phase2Ref.current = null;
  }, []);

  const handleShowExit = useCallback(() => {
    if (!currentLane) return;
    const exitPoints = calculateExitRoute(currentLane);
    setActiveSegment(exitPoints);
    setPhase('exit_anim');
    addBotMessage('🚪 Ruta de salida trazada. Sigue la ruta hacia la salida.');
  }, [currentLane, addBotMessage]);

  const handleNewAutoOp = useCallback(() => {
    handleClear();
    setTimeout(() => {
      const lanes = getLanesForOperation(autoOpType!);
      const lane = lanes[Math.floor(Math.random() * lanes.length)];
      const operator = MOCK_OPERATORS[Math.floor(Math.random() * MOCK_OPERATORS.length)];

      let cSize: ContainerSize | undefined;
      if (autoOpType === 'deposito_vacios' || autoOpType === 'retiro_vacio') {
        const sideOpts = getVacioSideOptions(lane);
        if (sideOpts) cSize = sideOpts[Math.floor(Math.random() * sideOpts.length)];
      }

      startSimulation(lane, autoOpType!, operator.name, cSize);
    }, 300);
  }, [handleClear, autoOpType, startSimulation]);

  const handleSessionRoute = useCallback((lane: string, operation: OperationType, containerSize?: ContainerSize) => {
    const name = loggedInUser?.name || "Operador";
    startSimulation(lane, operation, name, containerSize);
  }, [startSimulation, loggedInUser]);

  const handleLogin = useCallback((user: MockUser) => {
    setLoggedInUser(user);
    addBotMessage(`¡Bienvenido ${user.name}! 👋\n\nSelecciona una operación para recibir tu ruta.`);
  }, [addBotMessage]);

  const handleLogout = useCallback(() => {
    setLoggedInUser(null);
    handleClear();
    setMessages([]);
  }, [handleClear]);

  const handleNewSimulation = useCallback(() => {
    handleClear();
    setAutoOpType(null);
    setMessages([]);
    autoTriggered.current = false;
    setTimeout(() => {
      autoTriggered.current = true;
      startAutoAssignment();
    }, 300);
  }, [handleClear, startAutoAssignment]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card px-4 py-3">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground tracking-tight">Hutchison Ports Lázaro Cárdenas</h1>
            <p className="text-xs text-muted-foreground">Sistema de Ruteo de Terminal</p>
          </div>
          <div className="flex items-center gap-3">
            {loggedInUser && (
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs gap-1"><User className="w-3 h-3" />{loggedInUser.name}</Badge>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="text-xs gap-1 h-7"><LogOut className="w-3 h-3" />Salir</Button>
              </div>
            )}
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-xs text-muted-foreground font-medium">En línea</span>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-3 md:p-5">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
          <TabsList>
            <TabsTrigger value="auto" className="gap-1.5 text-xs"><Shuffle className="w-3.5 h-3.5" />Asignación Automática</TabsTrigger>
            <TabsTrigger value="session" className="gap-1.5 text-xs"><User className="w-3.5 h-3.5" />Con Sesión</TabsTrigger>
            <TabsTrigger value="sql" className="gap-1.5 text-xs"><Database className="w-3.5 h-3.5" />SQL Schema</TabsTrigger>
          </TabsList>

          <TabsContent value="auto">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
              <div className="bg-card rounded-xl border border-border p-3 shadow-sm">
                <TerminalMap selectedLane={currentLane} routePath={activeSegment} truckPos={truckPos} showBuffer={showBuffer} showInspection={showInspection} />
              </div>
              <div className="space-y-3">
                {currentOperation && currentLane && (
                  <div className="p-3 rounded-lg border border-primary/30 bg-primary/5">
                    <Badge variant="default" className="text-[10px] mb-1">{OPERATIONS.find(o => o.value === currentOperation)?.label}</Badge>
                    <Badge variant="secondary" className="text-[10px] ml-1 font-mono">Carril {currentLane}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {phase === 'phase1_anim' && '🚛 En camino al punto intermedio...'}
                      {phase === 'phase1_wait' && '⏳ Procesando trámite...'}
                      {phase === 'phase2_anim' && '🚛 En camino al carril...'}
                      {phase === 'exit_anim' && '🚛 En camino a la salida...'}
                      {phase === 'at_lane' && '✅ Operación completada'}
                      {phase === 'done' && '✅ Simulación finalizada'}
                    </p>
                  </div>
                )}
                <WhatsAppPanel messages={messages} />
                {phase === 'at_lane' && (
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1 text-xs" onClick={handleNewAutoOp}>Otra operación</Button>
                    <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={handleShowExit}>Ruta de salida</Button>
                  </div>
                )}
                {phase === 'done' && (
                  <Button size="sm" variant="secondary" className="w-full text-xs" onClick={handleNewSimulation}>Nueva simulación</Button>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="session">
            {!loggedInUser ? (
              <MockLogin onLogin={handleLogin} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
                <div className="bg-card rounded-xl border border-border p-3 shadow-sm">
                  <TerminalMap selectedLane={currentLane} routePath={activeSegment} truckPos={truckPos} showBuffer={showBuffer} showInspection={showInspection} />
                </div>
                <div className="space-y-3">
                  <OperationPanel
                    onRouteGenerate={handleSessionRoute}
                    onClear={handleClear}
                    onShowExit={handleShowExit}
                    currentOperation={currentOperation}
                    currentLane={currentLane}
                    routeCompleted={phase === 'at_lane'}
                  />
                  <WhatsAppPanel messages={messages} />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="sql"><SqlSchema /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Index;
