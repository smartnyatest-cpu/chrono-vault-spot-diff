/**
 * Dual-turntable Three.js WebGL stage renderer + 3D Raycaster hit-testing.
 */

import * as THREE from 'three';
import { buildDioramaGroup, disposeGroup } from '../world/dioramaBuilder.js';
import { buildHorizonRing, getSkyTexture } from '../world/skyBackdrop3d.js';
import { drawCenterCandle, drawRiftBadge, drawRotationDial } from './candleTimer.js';
import { drawDossierStrip, drawEndOverlay } from './dossierStrip.js';
import {
  drawCallout,
  drawCleanedMarker,
  drawFoundMarker,
  drawFrame,
  drawHintReticle,
  drawMissRipple,
  drawOpticalLoupe,
  drawTwinCursor,
  drawUvReveal,
} from './overlayMarkers.js';
import { LEFT_RECT, RIGHT_RECT, SKY_PRESETS } from './stageConfig.js';

const XRAY_MAT = new THREE.MeshStandardMaterial({
  color: 0x93c5fd,
  transparent: true,
  opacity: 0.28,
  roughness: 0.3,
  metalness: 0.1,
  depthWrite: false,
});

export class Stage3D {
  constructor(webglCanvas, overlayCanvas) {
    this.webglCanvas = webglCanvas;
    this.overlayCanvas = overlayCanvas;
    this.ctx = overlayCanvas.getContext('2d');
    this.raycaster = new THREE.Raycaster();
    this.lastXrayApplied = false;

    this.renderer = new THREE.WebGLRenderer({ canvas: webglCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setSize(1280, 680, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setScissorTest(true);

    this.camera = new THREE.PerspectiveCamera(34, 560 / 490, 0.1, 60);
    this.camera.position.set(0, 5.4, 8.7);
    this.camera.lookAt(0, 0.2, 0);

    this.leftScene = this.createLitScene();
    this.rightScene = this.createLitScene();
    this.leftGroup = null;
    this.rightGroup = null;

    const swabMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.9,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.36,
    });
    this.swabMesh = new THREE.Group();
    const coreBar = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.14, 0.18), swabMat);
    const trailRibbon = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.04, 0.72), ribbonMat);
    trailRibbon.position.set(0, -0.02, -0.36);
    this.swabMesh.add(coreBar, trailRibbon);
    this.swabMesh.position.set(0, 0.14, -3.4);
    this.rightScene.add(this.swabMesh);
  }

  createLitScene() {
    const s = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x9c8c7a, 1.18);
    s.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4d8, 1.85);
    sun.position.set(6, 10, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -5.2;
    sun.shadow.camera.right = 5.2;
    sun.shadow.camera.top = 5.2;
    sun.shadow.camera.bottom = -5.2;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 26;
    sun.shadow.bias = -0.0006;
    s.add(sun);
    const rim = new THREE.DirectionalLight(0xe0f2fe, 0.45);
    rim.position.set(-6, 5, -5);
    s.add(rim);
    s.userData = { hemi, sun };
    return s;
  }

  loadDiorama(sceneData) {
    if (this.leftGroup) { this.leftScene.remove(this.leftGroup); disposeGroup(this.leftGroup); }
    if (this.rightGroup) { this.rightScene.remove(this.rightGroup); disposeGroup(this.rightGroup); }
    if (this.leftHorizon) { this.leftScene.remove(this.leftHorizon); disposeGroup(this.leftHorizon); }
    if (this.rightHorizon) { this.rightScene.remove(this.rightHorizon); disposeGroup(this.rightHorizon); }
    this.leftGroup = buildDioramaGroup(sceneData, false);
    this.rightGroup = buildDioramaGroup(sceneData, true);
    this.leftHorizon = buildHorizonRing(sceneData.act.id);
    this.rightHorizon = buildHorizonRing(sceneData.act.id);
    this.leftScene.add(this.leftGroup, this.leftHorizon);
    this.rightScene.add(this.rightGroup, this.rightHorizon);
    this.lastXrayApplied = false;
  }

  projectDiffToPlate(diff, rect, yaw, isRight = false) {
    if (!this.leftGroup) return null;
    const ox = isRight && diff.category === 'moved' ? 0.44 : 0;
    const oy = isRight && diff.category === 'lifted' ? 0.44 : 0;
    const v = new THREE.Vector3(diff.x + ox, diff.y + oy, diff.z);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    v.project(this.camera);
    return {
      x: rect.x + (v.x * 0.5 + 0.5) * rect.w,
      y: rect.y + (-v.y * 0.5 + 0.5) * rect.h,
      depth: v.z,
    };
  }

  raycastDiffOnPlate(x, y, rect) {
    const group = rect === RIGHT_RECT ? this.rightGroup : this.leftGroup;
    if (!group) return null;
    group.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    const ndcX = ((x - rect.x) / rect.w) * 2 - 1;
    const ndcY = -((y - rect.y) / rect.h) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObjects(group.children, true);
    for (const hit of hits) {
      let cur = hit.object;
      while (cur && cur !== group) {
        if (cur.userData && cur.userData.diffId) return cur.userData.diffId;
        cur = cur.parent;
      }
    }
    return null;
  }

  applyXray(active) {
    if (active === this.lastXrayApplied) return;
    this.lastXrayApplied = active;
    for (const grp of [this.leftGroup, this.rightGroup]) {
      if (!grp) continue;
      grp.traverse((obj) => {
        if (!obj.isMesh || obj.userData._isOutline) return;
        if (active) {
          if (!obj.userData._origMat) obj.userData._origMat = obj.material;
          obj.material = XRAY_MAT;
        } else if (obj.userData._origMat) {
          obj.material = obj.userData._origMat;
        }
      });
    }
  }

  render(state, nowSec) {
    const W = 1280;
    const H = 680;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    if (state.viewMode === 'gallery' || state.viewMode === 'codex') return;

    this.renderer.setScissor(0, 0, W, H);
    this.renderer.setViewport(0, 0, W, H);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();
    if (!state.scene || !this.leftGroup || !this.rightGroup) return;

    const dist = state.cameraZoom ?? 10.25;
    const pitch = state.cameraPitch ?? 0.56;
    this.camera.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    this.camera.lookAt(0, 0.2, 0);

    this.leftGroup.rotation.y = state.turntableYaw;
    this.rightGroup.rotation.y = state.turntableYaw;
    this.applyXray(state.xrayActive);

    for (const grp of [this.leftGroup, this.rightGroup]) {
      grp.traverse((obj) => {
        if (obj.name === 'windmillHub') obj.rotation.z = nowSec * 1.1;
        else if (obj.name === 'chronoAstrolabe') {
          obj.rotation.y = nowSec * (state.riftFreezeTimer > 0 ? 2.4 : 0.6);
          obj.position.y = 2.65 + Math.sin(nowSec * 1.4) * 0.08;
        } else if (obj.name === 'heroSpin') obj.rotation.y = nowSec * 0.9;
        else if (obj.name === 'heroPulse') {
          obj.rotation.y = nowSec * 0.7;
          obj.position.y = 0.7 + Math.sin(nowSec * 2.2) * 0.07;
        } else if (obj.name === 'skyClouds') obj.position.y = Math.sin(nowSec * 0.9) * 0.08;
        else if (obj.name === 'weatherParticles') obj.rotation.y = nowSec * 0.25;
        else if (obj.userData?.kind === 'boat') obj.rotation.z = Math.sin(nowSec * 1.7 + obj.position.x) * 0.05;
      });
    }

    const preset = state.skyPreset ? SKY_PRESETS[state.skyPreset] : null;
    const skyTex = getSkyTexture(state.scene.act.id, state.skyPreset);
    const elapsedRatio = 1 - Math.max(0, Math.min(1, state.timeLeft / state.scene.timeLimit));
    const daySun = new THREE.Color(0xfff6e0);
    const duskSun = new THREE.Color(0xfdba74);
    const dynSunColor = daySun.clone().lerp(duskSun, elapsedRatio * 0.55);

    for (const sc of [this.leftScene, this.rightScene]) {
      if (skyTex) sc.background = skyTex;
      if (preset && sc.userData.hemi) {
        sc.userData.hemi.color.setHex(preset.hemiSky);
        sc.userData.hemi.groundColor.setHex(preset.hemiGnd);
        sc.userData.sun.color.setHex(preset.sunColor);
        sc.userData.sun.intensity = preset.sunInt;
      } else if (!preset && sc.userData.hemi) {
        sc.userData.hemi.color.setHex(0xfffaf0);
        sc.userData.hemi.groundColor.setHex(0x9c8c7a);
        sc.userData.sun.color.copy(dynSunColor);
        sc.userData.sun.position.set(6 - elapsedRatio * 6.5, 10 - elapsedRatio * 3.0, 7 - elapsedRatio * 1.5);
        sc.userData.sun.intensity = 1.85 - elapsedRatio * 0.22;
      }
    }
    this.renderer.setClearColor(0x4a301e, 1);

    if (this.swabMesh) {
      this.swabMesh.visible = !state.hideRiftBar && state.phase === 'play' && state.swabZ > -3.4;
      this.swabMesh.position.z = state.swabZ;
    }

    const webglY = H - (LEFT_RECT.y + LEFT_RECT.h);
    this.renderer.setViewport(LEFT_RECT.x, webglY, LEFT_RECT.w, LEFT_RECT.h);
    this.renderer.setScissor(LEFT_RECT.x, webglY, LEFT_RECT.w, LEFT_RECT.h);
    this.renderer.render(this.leftScene, this.camera);

    this.renderer.setViewport(RIGHT_RECT.x, webglY, RIGHT_RECT.w, RIGHT_RECT.h);
    this.renderer.setScissor(RIGHT_RECT.x, webglY, RIGHT_RECT.w, RIGHT_RECT.h);
    this.renderer.render(this.rightScene, this.camera);

    // Synchronous 2.5x Dual Optical Loupe rendered right after WebGL pass
    const loupeRel = state.loupeRel || state.hoverRel;
    if (state.loupeActive && loupeRel && state.phase === 'play') {
      drawOpticalLoupe(ctx, this.webglCanvas, LEFT_RECT.x + loupeRel.u * LEFT_RECT.w, LEFT_RECT.y + loupeRel.v * LEFT_RECT.h);
      drawOpticalLoupe(ctx, this.webglCanvas, RIGHT_RECT.x + loupeRel.u * RIGHT_RECT.w, RIGHT_RECT.y + loupeRel.v * RIGHT_RECT.h);
    }

    drawFrame(ctx, LEFT_RECT, 'ERA I · MASTER DIORAMA', state.scene.act.trim);
    drawFrame(ctx, RIGHT_RECT, 'ERA II · SUSPECT COPY', state.scene.act.trim);
    drawRiftBadge(ctx, RIGHT_RECT, state);
    drawRotationDial(ctx, W / 2, LEFT_RECT.y + 24, state.turntableYaw, state.scene.act.roman, state.astrolabeCharge || 0);
    drawCenterCandle(ctx, W / 2, LEFT_RECT.y, state, nowSec);

    if (state.uvTarget && !state.uvTarget.found) {
      const lp = this.projectDiffToPlate(state.uvTarget, LEFT_RECT, state.turntableYaw, false);
      const rp = this.projectDiffToPlate(state.uvTarget, RIGHT_RECT, state.turntableYaw, true);
      if (lp) drawUvReveal(ctx, lp.x, lp.y, nowSec);
      if (rp) drawUvReveal(ctx, rp.x, rp.y, nowSec);
    }

    for (const diff of state.scene.differences) {
      const lp = this.projectDiffToPlate(diff, LEFT_RECT, state.turntableYaw, false);
      const rp = this.projectDiffToPlate(diff, RIGHT_RECT, state.turntableYaw, true);
      if (diff.found) {
        if (lp) drawFoundMarker(ctx, lp.x, lp.y, diff.num, nowSec - diff.foundAt);
        if (rp) drawFoundMarker(ctx, rp.x, rp.y, diff.num, nowSec - diff.foundAt);
      } else if (diff.cleaned && rp) {
        drawCleanedMarker(ctx, rp.x, rp.y);
      }
    }

    if (state.hintTarget && !state.hintTarget.found) {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 5.5);
      const lp = this.projectDiffToPlate(state.hintTarget, LEFT_RECT, state.turntableYaw, false);
      const rp = this.projectDiffToPlate(state.hintTarget, RIGHT_RECT, state.turntableYaw, true);
      if (lp) drawHintReticle(ctx, lp.x, lp.y, pulse, nowSec, state.hintStage || 3);
      if (rp) drawHintReticle(ctx, rp.x, rp.y, pulse, nowSec, state.hintStage || 3);
    }

    if (state.hoverRel && state.phase === 'play') {
      drawTwinCursor(ctx, LEFT_RECT.x + state.hoverRel.u * LEFT_RECT.w, LEFT_RECT.y + state.hoverRel.v * LEFT_RECT.h);
      drawTwinCursor(ctx, RIGHT_RECT.x + state.hoverRel.u * RIGHT_RECT.w, RIGHT_RECT.y + state.hoverRel.v * RIGHT_RECT.h);
    }

    for (const m of state.misses) drawMissRipple(ctx, m.x, m.y, m.age);
    for (const p of state.particles || []) {
      const a = 1 - p.age / p.life;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.8 * a + 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const c of state.callouts) drawCallout(ctx, c);

    drawDossierStrip(ctx, state);
    if (state.phase === 'solved' || state.phase === 'timeout') {
      drawEndOverlay(ctx, state);
    }
  }
}
