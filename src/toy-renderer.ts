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

    // Draw subtle background
    if (!state.reducedMotion) {
      this.drawBackground(w, h);
    }

    // Draw the bamboo cicada toy
    this.ctx.save();
    this.ctx.translate(this.centerX, this.centerY + 50);

    this.drawString(state);
    this.drawBambooBody(state);
    this.drawHandle(state);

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
    const pullAmount = Math.min(speed / 600, 1) * 25;

    // Cotton string - from handle top balls to bamboo body
    this.ctx.strokeStyle = '#E8D5C4';
    this.ctx.lineWidth = 3;
    this.ctx.lineCap = 'round';

    // String curves with pull tension
    const handleY = -180 + pullAmount;
    const bodyY = 0;

    this.ctx.beginPath();
    this.ctx.moveTo(0, handleY);
    this.ctx.quadraticCurveTo(
      pullAmount * 0.3, handleY + 60,
      0, bodyY - 40
    );
    this.ctx.stroke();

    // String shadow
    this.ctx.strokeStyle = 'rgba(139, 115, 85, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(1, handleY);
    this.ctx.quadraticCurveTo(
      pullAmount * 0.3 + 1, handleY + 60,
      1, bodyY - 40
    );
    this.ctx.stroke();

    // Friction point
    if (speed > 50) {
      this.ctx.fillStyle = `rgba(196, 97, 47, ${Math.min(speed / 600, 0.8)})`;
      this.ctx.beginPath();
      this.ctx.arc(0, bodyY - 40, 5, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  private drawBambooBody(state: ToyState) {
    const speed = Math.abs(state.angularVelocity);
    const vibration = Math.sin(performance.now() * 0.05) * (speed / 400);

    // Red top ring
    this.ctx.fillStyle = '#C8342A';
    this.ctx.beginPath();
    this.ctx.ellipse(0, -35, 45, 8, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Ring highlight
    this.ctx.fillStyle = '#E84A3F';
    this.ctx.beginPath();
    this.ctx.ellipse(0, -36, 40, 6, 0, 0, Math.PI * 2);
    this.ctx.fill();

    // Draw 5 bamboo petals spreading outward
    const petalCount = 5;
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * Math.PI * 2 - Math.PI / 2;
      this.drawBambooPetal(angle, vibration);
    }

    // Center connection point
    this.ctx.fillStyle = '#9D8B5F';
    this.ctx.beginPath();
    this.ctx.arc(0, -30, 12, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawBambooPetal(angle: number, vibration: number) {
    this.ctx.save();
    this.ctx.rotate(angle);

    const petalLength = 85;
    const petalWidth = 28;
    const spread = 0.4 + vibration * 0.1; // Petals spread out

    this.ctx.translate(0, -20);
    this.ctx.rotate(spread);

    // Bamboo petal gradient
    const gradient = this.ctx.createLinearGradient(0, 0, 0, petalLength);
    gradient.addColorStop(0, '#E8DCC0');
    gradient.addColorStop(0.3, '#D4C896');
    gradient.addColorStop(0.7, '#C4B886');
    gradient.addColorStop(1, '#A89968');

    // Petal shape (rounded rectangle tapering)
    // Petal shape (rounded rectangle tapering)
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.moveTo(-petalWidth/2, 0);
    this.ctx.lineTo(-petalWidth/3, petalLength * 0.7);
    this.ctx.quadraticCurveTo(0, petalLength, petalWidth/3, petalLength * 0.7);
    this.ctx.lineTo(petalWidth/2, 0);
    this.ctx.closePath();
    this.ctx.fill();

    // Bamboo texture lines
    this.ctx.strokeStyle = 'rgba(157, 139, 95, 0.4)';
    this.ctx.lineWidth = 1;
    for (let y = 10; y < petalLength - 5; y += 15) {
      this.ctx.beginPath();
      this.ctx.moveTo(-petalWidth/3, y);
      this.ctx.lineTo(petalWidth/3, y);
      this.ctx.stroke();
    }

    // Petal edge highlight
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(-petalWidth/2, 0);
    this.ctx.lineTo(-petalWidth/3, petalLength * 0.7);
    this.ctx.stroke();

    this.ctx.restore();
  }

  private drawHandle(state: ToyState) {
    const speed = Math.abs(state.angularVelocity);
    const pullAmount = Math.min(speed / 600, 1) * 25;
    const handleY = -180 + pullAmount;

    // Wooden stick
    const stickWidth = 8;
    const stickLength = 160;

    const stickGradient = this.ctx.createLinearGradient(-stickWidth/2, 0, stickWidth/2, 0);
    stickGradient.addColorStop(0, '#A0704D');
    stickGradient.addColorStop(0.5, '#C89968');
    stickGradient.addColorStop(1, '#A0704D');

    this.ctx.fillStyle = stickGradient;
    this.ctx.fillRect(-stickWidth/2, handleY, stickWidth, stickLength);

    // Wood grain
    this.ctx.strokeStyle = 'rgba(80, 50, 30, 0.2)';
    this.ctx.lineWidth = 0.5;
    for (let i = 0; i < 8; i++) {
      const y = handleY + i * 20 + 10;
      this.ctx.beginPath();
      this.ctx.moveTo(-stickWidth/2, y);
      this.ctx.lineTo(stickWidth/2, y);
      this.ctx.stroke();
    }

    // Top two red balls (grip)
    const ballRadius = 11;
    const ballSpacing = 18;

    // Ball 1 (top)
    const ball1Y = handleY - ballRadius - 2;
    this.drawRedBall(0, ball1Y, ballRadius);

    // Ball 2 (below)
    const ball2Y = ball1Y + ballSpacing;
    this.drawRedBall(0, ball2Y, ballRadius);

    // Connection between balls
    this.ctx.fillStyle = '#8B5A3C';
    this.ctx.fillRect(-stickWidth/2, ball1Y, stickWidth, ballSpacing);
  }

  private drawRedBall(x: number, y: number, radius: number) {
    // Red ball with gradient
    const ballGradient = this.ctx.createRadialGradient(
      x - radius * 0.3, y - radius * 0.3, radius * 0.1,
      x, y, radius
    );
    ballGradient.addColorStop(0, '#E84A3F');
    ballGradient.addColorStop(0.6, '#C8342A');
    ballGradient.addColorStop(1, '#A02820');

    this.ctx.fillStyle = ballGradient;
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    this.ctx.fill();

    // Shine highlight
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.beginPath();
    this.ctx.arc(x - radius * 0.35, y - radius * 0.35, radius * 0.3, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private updateParticles(state: ToyState) {
    const speed = Math.abs(state.angularVelocity);

    // Spawn particles at friction point
    if (speed > 100 && Math.random() > 0.6) {
      this.particles.push({
        x: (Math.random() - 0.5) * 20,
        y: -40,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 2 - 1,
        life: 1,
        size: Math.random() * 2.5 + 1,
      });
    }

    // Update and filter particles
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // gravity
      p.life -= 0.025;
      return p.life > 0;
    });

    // Limit particle count
    if (this.particles.length > 40) {
      this.particles.splice(0, this.particles.length - 40);
    }
  }

  private drawParticles() {
    this.particles.forEach(p => {
      this.ctx.fillStyle = `rgba(196, 97, 47, ${p.life * 0.7})`;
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