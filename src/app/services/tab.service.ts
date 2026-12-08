import { Injectable, signal } from '@angular/core';

export type AppTab = 'home' | 'about' | 'projects' | 'profile' | 'support';

const PATHS: Record<AppTab, string> = {
  home: '',
  about: 'about',
  projects: 'projects',
  profile: 'profile',
  support: 'support',
};

@Injectable({ providedIn: 'root' })
export class TabService {
  private readonly basePath = new URL(document.baseURI).pathname.replace(/\/$/, '');
  readonly currentTab = signal<AppTab>(this.readTabFromPath());

  href(tab: AppTab): string {
    return `${this.basePath}/${PATHS[tab]}`;
  }

  navigate(event: MouseEvent, tab: AppTab): true | undefined {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    if (this.currentTab() !== tab || location.pathname !== this.href(tab) || location.hash) {
      history.pushState(null, '', this.href(tab));
      this.currentTab.set(tab);
    }
    document.getElementById('main-content')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
    return true;
  }

  syncFromUrl(): void {
    this.currentTab.set(this.readTabFromPath());
  }

  private readTabFromPath(): AppTab {
    const path = location.pathname.slice(this.basePath.length).replace(/^\/|\/$/g, '');
    return (Object.keys(PATHS) as AppTab[]).find((tab) => PATHS[tab] === path) ?? 'home';
  }
}
