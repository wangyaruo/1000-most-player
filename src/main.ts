import './style.css';
import { createInitialState, getStatus, getStatusLabel } from './app-state';
import { ToyMotion } from './toy-motion';
import { ToyRenderer } from './toy-renderer';
import { CicadaSoundEngine } from './cicada-sound';
import { Controls } from './controls';
import { AccessibilityHandler } from './accessibility';

class BambooCicadaApp {
  private state = createInitialState();
  private canvas: HTMLCanvasElement;
  private motion: ToyMotion;
  private renderer: ToyRenderer;
  private sound: CicadaSoundEngine;
  private controls: Controls;
  private statusLabel: HTMLElement;
  private speedLabel: HTMLElement;
  private soundStarted = false;

  constructor() {
    const app = document.querySelector<HTMLDivElement>('#app')!;

    // Create layout
    app.innerHTML = `
      <div class="app-container">
        <header class="app-header">
          <div class="title-section">
            <h1 class="app-title">竹知了</h1>
            <p class="app-subtitle">转一转,听见夏天</p>
          </div>
        </header>

        <main class="app-main">
          <canvas id="toy-canvas"></canvas>
          <div class="hint">拖动手柄试试</div>
        </main>

        <footer class="app-footer">
          <div class="status-bar">
            <span class="status-label">待机</span>
            <span class="speed-label">0 rpm</span>
          </div>
        </footer>
      </div>
    `;

    this.canvas = document.querySelector<HTMLCanvasElement>('#toy-canvas')!;
    this.statusLabel = document.querySelector('.status-label')!;
    this.speedLabel = document.querySelector('.speed-label')!;

    // Initialize modules
    this.renderer = new ToyRenderer(this.canvas);
    this.motion = new ToyMotion(this.canvas, this.state);
    this.sound = new CicadaSoundEngine();
    this.controls = new Controls(document.querySelector('.app-header')!);
    new AccessibilityHandler(this.state);

    // Set motion center
    this.motion.setCenterPoint(this.renderer.getCenterX(), this.renderer.getCenterY());

    // Setup controls
    this.controls.setMuteToggleHandler((muted) => {
      this.state.isMuted = muted;
    });

    this.controls.setVolumeChangeHandler((volume) => {
      this.state.volume = volume;
    });

    // Setup interaction
    this.setupInteraction();

    // Start loop
    this.loop();

    // Handle resize
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.motion.setCenterPoint(this.renderer.getCenterX(), this.renderer.getCenterY());
    });
  }

  private setupInteraction() {
    this.canvas.addEventListener('pointerdown', async (e) => {
      // Start sound on first interaction
      if (!this.soundStarted) {
        await this.sound.start();
        this.soundStarted = true;
        document.querySelector('.hint')?.remove();
      }
      this.motion.handlePointerDown(e);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this.motion.handlePointerMove(e);
    });

    this.canvas.addEventListener('pointerup', () => {
      this.motion.handlePointerUp();
    });

    this.canvas.addEventListener('pointercancel', () => {
      this.motion.handlePointerUp();
    });

    // Make canvas focusable for keyboard
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'application');
    this.canvas.setAttribute('aria-label', '竹知了互动玩具');
  }

  private loop() {
    const now = performance.now();
    const deltaTime = (now - this.state.lastTime) / 1000;
    this.state.lastTime = now;

    // Update motion
    this.motion.update(deltaTime);

    // Update sound
    if (this.soundStarted) {
      this.sound.update(this.state.angularVelocity, this.state.isMuted, this.state.volume);
    }

    // Render
    this.renderer.render(this.state);

    // Update status
    const status = getStatus(this.state.angularVelocity);
    this.statusLabel.textContent = getStatusLabel(status);

    const rpm = Math.round(Math.abs(this.state.angularVelocity) / 6);
    this.speedLabel.textContent = `${rpm} rpm`;

    requestAnimationFrame(() => this.loop());
  }
}

// Start app
new BambooCicadaApp();
