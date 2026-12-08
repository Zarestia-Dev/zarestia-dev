import { test as base, expect } from '@playwright/test';

const organization = 'Zarestia-Dev';
const githubHosts = new Set(['api.github.com', 'github-proxy.hakanismail53.workers.dev']);
const reposPath = '/organizations/235151911/repos';
const profilePath = '/user/93117749';
const RCLONE_MANAGER_ID = 973502326;
const RCLONE_WEBSITE_ID = 1068963156;
const RCMAN_ID = 1123104843;
let nextFixtureId = 2_000_000_000;

export function repository(name, fields = {}) {
  return {
    id: nextFixtureId++,
    name,
    full_name: `${organization}/${name}`,
    html_url: `https://github.com/${organization}/${name}`,
    description: null,
    homepage: null,
    stargazers_count: 0,
    forks_count: 0,
    archived: false,
    fork: false,
    language: null,
    pushed_at: null,
    license: null,
    topics: [],
    ...fields,
  };
}

const repositories = [
  repository('rclone-manager', {
    id: RCLONE_MANAGER_ID,
    description: 'Manage Rclone remotes',
    homepage: 'https://example.com/rclone-manager/',
    language: 'TypeScript',
    stargazers_count: 1_200,
    pushed_at: '2026-02-16T00:00:00Z',
    license: { spdx_id: 'MIT' },
  }),
  repository('rcman', {
    id: RCMAN_ID,
    description: 'Settings management library',
    language: 'Rust',
    stargazers_count: 28,
    pushed_at: '2026-02-14T00:00:00Z',
  }),
  repository('rclone-manager-website', {
    id: RCLONE_WEBSITE_ID,
    description: 'Documentation site',
    language: 'HTML',
    stargazers_count: 9,
    pushed_at: '2026-02-12T00:00:00Z',
  }),
  repository('amber-kit', {
    description: 'Utility collection',
    topics: ['developer-tools'],
    language: 'Go',
    pushed_at: '2026-02-18T00:00:00Z',
  }),
  repository('upstream-fork', { fork: true, language: 'Rust' }),
  repository('old-tool', { archived: true }),
];

const profile = {
  id: 93117749,
  login: 'Hakanbaban53',
  name: 'Hakan İSMAİL',
  bio: 'Open-source maintainer',
  avatar_url: '/zarestia/logo-192.png',
  html_url: 'https://github.com/Hakanbaban53',
  blog: 'hakanismail.info',
  location: 'Türkiye',
  followers: 1_234,
  public_repos: 8,
};

const languages = {
  [RCLONE_MANAGER_ID]: { TypeScript: 90, Rust: 5 },
  [RCMAN_ID]: { Rust: 75 },
  [RCLONE_WEBSITE_ID]: { TypeScript: 30 },
};

export const test = base.extend({
  github: [async ({ context }, use) => {
    const state = { pages: [repositories], profile, requests: [], proxyDown: false, apiDown: false, profileDown: false };
    await context.route((url) => githubHosts.has(url.hostname), async (route) => {
      const url = new URL(route.request().url());
      const proxy = url.hostname !== 'api.github.com';
      const path = url.pathname.replace(/^\/api\/github/, '');
      const pageNumber = Number(url.searchParams.get('page') ?? 1);
      state.requests.push({ proxy, path, page: pageNumber });

      if ((proxy ? state.proxyDown : state.apiDown) || (state.profileDown && path === profilePath)) {
        await route.fulfill({ status: 503 });
        return;
      }
      if (path === reposPath) {
        await route.fulfill({ json: state.pages[pageNumber - 1] ?? [] });
        return;
      }
      if (path === profilePath) {
        await route.fulfill({ json: state.profile });
        return;
      }
      const repo = /^\/repositories\/(\d+)\/languages$/.exec(path)?.[1];
      await route.fulfill(repo ? { json: languages[repo] ?? {} } : { status: 404 });
    });
    await use(state);
  }, { auto: true }],
});

export { expect };
