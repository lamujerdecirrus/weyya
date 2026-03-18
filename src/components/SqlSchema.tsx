import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Database, Copy, Check } from "lucide-react";
import { useState } from "react";

const SQL_SCHEMA = `-- ===========================================
-- Base de datos: Ruteo Terminal Portuaria
-- Hutchison Ports Lázaro Cárdenas
-- ===========================================

-- Tipos de operación
CREATE TYPE operation_type AS ENUM (
  'deposito_vacios',
  'importacion_llenos',
  'retiro_vacio',
  'exportacion_llenos'
);

-- Estado de la ruta
CREATE TYPE route_status AS ENUM (
  'pendiente',
  'en_progreso',
  'completada',
  'cancelada'
);

-- Columna del carril
CREATE TYPE lane_column AS ENUM ('A', 'B', 'C');

-- =====================
-- Tabla: carriles
-- =====================
CREATE TABLE carriles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(5) NOT NULL UNIQUE,        -- Ej: '5C', '3A'
  numero INTEGER NOT NULL,                   -- Número del carril (1-15)
  columna lane_column NOT NULL,              -- Columna (A, B, C)
  es_reefer BOOLEAN DEFAULT FALSE,           -- Si es zona reefer
  es_estacionamiento BOOLEAN DEFAULT FALSE,  -- Si es estacionamiento
  activo BOOLEAN DEFAULT TRUE,
  capacidad INTEGER DEFAULT 50,
  ocupacion_actual INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- Tabla: zonas
-- =====================
CREATE TABLE zonas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(50) NOT NULL UNIQUE,       -- 'inspeccion', 'buffer', 'muelle', 'adu'
  descripcion TEXT,
  coord_x DECIMAL NOT NULL,
  coord_y DECIMAL NOT NULL,
  ancho DECIMAL NOT NULL,
  alto DECIMAL NOT NULL,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- Tabla: operadores
-- =====================
CREATE TABLE operadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(100) NOT NULL,
  telefono VARCHAR(20),
  numero_economico VARCHAR(20),             -- Número económico del vehículo
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- Tabla: contenedores
-- =====================
CREATE TABLE contenedores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_contenedor VARCHAR(20) NOT NULL,   -- Ej: 'MSCU1234567'
  tipo VARCHAR(20),                          -- 'seco', 'reefer', 'open_top', etc.
  tamano VARCHAR(5),                         -- '20', '40', '45'
  peso DECIMAL,
  es_vacio BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- Tabla: rutas
-- =====================
CREATE TABLE rutas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operador_id UUID REFERENCES operadores(id),
  contenedor_id UUID REFERENCES contenedores(id),
  carril_id UUID REFERENCES carriles(id) NOT NULL,
  tipo_operacion operation_type NOT NULL,
  estado route_status DEFAULT 'pendiente',
  pasa_inspeccion BOOLEAN DEFAULT FALSE,
  pasa_buffer BOOLEAN DEFAULT FALSE,
  waypoints JSONB,                           -- Coordenadas de la ruta [{x, y}, ...]
  hora_inicio TIMESTAMPTZ,
  hora_fin TIMESTAMPTZ,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- Tabla: historial_rutas
-- =====================
CREATE TABLE historial_rutas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ruta_id UUID REFERENCES rutas(id) ON DELETE CASCADE,
  estado_anterior route_status,
  estado_nuevo route_status NOT NULL,
  carril_anterior VARCHAR(5),
  carril_nuevo VARCHAR(5),
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- Datos iniciales: Carriles
-- =====================
INSERT INTO carriles (nombre, numero, columna) VALUES
  ('1A', 1, 'A'), ('2A', 2, 'A'), ('3A', 3, 'A'), ('4A', 4, 'A'),
  ('5A', 5, 'A'), ('6A', 6, 'A'), ('7A', 7, 'A'), ('8A', 8, 'A'),
  ('10A', 10, 'A'), ('11A', 11, 'A'), ('12A', 12, 'A'),
  ('13A', 13, 'A'), ('14A', 14, 'A'),
  ('1B', 1, 'B'), ('2B', 2, 'B'), ('3B', 3, 'B'), ('4B', 4, 'B'),
  ('5B', 5, 'B'), ('6B', 6, 'B'), ('7B', 7, 'B'), ('8B', 8, 'B'),
  ('11B', 11, 'B'), ('12B', 12, 'B'), ('13B', 13, 'B'),
  ('14B', 14, 'B'), ('15B', 15, 'B'),
  ('1C', 1, 'C'), ('2C', 2, 'C'), ('3C', 3, 'C'), ('4C', 4, 'C'),
  ('5C', 5, 'C'), ('6C', 6, 'C'), ('7C', 7, 'C'), ('8C', 8, 'C'),
  ('9C', 9, 'C'), ('10C', 10, 'C'), ('11C', 11, 'C'), ('12C', 12, 'C'),
  ('13C', 13, 'C'), ('14C', 14, 'C');

-- Reefer lanes
INSERT INTO carriles (nombre, numero, columna, es_reefer) VALUES
  ('9A', 9, 'A', TRUE),
  ('9B', 9, 'B', TRUE);

-- Estacionamiento
INSERT INTO carriles (nombre, numero, columna, es_estacionamiento) VALUES
  ('10B', 10, 'B', TRUE);

-- =====================
-- Datos iniciales: Zonas
-- =====================
INSERT INTO zonas (nombre, descripcion, coord_x, coord_y, ancho, alto) VALUES
  ('inspeccion', 'Zona de inspección de contenedores', 560, 480, 100, 60),
  ('buffer', 'Zona de espera (buffer)', 560, 380, 100, 60),
  ('muelle', 'Muelle de carga/descarga', 40, 20, 480, 30),
  ('adu', 'Aduana', 10, 570, 60, 25),
  ('entrada', 'Punto de entrada - USTED ESTA AQUI', 30, 560, 10, 10);

-- =====================
-- Índices
-- =====================
CREATE INDEX idx_rutas_operador ON rutas(operador_id);
CREATE INDEX idx_rutas_estado ON rutas(estado);
CREATE INDEX idx_rutas_tipo ON rutas(tipo_operacion);
CREATE INDEX idx_carriles_columna ON carriles(columna);
CREATE INDEX idx_historial_ruta ON historial_rutas(ruta_id);`;

const SqlSchema = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <Database className="w-5 h-5 text-primary" />
          SQL Schema
        </CardTitle>
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </CardHeader>
      <CardContent>
        <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-xs font-mono text-foreground leading-relaxed">
          {SQL_SCHEMA}
        </pre>
      </CardContent>
    </Card>
  );
};

export default SqlSchema;
