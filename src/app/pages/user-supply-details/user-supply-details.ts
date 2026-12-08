import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { UserPanelHeader } from '../../shared/headers/user-panel-header/user-panel-header';
import { UserPanelFooter } from '../../shared/footers/user-panel-footer/user-panel-footer';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { UserService } from '../../core/services/user.service';
import { loadState } from '../../core/utils/load-state';
import { LoadError } from '../../shared/feedback/load-error/load-error';
import { HumanDesignForm } from '../../shared/forms/human-design-form/human-design-form';
import { NumerologyForm } from '../../shared/forms/numerology-form/numerology-form';
import { AstrologyForm } from '../../shared/forms/astrology-form/astrology-form';
import { PerfectPlainTrigger } from '../../shared/perfect-plain-trigger/perfect-plain-trigger';
import { FormModal } from '../../shared/modal/form-modal/form-modal';
import { userLabel } from '../../core/utils/pronoun';
import { SupplyService } from '../../core/services/supply.service';
import { PilarRevisaoService } from '../../core/services/pilar-revisao.service';
import { estaARevisar } from '../../core/models/revisao.model';
import { NewUserForm } from '../../shared/forms/new-user-form/new-user-form';
import { WelcomeBand } from '../../shared/headers/welcome-band/welcome-band';
import { MapRow } from '../../shared/list/map-row/map-row';
import { PILLAR_IMAGES } from '../../shared/cards/panel-card/panel-card';

type Pilar = 'human-design' | 'numerology' | 'astrology';
type PanelModal = Pilar | 'perfect-plain';

/** Situação de um pilar na ficha (spec 011, Estratégia 5; spec 012). */
export type StatusPilar = 'vazio' | 'a_revisar' | 'salvo' | 'gerado';

export interface SituacaoPilar {
  status: StatusPilar;
  /** Dados de nascimento mudaram depois da revisão (spec 012). */
  nascimentoAlterado: boolean;
}

const ROTULO_STATUS: Record<StatusPilar, string> = {
  vazio: 'Não preenchido',
  a_revisar: 'A revisar',
  salvo: 'Dados salvos',
  gerado: 'Análise gerada',
};

const TOM_STATUS: Record<StatusPilar, '' | 'review' | 'saved' | 'done'> = {
  vazio: '',
  a_revisar: 'review',
  salvo: 'saved',
  gerado: 'done',
};

export const MENSAGEM_ESCOLHER_CIDADE =
  'Escolha a cidade de nascimento na lista para preencher automaticamente.';

const PILARES: readonly {
  chave: Pilar;
  titulo: string;
  kicker: string;
  imagem: string;
}[] = [
  {
    chave: 'human-design',
    titulo: 'Desenho Humano',
    kicker: 'Estratégia natural',
    imagem: PILLAR_IMAGES.humanDesign,
  },
  {
    chave: 'numerology',
    titulo: 'Numerologia',
    kicker: 'A vibração do destino',
    imagem: PILLAR_IMAGES.numerology,
  },
  {
    chave: 'astrology',
    titulo: 'Astrologia',
    kicker: 'O mapa do sucesso',
    imagem: PILLAR_IMAGES.astrology,
  },
];

@Component({
  selector: 'app-user-supply-details',
  imports: [
    UserPanelHeader,
    UserPanelFooter,
    WelcomeBand,
    MapRow,
    LoadError,
    FormModal,
    HumanDesignForm,
    NumerologyForm,
    AstrologyForm,
    PerfectPlainTrigger,
    NewUserForm,
  ],
  templateUrl: './user-supply-details.html',
  styleUrl: './user-supply-details.scss',
})
export class UserSupplyDetails implements OnInit {
  /** Id do usuário (parâmetro `:userId` da rota). */
  userId = input.required<string>();
  router = inject(Router);
  service = inject(UserService);
  private readonly supply = inject(SupplyService);
  private readonly revisao = inject(PilarRevisaoService);

  protected readonly pilares = PILARES;

  /** Cabeçalho do usuário: skeleton enquanto carrega, erro inline se falhar. */
  readonly user = loadState(() => this.service.findUserById(this.userId()));
  readonly userData = computed(() => this.user.data());

  /** "Usuária"/"Usuário" conforme o pronome escolhido no cadastro. */
  readonly userTerm = computed(() => userLabel(this.userData()?.pronoun));

