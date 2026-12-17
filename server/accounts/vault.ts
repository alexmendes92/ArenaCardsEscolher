import { createCipheriv, createDecipheriv, createHmac, randomBytes, hkdfSync } from 'node:crypto';

export function createVault(master: Buffer) {
  if (master.length !== 32) throw new Error('Chave de contas inválida.');
  const derive = (use: string) => Buffer.from(hkdfSync('sha256', master, 'arenacards-contas-v1', use, 32));
  const encryption = derive('aes'),
    index = derive('index');
  return {
    key(purpose: string, value: string) {
      return createHmac('sha256', index).update(purpose).update('\0').update(value).digest('hex');
    },
    seal(context: string, value: unknown) {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', encryption, iv);
      cipher.setAAD(Buffer.from(context));
      const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
    },
    read<T>(context: string, sealed: string): T {
      const bytes = Buffer.from(sealed, 'base64');
      const cipher = createDecipheriv('aes-256-gcm', encryption, bytes.subarray(0, 12));
      cipher.setAAD(Buffer.from(context));
      cipher.setAuthTag(bytes.subarray(12, 28));
      return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'));
    },
  };
}
export type Vault = ReturnType<typeof createVault>;

export function brazilPhone(input: string): string | undefined {
  if (!/^[+\d\s().-]+$/.test(input)) return;
  const digits = input.replace(/\D/g, '');
  const local = digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits;
  if (/^(?:[14689][1-9]|2[12478]|3[1-578]|5[13-5]|7[13-579])(?:9\d{8}|[2-5]\d{7})$/.test(local))
    return '+55' + local;
}
