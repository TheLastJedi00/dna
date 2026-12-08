import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isPilarAnalise } from '../constants/supply-catalog';

/**
 * Spec 013: `user-supply/:userId/analise/:pilar` só abre para os 4 pilares da
 * análise; qualquer outro valor volta para a ficha do usuário.
 */
export const pilarAnaliseGuard: CanActivateFn = (route) => {
  if (isPilarAnalise(route.paramMap.get('pilar'))) {
    return true;
  }
  return inject(Router).createUrlTree(['/user-supply', route.paramMap.get('userId') ?? '']);
};
