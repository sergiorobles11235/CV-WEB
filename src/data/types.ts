export interface Enlace {
  etiqueta: string;
  href: string;
  descripcion?: string;
  externo?: boolean;
}

export interface PdfPublico {
  etiqueta: string;
  ruta: string;
  bytes: number;
}

export interface Medicion {
  valor: string;
  unidad: string;
  metodo: string;
  condiciones: string;
  fuente: string;
}

export interface CapaVisual {
  archivo?: string;
  ancho: number;
  alto: number;
  alt: string;
}

export interface Escena {
  idFotograma: string;
  rgb: CapaVisual;
  profundidad?: CapaVisual;
  segmentacion?: CapaVisual;
  pie: string;
  leyenda?: string;
  modoSimulacion?: boolean;
}

export interface Proyecto {
  slug: string;
  titulo: string;
  contexto: string;
  pregunta: string;
  aporte: string;
  metodo: string;
  limites: string;
  enlaces: Enlace[];
  escena?: Escena;
  resultados?: Medicion[];
  destacado?: boolean;
}

export interface ProcesoPaso {
  fase: string;
  titulo: string;
  decision: string;
  evidencia: string;
  metricaObjetivo?: string;
}

export interface GrupoHabilidades {
  categoria: string;
  items: string[];
}

export interface Ponencia {
  evento: string;
  detalle: string;
}

export interface Perfil {
  nombre: string;
  nombreCompleto: string;
  ubicacion: string;
  titular: string;
  resumen: string;
  formacion: string[];
  ponencias: Ponencia[];
  reconocimientos: string[];
  habilidades: GrupoHabilidades[];
  idiomas: string[];
  contactos: Enlace[];
  correoAutorizado?: string;
  cv?: PdfPublico;
}

export interface PaginaWeb {
  slug: string;
  titulo: string;
  rol: string;
  resumen: string;
  tecnologias: string[];
  href?: string;
  detalleRuta?: string;
  estado: string;
  principal?: boolean;
}

export interface ProyectoPrincipal {
  titulo: string;
  rol: string;
  resumen: string;
  area: string;
  href?: string;
  estado: string;
}
