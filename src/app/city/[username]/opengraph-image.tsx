import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Dev-Verse City Preview';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OGImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '24px',
            }}
          >
            {/* Pixel art buildings */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: '40px', height: '80px', background: '#3b82f6', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '20px' }}>
              <div style={{ width: '50px', height: '60px', background: '#22c55e', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: '35px', height: '100px', background: '#eab308', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '30px' }}>
              <div style={{ width: '45px', height: '50px', background: '#ef4444', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '10px' }}>
              <div style={{ width: '38px', height: '70px', background: '#a855f7', borderRadius: '4px' }} />
            </div>
          </div>
          <h1 style={{ fontSize: '56px', fontWeight: 'bold', margin: 0 }}>
            Dev-Verse City
          </h1>
          <p style={{ fontSize: '28px', color: '#94a3b8', margin: 0 }}>
            @{username}
          </p>
          <p style={{ fontSize: '20px', color: '#64748b', margin: 0, marginTop: '8px' }}>
            GitHub repositories as an isometric pixel art city
          </p>
        </div>
      </div>
    ),
    { ...size }
  );
}
