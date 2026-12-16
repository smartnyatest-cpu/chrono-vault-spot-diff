/**
 * Dual-turntable Three.js WebGL stage + 2D HUD/marker overlay renderer.
 * Synchronizes 360-degree rotation (Q/E or drag), projects 3D difference markers,
 * and renders Restorer Swab, UV/X-Ray lens, Burning Candle, Log, and Slip Cards.
 */

import * as THREE from 'three';
import { FORGERS, tallyForgerEvidence } from '../core/differences.js';
import { buildDioramaGroup, disposeGroup } from '../world/dioramaBuilder.js';

export const LEFT_RECT = { x: 46, y: 42, w: 560, h: 490 };
export const RIGHT_RECT = { x: 674, y: 42, w: 560, h: 490 };

export const ACCUSE_BTNS = ['phantom', 'tinker', 'mimic', 'eclipse'].map((id, i) => ({
  id,
  x: 808 + (i % 2) * 206,
  y: 598 + Math.floor(i / 2) * 30,
  w: 198,
  h: 24,
}));

const XRAY_MAT = new THREE.MeshStandardMaterial({
  color: 0x93c5fd,
  transparent: true,
  opacity: 0.28,
  roughness: 0.3,
  metalness: 0.1,
  depthWrite: false,
});

export const SKY_PRESETS = {
  daylight: { label: 'Day', sky: 0x3b82f6, hemiSky: 0xe0f2fe, hemiGnd: 0x475569, sunColor: 0xfffbeb, sunInt: 1.45, fog: 0x3b82f6 },
  sunset: { label: 'Sunset', sky: 0x9a3412, hemiSky: 0xfed7aa, hemiGnd: 0x3b2334, sunColor: 0xfdba74, sunInt: 1.55, fog: 0x9a3412 },
  night: { label: 'Night', sky: 0x0f172a, hemiSky: 0x93c5fd, hemiGnd: 0x1e293b, sunColor: 0xfef3c7, sunInt: 1.05, fog: 0x0f172a },
};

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

    this.camera = new THREE.PerspectiveCamera(38, 560 / 490, 0.1, 60);
    this.camera.position.set(0, 5.2, 8.6);
    this.camera.lookAt(0, 0.35, 0);

    this.leftScene = this.createLitScene();
    this.rightScene = this.createLitScene();
    this.leftGroup = null;
    this.rightGroup = null;

    // Multi-layer 3D Chrono-Rift Wave sweeping across the Suspect Turntable surface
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
    s.fog = new THREE.FogExp2(0x172554, 0.022);
    const hemi = new THREE.HemisphereLight(0xfff5e0, 0x1e293b, 0.9);
    s.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff3d6, 1.35);
    sun.position.set(5, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    s.add(sun);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.48);
    rim.position.set(-5, 4, -6);
    s.add(rim);
    s.userData = { hemi, sun };
    return s;
  }

  loadDiorama(sceneData) {
    if (this.leftGroup) {
      this.leftScene.remove(this.leftGroup);
      disposeGroup(this.leftGroup);
    }
    if (this.rightGroup) {
      this.rightScene.remove(this.rightGroup);
      disposeGroup(this.rightGroup);
    }
    this.leftGroup = buildDioramaGroup(sceneData, false);
    this.rightGroup = buildDioramaGroup(sceneData, true);
    this.leftScene.add(this.leftGroup);
    this.rightScene.add(this.rightGroup);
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
    const isRight = rect === RIGHT_RECT;
    const group = isRight ? this.rightGroup : this.leftGroup;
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
        if (cur.userData && cur.userData.diffId) {
          return cur.userData.diffId;
        }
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
        if (!obj.isMesh) return;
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

    // Draw dark museum backdrop on overlay (WebGL renders inside the two viewports)
    if (state.viewMode === 'gallery' || state.viewMode === 'codex') {
      this.renderer.setScissor(0, 0, W, H);
      this.renderer.setViewport(0, 0, W, H);
      this.renderer.setClearColor(0x120f0b, 1);
      this.renderer.clear();
      return;
    }

    // Clear WebGL frame
    this.renderer.setScissor(0, 0, W, H);
    this.renderer.setViewport(0, 0, W, H);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();

    if (!state.scene || !this.leftGroup || !this.rightGroup) return;

    // Update camera pitch & zoom smoothly
    const dist = state.cameraZoom ?? 8.6;
    const pitch = state.cameraPitch ?? 0.56;
    this.camera.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    this.camera.lookAt(0, 0.35, 0);

    this.leftGroup.rotation.y = state.turntableYaw;
    this.rightGroup.rotation.y = state.turntableYaw;

    this.applyXray(state.xrayActive);

    // Animate 3D windmill sails, floating clouds, weather particles, and Chrono-Astrolabe
    for (const grp of [this.leftGroup, this.rightGroup]) {
      grp.traverse((obj) => {
        if (obj.name === 'windmillHub') {
          obj.rotation.z = nowSec * 1.1;
        } else if (obj.name === 'chronoAstrolabe') {
          obj.rotation.y = nowSec * (state.riftFreezeTimer > 0 ? 2.4 : 0.6);
          obj.position.y = 2.65 + Math.sin(nowSec * 1.4) * 0.08;
        } else if (obj.name === 'heroSpin') {
          obj.rotation.y = nowSec * 0.9;
        } else if (obj.name === 'heroPulse') {
          obj.rotation.y = nowSec * 0.7;
          obj.position.y = 0.7 + Math.sin(nowSec * 2.2) * 0.07;
        } else if (obj.name === 'skyClouds') {
          obj.position.y = Math.sin(nowSec * 0.9) * 0.08;
        } else if (obj.name === 'weatherParticles') {
          obj.rotation.y = nowSec * 0.25;
        } else if (obj.userData?.kind === 'boat') {
          obj.rotation.z = Math.sin(nowSec * 1.7 + obj.position.x) * 0.05;
        }
      });
    }

    const preset = state.skyPreset ? SKY_PRESETS[state.skyPreset] : null;
    for (const sc of [this.leftScene, this.rightScene]) {
      if (preset && sc.userData.hemi) {
        sc.userData.hemi.color.setHex(preset.hemiSky);
        sc.userData.hemi.groundColor.setHex(preset.hemiGnd);
        sc.userData.sun.color.setHex(preset.sunColor);
        sc.userData.sun.intensity = preset.sunInt;
        sc.fog.color.setHex(preset.fog);
      } else if (!preset && sc.userData.hemi) {
        sc.userData.hemi.color.setHex(0xfff5e0);
        sc.userData.hemi.groundColor.setHex(0x1e293b);
        sc.userData.sun.color.setHex(0xfff3d6);
        sc.userData.sun.intensity = 1.35;
        sc.fog.color.set(state.scene.act.sky[0]);
      }
    }
    const skyColor = preset ? new THREE.Color(preset.sky) : new THREE.Color(state.scene.act.sky[0]);
    this.renderer.setClearColor(skyColor, 1);

    // Update 3D Restorer Swab sweeping across the ground of the right turntable
    if (this.swabMesh) {
      this.swabMesh.visible = state.phase === 'play' && state.swabZ > -3.4;
      this.swabMesh.position.z = state.swabZ;
    }

    // Left viewport (WebGL y is bottom-up)
    const webglY = H - (LEFT_RECT.y + LEFT_RECT.h);
    this.renderer.setViewport(LEFT_RECT.x, webglY, LEFT_RECT.w, LEFT_RECT.h);
    this.renderer.setScissor(LEFT_RECT.x, webglY, LEFT_RECT.w, LEFT_RECT.h);
    this.renderer.render(this.leftScene, this.camera);

    // Right viewport
    this.renderer.setViewport(RIGHT_RECT.x, webglY, RIGHT_RECT.w, RIGHT_RECT.h);
    this.renderer.setScissor(RIGHT_RECT.x, webglY, RIGHT_RECT.w, RIGHT_RECT.h);
    this.renderer.render(this.rightScene, this.camera);

    // 2D Overlay framing, markers, candle, log, anomaly seals
    this.drawFrame(ctx, LEFT_RECT, 'ERA I · ORIGINAL TIMELINE', state.scene.act.trim);
    this.drawFrame(ctx, RIGHT_RECT, 'ERA II · CHRONO-RIFT SWEEPS GROUND', state.scene.act.trim);
    this.drawRiftBadge(ctx, RIGHT_RECT, state);
    this.drawRotationDial(ctx, W / 2, LEFT_RECT.y + 24, state.turntableYaw, state.scene.act.roman, state.astrolabeCharge || 0);
    this.drawCenterCandle(ctx, W / 2, LEFT_RECT.y, state, nowSec);

    if (state.uvTarget && !state.uvTarget.found) {
      const lp = this.projectDiffToPlate(state.uvTarget, LEFT_RECT, state.turntableYaw, false);
      const rp = this.projectDiffToPlate(state.uvTarget, RIGHT_RECT, state.turntableYaw, true);
      if (lp) this.drawUvReveal(ctx, lp.x, lp.y, nowSec);
      if (rp) this.drawUvReveal(ctx, rp.x, rp.y, nowSec);
    }

    for (const diff of state.scene.differences) {
      const lp = this.projectDiffToPlate(diff, LEFT_RECT, state.turntableYaw, false);
      const rp = this.projectDiffToPlate(diff, RIGHT_RECT, state.turntableYaw, true);
      if (diff.found) {
        if (lp) this.drawFoundMarker(ctx, lp.x, lp.y, diff.num, nowSec - diff.foundAt);
        if (rp) this.drawFoundMarker(ctx, rp.x, rp.y, diff.num, nowSec - diff.foundAt);
      } else if (diff.cleaned && rp) {
        this.drawCleanedMarker(ctx, rp.x, rp.y);
      }
    }

    if (state.hintTarget && !state.hintTarget.found) {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 5.5);
      const lp = this.projectDiffToPlate(state.hintTarget, LEFT_RECT, state.turntableYaw, false);
      const rp = this.projectDiffToPlate(state.hintTarget, RIGHT_RECT, state.turntableYaw, true);
      if (lp) this.drawHintReticle(ctx, lp.x, lp.y, pulse, nowSec);
      if (rp) this.drawHintReticle(ctx, rp.x, rp.y, pulse, nowSec);
    }

    if (state.hoverRel && state.phase === 'play') {
      this.drawTwinCursor(ctx, LEFT_RECT.x + state.hoverRel.u * LEFT_RECT.w, LEFT_RECT.y + state.hoverRel.v * LEFT_RECT.h);
      this.drawTwinCursor(ctx, RIGHT_RECT.x + state.hoverRel.u * RIGHT_RECT.w, RIGHT_RECT.y + state.hoverRel.v * RIGHT_RECT.h);
    }

    for (const m of state.misses) this.drawMissRipple(ctx, m.x, m.y, m.age);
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
    for (const c of state.callouts) this.drawCallout(ctx, c);

    this.drawDossierStrip(ctx, state);

    if (state.phase === 'solved' || state.phase === 'timeout') {
      this.drawEndOverlay(ctx, state);
    }
  }

  drawTwinCursor(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x - 6, y);
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 16, y);
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x, y - 6);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
    ctx.restore();
  }

  drawFrame(ctx, rect, label, trim) {
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.78)';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    const cs = 14;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.6;
    for (const [cx, cy, sx, sy] of [
      [rect.x, rect.y, 1, 1],
      [rect.x + rect.w, rect.y, -1, 1],
      [rect.x, rect.y + rect.h, 1, -1],
      [rect.x + rect.w, rect.y + rect.h, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * cs);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * cs, cy);
      ctx.stroke();
    }
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(244, 234, 210, 0.85)';
    ctx.textAlign = 'left';
    ctx.fillText(label, rect.x + 2, rect.y - 11);
    ctx.restore();
  }

  drawRotationDial(ctx, cx, cy, yaw, roman, charge = 0) {
    ctx.save();
    const deg = Math.round((((yaw * 180) / Math.PI) % 360 + 360) % 360);
    ctx.fillStyle = '#1b1610';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Diegetic Chrono-Astrolabe charge ring (0..3)
    const ratio = Math.min(1, Math.max(0, charge / 3));
    if (ratio > 0) {
      ctx.strokeStyle = ratio >= 1 ? '#2dd4bf' : '#d4a853';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 18.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    ctx.fillStyle = '#f4ead2';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${deg}°`, cx, cy + 0.5);
    ctx.font = '600 10px Georgia, serif';
    ctx.fillStyle = ratio >= 1 ? '#2dd4bf' : '#d4a853';
    ctx.fillText(roman, cx, cy + 28);
    if (ratio >= 1) {
      ctx.fillStyle = 'rgba(15, 23, 28, 0.92)';
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - 26, cy + 36, 52, 14, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5eead4';
      ctx.font = '700 8px system-ui, sans-serif';
      ctx.fillText('SPACE PULSE', cx, cy + 43.5);
    }
    ctx.restore();
  }

  drawCenterCandle(ctx, cx, topY, state, nowSec) {
    ctx.save();
    const ratio = Math.max(0.08, Math.min(1, state.timeLeft / state.scene.timeLimit));
    const candleH = 350 * ratio;
    const baseY = topY + 490 - 20;
    const flameY = baseY - candleH;
    ctx.fillStyle = '#b6893a';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6ebd4';
    ctx.beginPath();
    ctx.roundRect(cx - 6, flameY, 12, candleH, 3);
    ctx.fill();
    const flicker = Math.sin(nowSec * 14) * 1.4;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(cx + flicker * 0.4, flameY - 11, 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(cx + flicker * 0.3, flameY - 9, 2.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const secs = Math.max(0, Math.ceil(state.timeLeft));
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    ctx.fillStyle = 'rgba(20, 16, 10, 0.92)';
    ctx.strokeStyle = secs <= 25 ? '#fb7185' : '#d4a853';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cx - 22, baseY + 11, 44, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = secs <= 25 ? '#fda4af' : '#fef3c7';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${mm}:${ss}`, cx, baseY + 20.5);
    ctx.restore();
  }

  drawRiftBadge(ctx, rect, state) {
    if (state.phase !== 'play') return;
    ctx.save();
    const frozen = (state.riftFreezeTimer || 0) > 0;
    const sweeping = state.swabZ > -3.35;
    const label = frozen
      ? `RIFT FROZEN · ${Math.ceil(state.riftFreezeTimer)}s`
      : sweeping
        ? 'CHRONO-RIFT · SWEEPING'
        : `RIFT WAVE IN ${Math.max(1, Math.ceil(state.swabTimer))}s`;
    ctx.fillStyle = 'rgba(15, 23, 28, 0.88)';
    ctx.strokeStyle = frozen ? '#38bdf8' : sweeping ? '#2dd4bf' : 'rgba(212, 168, 83, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rect.x + rect.w - 178, rect.y + 10, 168, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = frozen ? '#bae6fd' : sweeping ? '#5eead4' : '#fde68a';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w - 94, rect.y + 21.5);
    ctx.restore();
  }

  drawRestorerSwab(ctx, rect, swabY) {
    ctx.save();
    const y = rect.y + Math.min(rect.h, swabY);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(rect.x, rect.y, rect.w, y - rect.y);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(rect.x, y - 1.5, rect.w, 3);
    ctx.fillStyle = 'rgba(24, 19, 12, 0.94)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rect.x + rect.w - 208, y - 12, 198, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RESTORER SWAB · SLIPS WIPED', rect.x + rect.w - 109, y - 1);
    ctx.restore();
  }

  drawUvReveal(ctx, x, y, nowSec) {
    ctx.save();
    const r = 50 + Math.sin(nowSec * 3) * 3;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.95)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(24, 16, 36, 0.9)';
    ctx.beginPath();
    ctx.roundRect(x - 32, y - r - 18, 64, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#e9d5ff';
    ctx.font = '700 8.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UV REVEAL', x, y - r - 10);
    ctx.restore();
  }

  drawFoundMarker(ctx, x, y, num, age) {
    ctx.save();
    const pop = Math.min(1, age * 5);
    const r = 24 * (0.86 + 0.14 * pop);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    const bx = x + 17;
    const by = y - 17;
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18120a';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), bx, by + 0.5);
    ctx.restore();
  }

  drawCleanedMarker(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(x + 15, y - 15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', x + 15, y - 14.5);
    ctx.restore();
  }

  drawHintReticle(ctx, x, y, pulse, nowSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(nowSec * 1.1);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 30 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawMissRipple(ctx, x, y, age) {
    const t = age / 0.65;
    if (t >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 10 + t * 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#fda4af';
    ctx.textAlign = 'center';
    ctx.fillText('−3s', x, y - 14 - t * 14);
    ctx.restore();
  }

  drawCallout(ctx, c) {
    const t = c.age / 1.4;
    if (t >= 1) return;
    ctx.save();
    ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
    ctx.font = '700 12px system-ui, sans-serif';
    const tw = ctx.measureText(c.text).width + 18;
    const minX = c.x >= RIGHT_RECT.x ? RIGHT_RECT.x + 10 : 20;
    const maxX = c.x <= LEFT_RECT.x + LEFT_RECT.w ? LEFT_RECT.x + LEFT_RECT.w - 10 - tw : 1260 - tw;
    const bx = Math.max(minX, Math.min(maxX, c.x - tw / 2));
    const by = c.y - 36 - t * 18;
    ctx.fillStyle = 'rgba(20, 16, 10, 0.94)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, bx + tw / 2, by + 12.5);
    ctx.restore();
  }

  drawDossierStrip(ctx, state) {
    const y = 550;
    const h = 114;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 17, 12, 0.94)';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(46, y, 1188, h, 10);
    ctx.fill();
    ctx.stroke();

    const foundList = state.scene.differences.filter((d) => d.found);
    const foundLogs = foundList
      .slice(-3)
      .map((d) => `(${d.num}) ${d.logText}`)
      .join('   ·   ');
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#2dd4bf';
    ctx.textAlign = 'left';
    ctx.fillText('TEMPORAL LOG', 66, y + 22);
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = foundLogs ? '#f4ead2' : '#a69982';
    ctx.fillText(foundLogs || 'Drag or press Q/E to rotate 360° · Scroll/pinch to zoom · Find 3+ rifts to accuse agent', 168, y + 22);

    const diffs = state.scene.differences;
    const cardW = 54;
    const gap = 8;
    diffs.forEach((d, idx) => {
      const cx = 66 + idx * (cardW + gap);
      const cy = y + 36;
      ctx.fillStyle = d.found ? 'rgba(251, 191, 36, 0.16)' : d.cleaned ? 'rgba(225, 29, 72, 0.14)' : 'rgba(255, 255, 255, 0.03)';
      ctx.strokeStyle = d.found ? '#fbbf24' : d.cleaned ? '#e11d48' : 'rgba(212, 168, 83, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, 64, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = d.found ? '#fde68a' : d.cleaned ? '#fda4af' : '#7a6030';
      ctx.fillText(d.cleaned ? '✕' : d.found ? String(d.num) : '?', cx + cardW / 2, cy + 28);

      ctx.font = '700 9px system-ui, sans-serif';
      ctx.fillStyle = d.found ? '#fbbf24' : d.cleaned ? '#fb7185' : '#857761';
      ctx.fillText(d.cleaned ? 'LOST' : d.found ? d.category.toUpperCase() : 'RIFT', cx + cardW / 2, cy + 50);
    });

    const { counts } = tallyForgerEvidence(diffs);
    const canAccuse = foundList.length >= 3 && !state.accusedForger;
    ctx.textAlign = 'left';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = '#2dd4bf';
    const hdr = state.accusedForger
      ? (state.accusedCorrect ? 'DEDUCTION VERIFIED (+500 BONUS)' : `WRONG AGENT · TRUE: ${FORGERS[state.scene.primaryForger].short.toUpperCase()}`)
      : canAccuse
        ? 'ACCUSE CHRONO-AGENT (+500 BONUS)'
        : `CHRONO-AGENT DEDUCTION (${foundList.length}/3 CLUES)`;
    ctx.fillText(hdr, 808, y + 40);

    for (const btn of ACCUSE_BTNS) {
      const f = FORGERS[btn.id];
      const isPicked = state.accusedForger === btn.id;
      const isTrue = state.accusedForger && state.scene.primaryForger === btn.id;
      ctx.fillStyle = isPicked
        ? (state.accusedCorrect ? 'rgba(16, 185, 129, 0.25)' : 'rgba(225, 29, 72, 0.25)')
        : isTrue
          ? 'rgba(16, 185, 129, 0.16)'
          : canAccuse
            ? 'rgba(212, 168, 83, 0.12)'
            : 'rgba(255, 255, 255, 0.03)';
      ctx.strokeStyle = isPicked
        ? (state.accusedCorrect ? '#34d399' : '#fb7185')
        : isTrue
          ? '#34d399'
          : canAccuse
            ? f.accent
            : 'rgba(212, 168, 83, 0.2)';
      ctx.lineWidth = isPicked || canAccuse ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = canAccuse || isPicked || isTrue ? f.accent : '#857761';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${f.short} (${counts[btn.id]} clues)`, btn.x + 8, btn.y + btn.h / 2 + 0.5);
    }
    ctx.restore();
  }

  drawEndOverlay(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 6, 0.78)';
    ctx.fillRect(0, 0, 1280, 680);
    const cw = 520;
    const ch = 290;
    const cx = (1280 - cw) / 2;
    const cy = (680 - ch) / 2 - 16;

    ctx.fillStyle = '#1c1711';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 14);
    ctx.fill();
    ctx.stroke();

    const won = state.phase === 'solved';
    const forger = FORGERS[state.scene.primaryForger];
    ctx.textAlign = 'center';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = won ? '#34d399' : '#fb7185';
    ctx.fillText(won ? '3D DIORAMA VERIFIED · FORGER UNMASKED' : 'CANDLE BURNED OUT · CASE SEALED', 640, cy + 40);

    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillStyle = '#f4ead2';
    ctx.fillText(state.scene.title, 640, cy + 76);

    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = forger.accent;
    ctx.fillText(`Master Forger: ${forger.name}`, 640, cy + 110);

    ctx.fillStyle = '#d6cbb5';
    ctx.font = '14px system-ui, sans-serif';
    const foundCount = state.scene.differences.filter((d) => d.found).length;
    const stars = won ? (foundCount === state.scene.differences.length ? '★★★' : foundCount >= state.scene.differences.length - 1 ? '★★☆' : '★☆☆') : '☆☆☆';
    ctx.fillText(`Slips Found: ${foundCount}/${state.scene.differences.length}  ·  Score: ${state.score.toLocaleString()}  ·  ${stars}`, 640, cy + 144);

    if (state.accusedForger) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillStyle = state.accusedCorrect ? '#34d399' : '#fda4af';
      ctx.fillText(
        state.accusedCorrect ? 'Chrono-Agent Deduction: Correct (+500 Bonus)' : `Deduction Missed (You accused ${FORGERS[state.accusedForger].short})`,
        640,
        cy + 172,
      );
    }

    ctx.fillStyle = '#d4a853';
    ctx.beginPath();
    ctx.roundRect(640 - 120, cy + 204, 240, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#18120a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(won ? 'Next Diorama (Space)' : 'Retry Diorama (Space)', 640, cy + 231);
    ctx.restore();
  }
}
