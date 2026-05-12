// IOTA Shimmer Testnet — DID anchoring via tagged data blocks

const IOTA_NODE = 'https://api.testnet.shimmer.network';
const DID_TAG = Buffer.from('did:freid').toString('hex').toUpperCase();

function toHex(buf: Uint8Array): string {
  return '0x' + Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
}

function strToHex(s: string): string {
  const buf = new TextEncoder().encode(s);
  return '0x' + Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function getTips(): Promise<string[]> {
  const res = await fetch(`${IOTA_NODE}/api/core/v2/tips`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('IOTA node unreachable');
  const data = await res.json();
  return data.tips ?? [];
}

export interface IotaDIDResult {
  did: string;
  blockId: string;
  anchored: boolean;
}

export async function anchorDID(
  publicKeyBase64: string,
  name: string,
  freidId: string
): Promise<IotaDIDResult> {
  const didDoc = {
    '@context': ['https://www.w3.org/ns/did/v1'],
    id: `did:iota:testnet:${freidId}`,
    verificationMethod: [{
      id: `did:iota:testnet:${freidId}#key-1`,
      type: 'MlDsa65VerificationKey2024',
      controller: `did:iota:testnet:${freidId}`,
      publicKeyBase64,
    }],
    created: new Date().toISOString(),
  };

  try {
    const parents = await getTips();
    const payload = {
      type: 5,
      tag: strToHex(`did:freid`),
      data: strToHex(JSON.stringify(didDoc)),
    };

    const blockRes = await fetch(`${IOTA_NODE}/api/core/v2/blocks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ protocolVersion: 2, parents, payload }),
      signal: AbortSignal.timeout(10000),
    });

    if (!blockRes.ok) {
      const err = await blockRes.text();
      throw new Error(`IOTA block submission failed: ${err}`);
    }

    const { blockId } = await blockRes.json();

    return {
      did: `did:iota:testnet:${freidId}`,
      blockId,
      anchored: true,
    };
  } catch (err) {
    console.warn('[IOTA] Anchoring failed, using local DID:', err);
    // Graceful fallback: DID is valid, anchoring is pending
    return {
      did: `did:freid:${freidId}`,
      blockId: '',
      anchored: false,
    };
  }
}

export async function resolveIOTADID(blockId: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${IOTA_NODE}/api/core/v2/blocks/${blockId}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const block = await res.json();
    const hexData = block?.payload?.data;
    if (!hexData) return null;
    const bytes = Uint8Array.from(
      hexData.replace(/^0x/, '').match(/.{2}/g)!.map((h: string) => parseInt(h, 16))
    );
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
