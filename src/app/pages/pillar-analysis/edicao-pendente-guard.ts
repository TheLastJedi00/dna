import { DOCUMENT, inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

export const MENSAGEM_EDICAO_PENDENTE =
  'Há um tópico em edição que não foi salvo. Sair e descartar as alterações?';

/** Spec 013, Estratégia 9: sair com um tópico em edição pede confirmação. */
export const edicaoPendenteGuard: CanDeactivateFn<{ temEdicaoAberta(): boolean }> = (pagina) => {
  if (!pagina.temEdicaoAberta()) return true;
  const janela = inject(DOCUMENT).defaultView;
  return janela ? janela.confirm(MENSAGEM_EDICAO_PENDENTE) : true;
};
