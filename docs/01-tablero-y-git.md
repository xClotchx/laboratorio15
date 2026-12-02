# Bloque 1 · Tablero MoSCoW y flujo Git

## Tablero (GitHub Issues o Projects). Asignación sugerida: ajústala en equipo
| Prioridad | Pendiente (un issue cada uno) | Rama | Responsable (sugerido) |
|---|---|---|---|
| **Debe** | Entorno/video 360° + botón «Iniciar» | `feature/360` | Jesús Córdoba |
| **Debe** | Modelo 3D completo, con texturas y escala | `feature/modelo-3d` | Elias Cedeño |
| **Debe** | Capa RA con marcador + 2 elementos informativos | `feature/ra` | Ubaldo Gómez |
| **Debe** | Navegación: inicio, hotspots y volver | `feature/navegacion` | Maykol González |
| **Debe** | Publicar en GitHub Pages y poner URL en README | `main` | Integrador |
| Debería | Compilar el marcador propio (`targets.mind`) | `feature/marcador` | — |
| Debería | Audio o video en la capa informativa | `feature/audio` | — |
| Podría | Música ambiental / efectos de entrada | `feature/extras` | — |
| No ahora | Sincronización con Supabase, perfiles, pagos | — | Entrega final |

## Comandos
```bash
git clone <url-del-repo> && cd <repo>
git checkout main && git pull            # el integrador confirma que main funciona
git checkout -b feature/<tarea>          # tu rama
git add . && git commit -m "feat(360): agrega panorama y botón iniciar"
git push -u origin feature/<tarea>       # luego abre el Pull Request en GitHub
```
**Pull request:** lo revisa **otro** integrante (Files changed → Review → Approve → Merge). Mensajes de commit descriptivos: `feat(...)`, `fix(...)`, `docs(...)`.
Al corregir el fallo crítico: `git commit -m "fix(ra): el marcador no aparece en iPhone"` y vuelve a publicar.
