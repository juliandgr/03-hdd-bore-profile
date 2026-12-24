import { initLiveInsightCard } from './insightCard.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildHddDiorama } from './sceneBuilder.js';
import { computeBoreProfile, MIN_BEND_LIMIT_FT } from './hddMath.js';
import { SOIL_PROFILES, formatLength, formatPressure } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  nominal: { coverFt: 16.0, entryAngleDeg: 14, mudPressurePsi: 120, soilType: 'mixed', progress: 0.56 },
  tight:   { coverFt: 8.5,  entryAngleDeg: 24, mudPressurePsi: 55,  soilType: 'mixed', progress: 0.45 },
  fracout: { coverFt: 7.0,  entryAngleDeg: 18, mudPressurePsi: 255, soilType: 'sand',  progress: 0.52 },
};

const state = {
  ...PRESETS.nominal,
  autoDrill: true,
  showTraffic: true,
  showUtilities: true,
  clearFace: true,
  unitSystem: 'us',
};

// =========================================================================
// 2. RENDERER, SCENE & ORTHOGRAPHIC ISOMETRIC CAMERA
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const BASE_FRUSTUM = 50;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.58, aspect) : BASE_FRUSTUM;
}

const initAspect = window.innerWidth / window.innerHeight;
const initFrustum = getEffectiveFrustum(initAspect);
const camera = new THREE.OrthographicCamera(
  (-initFrustum * initAspect) / 2,
  (initFrustum * initAspect) / 2,
  initFrustum / 2,
  -initFrustum / 2,
  0.1,
  260
);
camera.position.set(12, 11.5, 58);

function updateFrustum(aspect) {
  const f = getEffectiveFrustum(aspect);
  camera.left = (-f * aspect) / 2;
  camera.right = (f * aspect) / 2;
  camera.top = f / 2;
  camera.bottom = -f / 2;
  camera.updateProjectionMatrix();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2.04;
controls.minPolarAngle = 0.22;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(5.5, -3.5, 0.0);
controls.update();

const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building arid cutaway…';

const diorama = buildHddDiorama(scene, { isMobile: isCoarsePointer });

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricCover = document.getElementById('metric-cover');
const elMetricMud = document.getElementById('metric-mud');
const elMetricPmax = document.getElementById('metric-pmax');
const elMetricBend = document.getElementById('metric-bend');
const elMetricUgap = document.getElementById('metric-ugap');
const elAdvisory = document.getElementById('panel-advisory');

const ctrlCover = document.getElementById('ctrl-cover');
const ctrlAngle = document.getElementById('ctrl-angle');
const ctrlMud = document.getElementById('ctrl-mud');
const ctrlProgress = document.getElementById('ctrl-progress');
const ctrlSoil = document.getElementById('ctrl-soil');

const valCover = document.getElementById('val-cover');
const valAngle = document.getElementById('val-angle');
const valMud = document.getElementById('val-mud');
const valProgress = document.getElementById('val-progress');
const valSoil = document.getElementById('val-soil');

const chkAuto = document.getElementById('chk-auto');
const chkTraffic = document.getElementById('chk-traffic');
const chkUtils = document.getElementById('chk-utils');
const chkCutaway = document.getElementById('chk-cutaway');

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const unitBtns = Array.from(document.querySelectorAll('.unit-toggle button'));
const controlPanel = document.getElementById('control-panel');
const btnPanelToggle = document.getElementById('btn-panel-toggle');

if (isMobileViewport()) {
  controlPanel.classList.add('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', 'false');
}
btnPanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
});

function syncReadouts() {
  valCover.textContent = formatLength(state.coverFt, state.unitSystem, 1);
  valAngle.textContent = `${state.entryAngleDeg}°`;
  valMud.textContent = formatPressure(state.mudPressurePsi, state.unitSystem);
  valProgress.textContent = `${Math.round(state.progress * 100)}%`;
  valSoil.textContent = (SOIL_PROFILES[state.soilType] || SOIL_PROFILES.mixed).label;
}

function clearPresets() {
  presetBtns.forEach((b) => b.classList.remove('is-active'));
}

function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlCover.value = String(state.coverFt);
  ctrlAngle.value = String(state.entryAngleDeg);
  ctrlMud.value = String(state.mudPressurePsi);
  ctrlProgress.value = String(Math.round(state.progress * 100));
  ctrlSoil.value = state.soilType;
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  renderer.shadowMap.needsUpdate = true;
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));

