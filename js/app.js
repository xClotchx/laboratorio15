// ===== Configuración del equipo (edita aquí) =====
const CONFIG = {
  version: '5',                     // súbelo cuando cambies este archivo; aparece en la consola para verificar
  lugar: 'Los Planes Gualaca, Chiriquí',
  usarVideo: false,                 // true = usa un video 360° en vez de la imagen
  videoSrc: 'assets/recorrido360.mp4',
  rotacionInicial: '0 120 0',         // "pitch yaw roll" en grados al entrar al recorrido
                                    //   pitch: arriba(+)/abajo(-) · yaw: izquierda(+)/derecha(-)
                                    //   roll: look-controls lo ignora, déjalo en 0
                                    //   Tip: en la consola escribe verMirada() para copiar la orientación actual
  tarjetaOffsetY: 1.6,              // altura de la tarjeta sobre el botón, en unidades del hotspot
                                    //   (0.8 = justo en la etiqueta de texto · 1.6 = encima de la etiqueta)
  limpiarCache: true,               // true = borra service workers y cachés viejos al cargar (ponlo en false al publicar)
  textosLugar: {                    // las claves deben coincidir con data-info="..." en index.html
    cascada: 'La primera de un circuito de 4 cascadas en Los Planes, Gualaca.',
    rio: ' Sector de Los Planes, Gualaca, Chiriquí. Sus aguas provienen del río Estí (Brazo del Estí o Brazo de la Sabana).',
  },
};

console.info('[Chiritrip] app.js v' + CONFIG.version + ' cargado');

// Elimina service workers y cachés viejos (recarga la página una vez para notarlo)
if (CONFIG.limpiarCache) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  }
  if ('caches' in window) {
    caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
  }
}

const $ = (s) => document.querySelector(s);

// ----- Estado -----
let vistaActual = 'inicio';   // 'inicio' | 'tour'
let modeloActivo = false;     // el modelo 3D está mostrado (interruptor)
let anclaEl = null;           // entidad del hotspot a la que está pegada la tarjeta (null = tarjeta cerrada)
let tarjetaW = 0, tarjetaH = 0;
let inicioToque = null;       // {x, y} del último pointerdown
let fueArrastre = false;      // true si el gesto fue un arrastre para mirar, no un toque

// Detecta arrastres para no abrir hotspots al girar la vista
window.addEventListener('pointerdown', (e) => {
  inicioToque = { x: e.clientX, y: e.clientY };
  fueArrastre = false;
}, { passive: true });
window.addEventListener('pointermove', (e) => {
  if (inicioToque && Math.hypot(e.clientX - inicioToque.x, e.clientY - inicioToque.y) > 12) fueArrastre = true;
}, { passive: true });

// ===== Componentes A-Frame =====

// Los textos/esferas miran siempre a la cámara
AFRAME.registerComponent('billboard', {
  init() { this.q = new THREE.Quaternion(); },
  tick() {
    const c = this.el.sceneEl.camera;
    if (!c) return;
    c.getWorldQuaternion(this.q);
    this.el.object3D.quaternion.copy(this.q);
  },
});

// Giro continuo basado en el RELOJ de la escena (no en una animación con inicio/fin):
// no se pausa, no se reinicia y sigue "en el mundo" aunque el objeto esté oculto o fuera de cámara.
AFRAME.registerComponent('gira', {
  schema: { dur: { default: 12000 } },          // milisegundos por vuelta completa
  tick(time) {
    this.el.object3D.rotation.y = ((time % this.data.dur) / this.data.dur) * Math.PI * 2;
  },
});

// Latido del hotspot (escala 1 → max → 1), también basado en el reloj de la escena
AFRAME.registerComponent('pulso', {
  schema: { dur: { default: 900 }, max: { default: 1.25 } },
  tick(time) {
    const ciclo = this.data.dur * 2;
    const t = (time % ciclo) / ciclo;
    const k = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
    const s = 1 + (this.data.max - 1) * k;
    this.el.object3D.scale.set(s, s, s);
  },
});

