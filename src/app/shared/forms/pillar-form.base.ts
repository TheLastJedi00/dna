import { computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { loadState } from '../../core/utils/load-state';
import { DnaStatus } from '../../core/models/dna-status.model';
import { DnaStatusService } from '../../core/services/dna-status.service';
import { SupplyService } from '../../core/services/supply.service';
import { PilarRevisaoService } from '../../core/services/pilar-revisao.service';
import { CamposDeRevisao, estaARevisar } from '../../core/models/revisao.model';
import { MODULOS_VALIDOS } from '../../core/constants/supply-catalog';
import { mapComLimite } from '../../core/utils/concorrencia';

/** Módulos gerados ao mesmo tempo (cada um é uma chamada ao Gemini na API). */
const GERACAO_SIMULTANEA = 5;

export type Pillar = 'astrology' | 'human-design' | 'numerology';

/**
 * Lógica comum dos formulários de pilar (astrology/human-design/numerology):
 * carrega o status do DNA, checa/gera o supply e controla loading. Cada form
 * concreto informa o pilar, como checar o status e como carregar seus dados.
 *
 * Duas formas de "carregando", de propósito:
 * - **leitura** (`initState`): skeleton no lugar do bloco e erro inline com
 *   "Tentar novamente";
 * - **ação** (`isLoading`: salvar, gerar análise): overlay de tela cheia.
 */
export abstract class PillarFormBase {
  protected abstract readonly pillar: Pillar;
  protected abstract hasPillarData(status: DnaStatus | null): boolean;
  /** Busca os dados do pilar. Deve **propagar** falhas (o `initState` as exibe). */
  protected abstract loadPillarData(): Promise<void>;

  protected readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  private readonly dnaStatusService = inject(DnaStatusService);
  private readonly supplyService = inject(SupplyService);
  private readonly revisaoService = inject(PilarRevisaoService);

  readonly userId = signal('');
  /** Leitura inicial: status do DNA → (se cadastrado) dados do pilar + supply. */
  readonly initState = loadState(() => this.fetchPillarState());
  /** Ação em curso (salvar / gerar análise). */
  readonly isLoading = signal(false);
  readonly loadingMessage = signal<string | null>(null);
  readonly dnaStatus = signal<DnaStatus | null>(null);
  readonly isSupplyCreated = signal(false);

  /** Origem e revisão do pilar carregado (spec 012); cada form informa. */
  readonly dadosDeRevisao = signal<(CamposDeRevisao & { id?: string }) | null>(null);
  /** Preenchido automaticamente e ainda não conferido: sem gerar análise. */
  readonly aRevisar = computed(() => estaARevisar(this.dadosDeRevisao()));

  /**
   * "Ver Análise do DNA": a análise do pilar na gestão (spec 013), com o
   * Voltar levando à ficha. Os formulários de pilar só existem na ficha.
   */
  verAnalise(): void {
    this.router.navigate(['/user-supply', this.userId(), 'analise', this.pillar]);
  }

  /** "Confirmar sem alterar" (spec 012, Estratégia 6). */
  async confirmar(): Promise<void> {
    const id = this.dadosDeRevisao()?.id;
    if (!id) return;
    this.isLoading.set(true);
    try {
      await firstValueFrom(this.revisaoService.confirmar(this.pillar, id));
      await this.reload();
    } catch {
      // erro HTTP exibido pelo errorInterceptor global
    } finally {
      this.isLoading.set(false);
    }
  }

  /** true enquanto o analista reedita os dados já cadastrados do pilar. */
  readonly isEditing = signal(false);
  /**
   * Avisa que os dados do pilar mudaram depois do conteúdo ter sido gerado.
   * É efêmero de propósito (spec 007): vale para a sessão em que a edição
   * aconteceu e não é persistido.
   */
  readonly outdatedPillar = signal(false);

  /** Entra em edição; cada form concreto preenche o formulário com os dados. */
  startEdit(): void {
    this.prefillForm();
    this.isEditing.set(true);
  }

  /** Sai da edição sem salvar. */
  cancelEdit(): void {
    this.isEditing.set(false);
  }

  /** Preenche o formulário reativo com os dados já carregados do pilar. */
  protected abstract prefillForm(): void;

  protected async initPillarForm(): Promise<void> {
    this.userId.set(this.route.snapshot.paramMap.get('userId') ?? '');
    await this.initState.load();
  }

  /** Recarrega tudo (após salvar/gerar, ou no "Tentar novamente"). */
  reload(): Promise<void> {
    return this.initState.load();
  }

  private async fetchPillarState(): Promise<true> {
    const status = await firstValueFrom(
      this.dnaStatusService.getStatusByUserId(this.userId()),
    ).catch((e) => {
      // Usuário recém-cadastrado ainda não tem status: nada preenchido.
      if (e instanceof HttpErrorResponse && e.status === 404) return null;
      throw e;
    });
    this.dnaStatus.set(status);
    if (this.hasPillarData(status)) {
      await Promise.all([this.loadPillarData(), this.fetchSupplyFlag()]);
    }
    return true;
  }

  private async fetchSupplyFlag(): Promise<void> {
    this.isSupplyCreated.set(
      await firstValueFrom(this.supplyService.isSupplyForThisUser(this.userId(), this.pillar)),
    );
  }

  /**
   * Gera a análise do pilar com uma requisição por módulo, até
   * `GERACAO_SIMULTANEA` por vez. Numa requisição só (`POST /supply/:pillar/
   * :userId`) o pilar inteiro passava dos 300s da função na Vercel. Módulos
   * já gerados voltam na hora, então uma nova tentativa continua de onde parou.
   */
  async createAllSupply(): Promise<void> {
    const modulos = MODULOS_VALIDOS[this.pillar];
    let prontos = 0;
    const progresso = () =>
      this.loadingMessage.set(
        `Gerando análise: ${prontos} de ${modulos.length} módulos prontos. Não feche a página.`,
      );
    this.isLoading.set(true);
    progresso();
    try {
      await mapComLimite(modulos, GERACAO_SIMULTANEA, async (modulo) => {
        await firstValueFrom(this.supplyService.createModule(this.userId(), this.pillar, modulo));
        prontos++;
        progresso();
      });
      // O conteúdo acabou de ser refeito com os dados atuais: o aviso caduca.
      this.outdatedPillar.set(false);
      alert('Dados Gerados com Sucesso!');
    } catch (e) {
      console.error(e);
    } finally {
      this.isLoading.set(false);
      this.loadingMessage.set(null);
      this.reload();
    }
  }
}
