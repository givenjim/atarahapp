import { AppConfigService } from '../config/app-config.service';
import { KeepAliveService } from './keep-alive.service';

const config = (minutes: number) =>
  ({
    keepAliveMinutes: minutes,
    publicUrl: 'https://api.example.com/',
  }) as unknown as AppConfigService;

describe('KeepAliveService', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('does nothing when turned off', () => {
    jest.useFakeTimers();
    const fetchSpy = jest.spyOn(global, 'fetch');
    const svc = new KeepAliveService(config(0));
    svc.onApplicationBootstrap();
    jest.advanceTimersByTime(60 * 60_000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('pings its own public health endpoint on the interval and stops on shutdown', () => {
    jest.useFakeTimers();
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('ok', { status: 200 }));
    const svc = new KeepAliveService(config(10));
    svc.onApplicationBootstrap();
    jest.advanceTimersByTime(10 * 60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('https://api.example.com/health/live');
    jest.advanceTimersByTime(20 * 60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    svc.onApplicationShutdown();
    jest.advanceTimersByTime(60 * 60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('reports a failed ping without throwing', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    const svc = new KeepAliveService(config(10));
    await expect(svc.ping('https://api.example.com/health/live')).resolves.toBe(false);
  });

  it('treats a non-2xx answer as a failed ping', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response('x', { status: 503 }));
    const svc = new KeepAliveService(config(10));
    await expect(svc.ping('https://api.example.com/health/live')).resolves.toBe(false);
  });
});
