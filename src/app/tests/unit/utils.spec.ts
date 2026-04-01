import { describe, expect, it } from 'vitest';
import { comparePasswordAndPasswordHash } from '../../shared/utils/comparePasswordAndPasswordHash';
import { createHashPassword } from '../../shared/utils/createHashPassword';

describe('createHashPassword', () => {
  it('deve gerar um hash diferente da senha original', async () => {
    const senha = 'senha123';
    const hash = await createHashPassword(senha);
    expect(hash).not.toBe(senha);
    expect(hash.length).toBeGreaterThan(20);
  });
});

describe('comparePasswordAndPasswordHash', () => {
  it('deve retornar true para senha correta', async () => {
    const senha = 'senha123';
    const hash = await createHashPassword(senha);
    const result = await comparePasswordAndPasswordHash(senha, hash);
    expect(result).toBe(true);
  });

  it('deve retornar false para senha incorreta', async () => {
    const senha = 'senha123';
    const hash = await createHashPassword(senha);
    const result = await comparePasswordAndPasswordHash('errada', hash);
    expect(result).toBe(false);
  });
});
