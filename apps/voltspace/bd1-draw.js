/* Bangladesh Satellite-1 (Spacebus-4000B2) drawn on a 2D canvas; shared by /sky/ and /earth-satellites/. */

export function drawBDSat(ctx, x, y, px, alpha, dark, { halo: withHalo = true } = {}) {
  const u = px / 100;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.24); ctx.globalAlpha = alpha;
  if (withHalo) {
    // Soft sunlit spacecraft halo against background stars
    const halo = ctx.createRadialGradient(0, 0, 2 * u, 0, 0, 48 * u);
    halo.addColorStop(0, dark ? 'rgba(190,245,215,0.20)' : 'rgba(255,245,210,0.22)');
    halo.addColorStop(0.5, dark ? 'rgba(120,180,255,0.08)' : 'transparent');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 48 * u, 0, 2 * Math.PI); ctx.fill();
  }

  // Articulated yoke booms holding twin solar wings
  ctx.strokeStyle = '#aab7cc'; ctx.lineWidth = Math.max(1, 1.3 * u);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 9 * u, 0); ctx.lineTo(s * 16.5 * u, -6.5 * u);
    ctx.moveTo(s * 9 * u, 0); ctx.lineTo(s * 16.5 * u, 6.5 * u);
    ctx.stroke();
  }

  // Twin deployable 4-segment photovoltaic solar wings
  for (const s of [-1, 1]) {
    const xStart = s > 0 ? 16.5 * u : -49.5 * u, w = 33 * u, h = 19 * u;
    const sg = ctx.createLinearGradient(xStart, -h / 2, xStart + w, h / 2);
    sg.addColorStop(0, '#2a569f'); sg.addColorStop(0.55, '#153166'); sg.addColorStop(1, '#0b1a3b');
    ctx.fillStyle = sg; ctx.fillRect(xStart, -h / 2, w, h);
    ctx.strokeStyle = '#9ab6e6'; ctx.lineWidth = Math.max(0.8, 0.9 * u); ctx.strokeRect(xStart, -h / 2, w, h);
    // Individual solar cell grids + hinge seams
    ctx.strokeStyle = 'rgba(155,198,255,0.34)'; ctx.lineWidth = Math.max(0.5, 0.65 * u);
    for (let i = 1; i < 4; i++) {
      const gx = xStart + (w * i) / 4;
      ctx.beginPath(); ctx.moveTo(gx, -h / 2); ctx.lineTo(gx, h / 2); ctx.stroke();
    }
    for (const ry of [-4.7 * u, 0, 4.7 * u]) {
      ctx.beginPath(); ctx.moveTo(xStart, ry); ctx.lineTo(xStart + w, ry); ctx.stroke();
    }
  }

  // Twin East/West parabolic Ku/C-band communications antenna reflectors
  for (const dy of [-14.5 * u, 14.5 * u]) {
    const dg = ctx.createRadialGradient(-2.5 * u, dy - 1.5 * u, 0.8 * u, 0, dy, 9 * u);
    dg.addColorStop(0, '#fff7e2'); dg.addColorStop(0.55, '#cbb589'); dg.addColorStop(1, '#7c653f');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(0, dy, 9 * u, 5.4 * u, dy < 0 ? 0.14 : -0.14, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = '#e7d7b4'; ctx.lineWidth = Math.max(0.7, 0.8 * u); ctx.stroke();
    // Feed horn tripod
    ctx.strokeStyle = '#d7dfe9'; ctx.lineWidth = Math.max(0.6, 0.7 * u);
    ctx.beginPath(); ctx.moveTo(-4 * u, dy); ctx.lineTo(0, dy + (dy < 0 ? -3.5 * u : 3.5 * u)); ctx.lineTo(4 * u, dy); ctx.stroke();
  }

  // Central Spacebus-4000B2 core (amber-gold Kapton thermal MLI + silver deck)
  const cg = ctx.createLinearGradient(-10 * u, -10 * u, 10 * u, 10 * u);
  cg.addColorStop(0, '#f5ce69'); cg.addColorStop(0.5, '#d39732'); cg.addColorStop(1, '#8a5912');
  ctx.fillStyle = cg; ctx.fillRect(-10 * u, -10 * u, 20 * u, 20 * u);
  ctx.strokeStyle = '#fbe3a4'; ctx.lineWidth = Math.max(0.8, 1 * u); ctx.strokeRect(-10 * u, -10 * u, 20 * u, 20 * u);
  // Nadir antenna deck face
  ctx.fillStyle = '#dde4ef'; ctx.fillRect(-6.8 * u, -6.8 * u, 13.6 * u, 13.6 * u);
  // Telemetry dish / optical earth sensor & subtle Bangladesh flag badge on nadir bus face
  ctx.fillStyle = '#53627a'; ctx.beginPath(); ctx.arc(2.5 * u, 2.2 * u, 2.6 * u, 0, 2 * Math.PI); ctx.fill();
  if (px > 34) {
    ctx.fillStyle = '#006a4e'; ctx.fillRect(-5.6 * u, -5.2 * u, 6.2 * u, 3.8 * u);
    ctx.fillStyle = '#f42a41'; ctx.beginPath(); ctx.arc(-2.6 * u, -3.3 * u, 1.15 * u, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.restore();
}
