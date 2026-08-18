export type ToyState = {
  angle: number;
  angularVelocity: number;
  isDragging: boolean;
  isMuted: boolean;
  volume: number;
  reducedMotion: boolean;
  lastTime: number;
};

export type CicadaStatus = 'idle' | 'light' | 'normal' | 'intense';

export function createInitialState(): ToyState {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    angle: 0,
    angularVelocity: 0,
    isDragging: false,
    isMuted: false,
    volume: 0.7,
    reducedMotion,
    lastTime: performance.now(),
  };
}

export function getStatus(speed: number): CicadaStatus {
  const absSpeed = Math.abs(speed);
  if (absSpeed < 50) return 'idle';
  if (absSpeed < 300) return 'light';
  if (absSpeed < 800) return 'normal';
  return 'intense';
}

export function getStatusLabel(status: CicadaStatus): string {
  switch (status) {
    case 'idle': return '待机';
    case 'light': return '轻鸣';
    case 'normal': return '蝉鸣';
    case 'intense': return '高速鸣叫';
  }
}