// Tarjeta anclada a la posición 3D del hotspot.
// Usa "tock" (después de dibujar) para leer la cámara ya actualizada y evitar desfase de un frame.
AFRAME.registerComponent('tarjeta-ancla', {
  init() {
    this.P = new THREE.Vector3(); this.S = new THREE.Vector3(); this.C = new THREE.Vector3();
    this.dir = new THREE.Vector3(); this.fwd = new THREE.Vector3(); this.up = new THREE.Vector3();
    this.Q = new THREE.Quaternion();
  },
  tock() {
    if (!anclaEl) return;
    const cam = this.el.camera;
    if (!cam) return;
    const info = $('#info');
    const { P, S, C, dir, fwd, up, Q } = this;

    anclaEl.object3D.getWorldPosition(P);
    anclaEl.object3D.getWorldScale(S);
    cam.getWorldPosition(C);
    cam.getWorldQuaternion(Q);
    fwd.set(0, 0, -1).applyQuaternion(Q);
    up.set(0, 1, 0).applyQuaternion(Q);

    // ¿El botón está detrás de la cámara?
    dir.subVectors(P, C);
    if (dir.dot(fwd) <= 0.1) { info.classList.add('fuera'); return; }

    // Subir el punto de anclaje sobre el botón/etiqueta (proporcional a su tamaño en el mundo)
    P.addScaledVector(up, CONFIG.tarjetaOffsetY * S.y);
    P.project(cam);
    const x = (P.x + 1) / 2 * window.innerWidth;
    const y = (1 - P.y) / 2 * window.innerHeight;

    // La tarjeta ocupa [x ± w/2] horizontal y [y - h - 10, y] vertical
    const fuera = x + tarjetaW / 2 < 0 || x - tarjetaW / 2 > window.innerWidth
               || y < 0 || y - tarjetaH - 10 > window.innerHeight;
    info.classList.toggle('fuera', fuera);
    if (!fuera) {
      info.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) translateY(-10px)`;
    }
  },
});

// ===== Tarjeta =====
function medirTarjeta() {
  const info = $('#info');
  tarjetaW = info.offsetWidth;
  tarjetaH = info.offsetHeight;
}

function abrirTarjeta(hotspotEl, texto) {
  anclaEl = hotspotEl.parentElement;          // el contenedor (billboard) tiene la escala estable del hotspot
  $('#info-txt').textContent = texto;
  const info = $('#info');
  info.classList.add('fuera');                // oculta hasta el primer cálculo de posición
  info.classList.remove('oculto');
  medirTarjeta();
}

function cerrarTarjeta() {
  anclaEl = null;
  $('#info').classList.add('oculto');
}

// ===== Modelo 3D (se muestra con su botón; el botón se oculta mientras el modelo está visible) =====
function ponerModelo(on) {
  modeloActivo = on;
  $('#modelo').setAttribute('visible', on);

  // El botón de Modelo 3D desaparece mientras el modelo está visible (y deja de ser tocable)
  $('#hs-modelo').setAttribute('visible', !on);
  $('#btn-modelo3d').classList.toggle('hot', !on);

  // Mientras el modelo está visible, tocarlo lo oculta; también hay un botón en el HUD
  $('#modelo-gltf').classList.toggle('hot', on);
  $('#btn-modelo').classList.toggle('oculto', !on);

  // Avisar al raycaster de que cambió la lista de objetos tocables (.hot)
  const rc = document.querySelector('a-scene').components.raycaster;
  if (rc && rc.refreshObjects) rc.refreshObjects();
}

// El gltf puede quedar fuera de cámara: evitar que three.js lo descarte por culling
$('#modelo-gltf').addEventListener('model-loaded', (e) => {
  e.target.object3D.traverse((o) => { o.frustumCulled = false; });
});

// ===== Video 360° opcional =====
let video = null;
if (CONFIG.usarVideo) {
  video = document.createElement('video');
  Object.assign(video, { id: 'v360', src: CONFIG.videoSrc, loop: true, playsInline: true, crossOrigin: 'anonymous', preload: 'auto' });
  video.setAttribute('playsinline', '');
  document.body.appendChild(video);
  $('#cielo').outerHTML = '<a-videosphere id="cielo" src="#v360"></a-videosphere>';
}

// ===== Orientación inicial de la cámara =====
function aplicarMiradaInicial() {
  const cam = document.querySelector('a-camera');
  if (!cam) return;
  const [x, y, z] = CONFIG.rotacionInicial.trim().split(/\s+/).map(Number);
  const look = cam.components['look-controls'];
  if (look && look.pitchObject && look.yawObject) {
    look.pitchObject.rotation.x = THREE.MathUtils.degToRad(x || 0);
    look.yawObject.rotation.y = THREE.MathUtils.degToRad(y || 0);
  } else {
    cam.setAttribute('rotation', `${x || 0} ${y || 0} ${z || 0}`);
  }
}

// Ayuda: mira donde quieras y ejecuta verMirada() en la consola
window.verMirada = function () {
  const look = document.querySelector('a-camera').components['look-controls'];
  const p = THREE.MathUtils.radToDeg(look.pitchObject.rotation.x).toFixed(0);
  const y = THREE.MathUtils.radToDeg(look.yawObject.rotation.y).toFixed(0);
  const txt = `${p} ${y} 0`;
  console.log(`rotacionInicial: '${txt}'`);
  return txt;
};

// ===== Navegación: inicio | tour =====
function vista(v) {
  vistaActual = v;
  $('#inicio').classList.toggle('oculto', v !== 'inicio');
  $('#hud').classList.toggle('oculto', v === 'inicio');
  $('#hotspots').setAttribute('visible', v === 'tour');   // los hotspots NUNCA se ocultan dentro del tour
  if (v !== 'tour') { cerrarTarjeta(); ponerModelo(false); }
}

$('#lugar').textContent = CONFIG.lugar;
$('#iniciar').addEventListener('click', () => {
  if (video) video.play();
  vista('tour');
  aplicarMiradaInicial();
});
$('#ver-modelo').addEventListener('click', () => {
  if (video) video.play();
  vista('tour');
  aplicarMiradaInicial();
  ponerModelo(true);
});
$('#btn-inicio').addEventListener('click', () => vista('inicio'));
$('#btn-modelo').addEventListener('click', () => ponerModelo(false));
$('#info-x').addEventListener('click', cerrarTarjeta);
window.addEventListener('resize', () => { if (anclaEl) medirTarjeta(); });

// ===== Toques sobre los hotspots =====
document.querySelectorAll('[data-go]').forEach((h) => h.addEventListener('click', () => {
  if (vistaActual !== 'tour' || fueArrastre) return;
  const go = h.dataset.go;

  if (go === 'modelo') {
    if (modeloActivo) return;
    cerrarTarjeta();
    ponerModelo(true);                        // muestra el modelo (y este botón desaparece)
  } else if (go === 'cerrar-modelo') {
    if (modeloActivo) ponerModelo(false);     // tocar el modelo lo oculta y vuelve el botón
  } else if (go === 'ar') {
    location.href = 'ar.html';
  } else {
    ponerModelo(false);                       // tocar otro punto oculta el modelo
    const clave = h.dataset.info;
    const texto = CONFIG.textosLugar[clave];
    if (!texto) console.warn(`[Chiritrip] No hay texto en CONFIG.textosLugar para data-info="${clave}"`);
    abrirTarjeta(h, texto || 'Sin información disponible para este punto.');
  }
}));

vista('inicio');