ctrlCover.addEventListener('input', () => { state.coverFt = Number(ctrlCover.value); clearPresets(); syncReadouts(); });
ctrlAngle.addEventListener('input', () => { state.entryAngleDeg = Number(ctrlAngle.value); renderer.shadowMap.needsUpdate = true; clearPresets(); syncReadouts(); });
ctrlMud.addEventListener('input', () => { state.mudPressurePsi = Number(ctrlMud.value); clearPresets(); syncReadouts(); });
ctrlProgress.addEventListener('input', () => {
  state.progress = Number(ctrlProgress.value) / 100;
  state.autoDrill = false;
  chkAuto.checked = false;
  syncReadouts();
});
ctrlSoil.addEventListener('change', () => { state.soilType = ctrlSoil.value; clearPresets(); syncReadouts(); });

chkAuto.addEventListener('change', () => (state.autoDrill = chkAuto.checked));
chkTraffic.addEventListener('change', () => (state.showTraffic = chkTraffic.checked));
chkUtils.addEventListener('change', () => (state.showUtilities = chkUtils.checked));
chkCutaway.addEventListener('change', () => (state.clearFace = chkCutaway.checked));

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. FPS PILL & DISCREET VIDEO RECORDER
// =========================================================================
const fpsPill = document.getElementById('fps-pill');
const fpsDot = document.getElementById('fps-dot');
const fpsText = document.getElementById('fps-text');
fpsPill.addEventListener('click', () => fpsPill.classList.toggle('is-minimized'));

const recordModal = document.getElementById('record-modal');
const recordBanner = document.getElementById('record-banner');
const recordStatusText = document.getElementById('record-status-text');
const mobileRecHint = document.getElementById('mobile-rec-hint');
const btnFooterRec = document.getElementById('btn-footer-rec');
const btnRecordClose = document.getElementById('btn-record-close');
const btnRecordCancel = document.getElementById('btn-record-cancel');
const btnRecordStart = document.getElementById('btn-record-start');
const btnRecordStop = document.getElementById('btn-record-stop');
const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn'));
const resBtns = Array.from(document.querySelectorAll('.res-btn'));
const lblAspect1x1 = document.getElementById('lbl-aspect-1x1');
const lblAspect16x9 = document.getElementById('lbl-aspect-16x9');

let selectedAspect = '1:1';
let selectedRes = '1080p';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() { recordBanner.hidden = true; },
  onError(msg) { recordBanner.hidden = true; elAdvisory.textContent = msg; },
});

function syncAspectLabels() {
  const c1 = recorder.getPresetConfig('1:1', selectedRes);
  const c16 = recorder.getPresetConfig('16:9', selectedRes);
  lblAspect1x1.textContent = `${c1.w} × ${c1.h}`;
  lblAspect16x9.textContent = `${c16.w} × ${c16.h}`;
}
syncAspectLabels();

function openRecordModal() {
  if (recorder.recording) {
    recorder.stop({ camera, controls, updateFrustum });
    recordBanner.hidden = true;
    return;
  }
  recordModal.hidden = false;
}
function closeRecordModal() { recordModal.hidden = true; }

aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAspect = btn.dataset.aspect;
    aspectBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});
resBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRes = btn.dataset.res;
    resBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncAspectLabels();
  });
});

