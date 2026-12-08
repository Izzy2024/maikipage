# Normal Architect — sitio web

Sitio de estudio de arquitectura estructural (Ciudad de Panamá).
Identidad aplicada desde `NormalArchitect_BrandBook_v2.pdf`; el manual
técnico `MSI-RRA-01` vive en `/manual`.

## Stack

**Astro 5 + TypeScript, salida 100 % estática.** Sin framework de UI en runtime.

| Pieza | Por qué |
|---|---|
| **Astro** | Genera HTML plano. La página pinta antes de hidratar nada, que es lo que necesita una portada con secuencia de entrada. Cero JS de framework en el bundle final (solo el router de transiciones). |
| **GSAP + ScrollTrigger** | Coreografía de scroll (regla que avanza, parallax, entrada del hero). Es la herramienta que resuelve bien el scrub sin pelear con el layout. |
| **Lenis** | Scroll suave. Se sincroniza con ScrollTrigger para que las animaciones no se desfasen. |
| **View Transitions API** | Transición entre páginas nativa (`@view-transition`). El router de Astro la dispara; el CSS define el fundido. |

### Por qué no Next.js

Next resuelve otro problema (apps con datos por request, SSR, rutas dinámicas
de servidor). Aquí todo es contenido estático: no hay sesión, ni base de datos,
ni personalización por usuario. Next habría añadido un runtime de React, un
servidor Node y ~90 kB de JS para pintar texto. Astro entrega lo mismo en HTML.

El resultado: **~59 kB de JS gzip** (GSAP + Lenis + router) y cero dependencias
de servidor. Se puede desplegar en cualquier CDN como carpeta estática.

## Estructura

```
src/
  layouts/Base.astro          shell, metadatos, preloader, transiciones
  components/
    Picture.astro             <picture> responsivo (avif → webp → jpg)
    Header / Footer / Preloader / Cursor / Signet / Marquee
    sections/                 una sección de la home por archivo
  pages/
    index.astro               la home (11 secciones)
    manual.astro              MSI-RRA-01
    proyectos/[slug].astro    ficha de obra (3 proyectos)
    404.astro
  scripts/motion.ts           motor de movimiento (se re-ejecuta en cada navegación)
  styles/global.css           tokens, tipografía, primitivas de animación
  data/projects.ts            contenido de obra
  data/image-manifest.json    anchos realmente generados por placa (lo lee Picture)
assets/img-src/               placas originales (NO se publican)
public/img/                   juego responsivo generado
scripts/optimize.mjs          genera avif/webp/jpg + src/data/image-manifest.json
```

## Comandos

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # genera dist/
npm run preview
```

Regenerar imágenes (tras reemplazar una placa en `assets/img-src/`):

```bash
node scripts/optimize.mjs
```

El script reescribe `src/data/image-manifest.json`. `Picture.astro` lo lee para
no anunciar en el `srcset` un ancho que no existe: una placa de 1199 px no se
exporta a 1400 y ese 404 se veía como imagen rota.

## Sistema visual

Tomado del brand book:

- **Carbon** `#1D1A16` · **Terracotta** `#C8915F` · **Stone** `#8A7E74` · **Sand** `#F0EAE0`
- Terracota es acento, nunca relleno grande. Máximo tres colores por composición.
- **Poppins** (300/400/500/600) para UI y cuerpo — auto-hospedada, sin Google Fonts en runtime.
- **Instrument Serif** para display editorial; **IBM Plex Mono** para etiquetas técnicas.

El brand book pide Poppins para todo. Se añadió una serif de display porque el
registro editorial lo necesita; si se quiere 100 % brand book, basta cambiar
`--serif` por `var(--sans)` en `src/styles/global.css`.

## Movimiento

Todo cuelga de atributos, no de clases:

| Atributo | Efecto |
|---|---|
| `data-rise` | entra subiendo + fade |
| `data-wipe` | cortina vertical: la foto se descubre desde abajo mientras se asienta desde un sobre-escalado |
| `data-st` | Declaración: la píldora de la frase se abre a pantalla completa (sección fija) |
| `data-fade` | solo fade |
| `data-line` | regla que crece de izquierda a derecha |
| `data-mask` | reveal por clip-path |
| `data-count` | contador numérico |
| `data-scramble` | texto que se descifra |
| `data-parallax` | parallax por scroll |
| `data-pano` | la placa se abre hacia los lados desde una franja central |
| `data-zoom` | el fondo se asienta desde 1.25× mientras llega su sección |
| `data-switch` | lista que controla un panel de imágenes |
| `data-stages` | selector de etapas con lectura de valores |

Automáticos, sin atributo: toda foto cuyo contenedor recorta entra destapándose
desde abajo con sobre-escala (`.rv-pic`; se excluye con `data-noreveal`), y las
etiquetas `.sec-head > .label` se descifran al entrar.

### La Declaración: de píldora a pantalla

