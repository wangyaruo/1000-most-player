import type { ToyState } from './app-state';

const DAMPING = 0.92;
const MIN_VELOCITY = 1;
const MAX_VELOCITY = 2000;

export class ToyMotion {
  private lastY = 0;
  private lastTime = 0;
  private centerX = 0;
  private centerY = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private state: ToyState
  ) {}

  setCenterPoint(x: number, y: number) {
    this.centerX = x;
    this.centerY = y;
  }

  handlePointerDown(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;

    // Check if clicking on handle area (upper part)
    if (y < this.centerY - 80) {
      this.state.isDragging = true;
      this.lastY = e.clientY;
      this.lastTime = performance.now();
      this.canvas.setPointerCapture(e.pointerId);
    }
  }

  handlePointerMove(e: PointerEvent) {
    if (!this.state.isDragging) return;

    const currentY = e.clientY;
    const deltaY = currentY - this.lastY;
    const currentTime = performance.now();
    const deltaTime = (currentTime - this.lastTime) / 1000;

    if (deltaTime > 0 && deltaTime < 0.1) {
      // Convert vertical pull into angular velocity
      const pullVelocity = deltaY / deltaTime;

      // Smooth velocity calculation
      this.state.angularVelocity = pullVelocity * 0.4 + this.state.angularVelocity * 0.6;
      this.state.angularVelocity = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, this.state.angularVelocity));
    }

    // Update angle based on pull amount
    this.state.angle += deltaY * 0.05;

    this.lastY = currentY;
    this.lastTime = currentTime;
  }

  handlePointerUp() {
    this.state.isDragging = false;
  }

  update(deltaTime: number) {
    if (!this.state.isDragging) {
      this.state.angularVelocity *= DAMPING;

      if (Math.abs(this.state.angularVelocity) < MIN_VELOCITY) {
        this.state.angularVelocity = 0;
      }
    }

    this.state.angle += this.state.angularVelocity * deltaTime * 0.01;
  }
}
