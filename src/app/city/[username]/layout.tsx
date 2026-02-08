import type { Metadata } from 'next';

interface CityLayoutProps {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;

  return {
    title: `${username}'s Dev-Verse City`,
    description: `Explore ${username}'s GitHub repositories as an isometric pixel art city`,
    openGraph: {
      title: `${username}'s Dev-Verse City`,
      description: 'A pixel art city built from GitHub repositories',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${username}'s Dev-Verse City`,
      description: 'GitHub repositories visualized as an isometric pixel art city',
    },
  };
}

export default async function CityLayout({ children, params }: CityLayoutProps) {
  // params is used in generateMetadata
  await params;
  return <>{children}</>;
}