btnFooterRec?.addEventListener('click', openRecordModal);
btnRecordClose.addEventListener('click', closeRecordModal);
btnRecordCancel.addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', (ev) => { if (ev.target === recordModal) closeRecordModal(); });
btnRecordStart.addEventListener('click', () => {
  closeRecordModal();
  recordBanner.hidden = false;
  recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… 0%`;
  recorder.start({ aspectMode: selectedAspect, resMode: selectedRes, camera, controls, updateFrustum });
});
btnRecordStop.addEventListener('click', () => {
  recorder.stop({ camera, controls, updateFrustum });
  recordBanner.hidden = true;
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    openRecordModal();
  } else if (ev.key === 'Escape' && !recordModal.hidden) {
    closeRecordModal();
  }
});

window.addEventListener('resize', () => {
  if (recorder.recording) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  updateFrustum(w / h);
  if (!isMobileViewport() && controlPanel.classList.contains('is-collapsed')) {
    controlPanel.classList.remove('is-collapsed');
    btnPanelToggle.setAttribute('aria-expanded', 'true');
  }
});

// =========================================================================
// 5. MAIN LOOP
// =========================================================================
const samplePoints = [];
let lastHudTick = 0;
let lastFrameMs = performance.now();
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;
let latestTelemetry = {
  coverFt: 16,
  maxPressurePsi: 180,
  isFracOut: false,
  isBendTight: false,
  isUtilClash: false,
};

function animate(nowMs) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
  lastFrameMs = nowMs;
  const timeSec = nowMs * 0.001;

  fpsFrames++;
  const fpsElapsed = nowMs - fpsSampleStart;
  if (fpsElapsed >= 500) {
    const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
    fpsFrames = 0;
    fpsSampleStart = nowMs;
    fpsText.textContent = `${fps} FPS`;
    fpsDot.classList.toggle('is-warn', fps >= 30 && fps < 50);
    fpsDot.classList.toggle('is-low', fps < 30);
  }

  if (state.autoDrill) {
    state.progress = (state.progress + dt * 0.075) % 1.0;
  }

  const profile = computeBoreProfile(state, samplePoints);
  diorama.update(state, profile, timeSec);

  latestTelemetry.coverFt = profile.effectiveCoverFt;
  latestTelemetry.maxPressurePsi = profile.maxPressurePsi;
  latestTelemetry.isFracOut = profile.isFracOut;
  latestTelemetry.isBendTight = profile.isBendTight;
  latestTelemetry.isUtilClash = profile.isUtilClash;

  if (nowMs - lastHudTick > 90) {
    lastHudTick = nowMs;
    if (state.autoDrill) {
      ctrlProgress.value = String(Math.round(state.progress * 100));
      valProgress.textContent = `${Math.round(state.progress * 100)}%`;
    }
    elMetricCover.textContent = formatLength(profile.effectiveCoverFt, state.unitSystem, 1);
    elMetricMud.textContent = formatPressure(state.mudPressurePsi, state.unitSystem);
    elMetricPmax.textContent = formatPressure(profile.maxPressurePsi, state.unitSystem);
    elMetricBend.textContent = formatLength(profile.minRadiusFt, state.unitSystem, 0);
    elMetricUgap.textContent = formatLength(profile.minUtilGapFt, state.unitSystem, 1);

    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    if (profile.isFracOut) {
      elStatusPill.classList.add('is-danger');
      elStatusText.textContent = 'Frac-Out Risk';
      elAdvisory.textContent = `Mud pressure (${formatPressure(state.mudPressurePsi, state.unitSystem)}) exceeds conceptual overburden limit (${formatPressure(profile.maxPressurePsi, state.unitSystem)}) in ${SOIL_PROFILES[state.soilType].label}. Bentonite return erupts onto pavement.`;
    } else if (profile.isUtilClash) {
      elStatusPill.classList.add('is-danger');
      elStatusText.textContent = `Utility Clash · ${profile.nearestUtil.name}`;
      elAdvisory.textContent = `Bore path passes within ${formatLength(profile.minUtilGapFt, state.unitSystem)} of the ${profile.nearestUtil.name}. Increase cover depth or verify utility elevation.`;
    } else if (profile.isBendTight) {
      elStatusPill.classList.add('is-caution');
      elStatusText.textContent = 'Tight Bend Radius';
      elAdvisory.textContent = `Minimum bore bend radius (${formatLength(profile.minRadiusFt, state.unitSystem, 0)}) is below the conceptual ${formatLength(MIN_BEND_LIMIT_FT, state.unitSystem, 0)} product-pipe threshold.`;
    } else {
      elStatusPill.classList.add('is-clear');
      elStatusText.textContent = 'Stable Bore Profile';
      elAdvisory.textContent = `Bore stays outside utility lines with adequate overburden cover (${formatLength(profile.effectiveCoverFt, state.unitSystem)}) and mud containment margin.`;
    }
  }

  if (recorder.recording) {
    recorder.tick({ camera, controls, scene, state, telemetry: latestTelemetry, updateFrustum });
  } else {
    controls.update();
    renderer.render(scene, camera);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) elLoadingScreen.classList.add('is-hidden');
  }
}

requestAnimationFrame(animate);

initLiveInsightCard();
