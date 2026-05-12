import { NextRequest, NextResponse } from 'next/server';
import { ensureSchema } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ did: string }> }
) {
  const { did } = await params;
  const fullDid = decodeURIComponent(did);

  const sql = await ensureSchema();

  type IdentityRow = { name: string; did: string; public_key: string; created_at: number; iota_block_id: string | null; iota_anchored: number; };
  const rows = await sql`
    SELECT name, did, public_key, created_at, iota_block_id, iota_anchored
    FROM identities WHERE did = ${fullDid}
  ` as IdentityRow[];
  const identity = rows[0] as IdentityRow | undefined;

  if (!identity) return NextResponse.json({ error: 'Identity not found' }, { status: 404 });

  return NextResponse.json({
    did: identity.did,
    name: identity.name,
    publicKey: identity.public_key,
    createdAt: identity.created_at,
    iotaBlockId: identity.iota_block_id,
    iota_anchored: Number(identity.iota_anchored) === 1,
    verified: true,
  });
}
