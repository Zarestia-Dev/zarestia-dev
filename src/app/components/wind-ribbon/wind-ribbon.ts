import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, viewChild,
} from '@angular/core';
import { ThemeService } from '../../services/theme.service';

const WIDTH = 680;
const HEIGHT = 460;
const CYCLE_MS = 8200;
const STRANDS = 31;

type RibbonColors = readonly [lavender: string, middle: string, green: string];

@Component({
  selector: 'app-wind-ribbon',
  template: '<canvas #art></canvas>',
  styles: `
    :host {
      display: block;
      aspect-ratio: 1.42;
      pointer-events: none;
    }
    canvas { display: block; width: 100%; height: 100%; }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WindRibbon {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('art');
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private repaint?: () => void;

  constructor() {
    afterNextRender(() => this.setup());
    effect(() => {
      this.theme.resolved();
      this.repaint?.();
    });
  }

  private setup(): void {
    const canvas = this.canvas().nativeElement;
    const context = canvas.getContext('2d');
    if (!context) return;

    const styles = getComputedStyle(canvas);
    const lavender = styles.getPropertyValue('--tia-lavender').trim();
    const green = styles.getPropertyValue('--tia-green').trim();
    const palette = {
      light: [lavender, styles.getPropertyValue('--tia-collar').trim(), green],
      dark: [lavender, styles.getPropertyValue('--tia-lime').trim(), green],
    } as const;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let phase: number | null = null;
    let frameId: number | undefined;
    let visible = false;

    this.repaint = () => this.draw(context, phase, palette[this.theme.resolved()]);

    const resize = (): void => {
      const { width, height } = canvas.getBoundingClientRect();
      const limit = Number(getComputedStyle(canvas).getPropertyValue('--wind-pixel-ratio-limit')) || 2;
      const pixelRatio = Math.min(devicePixelRatio || 1, limit);
      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      this.repaint?.();
    };

    const frame = (now: number): void => {
      phase = (now % CYCLE_MS) / CYCLE_MS * 2 * Math.PI;
      this.repaint?.();
      frameId = requestAnimationFrame(frame);
    };

    const stop = (): void => {
      if (frameId === undefined) return;
      cancelAnimationFrame(frameId);
      frameId = undefined;
    };

    const syncAnimation = (): void => {
      if (visible && !reducedMotion.matches) {
        frameId ??= requestAnimationFrame(frame);
      } else {
        stop();
        if (reducedMotion.matches && phase !== null) {
          phase = null;
          this.repaint?.();
        }
      }
    };

    const sizeObserver = new ResizeObserver(resize);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAnimation();
    });
    sizeObserver.observe(canvas);
    visibilityObserver.observe(canvas);
    reducedMotion.addEventListener('change', syncAnimation);
    resize();

    this.destroyRef.onDestroy(() => {
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      stop();
      reducedMotion.removeEventListener('change', syncAnimation);
    });
  }

  private draw(context: CanvasRenderingContext2D, phase: number | null, [lavender, middle, green]: RibbonColors): void {
    const { width, height } = context.canvas;
    context.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
    context.clearRect(0, 0, WIDTH, HEIGHT);

    const gradient = context.createLinearGradient(0, 340, WIDTH, 130);
    gradient.addColorStop(0, `${lavender}00`);
    gradient.addColorStop(.24, lavender);
    gradient.addColorStop(.47, middle);
    gradient.addColorStop(.78, green);
    gradient.addColorStop(1, `${green}00`);
    context.strokeStyle = gradient;

    for (let index = 0; index < STRANDS; index++) {
      const spread = index / (STRANDS - 1) * 2 - 1;
      const crest = phase === null ? 0 : 16 * Math.sin(phase - spread * 1.4);
      const trough = phase === null ? 0 : 13 * Math.sin(phase - 1.9 - spread * 1.4);
      context.globalAlpha = .39 + .39 * Math.sin(index * .84) ** 2;
      context.lineWidth = index % 7 === 0 ? 1.75 : .98;
      context.beginPath();
      context.moveTo(-23, 334 + spread * 30);
      context.bezierCurveTo(
        116, 439 + spread * 103, 130, 111 + spread * 119 + crest, 270, 130 + spread * 76 + crest,
      );
      context.bezierCurveTo(
        369, 145 + spread * 69 + crest, 356, 295 + spread * 53 + trough, 451, 276 + spread * 38 + trough,
      );
      context.bezierCurveTo(
        535, 259 + spread * 24 + trough, 598, 155 + spread * 58, 702, 83 + spread * 49,
      );
      context.stroke();
    }
    context.globalAlpha = 1;
  }
}
