import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ProjectCard, projectDescription, projectKind } from '../../components/project-card/project-card';
import { GITHUB_REPOS } from '../../constants/navigation.constants';
import { GithubService } from '../../services/github.service';
import { TranslationService } from '../../services/translation.service';

const STATUSES = ['originals', 'all', 'forks', 'archived'] as const;
const KINDS = ['all', 'tools', 'web', 'distribution', 'other'] as const;
const SORTS = ['stars', 'recent', 'name'] as const;

function normalizeSearch(value: string): string {
  return value.normalize('NFKD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC').toLowerCase().replace(/ı/g, 'i');
}

@Component({
  selector: 'app-projects',
  imports: [ProjectCard],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:popstate)': 'readFilters()' },
})
export class Projects {
  protected readonly i18n = inject(TranslationService);
  protected readonly github = inject(GithubService);
  protected readonly githubUrl = GITHUB_REPOS;
  protected readonly statuses = STATUSES;
  protected readonly kinds = KINDS;
  protected readonly sorts = SORTS;

  protected readonly status = signal<string>(STATUSES[0]);
  protected readonly kind = signal<string>(KINDS[0]);
  protected readonly sort = signal<string>(SORTS[0]);
  protected readonly language = signal('');
  protected readonly query = signal('');

  protected readonly languages = computed(() => [...new Set(this.github.repos().flatMap((repo) =>
    repo.language ? [repo.language] : [],
  ))].sort((a, b) => a.localeCompare(b)));

  protected readonly hasFilters = computed(() =>
    this.status() !== STATUSES[0] || this.kind() !== KINDS[0] ||
    this.sort() !== SORTS[0] || !!this.language() || !!this.query().trim(),
  );

  protected readonly results = computed(() => {
    const status = this.status();
    const kind = this.kind();
    const language = this.language();
    const tokens = normalizeSearch(this.query()).trim().split(/\s+/).filter(Boolean);
    const sort = this.sort();
    const collator = new Intl.Collator(this.i18n.locale());

    return this.github.repos().filter((repo) => {
      if (status === 'originals' && (repo.isFork || repo.isArchived)) return false;
      if (status === 'forks' && !repo.isFork) return false;
      if (status === 'archived' && !repo.isArchived) return false;
      if (kind !== 'all' && projectKind(repo) !== kind) return false;
      if (language && repo.language !== language) return false;

      const haystack = normalizeSearch(
        [repo.name, repo.description, projectDescription(repo, this.i18n), repo.language, ...repo.topics].join(' '),
      );
      return tokens.every((token) => haystack.includes(token));
    }).sort((a, b) => {
      const byName = collator.compare(a.name, b.name);
      if (sort === 'recent') return (b.pushedAt ?? '').localeCompare(a.pushedAt ?? '') || byName;
      if (sort === 'name') return byName;
      return b.stars - a.stars || byName;
    });
  });

  constructor() {
    this.readFilters();
  }

  protected readFilters(): void {
    const params = new URLSearchParams(location.search);
    this.status.set(STATUSES.find((value) => value === params.get('status')) ?? STATUSES[0]);
    this.kind.set(KINDS.find((value) => value === params.get('kind')) ?? KINDS[0]);
    this.sort.set(SORTS.find((value) => value === params.get('sort')) ?? SORTS[0]);
    this.language.set(params.get('language') ?? '');
    this.query.set(params.get('q') ?? '');
  }

  protected reset(): void {
    this.status.set(STATUSES[0]);
    this.kind.set(KINDS[0]);
    this.sort.set(SORTS[0]);
    this.language.set('');
    this.query.set('');
    this.updateUrl();
  }

  protected updateUrl(): void {
    const url = new URL(location.href);
    const values = {
      status: this.status() === STATUSES[0] ? '' : this.status(),
      kind: this.kind() === KINDS[0] ? '' : this.kind(),
      sort: this.sort() === SORTS[0] ? '' : this.sort(),
      language: this.language(),
      q: this.query().trim(),
    };
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
  }
}
