import { eq } from 'drizzle-orm';
import { db } from '../../infra/database';
import { file } from '../../infra/database/schemas/files';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbExecutor = typeof db | Tx;

export class FileRepository {
  constructor(private readonly executor: DbExecutor = db) {}

  async findByUserId(userId: string) {
    const [userFile] = await this.executor
      .select()
      .from(file)
      .where(eq(file.user_id, userId))
      .limit(1);

    return userFile ?? null;
  }
}
