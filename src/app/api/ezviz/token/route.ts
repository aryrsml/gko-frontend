// app/api/ezviz/token/route.ts
import { get } from '@vercel/edge-config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const token = await get<string>('ezvizAccessToken');
  if (!token) {
    return Response.json({ error: 'token unavailable' }, { status: 503 });
  }
  return Response.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
}