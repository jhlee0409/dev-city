import type { RawRepoNode, RepoStats } from './types';

export interface NormalizedRepoData {
  id: string;
  name: string;
  fullName: string;
  description: string;
  primaryLanguage: string;
  languages: Record<string, number>;  // language -> percentage (0-100)
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  totalCommits: number;
  linesOfCode: number;
  contributors: number;
  createdAt: Date;
  updatedAt: Date;
  lastPushAt: Date;
  isArchived: boolean;
  isFork: boolean;
  topics: string[];
  commitActivity: number[];
  activityScore: number;            // 0-100
  sizeCategory: 'tiny' | 'small' | 'medium' | 'large' | 'massive';
  maturityLevel: 'new' | 'growing' | 'mature' | 'legacy';
}

const BYTES_PER_LINE = 40;

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function computeLanguagePercentages(
  edges: Array<{ size: number; node: { name: string } }>,
  totalSize: number,
): Record<string, number> {
  if (totalSize === 0) return {};
  const result: Record<string, number> = {};
  for (const edge of edges) {
    result[edge.node.name] = Math.round((edge.size / totalSize) * 100);
  }
  return result;
}

function computeActivityScore(
  lastPushAt: Date,
  commitActivity: number[],
  openIssues: number,
  stars: number,
): number {
  const now = Date.now();
  const daysSinceLastPush = Math.max(0, (now - lastPushAt.getTime()) / (1000 * 60 * 60 * 24));

  // Recency score (40%): exponential decay, full score if pushed today
  const recencyScore = Math.max(0, 100 * Math.exp(-daysSinceLastPush / 30));

  // Commit frequency last 4 weeks (30%)
  const recentCommits = commitActivity.slice(-4).reduce((a, b) => a + b, 0);
  const commitScore = Math.min(100, recentCommits * 5); // 20+ commits/month = 100

  // Issue activity (15%)
  const issueScore = Math.min(100, openIssues * 10); // 10+ issues = 100

  // Star score (15%)
  const starScore = Math.min(100, Math.log2(stars + 1) * 15);

  return Math.round(
    recencyScore * 0.4 +
    commitScore * 0.3 +
    issueScore * 0.15 +
    starScore * 0.15
  );
}

function computeSizeCategory(linesOfCode: number): NormalizedRepoData['sizeCategory'] {
  if (linesOfCode < 500) return 'tiny';
  if (linesOfCode < 5000) return 'small';
  if (linesOfCode < 50000) return 'medium';
  if (linesOfCode < 500000) return 'large';
  return 'massive';
}

function computeMaturityLevel(
  createdAt: Date,
  isArchived: boolean,
  activityScore: number,
): NormalizedRepoData['maturityLevel'] {
  const ageMonths = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30);

  if (isArchived || activityScore < 5) return 'legacy';
  if (ageMonths < 3) return 'new';
  if (ageMonths < 12 && activityScore > 20) return 'growing';
  return 'mature';
}

export function normalizeRepo(
  node: RawRepoNode,
  stats?: RepoStats,
): NormalizedRepoData {
  const lastPushAt = new Date(node.pushedAt);
  const createdAt = new Date(node.createdAt);
  const commitActivity = stats?.commitActivity ?? [];
  const totalCommits = node.defaultBranchRef?.target?.history?.totalCount ?? 0;
  const linesOfCode = stats?.totalCodeSize
    ? Math.round(stats.totalCodeSize / BYTES_PER_LINE)
    : 0;

  const languages = stats?.languages
    ? computeLanguagePercentages(
        Object.entries(stats.languages).map(([name, size]) => ({
          size,
          node: { name },
        })),
        Object.values(stats.languages).reduce((a, b) => a + b, 0),
      )
    : computeLanguagePercentages(node.languages.edges, node.languages.totalSize);

  const activityScore = computeActivityScore(
    lastPushAt,
    commitActivity,
    node.issues?.totalCount ?? 0,
    node.stargazerCount,
  );

  return {
    id: slugify(node.name),
    name: node.name,
    fullName: node.nameWithOwner,
    description: node.description ?? '',
    primaryLanguage: node.primaryLanguage?.name ?? 'Unknown',
    languages,
    stars: node.stargazerCount,
    forks: node.forkCount,
    watchers: node.watchers?.totalCount ?? 0,
    openIssues: node.issues?.totalCount ?? 0,
    totalCommits,
    linesOfCode,
    contributors: stats?.contributors ?? 1,
    createdAt,
    updatedAt: new Date(node.updatedAt),
    lastPushAt,
    isArchived: node.isArchived,
    isFork: node.isFork,
    topics: node.repositoryTopics.nodes.map(n => n.topic.name),
    commitActivity,
    activityScore,
    sizeCategory: computeSizeCategory(linesOfCode),
    maturityLevel: computeMaturityLevel(createdAt, node.isArchived, activityScore),
  };
}

export function normalizeRepos(
  nodes: RawRepoNode[],
  statsMap?: Map<string, RepoStats>,
): NormalizedRepoData[] {
  return nodes.map(node => normalizeRepo(node, statsMap?.get(node.name)));
}
