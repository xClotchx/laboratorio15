// ===== Configuración del equipo (edita aquí) =====
const CONFIG = {
  version: '3',                     // súbelo cuando cambies este archivo; aparece en la consola para verificar
  lugar: 'Los Planes Gualaca, Chiriquí',
  usarVideo: false,                 // true = usa un video 360° en vez de la imagen
  videoSrc: 'assets/recorrido360.mp4',
  rotacionInicial: '0 0 0',         // "pitch yaw roll" en grados al entrar al recorrido
                                    //   pitch: arriba(+)/abajo(-) · yaw: izquierda(+)/derecha(-)
                                    //   roll: look-controls lo ignora, déjalo en 0
                                    //   Tip: en la consola escribe verMirada() para copiar la orientación actual
  limpiarCache: true,               // true = borra service workers y cachés viejos al cargar (ponlo en false al publicar)
  textosLugar: {                    // las claves deben coincidir con data-info="..." en index.html
    cascada: 'La primera de un circuito de 4 cascadas en Los Planes, Gualaca.',
    rio: 'Sus aguas provienen del río Estí.',
  },
};

console.info('[Chiritrip] app.js v' + CONFIG.version + ' cargado');

// Si el navegador seguía mostrando textos viejos, casi siempre era un service worker o caché.
// Esto los elimina (necesita recargar la página una vez para notarlo).
if (CONFIG.limpiarCache) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  }
  if ('caches' in window) {
    caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
  }
}

const $ = (s) => document.querySelector(s);
let vistaActual = 'inicio';
let ultimoToque = null;   // {x, y} del último pointerdown
let fueArrastre = false;  // true si el gesto fue un arrastre para mirar, no un toque

// Guarda dónde se tocó (y detecta arrastres) para ubicar la tarjeta y no abrirla al girar la vista
window.addEventListener('pointerdown', (e) => {
  ultimoToque = { x: e.clientX, y: e.clientY };
  fueArrastre = false;
}, { passive: true });
window.addEventListener('pointermove', (e) => {
  if (ultimoToque && Math.hypot(e.clientX - ultimoToque.x, e.clientY - ultimoToque.y) > 12) fueArrastre = true;
}, { passive: true });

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

// Video 360° opcional: se crea solo si usarVideo = true y arranca con el toque del botón
let video = null;
if (CONFIG.usarVideo) {
  video = document.createElement('video');
  Object.assign(video, { id: 'v360', src: CONFIG.videoSrc, loop: true, playsInline: true, crossOrigin: 'anonymous', preload: 'auto' });
  video.setAttribute('playsinline', '');
  document.body.appendChild(video);
  $('#cielo').outerHTML = '<a-videosphere id="cielo" src="#v360"></a-videosphere>';
}

// Orientar la cámara al iniciar el recorrido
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

// Ayuda para configurar: mira donde quieras y ejecuta verMirada() en la consola
window.verMirada = function () {
  const look = document.querySelector('a-camera').components['look-controls'];
  const p = THREE.MathUtils.radToDeg(look.pitchObject.rotation.x).toFixed(0);
  const y = THREE.MathUtils.radToDeg(look.yawObject.rotation.y).toFixed(0);
  const txt = `${p} ${y} 0`;
  console.log(`rotacionInicial: '${txt}'`);
  return txt;
};

// Punto de pantalla sobre el cual colocar la tarjeta
function puntoReferencia(el) {
  if (ultimoToque) return { ...ultimoToque };
  // Respaldo: proyectar la posición 3D del hotspot a pantalla
  const cam = document.querySelector('a-scene').camera;
  if (el && cam) {
    const v = new THREE.Vector3();
    el.object3D.getWorldPosition(v);
    v.project(cam);
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
}

// Posicionar la tarjeta #info encima del punto tocado, sin salirse de la pantalla
function posicionarTarjetaEncima(el) {
  const info = $('#info');
  info.classList.remove('oculto');           // debe estar visible para poder medirla
  Object.assign(info.style, { position: 'fixed', transform: 'none', margin: '0', right: 'auto', bottom: 'auto' });

  const rect = info.getBoundingClientRect();
  const margen = 12;
  const p = puntoReferencia(el);

  let left = p.x - rect.width / 2;
  let top = p.y - rect.height - 14;          // encima del punto
  if (top < margen) top = p.y + 18;          // si no cabe arriba, va debajo

  left = Math.max(margen, Math.min(left, window.innerWidth - rect.width - margen));
  top = Math.max(margen, Math.min(top, window.innerHeight - rect.height - margen));

  info.style.left = `${left}px`;
  info.style.top = `${top}px`;
}

// Navegación entre vistas: inicio | tour | modelo
function vista(v) {
  vistaActual = v;
  $('#inicio').classList.toggle('oculto', v !== 'inicio');
  $('#hud').classList.toggle('oculto', v === 'inicio');
  $('#hotspots').setAttribute('visible', v === 'tour');
  $('#modelo').setAttribute('visible', v === 'modelo');
  $('#info').classList.add('oculto');
}

$('#lugar').textContent = CONFIG.lugar;
$('#iniciar').addEventListener('click', () => {
  if (video) video.play();
  vista('tour');
  aplicarMiradaInicial();
});
$('#ver-modelo').addEventListener('click', () => vista('modelo'));
$('#btn-inicio').addEventListener('click', () => vista('inicio'));
$('#info-x').addEventListener('click', () => $('#info').classList.add('oculto'));
window.addEventListener('resize', () => $('#info').classList.add('oculto'));

// Toques sobre los hotspots
document.querySelectorAll('.hot').forEach((h) => h.addEventListener('click', () => {
  if (vistaActual !== 'tour' || fueArrastre) return;
  const go = h.dataset.go;
  if (go === 'modelo') {
    vista('modelo');
  } else if (go === 'ar') {
    location.href = 'ar.html';
  } else {
    const clave = h.dataset.info;
    const texto = CONFIG.textosLugar[clave];
    if (!texto) console.warn(`[Chiritrip] No hay texto en CONFIG.textosLugar para data-info="${clave}"`);
    $('#info-txt').textContent = texto || 'Sin información disponible para este punto.';
    posicionarTarjetaEncima(h);
  }
}));

vista('inicio');
