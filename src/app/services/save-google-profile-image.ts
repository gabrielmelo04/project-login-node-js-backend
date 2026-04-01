import { randomUUID } from 'node:crypto';
import axios from 'axios';
import { eq } from 'drizzle-orm';
import { db } from '../../infra/database';
import { file } from '../../infra/database/schemas/files';
import { user } from '../../infra/database/schemas/users';
import { uploadUserImage } from '../../infra/r2/upload-user-image';

/**
 * Baixa a imagem do Google, salva no R2 e associa ao usuário
 * @param userId id do usuário
 * @param googleImageUrl url da imagem do Google
 * @returns url pública salva no R2
 */
type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function saveGoogleProfileImage(
  userId: string,
  googleImageUrl: string,
  executor: DbExecutor = db,
) {
  // Baixa a imagem
  const response = await axios.get(googleImageUrl, { responseType: 'arraybuffer' });
  const buffer = Buffer.from(response.data);
  const contentType = response.headers['content-type'] || 'image/jpeg';
  // Salva no R2 e obtém a url e o key
  const key = `imagens/${userId}/${randomUUID()}`;
  const url = await uploadUserImage(buffer, contentType, userId, key);

  // Verifica se já existe imagem para o usuário
  const [existingFile] = await executor
    .select()
    .from(file)
    .where(eq(file.user_id, userId))
    .limit(1);
  let fileId: string;
  if (existingFile) {
    // Atualiza o registro existente
    fileId = existingFile.id;
    await executor
      .update(file)
      .set({
        url,
        key_file: key,
        provider: 'r2',
        mime_type: contentType,
        size_file: buffer.length,
        is_public: true,
        created_at: new Date(),
      })
      .where(eq(file.id, fileId));
  } else {
    // Insere novo registro
    fileId = randomUUID();
    await executor.insert(file).values({
      id: fileId,
      user_id: userId,
      url,
      key_file: key,
      provider: 'r2',
      mime_type: contentType,
      size_file: buffer.length,
      is_public: true,
      created_at: new Date(),
    });
  }
  // Atualiza o usuário para apontar para a nova foto
  await executor.update(user).set({ profile_file_id: fileId }).where(eq(user.id, userId));
  return url;
}
