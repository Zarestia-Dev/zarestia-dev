export const environment = {
  production: true,
  githubOrgUrl: 'https://github.com/Zarestia-Dev',
  // Cloudflare Worker that proxies GitHub API (auth + caching handled server-side).
  // The site fetches profile/repos/languages at runtime from this proxy, so no
  // manual rebuild is needed when GitHub data changes.
  githubProxyUrl: 'https://github-proxy.hakanismail53.workers.dev',
  githubOrgId: 235151911,
  githubUserId: 93117749,
  maintainerGithubUrl: 'https://github.com/Hakanbaban53',
  githubSponsorsUrl: 'https://github.com/sponsors/Hakanbaban53',
};
