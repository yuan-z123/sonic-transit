class SonicCorridor {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {alpha: false});
    // Stable positions keep particles continuous across pause, resume and replay.
    const repeat = (i, frequency) => (Math.sin(i * frequency) * 43758.5453 % 1 + 1) % 1;
    this.particles = Array.from({length: 148}, (_, i) => ({
      angle: repeat(i + 1, 13.17) * Math.PI * 2,
      radius: .62 + repeat(i + 1, 43.59) * .55,
      depth: repeat(i + 1, 6.87),
      tint: i % 9 === 0 ? '236,185,228' : i % 3 === 0 ? '223,242,250' : '124,235,237'
    }));
  }

  resize(width, height, density) {
    this.width = width;
    this.height = height;
    this.canvas.width = width * density;
    this.canvas.height = height * density;
    if (!this.ctx) return;
    this.ctx.setTransform(density, 0, 0, density, 0, 0);
    this.cx = width * .5;
    this.cy = height * .48;
    this.lens = Math.max(width * .68, height * .98);

  }

  draw(scene, resonance, reduced) {
    if (!this.ctx || !this.width) return;
    const {distance, acceleration, bands, pulse, intensity, palette} = scene;
    const {low, mid, high} = bands;
    const ctx = this.ctx;
    const travel = distance * (reduced ? 12 : 50 + intensity * 26);
    const rush = reduced ? 0 : acceleration;
    const focal = this.lens * (1 - rush * .15);
    const project = (x, y, z) => {
      const bend = Math.sin(travel * .09 + z * .105) - Math.sin(travel * .09);
      return [this.cx + (x + bend * 1.6) * focal / z, this.cy + y * focal / z];
    };
    const color = (index, light = 1, alpha = 1) =>
      'rgba(' + palette[index].map(v => Math.round(clamp(v * light, 0, 255))).join(',') + ',' + alpha + ')';
    const atmosphere = ctx.createRadialGradient(this.cx, this.cy, 0,
      this.cx, this.cy, Math.max(this.width, this.height) * .72);
    atmosphere.addColorStop(0, color(3, .56));
    atmosphere.addColorStop(.45, color(1, .38));
    atmosphere.addColorStop(1, color(0, .31));
    const silk = ctx.createLinearGradient(0, this.height * .22, this.width * .8, this.height);
    silk.addColorStop(0, color(4, 1.22, .13));
    silk.addColorStop(.44, color(5, 1.08, .8));
    silk.addColorStop(1, color(2, 1.1, .12));
    ctx.fillStyle = atmosphere;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'screen';
    // Open wave surfaces pass above, beside and beneath the camera.
    for (let sheet = 7; sheet >= 0; sheet--) {
      const side = sheet % 2 ? -1 : 1;
      const depth = 2 + ((sheet * 4.1 + 2.8 * Math.sin(sheet * 1.97) - travel * .65) % 34 + 34) % 34;
      const fade = clamp((depth - 2) / 4) * clamp((36 - depth) / 9);
      const points = [];
      for (let i = 0; i <= 72; i++) {
        const x = (i - 36) * .26;
        const wave = Math.sin(x * .37 + travel * (.12 + sheet * .013) + sheet * 1.3)
          + .38 * Math.sin(x * .91 - travel * .16 + sheet * 2.7)
          + .19 * Math.sin(x * 1.73 + travel * .095 + sheet);
        const y = side * (.7 + sheet * .19) + wave * (.8 + mid * 1.65 + resonance * .6);
        points.push([x, y, Math.max(1.1, depth + 2.1 * Math.cos(x * .27 + sheet))]);
      }
      ctx.beginPath();
      for (const point of points) ctx.lineTo(...project(...point));
      for (let i = points.length - 1; i >= 0; i--) {
        const [x, y, z] = points[i];
        ctx.lineTo(...project(x, y + side * (.37 + low * .4), z + 1.1));
      }
      ctx.closePath();
      ctx.globalAlpha = fade * (.22 - rush * .12 + low * .12);
      ctx.fillStyle = silk;
      ctx.fill();
      ctx.globalAlpha = fade * (.08 + mid * .20 + resonance * .20);
      ctx.strokeStyle = color(3 + sheet % 3, 1.35);
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    for (let ribbon = 0; ribbon < 11; ribbon++) {
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const z = 1.15 + i * .95;
        const x = (ribbon - 5) * .62 + Math.sin(z * .16 + travel * .13) * 1.1;
        const y = .65 + Math.cos(ribbon * 1.8 + z * .26 + travel * .15) * (.65 + mid);
        ctx.lineTo(...project(x, y, z));
      }
      ctx.globalAlpha = .055 + rush * (.19 + low * .19 + pulse * .10);
      ctx.strokeStyle = silk;
      ctx.lineWidth = 1.2 + rush * 1.9;
      ctx.stroke();
    }
    const count = reduced ? 25 : Math.floor(70 + high * 70 + rush * 18);
    for (let i = 0; i < Math.min(count, this.particles.length); i++) {
      const grain = this.particles[i];
      const z = 1 + ((grain.depth * 34 - travel) % 34 + 34) % 34;
      const x = Math.cos(grain.angle) * grain.radius * 5.5;
      const y = Math.sin(grain.angle) * grain.radius * 2.9;
      ctx.beginPath();
      ctx.moveTo(...project(x, y, z));
      ctx.lineTo(...project(x, y, z + .12 + rush * (1.5 + high * 3.6)));
      ctx.strokeStyle = color(2 + i % 4, 1.42);
      ctx.globalAlpha = clamp((z - 1) / 2) * clamp((35 - z) / 9) * (.29 + high * .55);
      ctx.lineWidth = clamp(4 / z, .6, 2.2);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}