  /** Nome na faixa: skeleton enquanto carrega; com erro, só o termo. */
  readonly nomeNaFaixa = computed(() =>
    this.user.status() === 'error' ? this.userTerm() : (this.userData()?.fullName ?? null),
  );

  /** "Florianópolis-SC" (como é gravado) vira "Florianópolis, SC". */
  readonly local = computed(() => {
    const lugar = this.userData()?.birthPlace ?? '';
    const sep = lugar.lastIndexOf('-');
    return sep > 0 ? `${lugar.slice(0, sep)}, ${lugar.slice(sep + 1)}` : lugar;
  });

  /** Situação dos três pilares; recarrega ao fechar um formulário. */
  readonly status = loadState(() => this.carregarStatus());

  readonly openModal = signal<PanelModal | null>(null);

  /** Pilar sendo preenchido automaticamente (botão ocupado). */
  readonly preenchendo = signal<Pilar | null>(null);
  /** Cidade fora da lista: o cadastro abre com esta mensagem (spec 012). */
  readonly avisoCadastro = signal<string | null>(null);
  readonly editarCadastro = signal(false);

  ngOnInit() {
    this.user.load();
    this.status.load();
  }

  fechar() {
    this.openModal.set(null);
    this.status.load();
  }

  protected situacao(pilar: Pilar): SituacaoPilar | null {
    return this.status.data()?.[pilar] ?? null;
  }

  protected rotuloStatus(pilar: Pilar): string {
    const s = this.situacao(pilar);
    return s ? ROTULO_STATUS[s.status] : '';
  }

  protected tomStatus(pilar: Pilar): '' | 'review' | 'saved' | 'done' {
    const s = this.situacao(pilar);
    return s ? TOM_STATUS[s.status] : '';
  }

  /**
   * Spec 013: link para a análise do pilar na gestão. Aparece com a análise
   * gerada — ou quando a situação dos pilares não pôde ser lida (hoje, a
   * Analista: as leituras do pilar e do `check` ainda são só ADMIN/MANAGER);
   * a tela da análise trata o "ainda não gerada".
   */
  protected podeVerAnalise(pilar: Pilar): boolean {
    if (this.status.status() === 'error') return true;
    return this.situacao(pilar)?.status === 'gerado';
  }

  abrirAnalise(pilar: Pilar | 'perfect-plain') {
    this.router.navigate(['/user-supply', this.userId(), 'analise', pilar]);
  }

  /** "Preencher automaticamente" um pilar vazio (spec 012, Estratégia 7). */
  async preencher(pilar: Pilar) {
    this.preenchendo.set(pilar);
    this.avisoCadastro.set(null);
    try {
      await firstValueFrom(this.revisao.preencher(pilar, this.userId()));
      await this.status.load();
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 422) {
        // Sem município reconhecido: leva ao cadastro para escolher a cidade.
        this.avisoCadastro.set(MENSAGEM_ESCOLHER_CIDADE);
        this.editarCadastro.set(true);
      } else {
        throw e;
      }
    } finally {
      this.preenchendo.set(null);
    }
  }

  /** Cadastro salvo: recarrega o cabeçalho e a situação dos pilares. */
  aposEditarCadastro() {
    this.avisoCadastro.set(null);
    this.user.load();
    this.status.load();
  }

  private async carregarStatus(): Promise<Record<Pilar, SituacaoPilar>> {
    const id = this.userId();
    const pares = await Promise.all(
      PILARES.map(async ({ chave }): Promise<[Pilar, SituacaoPilar]> => {
        const pilar = await firstValueFrom(this.revisao.doUsuario(chave, id));
        const nascimentoAlterado = !!pilar?.nascimentoAlterado;
        if (!pilar) return [chave, { status: 'vazio', nascimentoAlterado }];
        // A revisar não gera análise: nem consulta o supply.
        if (estaARevisar(pilar)) return [chave, { status: 'a_revisar', nascimentoAlterado }];
        const gerado = await firstValueFrom(this.supply.isSupplyForThisUser(id, chave));
        return [chave, { status: gerado ? 'gerado' : 'salvo', nascimentoAlterado }];
      }),
    );
    return Object.fromEntries(pares) as Record<Pilar, SituacaoPilar>;
  }
}
