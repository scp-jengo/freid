import { NextRequest, NextResponse } from 'next/server';
import { ensureSchema } from '@/lib/db';
import { anchorDID } from '@/lib/iota';
import { randomUUID } from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const { name, email, publicKey } = await req.json();

    if (!name || !email || !publicKey) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const sql = await ensureSchema();

    const existing = await sql`SELECT id FROM identities WHERE email = ${email}` as unknown[];
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const id = randomUUID().replace(/-/g, '').slice(0, 24);
    const createdAt = Date.now();

    const { did, blockId, anchored } = await anchorDID(publicKey, name, id);

    await sql`
      INSERT INTO identities (id, name, email, public_key, did, iota_block_id, iota_anchored, created_at)
      VALUES (${id}, ${name}, ${email}, ${publicKey}, ${did}, ${blockId || null}, ${anchored ? 1 : 0}, ${createdAt})
    `;

    return NextResponse.json({ did, id, name, createdAt, anchored });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
