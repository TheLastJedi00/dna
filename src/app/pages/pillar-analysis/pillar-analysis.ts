import { Component, computed, DOCUMENT, inject, input, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PilarAnalise, SecaoAnalise, SUPPLY_CATALOG } from '../../core/constants/supply-catalog';
import { SupplyGestao, Topic } from '../../core/models/supply.model';
import { httpErrorMessage } from '../../core/utils/http-error-message';
import { SupplyService } from '../../core/services/supply.service';
import { UserService } from '../../core/services/user.service';
import { loadState } from '../../core/utils/load-state';
import { userLabel, userSubject } from '../../core/utils/pronoun';
import { PillarLoad } from '../../shared/feedback/pillar-load/pillar-load';
import { UserPanelFooter } from '../../shared/footers/user-panel-footer/user-panel-footer';
import { UserPanelHeader } from '../../shared/headers/user-panel-header/user-panel-header';
import { WelcomeBand } from '../../shared/headers/welcome-band/welcome-band';
import { TopicEditor } from '../../shared/supply/topic-editor/topic-editor';

/** Seção do catálogo com os módulos que já foram gerados (ou `null`). */
export interface BlocoAnalise {
  secao: SecaoAnalise;
  modulos: { modulo: string; supply: SupplyGestao | null }[];
}

const DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** "Editado por Bia em 08/12/2026 às 09:00" (spec 013, Estratégia 8). */
export function textoEdicao(
  supply: Pick<SupplyGestao, 'editadoEm' | 'editadoPorNome'>,
): string | null {
  if (!supply.editadoEm) return null;
  const quando = new Date(supply.editadoEm);
  if (Number.isNaN(quando.getTime())) return null;
  const [data, hora] = DATA_HORA.format(quando).split(', ');
  const quem = supply.editadoPorNome ?? 'alguém da equipe';
  return `Editado por ${quem} em ${data} às ${hora}`;
}

/**
 * Spec 013: análise de um pilar na gestão — leitura e edição por tópico, numa
 * rota própria sob a ficha. O Voltar leva à ficha (`user-supply/:userId`).
 */
@Component({
  selector: 'app-pillar-analysis',
  imports: [UserPanelHeader, UserPanelFooter, WelcomeBand, PillarLoad, TopicEditor],
  templateUrl: './pillar-analysis.html',
  host: { '(window:beforeunload)': 'avisarAntesDeFechar($event)' },
  styleUrl: './pillar-analysis.scss',
})
export class PillarAnalysis implements OnInit {
  /** Parâmetros da rota (`withComponentInputBinding`). */
  userId = input.required<string>();
  pilar = input.required<PilarAnalise>();

  private readonly router = inject(Router);
  private readonly users = inject(UserService);
  private readonly supply = inject(SupplyService);
  private readonly document = inject(DOCUMENT);

  readonly catalogo = computed(() => SUPPLY_CATALOG[this.pilar()]);

  readonly user = loadState(() => firstValueFrom(this.users.findUserById(this.userId())));
  readonly analise = loadState(
    () => firstValueFrom(this.supply.listarDaGestao(this.userId(), this.pilar())),
    { isEmpty: (lista) => lista.length === 0 },
  );

  /** Nome na faixa; com erro no cadastro, só "Usuária"/"Usuário". */
  readonly nome = computed(() =>
    this.user.status() === 'error' ? userLabel(undefined) : (this.user.data()?.fullName ?? null),
  );

  /** "a usuária" / "o usuário", pelo pronome do cadastro. */
  readonly sujeito = computed(() => userSubject(this.user.data()?.pronoun));

  readonly textoVoltar = computed(() => {
    const primeiro = this.user.data()?.fullName?.trim().split(/\s+/)[0];
    return primeiro ? `Ficha de ${primeiro}` : 'Ficha do usuário';
  });

  readonly blocos = computed<BlocoAnalise[]>(() => {
    const porModulo = new Map((this.analise.data() ?? []).map((s) => [s.module, s]));
    return this.catalogo().secoes.map((secao) => ({
      secao,
      modulos: secao.modulos.map((modulo) => ({ modulo, supply: porModulo.get(modulo) ?? null })),
    }));
  });

  protected readonly textoEdicao = textoEdicao;

  /** Tópico em edição (`<módulo>:<índice>`); só um por vez. */
  readonly editando = signal<string | null>(null);
  readonly salvando = signal(false);
  readonly erroEdicao = signal<string | null>(null);

  /** Há edição aberta (o canDeactivate pede confirmação para sair). */
  readonly temEdicaoAberta = computed(() => this.editando() !== null);

  /** Recarregar ou fechar a aba com edição aberta: o navegador pergunta. */
  avisarAntesDeFechar(evento: BeforeUnloadEvent) {
    if (this.temEdicaoAberta()) evento.preventDefault();
  }

  chave(modulo: string, indice: number): string {
    return `${modulo}:${indice}`;
  }

  abrirEdicao(modulo: string, indice: number) {
    if (this.editando() !== null) return;
    this.erroEdicao.set(null);
    this.editando.set(this.chave(modulo, indice));
  }

  cancelarEdicao() {
    if (this.salvando()) return;
    this.erroEdicao.set(null);
    this.editando.set(null);
  }

  /** Grava o tópico e troca o módulo pelo que a API devolveu (com o selo). */
  async salvarTopico(modulo: string, indice: number, topico: Topic) {
    this.salvando.set(true);
    this.erroEdicao.set(null);
    try {
      const atualizado = await firstValueFrom(
        this.supply.editarTopico(this.userId(), this.pilar(), modulo, indice, topico),
      );
      this.analise.set(
        (this.analise.data() ?? []).map((s) => (s.module === modulo ? atualizado : s)),
      );
      this.editando.set(null);
    } catch (e) {
      this.erroEdicao.set(httpErrorMessage(e, { preferServer: true }));
    } finally {
      this.salvando.set(false);
    }
  }

  ngOnInit() {
    // A rota é filha da ficha: sem isto, abre na rolagem em que a ficha estava.
    this.document.defaultView?.scrollTo({ top: 0 });
    this.user.load();
    this.analise.load();
  }

  voltar() {
    this.router.navigate(['/user-supply', this.userId()]);
  }

  /** Índice: rola até a seção e leva o foco para o título dela. */
  irPara(chave: string) {
    const titulo = this.document.getElementById(`secao-${chave}`);
    titulo?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    titulo?.focus({ preventScroll: true });
  }
}
