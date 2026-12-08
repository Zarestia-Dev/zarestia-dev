import { test as base, expect } from '@playwright/test';

const organization = 'Zarestia-Dev';
const githubHosts = new Set(['api.github.com', 'github-proxy.hakanismail53.workers.dev']);

export function repository(name, fields = {}) {
  return {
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
    description: 'Manage Rclone remotes',
    homepage: 'https://example.com/rclone-manager/',
    language: 'TypeScript',
    stargazers_count: 1_200,
    pushed_at: '2026-02-16T00:00:00Z',
    license: { spdx_id: 'MIT' },
  }),
  repository('rcman', {
    description: 'Settings management library',
    language: 'Rust',
    stargazers_count: 28,
    pushed_at: '2026-02-14T00:00:00Z',
  }),
  repository('rclone-manager-website', {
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
  'rclone-manager': { TypeScript: 90, Rust: 5 },
  rcman: { Rust: 75 },
  'rclone-manager-website': { TypeScript: 30 },
};

export const test = base.extend({
  github: [async ({ context }, use) => {
    const state = { pages: [repositories], requests: [], proxyDown: false, apiDown: false, profileDown: false };
    await context.route((url) => githubHosts.has(url.hostname), async (route) => {
      const url = new URL(route.request().url());
      const proxy = url.hostname !== 'api.github.com';
      const path = url.pathname.replace(/^\/api\/github/, '');
      const pageNumber = Number(url.searchParams.get('page') ?? 1);
      state.requests.push({ proxy, path, page: pageNumber });

      if ((proxy ? state.proxyDown : state.apiDown) || (state.profileDown && path.startsWith('/users/'))) {
        await route.fulfill({ status: 503 });
        return;
      }
      if (path === `/orgs/${organization}/repos`) {
        await route.fulfill({ json: state.pages[pageNumber - 1] ?? [] });
        return;
      }
      if (path === '/users/Hakanbaban53') {
        await route.fulfill({ json: profile });
        return;
      }
      const repo = /^\/repos\/Zarestia-Dev\/([^/]+)\/languages$/.exec(path)?.[1];
      await route.fulfill(repo ? { json: languages[repo] ?? {} } : { status: 404 });
    });
    await use(state);
  }, { auto: true }],
});

export { expect };
