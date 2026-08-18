// 竹知了渲染器

import type { CicadaState } from './physics';

export class BambooCicadaRenderer {
  private ctx: CanvasRenderingContext2D;
  private centerX: number;
  private centerY: number;

  constructor(ctx: CanvasRenderingContext2D, centerX: number, centerY: number) {
    this.ctx = ctx;
    this.centerX = centerX;
    this.centerY = centerY;
  }

  render(state: CicadaState) {
    const ctx = this.ctx;

    // 绘制松香线
    this.drawRope(state);

    // 绘制甩杆和珠子
    this.drawPole(state);

    // 绘制竹知了主体
    this.drawCicadaBody(state);
  }

  private drawRope(state: CicadaState) {
    const ctx = this.ctx;

    ctx.save();
    ctx.strokeStyle = '#D4C5A0';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);

    // 如果绳子张紧，画直线；否则画弧线
    if (state.isTaut) {
      ctx.beginPath();
      ctx.moveTo(state.anchorX, state.anchorY);
      ctx.lineTo(state.bodyX, state.bodyY);
      ctx.stroke();
    } else {
      // 松弛状态，画下垂的曲线
      const midX = (state.anchorX + state.bodyX) / 2;
      const midY = (state.anchorY + state.bodyY) / 2 + 30;

      ctx.beginPath();
      ctx.moveTo(state.anchorX, state.anchorY);
      ctx.quadraticCurveTo(midX, midY, state.bodyX, state.bodyY);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawPole(state: CicadaState) {
    const ctx = this.ctx;
    const poleLength = 60;

    // 计算甩杆方向（朝向竹筒的反方向）
    const dx = state.bodyX - state.anchorX;
    const dy = state.bodyY - state.anchorY;
    const angle = Math.atan2(dy, dx);

    const poleEndX = state.anchorX - Math.cos(angle) * poleLength;
    const poleEndY = state.anchorY - Math.sin(angle) * poleLength;

    ctx.save();

    // 绘制木杆
    ctx.strokeStyle = '#8B6F47';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(state.anchorX, state.anchorY);
    ctx.lineTo(poleEndX, poleEndY);
    ctx.stroke();

    // 绘制珠子装饰（红珠-琥珀珠-红珠）
    const beads = [
      { ratio: 0.3, color: '#C63F3F', size: 8 },
      { ratio: 0.5, color: '#D4A059', size: 10 },
      { ratio: 0.7, color: '#C63F3F', size: 8 },
    ];

    beads.forEach((bead) => {
      const beadX = state.anchorX + (poleEndX - state.anchorX) * bead.ratio;
      const beadY = state.anchorY + (poleEndY - state.anchorY) * bead.ratio;

      ctx.fillStyle = bead.color;
      ctx.beginPath();
      ctx.arc(beadX, beadY, bead.size, 0, Math.PI * 2);
      ctx.fill();

      // 高光
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(beadX - 2, beadY - 2, bead.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // 顶部球
    ctx.fillStyle = '#C63F3F';
    ctx.beginPath();
    ctx.arc(poleEndX, poleEndY, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(poleEndX - 3, poleEndY - 3, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawCicadaBody(state: CicadaState) {
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(state.bodyX, state.bodyY);

    // 根据速度旋转竹筒，产生动感
    const rotationSpeed = state.omega * 0.1;
    ctx.rotate(state.ropeAngle + rotationSpeed);

    // 竹翅膀（两侧对称）
    this.drawWings();

    // 竹筒身
    this.drawBambooBody();

    // 红色箍圈（顶部）
    this.drawRedRing();

    // 竹膜（底部，半透明）
    this.drawMembrane();

    ctx.restore();
  }

  private drawWings() {
    const ctx = this.ctx;

    const wingWidth = 35;
    const wingHeight = 100;
    const wingOffsetY = -10;

    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 25, wingOffsetY);
      ctx.rotate(side * 0.15);

      // 竹片渐变
      const gradient = ctx.createLinearGradient(0, 0, 0, wingHeight);
      gradient.addColorStop(0, '#D4C5A0');
      gradient.addColorStop(0.5, '#E8DCC8');
      gradient.addColorStop(1, '#C4B59A');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(0, wingHeight / 2, wingWidth / 2, wingHeight / 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // 竹纹
      ctx.strokeStyle = 'rgba(139, 111, 71, 0.3)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        const y = (wingHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(-wingWidth / 2 + 5, y);
        ctx.lineTo(wingWidth / 2 - 5, y);
        ctx.stroke();
      }

      ctx.restore();
    });
  }

  private drawBambooBody() {
    const ctx = this.ctx;

    const bodyWidth = 40;
    const bodyHeight = 80;

    // 竹筒渐变
    const gradient = ctx.createLinearGradient(-bodyWidth / 2, 0, bodyWidth / 2, 0);
    gradient.addColorStop(0, '#A89068');
    gradient.addColorStop(0.5, '#D4C5A0');
    gradient.addColorStop(1, '#A89068');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(-bodyWidth / 2, -bodyHeight / 2, bodyWidth, bodyHeight, 5);
    ctx.fill();

    // 竹节阴影
    ctx.fillStyle = 'rgba(139, 111, 71, 0.2)';
    [-20, 0, 20].forEach((y) => {
      ctx.fillRect(-bodyWidth / 2, y - 2, bodyWidth, 4);
    });

    // 边缘高光
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-bodyWidth / 2 + 2, -bodyHeight / 2 + 2, bodyWidth - 4, bodyHeight - 4, 5);
    ctx.stroke();
  }

  private drawRedRing() {
    const ctx = this.ctx;

    const ringY = -40;
    const ringWidth = 45;
    const ringHeight = 8;

    // 红色箍圈
    ctx.fillStyle = '#C63F3F';
    ctx.beginPath();
    ctx.ellipse(0, ringY, ringWidth / 2, ringHeight / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 高光
    ctx.fillStyle = 'rgba(255, 100, 100, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-5, ringY - 2, ringWidth / 3, ringHeight / 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawMembrane() {
    const ctx = this.ctx;

    const membraneY = 40;
    const membraneRadius = 18;

    // 竹膜（米黄色半透明）
    const gradient = ctx.createRadialGradient(0, membraneY, 0, 0, membraneY, membraneRadius);
    gradient.addColorStop(0, 'rgba(245, 235, 210, 0.9)');
    gradient.addColorStop(1, 'rgba(230, 215, 180, 0.7)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, membraneY, membraneRadius, 0, Math.PI * 2);
    ctx.fill();

    // 膜的褶皱纹理
    ctx.strokeStyle = 'rgba(200, 180, 150, 0.4)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i;
      const x = Math.cos(angle) * membraneRadius * 0.7;
      const y = membraneY + Math.sin(angle) * membraneRadius * 0.7;
      ctx.beginPath();
      ctx.moveTo(0, membraneY);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    // 中心连接点（松香线连接处）
    ctx.fillStyle = '#8B6F47';
    ctx.beginPath();
    ctx.arc(0, membraneY, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
