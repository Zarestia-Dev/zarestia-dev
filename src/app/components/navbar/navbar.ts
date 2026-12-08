import {
  afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, Injector, signal, viewChild,
} from '@angular/core';
import { GITHUB_ORG, NAV_LINKS } from '../../constants/navigation.constants';
import { AppTab, TabService } from '../../services/tab.service';
import { ThemeService } from '../../services/theme.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeFromKeyboard()', '(window:popstate)': 'menuOpen.set(false)' },
})
export class Navbar {
  protected readonly tabs = inject(TabService);
  protected readonly theme = inject(ThemeService);
  protected readonly i18n = inject(TranslationService);
  protected readonly navLinks = NAV_LINKS;
  protected readonly githubUrl = GITHUB_ORG;
  protected readonly menuOpen = signal(false);
  private readonly injector = inject(Injector);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly navigation = viewChild<ElementRef<HTMLElement>>('navigation');

  protected go(event: MouseEvent, tab: AppTab): void {
    if (this.tabs.navigate(event, tab)) this.menuOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    if (this.menuOpen()) {
      afterNextRender(() => {
        this.navigation()?.nativeElement.querySelector('a')?.focus();
      }, { injector: this.injector });
    }
  }

  protected closeFromKeyboard(): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.menuButton()?.nativeElement.focus();
  }
}