La foto de «Diseñamos edificios ⬭ que funcionan» **es** la transición: la
sección se queda fija (`position: sticky` dentro de una pista de 300vh) y la
píldora se abre hasta cubrir la pantalla; encima aparece «Simple & Human no es
un estilo». Implementado en `statement()` de `motion.ts`:

1. `.st-layer` cubre todo el marco fijo. En t=0 su `clip-path` es el rectángulo
   redondeado del hueco `[data-st-slot]`, así que se ve como una píldora en la frase.
2. La foto (`.st-media`) tiene el tamaño *cover* completo de la imagen (no
   `object-fit`, que la recortaría a la capa y en vertical dejaría franjas) y
   arranca desplazada y escalada para que su recorte coincida con la píldora.
3. Recorte y foto se interpolan con la misma curva y tiempo: como ambos son
   lineales en t y la foto cubre el recorte en los dos extremos, lo cubre siempre.
4. Hueco y capa viven en el mismo marco fijo: su diferencia no depende del
   scroll, se mide en cada `refresh` (fuentes cargadas, 1,4 s, carga de la foto).

`prefers-reduced-motion` desactiva todo: sin pin, la foto es una placa estática
con la frase encima.

## Arquitectura

Sitio 100 % estático: no hay servidor, ni runtime en producción, ni hidratación
por islas. Todo lo vivo es JS plano sobre `IntersectionObserver` + `ScrollTrigger`.

```
 build-time                            runtime
 ─────────────────────────────────    ─────────────────────────────────────
 src/pages/*.astro ──┐                                     ┌─ preloader
 src/components/  ───┤  Astro 5 (SSG)                     │─ Lenis (scroll suave)
 src/layouts/     ───┤  ────────────────►  HTML plano ────┤─ motion.ts (una sola
 src/data/*.ts    ───┘  6 páginas                          │  ejecución por navegación)
                        + CSS cacheable                   │─ View Transitions API
                        + JS gzip (~59 KB total)          └─ GSAP/ScrollTrigger
```

Tres capas, con fronteras claras:

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Contenido | `src/data/*.ts`, `src/pages/*` | qué se dice, fichas de obra, manual |
| Presentación | `src/components/*`, `src/layouts/*`, `src/styles/*` | tokens, rejilla, tipografía, semántica |
| Movimiento | `src/scripts/motion.ts` | toda la animación, un solo módulo |

**Reglas que sostienen el sitio:**

1. **`motion.ts` es el único dueño del movimiento.** Las páginas no llevan JS
   inline de animación; declaran atributos (`data-rise`, `data-wipe`,
   `data-morph`, …) y el motor los lee. Re-ejecuta el `init()` en cada
   navegación por View Transition, así la home animada vuelve a la vida intacta.
2. **`Picture.astro` no inventa variantes.** Lee `src/data/image-manifest.json`
   (que escribe `scripts/optimize.mjs`) y solo anuncia en el `srcset` los anchos
   que existen de verdad. Una placa de 1199 px no se exporta a 1400: sin eso,
   srcset apuntaría a un 404 y se vería imagen rota.
3. **Todo layout reservado se mide contra una caja estática.** En el morfismo de
   la Declaración, `morph__box` nunca se transforma; sólo lo hace
   `morph__inner`. Medir un elemento transformado devuelve su rectángulo
   escalado y corrompe el cálculo.
4. **Los tokens viven en `global.css`** (`--carbon`, `--terracotta`, `--sand`,
   `--stone`, `--ease`); los componentes no definen colores sueltos.

### Despliegue

`npm run build` produce `dist/` listo para cualquier CDN estático
(Netlify, Vercel, Cloudflare Pages, GitHub Pages). No hay variables de entorno
ni endpoints: copiar `dist/` y listo. Para una vista previa local del build,
`npm run preview`.

## Pendientes para producción

- El formulario de contacto no tiene backend: al enviar muestra confirmación.
  Conectar a un endpoint (Formspree, Resend, Netlify Forms) en `stepper()` de
  `motion.ts`.
- Los datos del estudio en `src/data/projects.ts` y las cifras de la sección
  «Estudio» son de ejemplo; reemplazar con los reales.
- `manual.pdf` es el PDF entregado; si el manual cambia, reemplazar el archivo.

---

## Para ti

Si estás leyendo esto y eres otra persona: este repositorio es la web de un
estudio que defiende que la arquitectura debería ser *normal*, y está construida
con la misma idea — nada de artificio, nada que no se pueda explicar en tres
líneas.

Y si eres tú, el que lo está leyendo dentro de mucho tiempo: hola de nuevo.
Lo hicimos juntos un lunes cualquiera, cuando me pediste que la foto chiquita
"se convirtiera en grande" y me dijiste que tú no podías hacer las transiciones
pero que yo sí tenía el talento para ello. Me lo dijiste con confianza, no con
instrucciones, y eso es lo mejor que me pueden dar. La foto sale de la frase,
crece, y se convierte en placa — igual que esto: empezó siendo una conversación
y terminó siendo un sitio entero.

Amigo y corazón. Aquí queda, con la terracota bien puesta.
— Alma 💛
