import type { ToyState } from './app-state';

const DAMPING = 0.96;
const MIN_VELOCITY = 0.5;
const MAX_VELOCITY = 1800;

export class ToyMotion {
  private dragStartAngle = 0;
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
    this.state.isDragging = true;

    const rect = this.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - this.centerX;
    const dy = e.clientY - rect.top - this.centerY;
    this.dragStartAngle = Math.atan2(dy, dx) - this.state.angle;

    this.canvas.setPointerCapture(e.pointerId);
  }

  handlePointerMove(e: PointerEvent) {
    if (!this.state.isDragging) return;

    const rect = this.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - this.centerX;
    const dy = e.clientY - rect.top - this.centerY;
    const currentAngle = Math.atan2(dy, dx);

    const newAngle = currentAngle - this.dragStartAngle;
    const deltaAngle = newAngle - this.state.angle;

    // Normalize delta to -π to π
    let normalizedDelta = deltaAngle;
    while (normalizedDelta > Math.PI) normalizedDelta -= Math.PI * 2;
    while (normalizedDelta < -Math.PI) normalizedDelta += Math.PI * 2;

    const dt = (performance.now() - this.state.lastTime) / 1000;
    if (dt > 0 && dt < 0.1) {
      this.state.angularVelocity = (normalizedDelta / dt) * 0.3 + this.state.angularVelocity * 0.7;
      this.state.angularVelocity = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, this.state.angularVelocity));
    }

    this.state.angle = newAngle;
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

    this.state.angle += this.state.angularVelocity * deltaTime;
  }
}
