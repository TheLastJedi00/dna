import { roleGuard } from './core/guards/role-guard';
import { routes } from './app.routes';

describe('rotas (spec 010: "usuários" no lugar de "maestras")', () => {
  const paths = routes.map((r) => r.path);

  it('detalhe do usuário na gestão é user-supply/:userId', () => {
    expect(paths).toContain('user-supply/:userId');
  });

  it('o endereço antigo management/maestras redireciona para management/users', () => {
    const old = routes.find((r) => r.path === 'management/maestras');
    expect(old?.redirectTo).toBe('management/users');
  });
});

describe('rotas (spec 012: selo e botões da revisão só para a gestão)', () => {
  it('a ficha com "A revisar" e "Preencher automaticamente" exige o roleGuard', () => {
    const ficha = routes.find((r) => r.path === 'user-supply/:userId');
    expect(ficha?.canActivate).toContain(roleGuard);
  });
});
