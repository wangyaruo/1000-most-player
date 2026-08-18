import type { ToyState } from './app-state';

export class ToyRenderer {
  private ctx: CanvasRenderingContext2D;
  private centerX = 0;
  private centerY = 0;
  private particles: Particle[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;

    this.ctx.scale(dpr, dpr);

    this.centerX = rect.width / 2;
    this.centerY = rect.height / 2;
  }

  getCenterX(): number { return this.centerX; }
  getCenterY(): number { return this.centerY; }

  render(state: ToyState) {
    const w = this.canvas.width / (window.devicePixelRatio || 1);
    const h = this.canvas.height / (window.devicePixelRatio || 1);

    // Clear with warm cream background
    this.ctx.fillStyle = '#F7F4EF';
    this.ctx.fillRect(0, 0, w, h);

    // Draw subtle background elements
    if (!state.reducedMotion) {
      this.drawBackground(w, h);
    }

    // Draw cicada toy components
    this.ctx.save();
    this.ctx.translate(this.centerX, this.centerY);

    this.drawString(state);
    this.drawBambooTube(state);
    this.drawHandle(state);

    // Draw particles for friction effect
    if (!state.reducedMotion) {
      this.updateParticles(state);
      this.drawParticles();
    }

    this.ctx.restore();
  }

  private drawBackground(w: number, h: number) {
    // Soft bamboo leaves in background
    this.ctx.fillStyle = 'rgba(132, 169, 140, 0.08)';
    this.ctx.beginPath();
    this.ctx.ellipse(w * 0.15, h * 0.2, 60, 25, -0.3, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.ellipse(w * 0.85, h * 0.7, 70, 30, 0.4, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawString(state: ToyState) {
    const speed = Math.abs(state.angularVelocity);
    const swayAmount = Math.min(speed / 800, 1) * 15;
    const swayOffset = Math.sin(state.angle * 3) * swayAmount;

    this.ctx.strokeStyle = '#8B7355';
    this.ctx.lineWidth = 2;
    this.ctx.lineCap = 'round';

    // String from top to bamboo tube
    this.ctx.beginPath();
    this.ctx.moveTo(0, -80);

    // Curved string with sway
    const cp1x = swayOffset * 0.5;
    const cp1y = -50;
    const cp2x = swayOffset;
    const cp2y = -20;
    const endX = swayOffset * 1.2;
    const endY = 0;

    this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    this.ctx.stroke();

    // Draw friction point
    if (speed > 30) {
      this.ctx.fillStyle = 'rgba(196, 97, 47, 0.6)';
      this.ctx.beginPath();
      this.ctx.arc(endX, endY, 3, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  private drawBambooTube(state: ToyState) {
    const speed = Math.abs(state.angularVelocity);
    const pulseAmount = Math.min(speed / 1000, 1) * 0.03 + 1;

    this.ctx.save();
    this.ctx.rotate(state.angle);
    this.ctx.scale(pulseAmount, pulseAmount);

    // Main bamboo tube body
    const tubeWidth = 80;
    const tubeHeight = 120;

    const gradient = this.ctx.createLinearGradient(-tubeWidth/2, 0, tubeWidth/2, 0);
    gradient.addColorStop(0, '#D4C5A0');
    gradient.addColorStop(0.5, '#E8DCC0');
    gradient.addColorStop(1, '#C4B595');

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(-tubeWidth/2, -tubeHeight/2, tubeWidth, tubeHeight);

    // Bamboo nodes
    this.ctx.strokeStyle = '#9D8B6F';
    this.ctx.lineWidth = 2;

    [-35, 0, 35].forEach(y => {
      this.ctx.beginPath();
      this.ctx.moveTo(-tubeWidth/2, y);
      this.ctx.lineTo(tubeWidth/2, y);
      this.ctx.stroke();
    });

    // Paper membrane (with subtle vibration)
    const membraneY = -tubeHeight/2 + 15;
    const vibration = Math.sin(performance.now() * 0.03) * (speed / 500) * 2;

    this.ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
    this.ctx.beginPath();
    this.ctx.ellipse(0, membraneY, tubeWidth/2 - 4, 8 + vibration, 0, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.strokeStyle = '#E7E1D7';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    this.ctx.restore();
  }

  private drawHandle(state: ToyState) {
    this.ctx.save();
    this.ctx.rotate(state.angle);

    // Wooden handle
    const handleLength = 90;
    const handleWidth = 12;

    const handleGradient = this.ctx.createLinearGradient(0, -handleWidth/2, 0, handleWidth/2);
    handleGradient.addColorStop(0, '#6B4423');
    handleGradient.addColorStop(0.5, '#8B5A3C');
    handleGradient.addColorStop(1, '#6B4423');

    this.ctx.fillStyle = handleGradient;
    this.ctx.fillRect(0, -handleWidth/2, handleLength, handleWidth);

    // Handle grip end
    this.ctx.fillStyle = '#5A3A1F';
    this.ctx.beginPath();
    this.ctx.arc(handleLength, 0, handleWidth/2, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();
  }

  private updateParticles(state: ToyState) {
    const speed = Math.abs(state.angularVelocity);

    // Spawn particles at friction point
    if (speed > 100 && Math.random() > 0.7) {
      const angle = state.angle;
      const swayAmount = Math.min(speed / 800, 1) * 15;
      const swayOffset = Math.sin(angle * 3) * swayAmount;

      this.particles.push({
        x: swayOffset * 1.2,
        y: 0,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2 - 1,
        life: 1,
        size: Math.random() * 2 + 1,
      });
    }

    // Update and filter particles
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;
      return p.life > 0;
    });

    // Limit particle count
    if (this.particles.length > 50) {
      this.particles.splice(0, this.particles.length - 50);
    }
  }

  private drawParticles() {
    this.particles.forEach(p => {
      this.ctx.fillStyle = `rgba(196, 97, 47, ${p.life * 0.6})`;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }
}

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
};