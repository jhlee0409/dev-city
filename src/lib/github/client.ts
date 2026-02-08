import { graphql } from '@octokit/graphql';
import { Octokit } from '@octokit/rest';
import { FETCH_USER_REPOS, FETCH_CONTRIBUTIONS } from './graphql-queries';
import type {
  RawRepoNode,
  RepoStats,
  ContributionData,
  GraphQLRepoResponse,
  GraphQLContributionsResponse,
} from './types';

export class GitHubClient {
  private graphqlClient: typeof graphql;
  private restClient: Octokit;

  constructor(token: string) {
    this.graphqlClient = graphql.defaults({
      headers: { authorization: `token ${token}` },
    });
    this.restClient = new Octokit({ auth: token });
  }

  async fetchAllRepos(username: string): Promise<RawRepoNode[]> {
    const allRepos: RawRepoNode[] = [];
    let cursor: string | null = null;
    let hasNextPage = true;

    while (hasNextPage) {
      try {
        const response = (await this.graphqlClient(
          FETCH_USER_REPOS,
          { username, cursor },
        )) as GraphQLRepoResponse;

        const repositories = response.user.repositories;
        const nodes = repositories.nodes;
        const pageInfo = repositories.pageInfo;
        allRepos.push(...nodes);
        hasNextPage = pageInfo.hasNextPage;
        cursor = pageInfo.endCursor;
      } catch (error) {
        console.error('[GitHubClient] Error fetching repos:', error);
        break;
      }
    }

    return allRepos;
  }

  async fetchRepoStats(owner: string, repo: string): Promise<RepoStats> {
    const [languages, commitActivity, contributors] = await Promise.allSettled([
      this.fetchLanguages(owner, repo),
      this.fetchCommitActivity(owner, repo),
      this.fetchContributorCount(owner, repo),
    ]);

    return {
      languages: languages.status === 'fulfilled' ? languages.value : {},
      commitActivity: commitActivity.status === 'fulfilled' ? commitActivity.value : [],
      contributors: contributors.status === 'fulfilled' ? contributors.value : 1,
      totalCodeSize: languages.status === 'fulfilled'
        ? Object.values(languages.value).reduce((a, b) => a + b, 0)
        : 0,
    };
  }

  async fetchContributions(username: string): Promise<ContributionData> {
    const now = new Date();
    const oneYearAgo = new Date(now);
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    try {
      const response = await this.graphqlClient<GraphQLContributionsResponse>(
        FETCH_CONTRIBUTIONS,
        {
          username,
          from: oneYearAgo.toISOString(),
          to: now.toISOString(),
        },
      );

      return response.user.contributionsCollection.contributionCalendar;
    } catch (error) {
      console.error('[GitHubClient] Error fetching contributions:', error);
      return { totalContributions: 0, weeks: [] };
    }
  }

  private async fetchLanguages(owner: string, repo: string): Promise<Record<string, number>> {
    try {
      const { data } = await this.restClient.repos.listLanguages({ owner, repo });
      return data as Record<string, number>;
    } catch {
      return {};
    }
  }

  private async fetchCommitActivity(owner: string, repo: string): Promise<number[]> {
    try {
      const { data } = await this.restClient.repos.getCommitActivityStats({ owner, repo });
      if (!Array.isArray(data)) return [];
      return data.map((week: { total: number }) => week.total);
    } catch {
      return [];
    }
  }

  private async fetchContributorCount(owner: string, repo: string): Promise<number> {
    try {
      const { data } = await this.restClient.repos.listContributors({
        owner,
        repo,
        per_page: 1,
        anon: 'false',
      });
      // GitHub returns total count in the last page link header, but for simplicity:
      return Array.isArray(data) ? data.length : 1;
    } catch {
      return 1;
    }
  }

  // Rate limit aware delay
  private async _handleRateLimit(response: { headers: Record<string, string> }): Promise<void> {
    const remaining = parseInt(response.headers['x-ratelimit-remaining'] ?? '100', 10);
    if (remaining < 10) {
      const resetTime = parseInt(response.headers['x-ratelimit-reset'] ?? '0', 10) * 1000;
      const waitMs = Math.max(0, resetTime - Date.now()) + 1000;
      console.warn(`[GitHubClient] Rate limit approaching, waiting ${waitMs}ms`);
      await new Promise(r => setTimeout(r, waitMs));
    }
  }
}
