import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const config = JSON.parse(await fs.readFile(path.join(here, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN set; skipping GitHub fetch.');
  process.exit(0);
}

const query = `
query ($login: String!) {
  user(login: $login) {
    login
    name
    createdAt
    followers { totalCount }
    following { totalCount }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, first: 100) {
      totalCount
      nodes {
        nameWithOwner
        isFork
        stargazerCount
        languages(first: 10) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            color
          }
        }
      }
    }
  }
}`;

async function fetchActivityHours(username, token) {
  const headers = { 'User-Agent': 'nekonaru-profile-cards', Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const hours = Array(24).fill(0);
  let events = 0;
  try {
    for (let page = 1; page <= 3; page++) {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100&page=${page}`, { headers });
      if (!res.ok) break;
      const list = await res.json();
      if (!Array.isArray(list) || list.length === 0) break;
      let inWindow = 0;
      for (const event of list) {
        const at = Date.parse(event.created_at);
        if (!at || at < cutoff) continue;
        inWindow += 1;
        hours[(new Date(at).getUTCHours() + 7) % 24] += 1;
      }
      events += inWindow;
      if (inWindow === 0) break;
    }
  } catch {
    return { windowDays: 90, events: 0, hours };
  }
  return { windowDays: 90, events, hours };
}

async function fetchProfileViews(username) {
  try {
    const url = `https://komarev.com/ghpvc/?username=${encodeURIComponent(username)}&style=flat-square&color=82aaff&label=Profile+Views`;
    const res = await fetch(url, { headers: { 'User-Agent': 'nekonaru-profile-cards' } });
    if (!res.ok) return null;
    const text = await res.text();
    const match = text.match(/>([\d,]+)</);
    return match ? Number(match[1].replaceAll(',', '')) : null;
  } catch {
    return null;
  }
}

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'nekonaru-profile-cards'
  },
  body: JSON.stringify({ query, variables: { login: config.username } })
});

if (!response.ok) {
  throw new Error(`GitHub GraphQL request failed with HTTP ${response.status}`);
}

const payload = await response.json();
if (payload.errors?.length) {
  throw new Error(`GitHub GraphQL errors: ${payload.errors.map((e) => e.message).join('; ')}`);
}

const user = payload.data?.user;
if (!user) throw new Error('GitHub GraphQL response did not include the user.');

const repos = user.repositories.nodes.filter((repo) => !repo.isFork);
const stars = repos.reduce((sum, repo) => sum + (repo.stargazerCount || 0), 0);
const languageMap = new Map();
for (const repo of repos) {
  for (const edge of repo.languages?.edges || []) {
    const name = edge.node?.name;
    if (!name) continue;
    const current = languageMap.get(name) || { name, size: 0, color: edge.node?.color || null };
    current.size += edge.size || 0;
    if (!current.color && edge.node?.color) current.color = edge.node.color;
    languageMap.set(name, current);
  }
}

const calendar = (user.contributionsCollection?.contributionCalendar?.weeks || [])
  .flatMap((week) => week.contributionDays || [])
  .sort((a, b) => a.date.localeCompare(b.date));

const data = {
  fetchedAt: new Date().toISOString(),
  username: user.login,
  name: user.name,
  createdAt: user.createdAt,
  followers: user.followers?.totalCount || 0,
  following: user.following?.totalCount || 0,
  stats: {
    commits: user.contributionsCollection?.totalCommitContributions || 0,
    pullRequests: user.contributionsCollection?.totalPullRequestContributions || 0,
    issues: user.contributionsCollection?.totalIssueContributions || 0,
    pullRequestReviews: user.contributionsCollection?.totalPullRequestReviewContributions || 0,
    stars,
    repos: user.repositories.totalCount || repos.length
  },
  languages: [...languageMap.values()].sort((a, b) => b.size - a.size),
  profileViews: await fetchProfileViews(config.username),
  activity: await fetchActivityHours(config.username, token),
  calendar: {
    totalContributions: user.contributionsCollection?.contributionCalendar?.totalContributions || 0,
    days: calendar
  }
};

const dataDir = path.join(here, 'data');
await fs.mkdir(dataDir, { recursive: true });
await fs.writeFile(path.join(dataDir, 'github.json'), JSON.stringify(data, null, 2) + '\n');
console.log(`Wrote ${path.join('profile', 'data', 'github.json')}`);
