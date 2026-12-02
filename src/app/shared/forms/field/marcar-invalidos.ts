import { AbstractControl, FormArray, FormGroup } from '@angular/forms';

/**
 * Na reedição, mostra já com o erro todo campo **preenchido** fora da regra
 * (spec 011, Estratégia 4). Campo vazio segue o fluxo normal: o erro aparece
 * depois do blur ou da tentativa de salvar.
 */
export function marcarInvalidosPreenchidos(control: AbstractControl): void {
  if (control instanceof FormGroup || control instanceof FormArray) {
    Object.values(control.controls).forEach(marcarInvalidosPreenchidos);
    return;
  }
  if (control.invalid && control.value !== null && control.value !== '') {
    control.markAsTouched();
  }
}
