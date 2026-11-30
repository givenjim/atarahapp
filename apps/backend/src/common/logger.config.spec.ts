import { redactUrlSecrets } from './logger.config';

describe('redactUrlSecrets (P2-M8)', () => {
  const secret = 'Zm9vYmFyYmF6cXV4MTIzNDU2Nzg5MGFiY2RlZg';

  it('hides the M-Pesa callback token', () => {
    expect(redactUrlSecrets(`/api/v1/webhooks/payments/mpesa/${secret}`)).toBe(
      '/api/v1/webhooks/payments/mpesa/[redacted]',
    );
  });

  it("hides a referee's one-time token on every reference route", () => {
    expect(redactUrlSecrets(`/api/v1/verification/references/${secret}/page`)).toBe(
      '/api/v1/verification/references/[redacted]/page',
    );
    expect(redactUrlSecrets(`/api/v1/verification/references/${secret}/respond`)).toBe(
      '/api/v1/verification/references/[redacted]/respond',
    );
  });

  it('hides the CV share token but keeps the handle', () => {
    expect(redactUrlSecrets(`/ada/cv/${secret}`)).toBe('/ada/cv/[redacted]');
  });

  it('leaves other routes alone, including the member CV routes', () => {
    expect(redactUrlSecrets('/api/v1/me/creative-cv/shares/3f1c')).toBe(
      '/api/v1/me/creative-cv/shares/3f1c',
    );
    expect(redactUrlSecrets('/api/v1/payments/3f1c')).toBe('/api/v1/payments/3f1c');
  });
});
