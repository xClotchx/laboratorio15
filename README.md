# Chiritrip 360 · Experiencia inmersiva (Laboratorio Semana 15)

Experiencia turístico-comercial que integra **360°, modelo 3D, realidad aumentada (MindAR) y navegación**.
Asignatura: Tecnologías Inmersivas (PROG 409) · Prof. Alexis Flores Franco.

**URL publicada (HTTPS):** `https://<usuario>.github.io/<repositorio>/`  ← pégala aquí al publicar
**Integrantes:** Jesús Córdoba · Elias Cedeño · Ubaldo Gómez · Maykol González

## Estructura
| Archivo | Qué hace |
|---|---|
| `index.html` + `js/app.js` | Inicio con instrucciones, recorrido 360° con hotspots, vista del modelo 3D y navegación (botón **Inicio** siempre disponible) |
| `ar.html` | Capa de RA: modelo 3D + 2 elementos informativos anclados al marcador |
| `css/estilos.css` | Estilo glassmorphic oscuro, adaptado a móvil |
| `assets/` | `panorama.jpg` (360° de prueba), `modelo.glb` (cubo de prueba) |
| `docs/` | Tablero MoSCoW y Git, hoja de pruebas cruzadas, bitácora, informe y lista de cotejo |

## Reemplazar los assets de prueba (sustitutos temporales → anótalo en la bitácora)
1. **360°:** guarda tu imagen equirectangular como `assets/panorama.jpg`. Para video, pon `usarVideo: true` en `js/app.js` y sube `assets/recorrido360.mp4`. El video arranca con el botón «Iniciar recorrido».
2. **Modelo 3D:** exporta desde Blender como `.glb` a `assets/modelo.glb`. Ajusta `scale` y `position` en `index.html` (vista modelo) y en `ar.html` (RA).
3. **Marcador:** compila tu imagen (logo, afiche o folleto) en https://hiukim.github.io/mind-ar-js-doc/tools/compile, descarga `targets.mind` a `assets/` y cambia `imageTargetSrc` en `ar.html` a `./assets/targets.mind`. Por defecto usa un marcador de ejemplo de MindAR.
4. **Textos:** edita `CONFIG` en `js/app.js` y los dos `<a-text>` de `ar.html`.

## Probar en local
VS Code → clic derecho en `index.html` → **Open with Live Server**. La cámara de la RA solo funciona en `localhost` o **HTTPS**, por eso para el celular hay que publicar.

## Publicar en GitHub Pages
`Settings › Pages › Deploy from a branch › main / (root) › Save`. Espera ~1 min, copia la URL HTTPS y pégala arriba.
Revisa que `index.html` esté en la raíz del repositorio (no dentro de una subcarpeta).

## Flujo de trabajo en equipo
Ver `docs/01-tablero-y-git.md`.
