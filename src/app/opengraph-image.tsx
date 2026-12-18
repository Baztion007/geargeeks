import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'GearGeekz — Product Comparisons & Buying Guides';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 84px',
          backgroundColor: '#131921',
          color: '#ffffff',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 14,
              backgroundColor: '#febd69',
              color: '#131921',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            G
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
            GearGeekz
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 960 }}>
          <div
            style={{
              color: '#febd69',
              fontSize: 23,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: 'uppercase',
            }}
          >
            Research-led gear discovery
          </div>
          <div
            style={{
              fontSize: 68,
              lineHeight: 1.08,
              fontWeight: 800,
              letterSpacing: -2,
            }}
          >
            Product Comparisons
            <br />
            &amp; Buying Guides
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: '#cbd5e1' }}>
            Clear, practical research for choosing everyday gear.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid #334155',
            paddingTop: 24,
            color: '#cbd5e1',
            fontSize: 20,
          }}
        >
          <div>Home · Work · Technology · Fitness · Outdoors</div>
          <div style={{ color: '#febd69', fontWeight: 700 }}>geargeekz</div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
