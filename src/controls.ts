export class Controls {
  private muteBtn: HTMLButtonElement;
  private volumeBtn: HTMLButtonElement;
  private helpBtn: HTMLButtonElement;
  private onMuteToggle?: (muted: boolean) => void;
  private onVolumeChange?: (volume: number) => void;

  constructor(private container: HTMLElement) {
    this.muteBtn = this.createButton('mute', '🔊', '静音');
    this.volumeBtn = this.createButton('volume', '🔉', '音量');
    this.helpBtn = this.createButton('help', '❓', '帮助');

    this.muteBtn.addEventListener('click', () => this.toggleMute());
    this.volumeBtn.addEventListener('click', () => this.cycleVolume());
    this.helpBtn.addEventListener('click', () => this.showHelp());

    this.render();
  }

  private createButton(id: string, icon: string, label: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = `control-btn control-btn-${id}`;
    btn.textContent = icon;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    return btn;
  }

  private render() {
    const wrapper = document.createElement('div');
    wrapper.className = 'controls';
    wrapper.appendChild(this.muteBtn);
    wrapper.appendChild(this.volumeBtn);
    wrapper.appendChild(this.helpBtn);
    this.container.appendChild(wrapper);
  }

  private toggleMute() {
    const isMuted = this.muteBtn.textContent === '🔇';
    this.muteBtn.textContent = isMuted ? '🔊' : '🔇';
    this.onMuteToggle?.(!isMuted);
  }

  private cycleVolume() {
    const levels = ['🔈', '🔉', '🔊'];
    const current = this.volumeBtn.textContent!;
    const index = levels.indexOf(current);
    const next = levels[(index + 1) % levels.length];
    this.volumeBtn.textContent = next;

    const volumes = [0.3, 0.7, 1.0];
    this.onVolumeChange?.(volumes[(index + 1) % volumes.length]);
  }

  private showHelp() {
    const helpText = `
竹知了玩法：

🖱️ 拖动手柄旋转竹筒
🎵 转速越快，蝉鸣越响
⌨️ 左右方向键控制旋转
␣ 空格键开始/停止

声音原理：
竹筒旋转 → 棉线摩擦 → 纸膜振动 → 发出蝉鸣
    `.trim();

    alert(helpText);
  }

  setMuteToggleHandler(handler: (muted: boolean) => void) {
    this.onMuteToggle = handler;
  }

  setVolumeChangeHandler(handler: (volume: number) => void) {
    this.onVolumeChange = handler;
  }

  updateMuteButton(muted: boolean) {
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
  }
}
