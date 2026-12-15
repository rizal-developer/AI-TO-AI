import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context tidak tersedia');
  }
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export function createHoneyOakTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#dfb17e';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row += 1) {
    const y = row * plankH;
    const tone = ((row * 17) % 18) - 9;
    ctx.fillStyle = `rgb(${224 + tone}, ${178 + tone}, ${126 + tone})`;
    ctx.fillRect(0, y, 512, plankH - 1.5);

    // Subtle natural wood grain curves
    ctx.strokeStyle = 'rgba(139, 90, 43, 0.14)';
    ctx.lineWidth = 1.4;
    for (let g = 0; g < 3; g += 1) {
      const gy = y + 14 + g * 18;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(160, gy - 4 + g, 340, gy + 5 - g, 512, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.strokeStyle = 'rgba(105, 68, 36, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + plankH - 1);
    ctx.lineTo(512, y + plankH - 1);
    ctx.stroke();

    const seamX = ((row * 197 + 80) % 420) + 40;
    ctx.beginPath();
    ctx.moveTo(seamX, y);
    ctx.lineTo(seamX, y + plankH);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 4, 3);
}

export function createWovenRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#efe5d4';
  ctx.fillRect(0, 0, 512, 384);

  // Cozy warm border & diamond motif
  ctx.strokeStyle = '#c89b6e';
  ctx.lineWidth = 16;
  ctx.strokeRect(20, 20, 472, 344);

  ctx.strokeStyle = '#4d9b8f';
  ctx.lineWidth = 5;
  ctx.strokeRect(38, 38, 436, 308);

  ctx.strokeStyle = 'rgba(183, 126, 76, 0.35)';
  ctx.lineWidth = 2.5;
  for (let gx = 96; gx <= 416; gx += 80) {
    for (let gy = 96; gy <= 288; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 18);
      ctx.lineTo(gx + 24, gy);
      ctx.lineTo(gx, gy + 18);
      ctx.lineTo(gx - 24, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas);
}

export function createCourtyardStoneTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d7d1c7';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 2, 3);
}

export function createGrassTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#6dbb70';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 180; i += 1) {
    const x = (i * 73) % 250;
    const y = (i * 137) % 250;
    ctx.strokeStyle = i % 2 === 0 ? '#57a85b' : '#85cf88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y - 6);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 2, 2);
}

export function createWhiteboardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#fffef9';
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = '#d6c7b2';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 1010, 498);

  ctx.fillStyle = '#3d2c2e';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText('ALUR KOLABORASI & AUDIT AI-TO-AI', 52, 68);

  const cards = [
    { x: 52, label: 'A · Mandor', sub: 'SPEC & TASKS', col: '#06b6d4' },
    { x: 292, label: 'B · Developer', sub: 'KODE MODULAR', col: '#3b82f6' },
    { x: 532, label: 'C · Gemini', sub: 'AUDIT KODE', col: '#a855f7' },
    { x: 772, label: 'D · QA', sub: 'VERIFIKASI UI', col: '#10b981' },
  ];

  cards.forEach((c, idx) => {
    ctx.fillStyle = c.col;
    ctx.beginPath();
    ctx.roundRect(c.x, 140, 200, 108, 18);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Inter, sans-serif';
    ctx.fillText(c.label, c.x + 22, 186);
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText(c.sub, c.x + 22, 220);

    if (idx < cards.length - 1) {
      ctx.strokeStyle = '#3d2c2e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(c.x + 208, 194);
      ctx.lineTo(c.x + 234, 194);
      ctx.stroke();
    }
  });

  // Feedback revision arc
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(632, 258);
  ctx.quadraticCurveTo(512, 388, 392, 258);
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillText('Loop Kritik & Revisi Transparan (Maks 2 Putaran)', 210, 415);

  return finalizeTexture(canvas);
}

export function createMonitorTexture(roleTitle: string, accentHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(roleTitle, 18, 28);

  const colors = ['#38bdf8', '#c084fc', '#34d399', '#fbbf24', '#94a3b8'];
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = colors[i % colors.length];
    const w = 120 + ((i * 67) % 280);
    ctx.beginPath();
    ctx.roundRect(24, 64 + i * 26, w, 12, 5);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

export function createPosterTexture(variant: 'monstera' | 'coffee'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 320);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, 256, 320);

  if (variant === 'monstera') {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(128, 138, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2f855a';
    ctx.beginPath();
    ctx.ellipse(128, 152, 46, 68, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 92);
    ctx.lineTo(128, 224);
    ctx.stroke();

    ctx.fillStyle = '#3d2c2e';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COZY STUDIO', 128, 274);
  } else {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(28, 34, 200, 188);

    ctx.fillStyle = '#d97757';
    ctx.beginPath();
    ctx.roundRect(84, 102, 88, 74, 18);
    ctx.fill();

    ctx.strokeStyle = '#3d2c2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(174, 136, 16, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.fillStyle = '#3d2c2e';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHIP WITH CARE', 128, 274);
  }

  return finalizeTexture(canvas);
}

export function createClockFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3d2c2e';
  ctx.lineWidth = 8;
  ctx.stroke();

  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2;
    const x1 = 128 + Math.cos(ang) * 92;
    const y1 = 128 + Math.sin(ang) * 92;
    const x2 = 128 + Math.cos(ang) * 106;
    const y2 = 128 + Math.sin(ang) * 106;
    ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

export function createFlagTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 0, 256, 80);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 80, 256, 80);
  return finalizeTexture(canvas);
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(61, 44, 46, 0.36)');
  grad.addColorStop(0.65, 'rgba(61, 44, 46, 0.14)');
  grad.addColorStop(1, 'rgba(61, 44, 46, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(canvas);
}
