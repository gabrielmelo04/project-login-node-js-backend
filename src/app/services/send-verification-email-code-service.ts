import { addHours } from 'date-fns';
import { env } from '../../env';
import { generate5DigitCode } from '../../shared/utils/generate-5-digit-code';
import { AccountRepository } from '../repositories/account-repository';
import { EmailVerificationRepository } from '../repositories/email-verification-repository';

type SendVerificationEmailCodeInput = {
  email: string;
  name: string;
  mailer: { sendMail: (options: Record<string, unknown>) => Promise<unknown> };
};

function resolveFromEmail() {
  return env.SMTP_FROM ?? env.SMTP_USER;
}

export class SendVerificationEmailCodeService {
  async execute(data: SendVerificationEmailCodeInput) {
    const accountRepository = new AccountRepository();
    const emailVerificationRepository = new EmailVerificationRepository();

    const localAccount = await accountRepository.findByProviderAccountIdAndProvider(
      data.email,
      'local',
    );

    if (!localAccount) {
      return;
    }

    const from = resolveFromEmail();

    if (!from) {
      throw new Error('SMTP_FROM ou SMTP_USER deve estar configurado para envio de e-mail.');
    }

    const code = generate5DigitCode();

    await emailVerificationRepository.invalidatePreviousPendingByAccountAndMode(
      localAccount.id,
      'VE',
    );

    await emailVerificationRepository.create({
      accountId: localAccount.id,
      code,
      mode: 'VE',
      expireAt: addHours(new Date(), 1),
    });

    try {
      await data.mailer.sendMail({
        from,
        to: data.email,
        subject: 'Ative sua conta',
        text: `Ola ${data.name}, seu codigo de verificacao e ${code}. Ele expira em 1 hora.`,
        html: `<div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937;">\n        <h2 style="margin: 0 0 12px;">Ative sua conta</h2>\n        <p>Ola, ${data.name}.</p>\n        <p>Use o codigo abaixo para verificar seu e-mail e ativar a conta:</p>\n        <div style="font-size: 28px; font-weight: 700; letter-spacing: 6px; margin: 16px 0;">${code}</div>\n        <p>Esse codigo expira em <strong>1 hora</strong>.</p>\n      </div>`,
      });
    } catch (err) {
      console.error(`[MAIL][SEND-ERROR] Falha ao enviar para: ${data.email}`, err);
      throw err;
    }
  }
}
