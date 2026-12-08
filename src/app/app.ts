import { Component, inject, effect, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Navbar } from './components/navbar/navbar';
import { Footer } from './components/footer/footer';
import { Home } from './pages/home/home';
import { About } from './pages/about/about';
import { Projects } from './pages/projects/projects';
import { Profile } from './pages/profile/profile';
import { Support } from './pages/support/support';
import { TabService } from './services/tab.service';
import { TranslationService } from './services/translation.service';

@Component({
  selector: 'app-root',
  imports: [Navbar, Footer, Home, About, Projects, Profile, Support],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:popstate)': 'tabService.syncFromUrl()' },
})
export class App {
  protected readonly tabService = inject(TabService);
  protected readonly i18n = inject(TranslationService);

  constructor() {
    const title = inject(Title);
    effect(() => {
      const tab = this.tabService.currentTab();
      title.setTitle(tab === 'home'
        ? `Zarestia — ${this.i18n.t('brand.tagline')}`
        : `${this.i18n.t('nav.' + tab)} — Zarestia`);
    });
  }

  protected skipToContent(event: MouseEvent, content: HTMLElement): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    content.focus({ preventScroll: true });
    content.scrollIntoView({ block: 'start' });
  }
}
