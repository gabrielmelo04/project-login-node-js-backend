import { addMinutes } from 'date-fns';
import { env } from '../../env';
import { AccountRepository } from '../repositories/account-repository';
import { EmailVerificationRepository } from '../repositories/email-verification-repository';
import { UserRepository } from '../repositories/user-repository';
import { generate5DigitCode } from '../../shared/utils/generate-5-digit-code';

type RequestPasswordResetInput = {
  email: string;
  mailer: { sendMail: (options: Record<string, unknown>) => Promise<unknown> };
};

function resolveFromEmail() {
  return env.SMTP_FROM ?? env.SMTP_USER;
}

export class RequestPasswordResetService {
  async execute(data: RequestPasswordResetInput) {
    const accountRepository = new AccountRepository();
    const userRepository = new UserRepository();
    const emailVerificationRepository = new EmailVerificationRepository();

    const localAccount = await accountRepository.findByProviderAccountIdAndProvider(
      data.email,
      'local',
    );

    // Não revela se o email existe para evitar enumeração de usuários.
    if (!localAccount) {
      return;
    }

    const userFound = await userRepository.findUserById(localAccount.user_id);
    const from = resolveFromEmail();

    if (!from) {
      throw new Error('SMTP_FROM ou SMTP_USER deve estar configurado para envio de e-mail.');
    }

    const code = generate5DigitCode();

    await emailVerificationRepository.invalidatePreviousPendingByAccountAndMode(
      localAccount.id,
      'VP',
    );

    await emailVerificationRepository.create({
      accountId: localAccount.id,
      code,
      mode: 'VP',
      expireAt: addMinutes(new Date(), 5),
    });

    await data.mailer.sendMail({
      from,
      to: data.email,
      subject: 'Codigo para redefinir sua senha',
      text: `Seu codigo para redefinir a senha e ${code}. Ele expira em 5 minutos.`,
      html: `<div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937;">
        <h2 style="margin: 0 0 12px;">Redefinicao de senha</h2>
        <p>Ola, ${userFound?.name ?? 'usuario'}.</p>
        <p>Use o codigo abaixo para redefinir sua senha:</p>
        <div style="font-size: 28px; font-weight: 700; letter-spacing: 6px; margin: 16px 0;">${code}</div>
        <p>Esse codigo expira em <strong>5 minutos</strong>.</p>
      </div>`,
    });
  }
}
