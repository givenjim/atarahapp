import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service';

/**
 * Keeps a free hosted plan from sleeping. A request to the service's own public address travels through the
 * host's edge, so it counts as outside traffic and resets the idle timer. Off unless ATARAH_KEEP_ALIVE_MINUTES > 0.
 * It only pings a public health endpoint and never sends data. It cannot wake a host that is already asleep, but a
 * restarted container starts awake and begins pinging again.
 */
@Injectable()
export class KeepAliveService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger(KeepAliveService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly config: AppConfigService) {}

  onApplicationBootstrap(): void {
    const minutes = this.config.keepAliveMinutes;
    if (minutes <= 0) return;
    const url = `${this.config.publicUrl.replace(/\/$/, '')}/health/live`;
    this.timer = setInterval(() => void this.ping(url), minutes * 60_000);
    this.timer.unref();
    this.log.log(`Keep-alive on: pinging ${url} every ${minutes} min`);
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async ping(url: string): Promise<boolean> {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) this.log.warn(`Keep-alive ping returned ${res.status}`);
      return res.ok;
    } catch (e) {
      this.log.warn(`Keep-alive ping failed: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }
}
