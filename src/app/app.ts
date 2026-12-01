import { Component, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

type TrailPoint = { x: number; y: number; t: number };
type RGB = [number, number, number];
type Spark = { x: number; y: number; vx: number; vy: number; born: number; size: number; color: RGB };

// App is now the shell: theme, navigation, router outlet and cursor trail.
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {

  // ANGULAR SERVICES
  private documentRef = inject(DOCUMENT);
  private zone = inject(NgZone);

  // INTERACTIVE THEME
  partyMode = false;

  togglePartyMode() {
    this.partyMode = !this.partyMode;
  }

  // ---------------------------------------------------------------
  // ENERGY CURSOR LIGHT (glowing orb, color ribbon, ring and sparks)
  // ---------------------------------------------------------------
  private canvas?: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private points: TrailPoint[] = [];
  private pos = { x: 0, y: 0 };
  private target = { x: 0, y: 0 };
  private hasPosition = false;
  private rafId = 0;
  private sparks: Spark[] = [];
  private lastMove = 0;
  private lastSpark = 0;

  private readonly trailLife = 420;   // length of the ribbon (ms)
  private readonly easing = 0.22;     // lower = smoother / more lag

  // Colors run from the orb to the tip of the ribbon
  private readonly lightPalette: RGB[] = [
    [0, 205, 255],    // cyan
    [140, 100, 255],  // violet
    [255, 85, 180]    // pink
  ];
  private readonly boldPalette: RGB[] = [
    [120, 255, 240],  // aqua
    [160, 190, 255],  // ice blue
    [255, 130, 220]   // magenta
  ];

  ngOnInit() {
    const win = this.documentRef.defaultView;

    if (!win || win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const canvas = this.documentRef.createElement('canvas');
    canvas.className = 'cursor-canvas';
    this.documentRef.body.appendChild(canvas);

    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resizeCanvas();

    // Run outside Angular so mouse movement doesn't trigger change detection
    this.zone.runOutsideAngular(() => {
      this.documentRef.addEventListener('pointermove', this.onMove, { passive: true });
      win.addEventListener('resize', this.resizeCanvas);
    });
  }

  ngOnDestroy() {
    this.documentRef.removeEventListener('pointermove', this.onMove);
    this.documentRef.defaultView?.removeEventListener('resize', this.resizeCanvas);

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
    }

    this.canvas?.remove();
  }

  private onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      return;
    }

    this.target.x = event.clientX;
    this.target.y = event.clientY;
    this.lastMove = performance.now();

    // Feed the pointer position to CSS (-1 to 1) for the 3D tilt / parallax
    const win = this.documentRef.defaultView;
    const root = this.documentRef.documentElement;
    const w = win?.innerWidth || 1;
    const h = win?.innerHeight || 1;

    root.style.setProperty('--mx', ((event.clientX / w) * 2 - 1).toFixed(3));
    root.style.setProperty('--my', ((event.clientY / h) * 2 - 1).toFixed(3));

    if (!this.hasPosition) {
      this.pos.x = event.clientX;
      this.pos.y = event.clientY;
      this.hasPosition = true;
    }

    if (!this.rafId) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private resizeCanvas = () => {
    const win = this.documentRef.defaultView;

    if (!win || !this.canvas || !this.ctx) {
      return;
    }

    const dpr = Math.min(win.devicePixelRatio || 1, 2);

    this.canvas.width = win.innerWidth * dpr;
    this.canvas.height = win.innerHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private loop = (now: number) => {
    const ctx = this.ctx;
    const win = this.documentRef.defaultView;

    if (!ctx || !win) {
      this.rafId = 0;
      return;
    }

    // Ease toward the real pointer so the light "follows" it
    const dx = this.target.x - this.pos.x;
    const dy = this.target.y - this.pos.y;
    this.pos.x += dx * this.easing;
    this.pos.y += dy * this.easing;

    const distance = Math.hypot(dx, dy);

    if (distance > 0.5) {
      this.points.push({ x: this.pos.x, y: this.pos.y, t: now });
    }

    while (this.points.length && now - this.points[0].t > this.trailLife) {
      this.points.shift();
    }

    const palette = this.partyMode ? this.boldPalette : this.lightPalette;

    // Drop a new spark now and then while moving
    if (distance > 6 && now - this.lastSpark > 45) {
      this.lastSpark = now;
      this.sparks.push({
        x: this.pos.x + (Math.random() - 0.5) * 18,
        y: this.pos.y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8 - 0.25,
        born: now,
        size: 3 + Math.random() * 4,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }

    this.sparks = this.sparks.filter(spark => now - spark.born < 800);

    // The orb stays bright while moving, then fades out when the mouse rests
    const energy = Math.max(0, 1 - Math.max(0, now - this.lastMove - 250) / 900);

    ctx.clearRect(0, 0, win.innerWidth, win.innerHeight);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; // overlapping colors glow brighter

    this.drawRibbon(ctx, palette, 11, 0.38);   // colored aura
    this.drawRibbon(ctx, palette, 3.5, 0.9);   // bright inner stream
    this.drawSparks(ctx, now);

    if (energy > 0) {
      this.drawOrb(ctx, palette, now, energy);
    }

    ctx.restore();

    if (this.points.length || this.sparks.length || energy > 0) {
      this.rafId = requestAnimationFrame(this.loop);
    } else {
      ctx.clearRect(0, 0, win.innerWidth, win.innerHeight);
      this.rafId = 0;
    }
  };

  // One smooth shape that is wide at the orb and sharp at the tip
  private drawRibbon(ctx: CanvasRenderingContext2D, palette: RGB[], width: number, alpha: number) {
    const count = this.points.length;

    if (count < 3) {
      return;
    }

    const left: { x: number; y: number }[] = [];
    const right: { x: number; y: number }[] = [];

    for (let i = 0; i < count; i++) {
      const prev = this.points[Math.max(i - 1, 0)];
      const next = this.points[Math.min(i + 1, count - 1)];
      const length = Math.hypot(next.x - prev.x, next.y - prev.y) || 1;
      const nx = -(next.y - prev.y) / length;
      const ny = (next.x - prev.x) / length;
      const half = (width / 2) * (i / (count - 1));
      const p = this.points[i];

      left.push({ x: p.x + nx * half, y: p.y + ny * half });
      right.push({ x: p.x - nx * half, y: p.y - ny * half });
    }

    const head = this.points[count - 1];
    const tail = this.points[0];
    const gradient = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
    gradient.addColorStop(0, this.rgba(palette[0], alpha));
    gradient.addColorStop(0.5, this.rgba(palette[1], alpha * 0.75));
    gradient.addColorStop(1, this.rgba(palette[2], 0));

    ctx.save();
    ctx.shadowColor = this.rgba(palette[1], 0.8);
    ctx.shadowBlur = 14;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    [...left, ...right.reverse()].forEach((p, i) =>
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Four-pointed twinkles that drift away and shrink
  private drawSparks(ctx: CanvasRenderingContext2D, now: number) {
    for (const spark of this.sparks) {
      const life = Math.max(0, 1 - (now - spark.born) / 800);
      const twinkle = 0.7 + 0.3 * Math.sin((now - spark.born) / 55);
      const r = spark.size * life * twinkle;

      spark.x += spark.vx;
      spark.y += spark.vy;

      ctx.fillStyle = this.rgba(spark.color, life);
      ctx.beginPath();
      ctx.moveTo(spark.x, spark.y - r * 1.6);
      ctx.quadraticCurveTo(spark.x, spark.y, spark.x + r, spark.y);
      ctx.quadraticCurveTo(spark.x, spark.y, spark.x, spark.y + r * 1.6);
      ctx.quadraticCurveTo(spark.x, spark.y, spark.x - r, spark.y);
      ctx.quadraticCurveTo(spark.x, spark.y, spark.x, spark.y - r * 1.6);
      ctx.fill();
    }
  }

  // Soft halo, white core, a spinning broken ring and two orbiting diamonds
  private drawOrb(ctx: CanvasRenderingContext2D, palette: RGB[], now: number, energy: number) {
    const { x, y } = this.pos;

    const halo = ctx.createRadialGradient(x, y, 0, x, y, 26);
    halo.addColorStop(0, this.rgba(palette[0], 0.75 * energy));
    halo.addColorStop(0.35, this.rgba(palette[1], 0.3 * energy));
    halo.addColorStop(1, this.rgba(palette[2], 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${energy})`;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();

    const spin = now / 500;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = this.rgba(palette[0], 0.85 * energy);

    for (let i = 0; i < 3; i++) {
      const start = spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(x, y, 13, start, start + 1.25);
      ctx.stroke();
    }

    ctx.fillStyle = this.rgba(palette[2], 0.9 * energy);

    for (let i = 0; i < 2; i++) {
      const angle = -spin * 1.4 + i * Math.PI;
      ctx.save();
      ctx.translate(x + Math.cos(angle) * 19, y + Math.sin(angle) * 19);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-2.2, -2.2, 4.4, 4.4);
      ctx.restore();
    }
  }

  private rgba([r, g, b]: RGB, alpha: number): string {
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

}
