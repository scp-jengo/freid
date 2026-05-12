import { NextRequest, NextResponse } from 'next/server';
import { ensureSchema } from '@/lib/db';
import { randomUUID } from 'crypto';

export async function POST(req: NextRequest) {
  const { did } = await req.json();
  if (!did) return NextResponse.json({ error: 'Missing DID' }, { status: 400 });

  const sql = await ensureSchema();

  const identity = await sql`SELECT did FROM identities WHERE did = ${did}` as unknown[];
  if (identity.length === 0) return NextResponse.json({ error: 'DID not found' }, { status: 404 });

  const challenge = randomUUID();
  const id = randomUUID();
  const expiresAt = Date.now() + 5 * 60 * 1000;

  await sql`DELETE FROM auth_challenges WHERE did = ${did}`;
  await sql`INSERT INTO auth_challenges (id, did, challenge, expires_at) VALUES (${id}, ${did}, ${challenge}, ${expiresAt})`;

  return NextResponse.json({ challenge });
}
