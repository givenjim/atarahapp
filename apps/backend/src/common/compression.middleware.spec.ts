import { EventEmitter } from 'node:events';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';
import {
  chooseEncoding,
  compressionMiddleware,
  COMPRESSION_THRESHOLD_BYTES,
} from './compression.middleware';

function run(opts: {
  accept?: string;
  type?: string;
  body: string | Buffer;
  method?: string;
  streamFirst?: boolean;
  status?: number;
}) {
  const headers = new Map<string, unknown>();
  if (opts.type !== undefined) headers.set('content-type', opts.type);
  const sent: { chunk?: unknown } = {};
  const res = Object.assign(new EventEmitter(), {
    statusCode: opts.status ?? 200,
    headersSent: false,
    getHeader: (n: string) => headers.get(n.toLowerCase()),
    setHeader: (n: string, v: unknown) => void headers.set(n.toLowerCase(), v),
    vary: (n: string) => void headers.set('vary', n),
    write: () => true,
    end: (chunk?: unknown) => {
      sent.chunk = chunk;
    },
  });
  const req = {
    method: opts.method ?? 'GET',
    headers: opts.accept ? { 'accept-encoding': opts.accept } : {},
  };
  compressionMiddleware(req as never, res as never, () => undefined);
  if (opts.streamFirst) res.write();
  res.end(opts.body);
  return { headers, sent };
}

const big = JSON.stringify({ data: 'x'.repeat(COMPRESSION_THRESHOLD_BYTES * 2) });

describe('compression middleware', () => {
  it('prefers brotli, then gzip, and honours q=0', () => {
    expect(chooseEncoding('gzip, deflate, br')).toBe('br');
    expect(chooseEncoding('gzip')).toBe('gzip');
    expect(chooseEncoding('br;q=0, gzip')).toBe('gzip');
    expect(chooseEncoding('identity')).toBeNull();
    expect(chooseEncoding(undefined)).toBeNull();
  });

  it('gzips a large JSON body and the client can read it back', () => {
    const { headers, sent } = run({ accept: 'gzip', type: 'application/json; charset=utf-8', body: big });
    expect(headers.get('content-encoding')).toBe('gzip');
    expect(headers.get('vary')).toBe('Accept-Encoding');
    expect(headers.get('content-length')).toBe((sent.chunk as Buffer).length);
    expect((sent.chunk as Buffer).length).toBeLessThan(big.length / 4);
    expect(gunzipSync(sent.chunk as Buffer).toString()).toBe(big);
  });

  it('uses brotli when offered', () => {
    const { headers, sent } = run({ accept: 'br, gzip', type: 'application/json', body: big });
    expect(headers.get('content-encoding')).toBe('br');
    expect(brotliDecompressSync(sent.chunk as Buffer).toString()).toBe(big);
  });

  it('leaves small bodies, images, streamed and empty responses alone', () => {
    expect(run({ accept: 'gzip', type: 'application/json', body: '{"ok":true}' }).headers.has('content-encoding')).toBe(false);
    expect(run({ accept: 'gzip', type: 'image/png', body: Buffer.alloc(5000) }).headers.has('content-encoding')).toBe(false);
    expect(run({ accept: 'gzip', type: 'application/json', body: big, streamFirst: true }).headers.has('content-encoding')).toBe(false);
    expect(run({ accept: 'gzip', type: 'application/json', body: big, status: 304 }).headers.has('content-encoding')).toBe(false);
    expect(run({ type: 'application/json', body: big }).headers.has('content-encoding')).toBe(false);
    expect(run({ accept: 'gzip', type: 'application/json', body: big, method: 'HEAD' }).headers.has('content-encoding')).toBe(false);
  });
});
