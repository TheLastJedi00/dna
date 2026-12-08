import { roleGuard } from './core/guards/role-guard';
import { routes } from './app.routes';
import { pilarAnaliseGuard } from './core/guards/pilar-analise-guard';
import { edicaoPendenteGuard } from './pages/pillar-analysis/edicao-pendente-guard';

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

describe('rotas (spec 013: análise do pilar na gestão)', () => {
  const analise = routes.find((r) => r.path === 'user-supply/:userId/analise/:pilar');

  it('existe e fica sob a ficha, com o roleGuard e o guard do pilar', () => {
    expect(analise).toBeDefined();
    expect(analise?.canActivate).toContain(roleGuard);
    expect(analise?.canActivate).toContain(pilarAnaliseGuard);
  });

  it('pede confirmação ao sair com um tópico em edição', () => {
    expect(analise?.canDeactivate).toContain(edicaoPendenteGuard);
  });
});
