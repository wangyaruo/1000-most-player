// 竹知了物理引擎：绳系质点模型

export interface CicadaState {
  // 甩杆锚点位置
  anchorX: number;
  anchorY: number;

  // 竹筒质点位置
  bodyX: number;
  bodyY: number;

  // 绳子角度（相对于垂直向下）
  ropeAngle: number;

  // 角速度（弧度/秒）
  omega: number;

  // 绳子是否张紧
  isTaut: boolean;

  // 转速（圈/秒）
  rpm: number;
}

export class PhysicsEngine {
  private centerX: number;
  private centerY: number;

  // 状态变量
  private anchorX: number;
  private anchorY: number;
  private bodyX: number;
  private bodyY: number;
  private velocityX = 0;
  private velocityY = 0;

  // 物理参数
  private readonly ropeLength = 180; // 绳长
  private readonly gravity = 800; // 重力加速度
  private readonly damping = 0.98; // 阻尼系数
  private readonly mass = 1; // 质量

  // 角速度追踪
  private lastAngle = 0;
  private omega = 0; // 角速度（弧度/秒）
  private omegaHistory: number[] = [];
  private readonly omegaHistorySize = 10;

  // 统计
  private waCount = 0;
  private lastRevolutionTime = 0;
  private totalAngle = 0;

  constructor(centerX: number, centerY: number) {
    this.centerX = centerX;
    this.centerY = centerY;

    // 初始化：竹筒在锚点正下方
    this.anchorX = centerX;
    this.anchorY = centerY - 100;
    this.bodyX = this.anchorX;
    this.bodyY = this.anchorY + this.ropeLength;

    this.lastAngle = Math.PI; // 初始角度向下
  }

  updateFromMouse(mouseX: number, mouseY: number) {
    this.anchorX = mouseX;
    this.anchorY = mouseY;
  }

  update(dt: number) {
    // 使用固定步长积分，确保稳定性
    const subSteps = 4;
    const subDt = dt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      this.updateStep(subDt);
    }

    // 更新角速度
    this.updateAngularVelocity(dt);

    // 统计圈数
    this.updateWaCount();
  }

  private updateStep(dt: number) {
    // 计算绳子方向和距离
    const dx = this.bodyX - this.anchorX;
    const dy = this.bodyY - this.anchorY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // 施加重力
    const forceY = this.gravity * this.mass;

    // 绳子张力（只拉不推）
    let tensionX = 0;
    let tensionY = 0;

    if (distance > this.ropeLength) {
      // 绳子超过长度，施加向心力
      const tension = ((distance - this.ropeLength) / this.ropeLength) * 5000;
      const nx = dx / distance;
      const ny = dy / distance;
      tensionX = -tension * nx;
      tensionY = -tension * ny;
    }

    // 空气阻力
    const dragCoeff = 0.8;
    const dragX = -this.velocityX * dragCoeff;
    const dragY = -this.velocityY * dragCoeff;

    // 总力
    const totalForceX = tensionX + dragX;
    const totalForceY = forceY + tensionY + dragY;

    // 加速度
    const ax = totalForceX / this.mass;
    const ay = totalForceY / this.mass;

    // 更新速度和位置
    this.velocityX += ax * dt;
    this.velocityY += ay * dt;

    // 应用阻尼
    this.velocityX *= this.damping;
    this.velocityY *= this.damping;

    this.bodyX += this.velocityX * dt;
    this.bodyY += this.velocityY * dt;

    // 限制在画布范围内
    const margin = 50;
    this.bodyX = Math.max(margin, Math.min(this.bodyX, 800 - margin));
    this.bodyY = Math.max(margin, Math.min(this.bodyY, 600 - margin));
  }

  private updateAngularVelocity(dt: number) {
    const dx = this.bodyX - this.anchorX;
    const dy = this.bodyY - this.anchorY;
    const currentAngle = Math.atan2(dy, dx);

    // 计算角度变化（处理 -π 到 π 的跳变）
    let deltaAngle = currentAngle - this.lastAngle;
    if (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
    if (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;

    // 累计总角度（用于统计圈数）
    this.totalAngle += deltaAngle;

    // 角速度（弧度/秒）
    const instantOmega = deltaAngle / dt;

    // 平滑角速度（移动平均）
    this.omegaHistory.push(instantOmega);
    if (this.omegaHistory.length > this.omegaHistorySize) {
      this.omegaHistory.shift();
    }

    this.omega =
      this.omegaHistory.reduce((sum, v) => sum + v, 0) / this.omegaHistory.length;

    this.lastAngle = currentAngle;
  }

  private updateWaCount() {
    // 每转一圈算一个"哇"
    const revolutions = Math.abs(this.totalAngle) / (2 * Math.PI);
    const currentRevolutions = Math.floor(revolutions);

    if (currentRevolutions > this.waCount) {
      this.waCount = currentRevolutions;
    }
  }

  getState(): CicadaState {
    const dx = this.bodyX - this.anchorX;
    const dy = this.bodyY - this.anchorY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const ropeAngle = Math.atan2(dy, dx);
    const rpm = Math.abs(this.omega) / (2 * Math.PI); // 圈/秒

    return {
      anchorX: this.anchorX,
      anchorY: this.anchorY,
      bodyX: this.bodyX,
      bodyY: this.bodyY,
      ropeAngle,
      omega: this.omega,
      isTaut: distance > this.ropeLength * 0.95,
      rpm,
    };
  }

  getAngularVelocity(): number {
    return Math.abs(this.omega);
  }

  getWaCount(): number {
    return this.waCount;
  }

  reset() {
    this.bodyX = this.anchorX;
    this.bodyY = this.anchorY + this.ropeLength;
    this.velocityX = 0;
    this.velocityY = 0;
    this.omega = 0;
    this.omegaHistory = [];
    this.waCount = 0;
    this.totalAngle = 0;
    this.lastAngle = Math.PI;
  }
}
