import { NextRequest, NextResponse } from 'next/server';
import { ensureSchema } from '@/lib/db';

export async function GET(req: NextRequest) {
  const publicKey = req.nextUrl.searchParams.get('publicKey');
  if (!publicKey) return NextResponse.json({ error: 'Missing publicKey' }, { status: 400 });

  const sql = await ensureSchema();

  type Row = { did: string; name: string; created_at: number };
  const rows = await sql`SELECT did, name, created_at FROM identities WHERE public_key = ${publicKey}` as Row[];
  const identity = rows[0] as Row | undefined;

  if (!identity) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(identity);
}
