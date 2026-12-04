import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, shareReplay, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Municipio {
  ibge: number;
  nome: string;
}

/** Sem acento, minúsculo e com espaços simples (igual à API). */
export function normalizarNome(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function municipioPorNome(lista: Municipio[], nome: string): Municipio | null {
  const alvo = normalizarNome(nome);
  if (!alvo) return null;
  return lista.find((m) => normalizarNome(m.nome) === alvo) ?? null;
}

/**
 * Cidades de nascimento por UF (spec 012, Estratégia 3). Cada UF é buscada uma
 * vez por sessão; erro não fica em cache.
 */
@Injectable({ providedIn: 'root' })
export class MunicipioService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/municipios`;
  private readonly cache = new Map<string, Observable<Municipio[]>>();

  daUf(uf: string): Observable<Municipio[]> {
    const emCache = this.cache.get(uf);
    if (emCache) return emCache;
    const busca = this.http
      .get<Municipio[]>(this.api, { params: new HttpParams().set('uf', uf) })
      .pipe(
        catchError((erro) => {
          this.cache.delete(uf);
          return throwError(() => erro);
        }),
        shareReplay(1),
      );
    this.cache.set(uf, busca);
    return busca;
  }
}
