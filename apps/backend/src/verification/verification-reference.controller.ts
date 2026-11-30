import { Body, Controller, Get, Header, HttpCode, Param, Post, Res } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { ApiException } from '../common/api.exception';
import { ReferenceRequestDto, RespondReferenceDto } from './verification.dto';
import { VerificationService } from './verification.service';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const shell = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(title)}</title>
<style>body{margin:0;background:#F6F5FC;font-family:Arial,sans-serif;color:#4a4868}main{max-width:480px;margin:32px auto;background:#fff;border-radius:16px;padding:28px}
h1{font-size:20px;color:#17153F;margin:0 0 12px}.brand{font-weight:800;letter-spacing:-.01em;color:#17153F;font-size:22px;margin-bottom:16px}
label{display:block;margin:12px 0 4px;font-weight:700}textarea{width:100%;box-sizing:border-box;border:1px solid #cfcde6;border-radius:8px;padding:8px;min-height:80px}
button{margin-top:16px;margin-right:8px;background:#5145D8;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:700;font-size:15px}
button.secondary{background:#fff;color:#5145D8;border:2px solid #5145D8}</style></head>
<body><main><div class="brand">ATARAH</div>${body}</main></body></html>`;

/**
 * The referee's side of a reference request (P2-M6). No sign-in: the one-time link in the email is the credential.
 * JSON endpoints for the web app (P3) and a small server-rendered page for the link in the email until then.
 */
@ApiTags('Verification')
@Public()
@Controller('verification/references')
export class VerificationReferenceController {
  constructor(private readonly verification: VerificationService) {}

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiEnvelope(ReferenceRequestDto)
  @Get(':token')
  verificationReferenceRequest(@Param('token') token: string) {
    return this.verification.referenceRequest(token);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post(':token/respond')
  respondToVerificationReference(@Param('token') token: string, @Body() dto: RespondReferenceDto) {
    return this.verification.respondToReference(token, dto.confirm, dto.comment);
  }

  @ApiExcludeEndpoint()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @Get(':token/page')
  async page(@Param('token') token: string, @Res() res: Response): Promise<void> {
    try {
      const r = await this.verification.referenceRequest(token);
      if (r.status !== 'PENDING') {
        res
          .type('html')
          .send(
            shell('Thank you', '<h1>Thank you</h1><p>You already responded to this request.</p>'),
          );
        return;
      }
      const what =
        r.about === 'SKILL'
          ? `their skill${r.skillName ? ` in ${esc(r.skillName)}` : ''}`
          : 'their work as a creative';
      res.type('html').send(
        shell(
          'Confirm a reference',
          `<h1>Hello ${esc(r.refereeName)}</h1>
<p><strong>${esc(r.applicantName)}</strong> named you as a ${esc(r.relationship.toLowerCase())} reference for ${what} on Atarah.</p>
<form method="post" action="">
<label for="comment">A sentence or two about their work (optional, only the reviewer sees it)</label>
<textarea id="comment" name="comment" maxlength="1000"></textarea>
<button type="submit" name="confirm" value="yes">Yes, I know them</button>
<button class="secondary" type="submit" name="confirm" value="no">I do not know them</button>
</form>`,
        ),
      );
    } catch (err) {
      if (err instanceof ApiException) {
        res
          .status(404)
          .type('html')
          .send(
            shell(
              'Link not valid',
              '<h1>This link is not valid any more</h1><p>It may have expired or already been used.</p>',
            ),
          );
        return;
      }
      throw err;
    }
  }

  @ApiExcludeEndpoint()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @Post(':token/page')
  async answer(
    @Param('token') token: string,
    @Body() body: { confirm?: string; comment?: string },
    @Res() res: Response,
  ): Promise<void> {
    try {
      const yes = body?.confirm === 'yes';
      await this.verification.respondToReference(
        token,
        yes,
        typeof body?.comment === 'string' ? body.comment.slice(0, 1000) : undefined,
      );
      res
        .type('html')
        .send(
          shell(
            'Thank you',
            '<h1>Thank you</h1><p>Your answer was recorded. You can close this page.</p>',
          ),
        );
    } catch (err) {
      if (err instanceof ApiException) {
        res
          .status(409)
          .type('html')
          .send(
            shell(
              'Could not record',
              '<h1>We could not record that</h1><p>The link may have expired or already been used.</p>',
            ),
          );
        return;
      }
      throw err;
    }
  }
}
