import type { ToyState } from './app-state';

const KEYBOARD_SPEED = 400;

export class AccessibilityHandler {
  constructor(private state: ToyState) {
    this.setupKeyboardControls();
    this.watchReducedMotion();
  }

  private setupKeyboardControls() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.state.angularVelocity = -KEYBOARD_SPEED;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.state.angularVelocity = KEYBOARD_SPEED;
      } else if (e.key === ' ') {
        e.preventDefault();
        if (Math.abs(this.state.angularVelocity) > 10) {
          this.state.angularVelocity = 0;
        } else {
          this.state.angularVelocity = KEYBOARD_SPEED;
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // Let natural damping slow it down
      }
    });
  }

  private watchReducedMotion() {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateMotion = (e: MediaQueryListEvent | MediaQueryList) => {
      this.state.reducedMotion = e.matches;
    };

    updateMotion(mediaQuery);
    mediaQuery.addEventListener('change', updateMotion);
  }
}
