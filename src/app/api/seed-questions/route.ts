export const dynamic = 'force-static';

export async function GET() {
  return new Response(JSON.stringify({ ok: false, error: 'Not available in static export' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  });
}

export async function POST() {
  return GET();
}
