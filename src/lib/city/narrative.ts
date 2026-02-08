import Anthropic from '@anthropic-ai/sdk';
import type { NormalizedRepoData } from '@/lib/github/normalizer';
import type { CityLayout, CityNarrative } from './types';

/**
 * Build a prompt for Claude to generate city narrative
 */
function buildNarrativePrompt(
  username: string,
  repos: NormalizedRepoData[],
  cityLayout: CityLayout,
): string {
  const gridSize = Math.ceil(Math.sqrt(cityLayout.metaGrid.length));

  const repoDescriptions = repos
    .map((repo) => {
      const langs = Object.keys(repo.languages).join(', ') || repo.primaryLanguage;
      return `- ${repo.name}: ${repo.primaryLanguage} (${langs}), ${repo.stars} stars, ${repo.totalCommits} commits${repo.description ? `, "${repo.description}"` : ''}`;
    })
    .join('\n');

  return `You are creating lore for a pixel art city that represents ${username}'s GitHub profile.

The city has ${repos.length} districts arranged in a ${gridSize}×${gridSize} grid, with the most important repositories at the center.

Repositories:
${repoDescriptions}

Generate a creative, thematic city narrative in JSON format with:
- cityName: A 2-3 word name for this developer's city
- overview: A 3-5 sentence overview describing the city's character, culture, and what makes it unique
- districtLore: An object mapping each repository name to a 1-2 sentence description of what that district represents in the city

Respond with ONLY valid JSON matching this structure:
{
  "cityName": "...",
  "overview": "...",
  "districtLore": {
    "${repos[0]?.name || 'example'}": "...",
    ...
  }
}`;
}

/**
 * Parse the narrative response from Claude
 */
function parseNarrativeResponse(response: Anthropic.Message): {
  cityName: string;
  overview: string;
  districtLore: Record<string, string>;
} {
  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Expected text response from Claude');
  }

  let jsonText = content.text.trim();

  // Remove markdown code blocks if present
  if (jsonText.startsWith('```json')) {
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (jsonText.startsWith('```')) {
    jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  const parsed = JSON.parse(jsonText);

  if (!parsed.cityName || !parsed.overview || !parsed.districtLore) {
    throw new Error('Invalid narrative response structure');
  }

  return {
    cityName: parsed.cityName,
    overview: parsed.overview,
    districtLore: parsed.districtLore,
  };
}

/**
 * Generate fallback narrative when API is unavailable
 */
export function generateFallbackNarrative(
  username: string,
  repos: NormalizedRepoData[],
): CityNarrative {
  const topLanguages = new Map<string, number>();
  repos.forEach((repo) => {
    const count = topLanguages.get(repo.primaryLanguage) || 0;
    topLanguages.set(repo.primaryLanguage, count + 1);
  });

  const languageList = Array.from(topLanguages.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([lang]) => lang)
    .join(', ');

  const totalStars = repos.reduce((sum, repo) => sum + repo.stars, 0);

  const cityName = `${username}'s Dev City`;
  const overview = `A vibrant development city built on ${repos.length} district${repos.length !== 1 ? 's' : ''}, primarily powered by ${languageList}. With ${totalStars} stars illuminating the skyline, this city represents a diverse portfolio of projects ranging from experimental prototypes to mature applications. Each district tells a story of innovation, problem-solving, and continuous evolution.`;

  const districtLore: Record<string, string> = {};
  repos.forEach((repo) => {
    const activityDesc =
      repo.activityScore > 60
        ? 'bustling with activity'
        : repo.activityScore > 30
          ? 'steadily evolving'
          : repo.activityScore > 10
            ? 'quietly maintained'
            : 'resting in the archives';

    const sizeDesc =
      repo.sizeCategory === 'massive'
        ? 'towering metropolis'
        : repo.sizeCategory === 'large'
          ? 'sprawling complex'
          : repo.sizeCategory === 'medium'
            ? 'established district'
            : repo.sizeCategory === 'small'
              ? 'cozy neighborhood'
              : 'compact outpost';

    districtLore[repo.name] = `A ${sizeDesc} in the ${repo.primaryLanguage} quarter, ${activityDesc}${repo.description ? `. ${repo.description}` : ''}.`;
  });

  return {
    cityName,
    overview,
    districtLore,
    generatedAt: new Date(),
    version: 1,
  };
}

/**
 * Generate city narrative using Claude API
 * Falls back to deterministic narrative if API is unavailable
 */
export async function generateCityNarrative(
  username: string,
  repos: NormalizedRepoData[],
  cityLayout: CityLayout,
): Promise<CityNarrative> {
  // Handle edge case: no repos
  if (repos.length === 0) {
    return {
      cityName: `${username}'s Dev City`,
      overview: 'A city in its infancy, waiting for the first projects to break ground.',
      districtLore: {},
      generatedAt: new Date(),
      version: 1,
    };
  }

  // Try AI generation if API key is available
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const client = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      });

      const prompt = buildNarrativePrompt(username, repos, cityLayout);

      const response = await client.messages.create({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      const parsed = parseNarrativeResponse(response);

      return {
        cityName: parsed.cityName,
        overview: parsed.overview,
        districtLore: parsed.districtLore,
        generatedAt: new Date(),
        version: 1,
      };
    } catch (error) {
      console.error('Failed to generate AI narrative, using fallback:', error);
      return generateFallbackNarrative(username, repos);
    }
  }

  // No API key or API failed, use fallback
  return generateFallbackNarrative(username, repos);
}
