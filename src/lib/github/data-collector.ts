import { GitHubClient } from './client';
import { normalizeRepo, type NormalizedRepoData } from './normalizer';
import type { RawRepoNode, RepoStats } from './types';

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export class DataCollector {
  constructor(private client: GitHubClient) {}

  async collectAll(username: string): Promise<NormalizedRepoData[]> {
    // 1. Fetch all repos via GraphQL (paginated)
    console.log(`[DataCollector] Fetching repos for ${username}...`);
    const rawRepos = await this.client.fetchAllRepos(username);
    console.log(`[DataCollector] Found ${rawRepos.length} repos`);

    // 2. Enrich each repo with REST stats (parallel, batched)
    console.log(`[DataCollector] Enriching repos with stats...`);
    const statsMap = await this.enrichRepos(rawRepos);

    // 3. Normalize all repos
    const normalized = rawRepos.map(node =>
      normalizeRepo(node, statsMap.get(node.name))
    );

    // Sort by activity score (most active first)
    normalized.sort((a, b) => b.activityScore - a.activityScore);

    console.log(`[DataCollector] Collected ${normalized.length} repos`);
    return normalized;
  }

  private async enrichRepos(repos: RawRepoNode[]): Promise<Map<string, RepoStats>> {
    const statsMap = new Map<string, RepoStats>();
    const batches = chunk(repos, 5);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(`[DataCollector] Enriching batch ${i + 1}/${batches.length}...`);

      const results = await Promise.allSettled(
        batch.map(async (repo) => {
          const [owner, name] = repo.nameWithOwner.split('/');
          const stats = await this.client.fetchRepoStats(owner, name);
          return { name: repo.name, stats };
        })
      );

      for (const result of results) {
        if (result.status === 'fulfilled') {
          statsMap.set(result.value.name, result.value.stats);
        }
      }

      // Small delay between batches to respect rate limits
      if (i < batches.length - 1) {
        await new Promise(r => setTimeout(r, 500));
      }
    }

    return statsMap;
  }
}
