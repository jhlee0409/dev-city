export const FETCH_USER_REPOS = `
  query($username: String!, $cursor: String) {
    user(login: $username) {
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          nameWithOwner
          description
          url
          primaryLanguage { name color }
          languages(first: 10) {
            edges { size node { name color } }
            totalSize
          }
          stargazerCount
          forkCount
          defaultBranchRef {
            target {
              ... on Commit {
                history { totalCount }
              }
            }
          }
          createdAt
          updatedAt
          pushedAt
          isArchived
          isFork
          repositoryTopics(first: 10) {
            nodes { topic { name } }
          }
        }
      }
    }
  }
`;

export const FETCH_CONTRIBUTIONS = `
  query($username: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $username) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
    }
  }
`;
