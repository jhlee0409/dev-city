// Raw data from GitHub GraphQL API
export interface RawRepoNode {
  name: string;
  nameWithOwner: string;
  description: string | null;
  url: string;
  primaryLanguage: { name: string; color: string } | null;
  languages: {
    edges: Array<{ size: number; node: { name: string; color: string } }>;
    totalSize: number;
  };
  stargazerCount: number;
  forkCount: number;
  watchers?: { totalCount: number };
  issues?: { totalCount: number };
  defaultBranchRef: {
    target: {
      history: { totalCount: number };
    };
  } | null;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  isArchived: boolean;
  isFork: boolean;
  repositoryTopics: {
    nodes: Array<{ topic: { name: string } }>;
  };
}

export interface RawRepoData {
  node: RawRepoNode;
  stats?: RepoStats;
}

export interface RepoStats {
  languages: Record<string, number>;    // language -> bytes
  commitActivity: number[];              // 52 weeks of commit counts
  contributors: number;
  totalCodeSize: number;                 // total bytes
}

export interface ContributionData {
  totalContributions: number;
  weeks: Array<{
    contributionDays: Array<{
      contributionCount: number;
      date: string;
    }>;
  }>;
}

export interface GraphQLRepoResponse {
  user: {
    repositories: {
      pageInfo: {
        hasNextPage: boolean;
        endCursor: string | null;
      };
      nodes: RawRepoNode[];
    };
  };
}

export interface GraphQLContributionsResponse {
  user: {
    contributionsCollection: {
      contributionCalendar: ContributionData;
    };
  };
}
