import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MAINTAINER_GITHUB } from '../../constants/navigation.constants';
import { GithubService } from '../../services/github.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  protected readonly i18n = inject(TranslationService);
  protected readonly github = inject(GithubService);
  protected readonly githubUrl = computed(() => this.github.profile()?.html_url ?? MAINTAINER_GITHUB);
  protected readonly numbers = computed(() => new Intl.NumberFormat(this.i18n.locale()));
  protected readonly percents = computed(() => new Intl.NumberFormat(this.i18n.locale(), {
    style: 'percent', maximumFractionDigits: 1,
  }));
  protected readonly website = computed(() => {
    const blog = this.github.profile()?.blog?.trim();
    if (!blog) return null;
    try {
      const url = new URL(blog.includes('://') ? blog : `https://${blog}`);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  });

  constructor() {
    void this.github.loadProfile();
  }
}
