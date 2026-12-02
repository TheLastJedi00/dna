import { computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { LoginService } from '../core/services/login.service';
import { UserService } from '../core/services/user.service';

/**
 * Dados da faixa compacta das páginas de pilar e do Plano Perfeito (spec 011,
 * Estratégia 5): o nome da pessoa (some se a leitura falhar, sem travar a
 * página) e para onde o "voltar" leva — a gestão volta para a ficha do
 * usuário; o próprio usuário, para o Início.
 *
 * Chamar em contexto de injeção (inicializador de campo).
 */
export function faixaDoPilar(userId: () => string) {
  const login = inject(LoginService);
  const users = inject(UserService);
  const nome = signal<string | null>(null);
  const gestao = computed(() => login.roles().some((role) => role !== 'USER'));

  effect(() => {
    const id = userId();
    if (!id) return;
    firstValueFrom(users.findMe(id))
      .then((u) => nome.set(u?.fullName?.trim() || null))
      .catch(() => nome.set(null));
  });

  return {
    nome,
    voltarPara: computed(() => (gestao() ? `/user-supply/${userId()}` : '/dashboard')),
    voltarTexto: computed(() => (gestao() ? 'Ficha do usuário' : 'Início')),
  };
}
