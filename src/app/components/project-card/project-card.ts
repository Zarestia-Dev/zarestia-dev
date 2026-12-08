import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { GITHUB_REPO_IDS } from '../../constants/github.constants';
import { GitHubRepo, languageColor } from '../../services/github.service';
import { TranslationService } from '../../services/translation.service';

export type ProjectKind = 'tools' | 'web' | 'distribution' | 'other';

const PROJECT_DETAILS: Readonly<Partial<Record<number, { kind: ProjectKind; icon: string; description?: string }>>> = {
  [GITHUB_REPO_IDS.rcloneManager]: { kind: 'tools', icon: 'devices', description: 'rclone' },
  [GITHUB_REPO_IDS.rcman]: { kind: 'tools', icon: 'terminal', description: 'rcman' },
  [GITHUB_REPO_IDS.rcloneManagerWebsite]: { kind: 'web', icon: 'web', description: 'rcloneWeb' },
  [GITHUB_REPO_IDS.zarestiaDev]: { kind: 'web', icon: 'web', description: 'website' },
  [GITHUB_REPO_IDS.homebrewZarestia]: { kind: 'distribution', icon: 'inventory_2', description: 'homebrew' },
  [GITHUB_REPO_IDS.zarestiaChoco]: { kind: 'distribution', icon: 'inventory_2', description: 'choco' },
  [GITHUB_REPO_IDS.flathub]: { kind: 'distribution', icon: 'inventory_2' },
  [GITHUB_REPO_IDS.scoopExtras]: { kind: 'distribution', icon: 'inventory_2' },
  [GITHUB_REPO_IDS.wingetPkgs]: { kind: 'distribution', icon: 'inventory_2' },
};

function detailsFor(repo: GitHubRepo) {
  return PROJECT_DETAILS[repo.id] ?? { kind: 'other' as const, icon: 'code' };
}

export function projectKind(repo: GitHubRepo): ProjectKind {
  return detailsFor(repo).kind;
}

export function projectDescription(repo: GitHubRepo, i18n: TranslationService): string {
  const key = detailsFor(repo).description;
  return key ? i18n.t('repo.' + key) : repo.description;
}

@Component({
  selector: 'app-project-card',
  templateUrl: './project-card.html',
  styleUrl: './project-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectCard {
  protected readonly i18n = inject(TranslationService);
  readonly repo = input.required<GitHubRepo>();
  protected readonly details = computed(() => detailsFor(this.repo()));
  protected readonly color = computed(() => languageColor(this.repo().language ?? ''));
  protected readonly description = computed(() =>
    projectDescription(this.repo(), this.i18n) || this.i18n.t('projects.noDescription'),
  );
  protected readonly stars = computed(() => new Intl.NumberFormat(this.i18n.locale()).format(this.repo().stars));
  protected readonly safeHomepage = computed(() => {
    const value = this.repo().homepage;
    if (!value) return null;
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  });
}
