import './style.css';
import { BambooCicadaRenderer } from './renderer';
import { PhysicsEngine } from './physics';
import { CicadaSoundEngine } from './sound';

class BambooCicadaApp {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: BambooCicadaRenderer;
  private physics: PhysicsEngine;
  private sound: CicadaSoundEngine;

  private isDragging = false;
  private lastMousePos: { x: number; y: number } | null = null;
  private isMuted = false;
  private volume = 0.7;
  private autoMode = false;
  private autoAngle = 0;

  constructor() {
    this.canvas = document.querySelector<HTMLCanvasElement>('#canvas')!;
    this.ctx = this.canvas.getContext('2d')!;

    this.setupCanvas();

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    this.renderer = new BambooCicadaRenderer(this.ctx, centerX, centerY);
    this.physics = new PhysicsEngine(centerX, centerY);
    this.sound = new CicadaSoundEngine();

    this.setupControls();
    this.setupEventListeners();
    this.animate();
  }

  private setupCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;

    this.ctx.scale(dpr, dpr);
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
  }

  private setupControls() {
    const muteBtn = document.querySelector<HTMLButtonElement>('#muteBtn')!;
    const volumeSlider = document.querySelector<HTMLInputElement>('#volumeSlider')!;
    const autoBtn = document.querySelector<HTMLButtonElement>('#autoBtn')!;
    const resetBtn = document.querySelector<HTMLButtonElement>('#resetBtn')!;
    const waCounter = document.querySelector<HTMLSpanElement>('#waCounter')!;

    muteBtn.addEventListener('click', () => {
      this.isMuted = !this.isMuted;
      muteBtn.textContent = this.isMuted ? '🔇' : '🔊';
    });

    volumeSlider.addEventListener('input', () => {
      this.volume = parseFloat(volumeSlider.value);
    });

    autoBtn.addEventListener('click', () => {
      this.autoMode = !this.autoMode;
      autoBtn.textContent = this.autoMode ? '⏸ 停止' : '▶️ 自动甩';
      if (this.autoMode) {
        this.isDragging = false;
      }
    });

    resetBtn.addEventListener('click', () => {
      this.physics.reset();
      waCounter.textContent = '0';
    });

    // 空格键切换自动模式
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        autoBtn.click();
      }
    });
  }

  private setupEventListeners() {
    // 鼠标事件
    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.autoMode) {
        this.isDragging = true;
        const rect = this.canvas.getBoundingClientRect();
        this.lastMousePos = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
        this.sound.start();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isDragging && this.lastMousePos) {
        const rect = this.canvas.getBoundingClientRect();
        const currentPos = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };

        this.physics.updateFromMouse(currentPos.x, currentPos.y);
        this.lastMousePos = currentPos;
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
      this.lastMousePos = null;
    });

    // 触屏事件
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.autoMode) {
        e.preventDefault();
        this.isDragging = true;
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        this.lastMousePos = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top
        };
        this.sound.start();
      }
    });

    this.canvas.addEventListener('touchmove', (e) => {
      if (this.isDragging) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const currentPos = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top
        };

        this.physics.updateFromMouse(currentPos.x, currentPos.y);
        this.lastMousePos = currentPos;
      }
    });

    this.canvas.addEventListener('touchend', () => {
      this.isDragging = false;
      this.lastMousePos = null;
    });
  }

  private animate = () => {
    // 自动模式
    if (this.autoMode) {
      this.autoAngle += 0.08; // 自动转速
      const radius = 120;
      const anchorX = this.canvas.width / 2 + Math.cos(this.autoAngle) * radius;
      const anchorY = this.canvas.height / 2 + Math.sin(this.autoAngle) * radius;
      this.physics.updateFromMouse(anchorX, anchorY);
    }

    // 物理更新
    this.physics.update(1 / 60);

    // 声音更新
    const omega = this.physics.getAngularVelocity();
    this.sound.update(omega, this.isMuted, this.volume);

    // 渲染
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const state = this.physics.getState();
    this.renderer.render(state);

    // 更新哇数统计
    if (!this.autoMode) {
      const waCount = this.physics.getWaCount();
      document.querySelector<HTMLSpanElement>('#waCounter')!.textContent =
        waCount.toString();
    }

    requestAnimationFrame(this.animate);
  };
}

// 启动应用
new BambooCicadaApp();
