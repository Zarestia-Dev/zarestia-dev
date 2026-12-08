import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { GITHUB_REPO_IDS } from '../constants/github.constants';
import snapshot from './github-repos.snapshot.json';

interface RepositoryResponse {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  archived: boolean;
  fork: boolean;
  language: string | null;
  pushed_at: string | null;
  license: { spdx_id: string } | null;
  topics: string[];
}

// The project and profile views use different portions of GitHub's REST response.
export interface GitHubRepo {
  id: number;
  name: string;
  description: string;
  url: string;
  homepage: string | null;
  stars: number;
  isArchived: boolean;
  isFork: boolean;
  language: string | null;
  pushedAt: string | null;
  license: string | null;
  topics: string[];
}

interface GitHubProfile {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  blog: string | null;
  location: string | null;
  followers: number;
  public_repos: number;
}

const FEATURED_REPO_IDS = [
  GITHUB_REPO_IDS.rcloneManager,
  GITHUB_REPO_IDS.rcman,
  GITHUB_REPO_IDS.rcloneManagerWebsite,
] as const;

const CACHE_KEY = `zarestia-github-repos:v3:${environment.githubOrgId}`;
const LEGACY_CACHE_KEY = 'zarestia-github-repos:v2:Zarestia-Dev';
const LANGUAGE_COLORS: Readonly<Record<string, string>> = {
  Rust: '#c16f3e', TypeScript: '#3178c6', JavaScript: '#ba9c22', SCSS: '#c6538c',
  PowerShell: '#31829b', Ruby: '#a53851', HTML: '#cf5f43', Shell: '#60913a',
  CSS: '#7757b2', Python: '#3572a5', Go: '#05889e',
};

export function languageColor(name: string): string {
  return LANGUAGE_COLORS[name] ?? '#66816a';
}

function asRepository(repo: RepositoryResponse): GitHubRepo {
  return {
    id: repo.id,
    name: repo.name,
    description: repo.description ?? '',
    url: repo.html_url,
    homepage: repo.homepage,
    stars: repo.stargazers_count,
    isArchived: repo.archived,
    isFork: repo.fork,
    language: repo.language,
    pushedAt: repo.pushed_at,
    license: repo.license?.spdx_id === 'NOASSERTION' ? null : (repo.license?.spdx_id ?? null),
    topics: repo.topics ?? [],
  };
}

@Injectable({ providedIn: 'root' })
export class GithubService {
  private readonly http = inject(HttpClient);
  private readonly repositoryData = signal(this.readRepositories());
  private repositoryRequest?: Promise<boolean>;
  private profileRequest?: Promise<void>;

  readonly repos = this.repositoryData.asReadonly();
  readonly featured = computed(() => FEATURED_REPO_IDS.flatMap((id) => {
    const repo = this.repos().find((item) => item.id === id && !item.isArchived && !item.isFork);
    return repo ? [repo] : [];
  }));
  readonly syncing = signal(true);
  readonly liveError = signal(false);
  readonly profile = signal<GitHubProfile | null>(null);
  readonly profileLoading = signal(true);
  readonly profileError = signal(false);
  readonly languageLoading = signal(true);
  readonly languages = signal<{ name: string; percent: number; color: string }[]>([]);

  constructor() {
    void this.refreshRepositories();
  }

  refreshRepositories(): Promise<boolean> {
    this.repositoryRequest ??= this.fetchRepositories().finally(() => {
      this.repositoryRequest = undefined;
    });
    return this.repositoryRequest;
  }

  loadProfile(): Promise<void> {
    this.profileRequest ??= this.fetchProfile().finally(() => {
      this.profileRequest = undefined;
    });
    return this.profileRequest;
  }

  private async fetchRepositories(): Promise<boolean> {
    this.syncing.set(true);
    this.liveError.set(false);
    try {
      const repos: RepositoryResponse[] = [];
      let batch: RepositoryResponse[];
      let page = 1;
      do {
        batch = await this.get<RepositoryResponse[]>(
          `/organizations/${environment.githubOrgId}/repos?type=public&per_page=100&page=${page}`,
        );
        repos.push(...batch);
        page++;
      } while (batch.length === 100);
      this.repositoryData.set(repos.map(asRepository));
      this.cacheRepositories(repos);
      return true;
    } catch {
      this.liveError.set(true);
      return false;
    } finally {
      this.syncing.set(false);
    }
  }

  private async fetchProfile(): Promise<void> {
    this.profileLoading.set(true);
    this.profileError.set(false);
    this.languageLoading.set(true);

    const profile = this.get<GitHubProfile>(`/user/${environment.githubUserId}`)
      .then((data) => this.profile.set(data))
      .catch(() => this.profileError.set(true))
      .finally(() => this.profileLoading.set(false));

    const languages = this.fetchLanguages().finally(() => this.languageLoading.set(false));
    await Promise.all([profile, languages]);
  }

  private async fetchLanguages(): Promise<void> {
    await this.refreshRepositories();
    const totals = new Map<string, number>();
    const data = await Promise.allSettled(this.featured().map((repo) =>
      this.get<Record<string, number>>(`/repositories/${repo.id}/languages`),
    ));
    for (const response of data) {
      if (response.status === 'fulfilled') {
        for (const [name, bytes] of Object.entries(response.value)) {
          totals.set(name, (totals.get(name) ?? 0) + bytes);
        }
      }
    }
    const total = [...totals.values()].reduce((sum, bytes) => sum + bytes, 0);
    this.languages.set(total === 0 ? [] : [...totals]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, bytes]) => ({ name, percent: bytes / total * 100, color: languageColor(name) })));
  }

  private async get<T>(path: string): Promise<T> {
    const proxy = environment.githubProxyUrl.replace(/\/$/, '');
    try {
      return await firstValueFrom(this.http.get<T>(`${proxy}/api/github${path}`).pipe(timeout(4500)));
    } catch {
      return firstValueFrom(this.http.get<T>(`https://api.github.com${path}`).pipe(timeout(4500)));
    }
  }

  private readRepositories(): GitHubRepo[] {
    for (const key of [CACHE_KEY, LEGACY_CACHE_KEY]) {
      try {
        const stored = localStorage.getItem(key);
        if (stored === null) continue;
        const cached = JSON.parse(stored) as RepositoryResponse[];
        if (Array.isArray(cached) && cached.every(repo => Number.isSafeInteger(repo?.id) && repo.id > 0)) {
          return cached.map(asRepository);
        }
      } catch {
        // An unavailable or malformed cache falls through to the next source.
      }
    }
    return snapshot.map(asRepository);
  }

  private cacheRepositories(repos: RepositoryResponse[]): void {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(repos));
    } catch {
      // The current data remains available even when storage is full.
    }
  }
}
