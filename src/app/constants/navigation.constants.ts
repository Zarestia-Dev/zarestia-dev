import { AppTab } from '../services/tab.service';
import { environment } from '../../environments/environment';

export const NAV_LINKS: readonly AppTab[] = ['projects', 'about', 'profile', 'support'];

export const GITHUB_ORG = environment.githubOrgUrl;
export const GITHUB_REPOS = `${GITHUB_ORG}?tab=repositories`;
export const MAINTAINER_GITHUB = `https://github.com/${environment.githubUsername}`;
export const GITHUB_SPONSORS = `https://github.com/sponsors/${environment.githubUsername}`;
