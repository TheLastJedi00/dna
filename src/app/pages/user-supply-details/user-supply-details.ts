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
import { DnaStatusService } from '../../core/services/dna-status.service';
import { SupplyService } from '../../core/services/supply.service';
import { DnaStatus } from '../../core/models/dna-status.model';
import { WelcomeBand } from '../../shared/headers/welcome-band/welcome-band';
import { MapRow } from '../../shared/list/map-row/map-row';
import { PILLAR_IMAGES } from '../../shared/cards/panel-card/panel-card';

type Pilar = 'human-design' | 'numerology' | 'astrology';
type PanelModal = Pilar | 'perfect-plain';

/** Situação de um pilar na ficha (spec 011, Estratégia 5). */
export type StatusPilar = 'vazio' | 'salvo' | 'gerado';

const ROTULO_STATUS: Record<StatusPilar, string> = {
  vazio: 'Não preenchido',
  salvo: 'Dados salvos',
  gerado: 'Análise gerada',
};

const PILARES: readonly {
  chave: Pilar;
  status: keyof DnaStatus;
  titulo: string;
  kicker: string;
  imagem: string;
}[] = [
  {
    chave: 'human-design',
    status: 'human_design',
    titulo: 'Desenho Humano',
    kicker: 'Estratégia natural',
    imagem: PILLAR_IMAGES.humanDesign,
  },
  {
    chave: 'numerology',
    status: 'numerology',
    titulo: 'Numerologia',
    kicker: 'A vibração do destino',
    imagem: PILLAR_IMAGES.numerology,
  },
  {
    chave: 'astrology',
    status: 'astrology',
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
  ],
  templateUrl: './user-supply-details.html',
  styleUrl: './user-supply-details.scss',
})
export class UserSupplyDetails implements OnInit {
  /** Id do usuário (parâmetro `:userId` da rota). */
  userId = input.required<string>();
  router = inject(Router);
  service = inject(UserService);
  private readonly dnaStatus = inject(DnaStatusService);
  private readonly supply = inject(SupplyService);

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

  ngOnInit() {
    this.user.load();
    this.status.load();
  }

  fechar() {
    this.openModal.set(null);
    this.status.load();
  }

  protected rotuloStatus(pilar: Pilar): string {
    const s = this.status.data()?.[pilar];
    return s ? ROTULO_STATUS[s] : '';
  }

  protected tomStatus(pilar: Pilar): '' | 'saved' | 'done' {
    const s = this.status.data()?.[pilar];
    return s === 'gerado' ? 'done' : s === 'salvo' ? 'saved' : '';
  }

  private async carregarStatus(): Promise<Record<Pilar, StatusPilar>> {
    const id = this.userId();
    const dna = await firstValueFrom(this.dnaStatus.getStatusByUserId(id)).catch((e) => {
      // Recém-cadastrado ainda não tem status: nada preenchido.
      if (e instanceof HttpErrorResponse && e.status === 404) return null;
      throw e;
    });
    const pares = await Promise.all(
      PILARES.map(async ({ chave, status }): Promise<[Pilar, StatusPilar]> => {
        if (!dna?.[status]) return [chave, 'vazio'];
        const gerado = await firstValueFrom(this.supply.isSupplyForThisUser(id, chave));
        return [chave, gerado ? 'gerado' : 'salvo'];
      }),
    );
    return Object.fromEntries(pares) as Record<Pilar, StatusPilar>;
  }
}
