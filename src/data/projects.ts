export interface Project {
  slug: string;
  n: string;
  name: string;
  type: string;
  location: string;
  year: string;
  area: string;
  status: string;
  note: string;
  img: string;
  intro: string;
  facts: [string, string][];
  body: string[];
}

export const projects: Project[] = [
  {
    slug: 'punta-pacifica',
    n: '01',
    name: 'Punta Pacífica',
    type: 'Residencia privada',
    location: 'Ciudad de Panamá',
    year: '2026',
    area: '420 m²',
    status: 'Entregada',
    note: 'Concreto y travertino entre la ciudad y el mar',
    img: 'project-punta',
    intro:
      'Una casa de tres niveles en un lote de esquina, a dos cuadras del mar. El encargo era simple: privacidad hacia la calle, luz hacia adentro.',
    facts: [
      ['Cliente', 'Privado'],
      ['Alcance', 'Diseño + permisos + supervisión'],
      ['Estructura', 'Concreto reforzado · losa maciza'],
      ['f\'c', '280 kgf/cm²'],
      ['Duración', '19 meses'],
      ['Idoneidad', 'JTIA'],
    ],
    body: [
      'El volumen se cierra hacia la calle con un muro de concreto visto de 14 metros. Atrás, la casa se abre en tres patios escalonados que bajan hacia el jardín. La circulación ocurre siempre al aire libre, bajo una pérgola de teca que también resuelve la sombra del poniente.',
      'La estructura es convencional y honesta: pórticos de concreto espaciados a 6.40 m, sin voladizos innecesarios, sin transferencias que compliquen la obra. Esa economía estructural financió el travertino de las áreas comunes.',
      'Se entregó en el mes 19, con cero órdenes de cambio por error de diseño. Las tres inspecciones municipales pasaron en primera revisión.',
    ],
  },
  {
    slug: 'cerro-ancon',
    n: '02',
    name: 'Cerro Ancón',
    type: 'Casa en ladera',
    location: 'Ciudad de Panamá',
    year: '2025',
    area: '310 m²',
    status: 'Entregada',
    note: 'Tres volúmenes escalonados sobre el bosque',
    img: 'project-ancon',
    intro:
      'Un lote con 38 % de pendiente dentro del bosque protegido del cerro. La casa se escalona para no tocar más terreno del necesario.',
    facts: [
      ['Cliente', 'Privado'],
      ['Alcance', 'Diseño + permisos + supervisión'],
      ['Estructura', 'Concreto + muros de contención'],
      ['f\'c', '245 kgf/cm²'],
      ['Duración', '22 meses'],
      ['Idoneidad', 'JTIA'],
    ],
    body: [
      'Tres plataformas de concreto siguen la curva natural del cerro. Cada una sostiene un volumen de madera y vidrio; los muros de contención quedan expuestos y actúan como el zócalo de la casa.',
      'El drenaje fue el problema central. Se resolvió con una zanja drenante perimetral, subdrenaje bajo cada plataforma y una cisterna de 12 m³ que alimenta el riego.',
      'La vegetación existente se mantuvo en un 84 %. El movimiento de tierra se limitó a 620 m³.',
    ],
  },
  {
    slug: 'via-espana',
    n: '03',
    name: 'Vía España',
    type: 'Auditoría estructural',
    location: 'Ciudad de Panamá',
    year: '2025',
    area: '8 niveles',
    status: 'Informe entregado',
    note: 'Diagnóstico y refuerzo de un edificio de 1974',
    img: 'project-audit',
    intro:
      'Un edificio de apartamentos de 1974 con corrosión visible en columnas de fachada y grietas en vigas de entrepiso. El cliente necesitaba saber si podía seguir habitándose.',
    facts: [
      ['Cliente', 'Administración del edificio'],
      ['Alcance', 'Auditoría + diseño de refuerzo'],
      ['Marco', 'REP-2021 · ACI 562-21'],
      ['Ensayos', 'Esclerómetro · núcleos · escáner'],
      ['Entrega', '14 semanas'],
      ['Resultado', 'Habitables con refuerzo'],
    ],
    body: [
      'Se inspeccionaron 42 elementos. Doce presentaban daño moderado, tres severo. El informe clasificó cada uno con ficha FRD, medición de grieta y fotografía escalada, según el protocolo del manual MSI-RRA-01 del estudio.',
      'El refuerzo propuesto se limitó a seis columnas de fachada y cuatro vigas de entrepiso: encamisado de concreto, epóxico de inyección ASTM C881 Tipo IV y anclajes químicos. Se entregaron fichas FSP con memoria de cálculo.',
      'Ningún elemento requirió reemplazo. La intervención costó 8 % de lo que habría costado una demolición parcial.',
    ],
  },
];
