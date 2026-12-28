export interface NotaParada {
  readonly etiqueta: string;
  readonly skill: string;
  readonly texto: string;
  readonly chips: readonly string[];
  readonly periodo?: string;
}

export interface Parada {
  readonly id: string;
  readonly menu: string;
  readonly titulo: string;
  readonly fondo: string;
  readonly frase: string;
  readonly oscuro?: boolean;
  readonly telemetria?: string;
  readonly cintas: readonly (readonly string[])[];
  readonly notas: readonly NotaParada[];
}

// Habilidades transversales que acompañan a las de cada proyecto.
export const habilidades = [
  ['Trabajo en equipo', 'Liderazgo en cohetería', 'Comunicación de resultados', 'Colaboración en hackatones', 'Resolución de problemas'],
  ['Presentación de pósteres científicos', 'Divulgación de la física', 'Exposición de proyectos', 'Redacción técnica', 'Diseño de gráficas'],
  ['Modelado mecánico', 'Simulación física', 'Diseño de ensambles', 'Percepción con una cámara', 'Visualización de datos'],
  ['Análisis de imágenes', 'Estimación de profundidad', 'Procesamiento 3D', 'Segmentación de terreno', 'Detección de zonas de aterrizaje'],
  ['Programar redes neuronales desde cero', 'Python y NumPy', 'Entrenamiento con PyTorch', 'Segmentación con U-Net', 'Optimización con TensorRT'],
] as const;

