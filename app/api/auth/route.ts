import { NextRequest, NextResponse } from 'next/server';
import { ensureSchema } from '@/lib/db';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';

function fromBase64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}

export async function POST(req: NextRequest) {
  const { did, challenge, signature } = await req.json();
  if (!did || !challenge || !signature) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const sql = await ensureSchema();

  const rows = await sql`
    SELECT challenge, expires_at FROM auth_challenges WHERE did = ${did} AND challenge = ${challenge}
  ` as Array<{ challenge: string; expires_at: number }>;
  const row = rows[0] as { challenge: string; expires_at: number } | undefined;

  if (!row) return NextResponse.json({ error: 'Invalid or expired challenge' }, { status: 401 });
  if (Date.now() > Number(row.expires_at)) {
    await sql`DELETE FROM auth_challenges WHERE did = ${did}`;
    return NextResponse.json({ error: 'Challenge expired' }, { status: 401 });
  }

  const identityRows = await sql`SELECT public_key FROM identities WHERE did = ${did}` as Array<{ public_key: string }>;
  const identity = identityRows[0] as { public_key: string } | undefined;
  if (!identity) return NextResponse.json({ error: 'Identity not found' }, { status: 404 });

  try {
    const publicKey = fromBase64(identity.public_key);
    const sig = fromBase64(signature);
    const msg = new TextEncoder().encode(challenge);
    const valid = ml_dsa65.verify(publicKey, msg, sig);

    if (!valid) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });

    await sql`DELETE FROM auth_challenges WHERE did = ${did}`;
    return NextResponse.json({ authenticated: true, did });
  } catch {
    return NextResponse.json({ error: 'Verification failed' }, { status: 401 });
  }
}