export const paradas: readonly Parada[] = [
  {
    id: 'inicio', menu: 'Inicio', titulo: 'Sergio Robles', fondo: 'MENTE',
    oscuro: false, telemetria: 'PERFIL ACTIVO',
    frase: 'Físico en maestría de Robótica: diseño sistemas, entreno visión 3D y los llevo a la web.',
    cintas: [
      [
        'Diseño CAD en SolidWorks',
        'Conexiones MCP y automatización',
        'Participación en hackatones',
        'Líder en Cohetería Experimental',
        'Maestría en Robótica · CIMAT',
      ],
      [
        'Python y PyTorch',
        'Visión por computadora 3D',
        'Astro, Three.js y GLSL',
        'Diversos talleres técnicos y científicos',
        'Titulado por promedio · UAZ',
      ],
      [
        'Análisis y simulaciones',
        'Prototipado rápido',
        'Grupo TensorIA',
        'Divulgación científica',
        'Inglés B2',
      ],
    ],
    notas: [
      {
        etiqueta: 'Base científica',
        skill: 'Física y Robótica',
        texto: 'Estudié **Física en la UAZ** (titulado por promedio) y curso la **maestría en Robótica** en el CIMAT.',
        chips: ['UAZ', 'CIMAT', 'Robótica'],
      },
      {
        etiqueta: 'Percepción',
        skill: 'IA y Visión 3D',
        texto: 'Analizo datos experimentales y entreno **modelos de profundidad y segmentación** en Python.',
        chips: ['PyTorch', 'OpenCV', 'Open3D'],
      },
      {
        etiqueta: 'Construcción',
        skill: 'CAD, MCP y Web 3D',
        texto: 'Diseño piezas en **SolidWorks**, automatizo flujos con **MCP** y construyo **interfaces 3D interactivas**.',
        chips: ['SolidWorks', 'MCP', 'Three.js'],
      },
    ],
  },
  {
    id: 'laboratorio', menu: 'CAD y Física', titulo: 'Diseño y simulo', fondo: 'COHETE',
    oscuro: false, telemetria: 'ENSAMBLAJE CAD',
    frase: 'Modelado físico, diseño CAD en SolidWorks y liderazgo en proyectos experimentales.',
    cintas: [
      [
        'Diseño CAD en SolidWorks',
        'Análisis y simulaciones físicas',
        'Integración y flujos mediante MCP',
        'Líder en Cohetería Experimental',
        'Congreso Nacional de Física',
      ],
      [
        'Python y NumPy',
        'Ensambles 3D y renderizado',
        'Estadística experimental',
        'LaTeX y Matplotlib',
        'Expo-Ciencias LUMAT (2022–2024)',
      ],
      [
        'Ley de Hubble',
        'Anomalía del Pioneer 6',
        'Coordinación de equipos',
        'Talleres técnicos',
        'Prototipado mecánico',
      ],
    ],
    notas: [
      {
        etiqueta: 'Aerodinámica',
        skill: 'Modelado y Análisis',
        texto: 'Planteo ecuaciones, valido hipótesis y ejecuto **análisis y simulaciones** con **Python y NumPy**.',
        chips: ['Python', 'NumPy', 'Simulación'],
      },
      {
        etiqueta: 'Ingeniería CAD',
        skill: 'SolidWorks + MCP',
        texto: 'Diseño piezas y ensambles en **SolidWorks** con capacidad de **análisis técnico** y **conexiones MCP** para automatizar flujos.',
        chips: ['SolidWorks', 'Conexiones MCP', 'Análisis CAD'],
      },
      {
        etiqueta: 'Misión y equipo',
        skill: 'Líder · Cohetería',
        texto: 'Fui **líder de equipo** en el **Taller de Cohetería Experimental** y participo activamente en **talleres y hackatones**.',
        chips: ['Líder de equipo', 'Cohetería 2024', 'Talleres'],
      },
    ],
  },
  {
    id: 'dron', menu: 'Drones', titulo: 'Construyo drones', fondo: 'DRON',
    oscuro: true, telemetria: 'ENSAMBLAJE DRON',
    frase: 'Integro diseño mecánico 3D y percepción aérea para vehículos autónomos.',
    cintas: [
      [
        'Diseño de drones en SolidWorks',
        'Ensambles CAD y hélices',
        'Conexiones MCP para render y flujo 3D',
        'Percepción monocular',
        'Robótica autónoma · CIMAT',
      ],
      [
        'Cámara monocular hacia el terreno',
        'Simulación en ViVa-SAFELAND',
        'Visión por computadora',
        'Blender y visualización CAD',
        'Ingeniería mecatrónica aplicada',
      ],
      [
        'Aterrizaje de emergencia',
        'Geometría de vuelo',
        'Prototipado rápido',
        'Investigación aplicada',
        'Control y sensores',
      ],
    ],
    notas: [
      {
        etiqueta: 'Estructura 3D',
        skill: 'CAD de Drones',
        texto: 'Diseño chasis, carcasas y hélices en **SolidWorks**, conectando **análisis y visualización 3D vía MCP**.',
        chips: ['SolidWorks', 'Ensambles', 'MCP 3D'],
      },
      {
        etiqueta: 'Autonomía',
        skill: 'Robótica Aérea',
        texto: 'Investigo cómo un dron toma **decisiones seguras de aterrizaje** en la **maestría del CIMAT**.',
        chips: ['CIMAT', 'Robótica', 'ViVa-SAFELAND'],
      },
      {
        etiqueta: 'Sensor visual',
        skill: 'Cámara Monocular',
        texto: 'El cono de visión transforma una **sola cámara RGB** en geometría 3D lista para **reconstruir el terreno**.',
        chips: ['RGB Monocular', 'Percepción', 'OpenCV'],
      },
    ],
  },
  {
    id: 'nube', menu: 'Nube 3D', titulo: 'Percibo el terreno', fondo: 'TERRENO',
    oscuro: true, telemetria: 'ESCANEO LIDAR',
    frase: 'El dron convierte la imagen en una nube de puntos 3D para detectar obstáculos y aterrizar.',
    cintas: [
      [
        'Depth Anything · Profundidad 3D',
        'Reconstrucción con Open3D',
        'Segmentación semántica con U-Net',
        'Inferencia TensorRT FP16',
        'Tesis CIMAT · ViVa-SAFELAND',
      ],
      [
        'PyTorch y redes profundas',
        'Participación en hackatones de IA',
        'Análisis geométrico de terreno',
        'OpenCV y procesamiento de imagen',
        'Jupyter Notebook y NumPy',
      ],
      [
        'Fusión geometría + semántica',
        'Detección de zonas seguras',
        'Abstención ante riesgo',
        'Visión por computadora',
        'Evaluación experimental',
      ],
    ],
    notas: [
      {
        etiqueta: 'Relieve 3D',
        skill: 'Depth Anything + Open3D',
        texto: 'Estimo profundidad monocular con **Depth Anything** y reconstruyo la **nube de puntos 3D** con **Open3D y NumPy**.',
        chips: ['Depth Anything', 'Open3D', 'NumPy'],
      },
      {
        etiqueta: 'Obstáculos',
        skill: 'U-Net · TensorRT',
        texto: 'Segmento techos, árboles y obstáculos con **U-Net en PyTorch** optimizada en **TensorRT FP16**.',
        chips: ['PyTorch', 'U-Net', 'TensorRT FP16'],
      },
      {
        etiqueta: 'Decisión',
        skill: 'Zona Segura · CIMAT',
        texto: 'Combino geometría y semántica para proponer un **punto de aterrizaje seguro** o **abstenerse** ante riesgo.',
        chips: ['ViVa-SAFELAND', 'Tesis CIMAT', 'Hackatones'],
      },
    ],
  },
  {
    id: 'web', menu: 'Web 3D', titulo: 'Llevo el 3D a la web', fondo: 'WEB 3D',
    oscuro: false, telemetria: 'ARQUITECTURA 3D',
    frase: 'Convierto modelos y nubes de puntos en páginas 3D interactivas directo en el navegador.',
    cintas: [
      [
        'TypeScript y Astro',
        'Three.js y WebGL',
        'Shaders en GLSL',
        'Cofundador de Grupo TensorIA',
        'Visualización científica interactiva',
      ],
      [
        'Interfaces animadas con scroll',
        'Nubes de puntos en tiempo real',
        'Diseño responsivo y accesible',
        'HTML y CSS moderno',
        'Prototipado rápido en hackatones',
      ],
      [
        'Sin videos pesados',
        'Arquitectura estática rápida',
        'Consultoría en IA',
        'Gráficos 3D ligeros',
        'Experiencias a la medida',
      ],
    ],
    notas: [
      {
        etiqueta: 'Arquitectura',
        skill: 'Astro + TypeScript',
        texto: 'Desarrollo sitios veloces, limpios y responsivos con **Astro**, **TypeScript** y CSS moderno.',
        chips: ['Astro', 'TypeScript', 'Accesibilidad'],
      },
      {
        etiqueta: 'Gráficos',
        skill: 'Three.js + GLSL',
        texto: 'Programo **shaders WebGL** y nubes 3D interactivas que responden al scroll **sin videos pesados**.',
        chips: ['Three.js', 'WebGL', 'GLSL'],
      },
      {
        etiqueta: 'Emprendimiento',
        skill: 'Grupo TensorIA',
        texto: 'Soy **cofundador** de este laboratorio de **investigación aplicada y consultoría en IA**.',
        chips: ['Grupo TensorIA', 'Consultoría IA'],
      },
    ],
  },
  {
    id: 'convergencia', menu: 'Trayectoria', titulo: 'Todo converge', fondo: 'SÍNTESIS',
    oscuro: true, telemetria: 'CONVERGENCIA',
    frase: 'Cada proyecto, taller, hackatón e investigación converge en un perfil multifacético.',
    cintas: [
      [
        'Física + Robótica + CAD + IA + Web 3D',
        'Participación en hackatones',
        'Diversos talleres técnicos y científicos',
        'Diseño en SolidWorks + conexiones MCP',
        'Líder en Cohetería Experimental',
      ],
      [
        'Titulado por promedio · UAZ',
        'Congreso Nacional de Física (2023 y 2024)',
        'Expo-Ciencias LUMAT (2022–2024)',
        'Maestría en Robótica · CIMAT',
        'Mejor promedio · Prepa IV',
      ],
      [
        'Perfil multifacético',
        'Coordinación de equipos',
        'Comunicación científica',
        'Redacción técnica en LaTeX',
        'Español nativo · Inglés B2',
      ],
    ],
    notas: [
      {
        etiqueta: 'Formación',
        periodo: '2021–2025',
        skill: 'Física · UAZ',
        texto: 'Me formé como **físico en la UAZ** (**titulado por promedio**) y divulgué ciencia tres años en **Expo-Ciencias LUMAT**.',
        chips: ['UAZ', 'Titulado por promedio', 'LUMAT'],
      },
      {
        etiqueta: 'Divulgación',
        periodo: '2023 y 2024',
        skill: 'Congreso Nacional de Física',
        texto: 'Presenté pósteres de investigación sobre la **anomalía del Pioneer 6** y la **ley de Hubble** en Morelia y Chihuahua.',
        chips: ['CNF Morelia', 'CNF Chihuahua', 'LaTeX'],
      },
      {
        etiqueta: 'Liderazgo & CAD',
        periodo: '2024',
        skill: 'Cohetería, SolidWorks y MCP',
        texto: 'Fui **líder de equipo en Cohetería Experimental**, combinando **diseño CAD en SolidWorks**, análisis y **automatización MCP**.',
        chips: ['Líder de equipo', 'SolidWorks', 'MCP'],
      },
      {
        etiqueta: 'Comunidad',
        periodo: 'Continuo',
        skill: 'Hackatones y Talleres',
        texto: 'Participo en **hackatones y diversos talleres** donde prototipo soluciones rápidas de **IA, software y hardware**.',
        chips: ['Hackatones', 'Talleres técnicos', 'Prototipado'],
      },
      {
        etiqueta: 'Especialización',
        periodo: 'Desde 2025',
        skill: 'Robótica y Visión · CIMAT',
        texto: 'Integro todo en la **maestría en Robótica del CIMAT**, **Grupo TensorIA** y visión 3D para drones autónomos.',
        chips: ['CIMAT', 'PyTorch / Open3D', 'Grupo TensorIA'],
      },
    ],
  },
  {
    id: 'contacto', menu: 'Contacto', titulo: 'Contacto', fondo: 'HOLA',
    oscuro: false,
    frase: '¿Construimos una web 3D, un modelo de visión o un proyecto de ingeniería?',
    cintas: [
      [
        'Desarrollo web 3D interactivo',
        'Visión por computadora e IA',
        'Diseño CAD en SolidWorks + MCP',
        'Consultoría · Grupo TensorIA',
        'Colaboración en investigación',
      ],
      [
        'Participación en hackatones',
        'Talleres y divulgación científica',
        'Análisis y simulaciones en Python',
        'Robótica y drones',
        'Zacatecas, México · Remoto',
      ],
      [
        'Perfil multifacético',
        'Español nativo · Inglés B2',
        'Liderazgo técnico',
        'Prototipado rápido',
        'Proyectos a la medida',
      ],
    ],
    notas: [],
  },
];
