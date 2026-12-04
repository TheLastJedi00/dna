import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { IconTextButton } from '../../buttons/icon-text-button/icon-text-button';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
  ɵInternalFormsSharedModule,
} from '@angular/forms';
import { AstrologyService } from '../../../core/services/astrology.service';
import { LeituraAstrologica, PontoAstrologico } from '../../../core/models/astrology.model';
import { CASAS, PLANETAS_POR_ELEMENTO, SIGNOS } from '../../../core/models/astrology.constants';
import { Parcial } from '../../../core/models/parcial';
import { firstValueFrom } from 'rxjs';
import { Infinity } from '../../loading/infinity/infinity';
import { Skeleton } from '../../feedback/skeleton/skeleton';
import { LoadError } from '../../feedback/load-error/load-error';
import { DnaStatus } from '../../../core/models/dna-status.model';
import { PillarFormBase } from '../pillar-form.base';
import { PillarReview, TEXTO_GERAR_BLOQUEADO } from '../pillar-review/pillar-review';
import { Field } from '../field/field';
import { inteiroEntre } from '../field/validators';
import { marcarInvalidosPreenchidos } from '../field/marcar-invalidos';
import { FormIndex, FormSection } from '../form-index/form-index';
import { FormPending } from '../form-pending/form-pending';
import { FormSubmit } from '../form-pending/form-submit';

/** Os seis pontos do mapa, em duas tabelas (spec 011, Estratégia 2). */
const TRIADE = [
  { chave: 'sol', rotulo: 'Sol' },
  { chave: 'ascendente', rotulo: 'Ascendente' },
  { chave: 'lua', rotulo: 'Lua' },
] as const;

const CASAS_IMPORTANTES = [
  { chave: 'meioDoCeu', rotulo: 'Meio do céu' },
  { chave: 'dinheiro', rotulo: 'Dinheiro' },
  { chave: 'comunicacao', rotulo: 'Comunicação' },
] as const;

type ChavePonto = (typeof TRIADE)[number]['chave'] | (typeof CASAS_IMPORTANTES)[number]['chave'];

@Component({
  selector: 'app-astrology-form',
  imports: [
    PillarReview,
    IconTextButton,
    ɵInternalFormsSharedModule,
    ReactiveFormsModule,
    Infinity,
    Skeleton,
    LoadError,
    Field,
    FormIndex,
    FormPending,
  ],
  templateUrl: './astrology-form.html',
  styleUrl: './astrology-form.scss',
})
export class AstrologyForm extends PillarFormBase implements OnInit {
  protected readonly textoGerarBloqueado = TEXTO_GERAR_BLOQUEADO;
  protected readonly pillar = 'astrology' as const;
  private readonly fb = inject(FormBuilder);
  private readonly astrologyService = inject(AstrologyService);
  readonly astrologyData = signal<LeituraAstrologica | null>(null);
  /** Leitura dos dados salvos, sem supor que todo grupo existe. */
  protected readonly leitura = computed(
    () => this.astrologyData() as Parcial<LeituraAstrologica> | null,
  );

  protected readonly signos = SIGNOS;
  protected readonly elementos = [
    ['elementos_fogo', 'Fogo'],
    ['elementos_terra', 'Terra'],
    ['elementos_ar', 'Ar'],
    ['elementos_agua', 'Água'],
  ] as const;
  protected readonly maxPorElemento = PLANETAS_POR_ELEMENTO[1];
  protected readonly tabelas = [
    { id: 'astro-triade', titulo: 'Tríade', pontos: TRIADE },
    { id: 'astro-casas', titulo: 'Casas importantes', pontos: CASAS_IMPORTANTES },
  ] as const;

  protected astroForm = this.fb.nonNullable.group({
    pontos: this.fb.nonNullable.group(
      Object.fromEntries(
        [...TRIADE, ...CASAS_IMPORTANTES].map(({ chave }) => [chave, this.ponto()]),
      ) as Record<ChavePonto, ReturnType<AstrologyForm['ponto']>>,
    ),
    elementos_fogo: this.elemento(),
    elementos_terra: this.elemento(),
    elementos_ar: this.elemento(),
    elementos_agua: this.elemento(),
  });

  protected readonly secoes: FormSection[] = [
    ...this.tabelas.map((t) => ({
      id: t.id,
      titulo: t.titulo,
      grupo: t.pontos.map(({ chave }) => this.astroForm.controls.pontos.controls[chave]),
    })),
    {
      id: 'astro-elementos',
      titulo: 'Elementos',
      grupo: [
        this.astroForm.controls.elementos_fogo,
        this.astroForm.controls.elementos_terra,
        this.astroForm.controls.elementos_ar,
        this.astroForm.controls.elementos_agua,
      ],
    },
  ];

  /** Botão de salvar sempre habilitado; com pendências mostra o resumo. */
  protected readonly envio = new FormSubmit();

  /** Ponto salvo, para o bloco de leitura. */
  protected pontoLido(chave: ChavePonto): Parcial<PontoAstrologico> | undefined {
    const data = this.leitura();
    if (chave === 'sol' || chave === 'ascendente' || chave === 'lua') {
      return data?.triadeAstrologica?.[chave];
    }
    return data?.[chave];
  }

  protected elementoLido(chave: (typeof this.elementos)[number][0]): number | undefined {
    const nome = chave.replace('elementos_', '') as 'fogo' | 'terra' | 'ar' | 'agua';
    return this.leitura()?.elementos?.[nome];
  }

  /** Quantos planetas o mapa tem no elemento: 0 a 10 (decisão 8). */
  private elemento() {
    return new FormControl<number | null>(null, [
      Validators.required,
      inteiroEntre(...PLANETAS_POR_ELEMENTO),
    ]);
  }

  /** Signo da lista, casa de 1 a 12 e planetas opcionais. */
  private ponto() {
    return this.fb.nonNullable.group({
      signo: this.fb.nonNullable.control('', Validators.required),
      casa: new FormControl<number | null>(null, [Validators.required, inteiroEntre(...CASAS)]),
      planetas: this.fb.nonNullable.control(''),
    });
  }

  async ngOnInit(): Promise<void> {
    await this.initPillarForm();
  }

  protected hasPillarData(status: DnaStatus | null): boolean {
    return !!status?.astrology;
  }

  protected async loadPillarData(): Promise<void> {
    const dados = await firstValueFrom(this.astrologyService.getByUserId(this.userId()));
    this.astrologyData.set(dados);
    this.dadosDeRevisao.set(dados);
  }

  /** Repõe no formulário os dados já cadastrados, para a reedição. */
  protected prefillForm(): void {
    const data = this.astrologyData();
    if (!data) return;

    const gravados: Record<ChavePonto, PontoAstrologico | undefined> = {
      sol: data.triadeAstrologica?.sol,
      ascendente: data.triadeAstrologica?.ascendente,
      lua: data.triadeAstrologica?.lua,
      meioDoCeu: data.meioDoCeu,
      dinheiro: data.dinheiro,
      comunicacao: data.comunicacao,
    };
    const pontos = this.astroForm.controls.pontos.controls;
    for (const chave of Object.keys(gravados) as ChavePonto[]) {
      const p = gravados[chave];
      // Signo fora da lista volta vazio, com erro (spec 011, Estratégia 4).
      const signo = (SIGNOS as readonly string[]).includes(p?.signo ?? '') ? p!.signo : '';
      pontos[chave].setValue({
        signo,
        casa: p?.casaAstrologica ?? null,
        planetas: p?.planetas ?? '',
      });
      if (p?.signo && !signo) pontos[chave].controls.signo.markAsTouched();
    }

    this.astroForm.patchValue({
      elementos_fogo: data.elementos?.fogo,
      elementos_terra: data.elementos?.terra,
      elementos_ar: data.elementos?.ar,
      elementos_agua: data.elementos?.agua,
    });
    marcarInvalidosPreenchidos(this.astroForm);
  }

  /** Salvar: só envia sem pendências (spec 011). */
  async salvar(): Promise<void> {
    if (!this.envio.tentar(this.astroForm)) return;
    await this.saveAstrologyData();
  }

  override cancelEdit(): void {
    this.envio.limpar();
    super.cancelEdit();
  }

  async saveAstrologyData() {
    this.isLoading.set(true);
    const form = this.astroForm.getRawValue();
    const ponto = (chave: ChavePonto): PontoAstrologico => ({
      signo: form.pontos[chave].signo,
      casaAstrologica: form.pontos[chave].casa!,
      // Planetas é opcional: vazio vai como null, como antes.
      planetas: form.pontos[chave].planetas.trim() || null,
    });
    try {
      const astroData: LeituraAstrologica = {
        userId: this.userId(),
        triadeAstrologica: {
          sol: ponto('sol'),
          ascendente: ponto('ascendente'),
          lua: ponto('lua'),
        },
        meioDoCeu: ponto('meioDoCeu'),
        dinheiro: ponto('dinheiro'),
        comunicacao: ponto('comunicacao'),
        elementos: {
          fogo: form.elementos_fogo!,
          terra: form.elementos_terra!,
          ar: form.elementos_ar!,
          agua: form.elementos_agua!,
        },
      };
      const docId = this.astrologyData()?.id;
      if (this.isEditing() && docId) {
        // `id` só na URL: o ValidationPipe do backend recusa campos fora do DTO.
        await firstValueFrom(this.astrologyService.updateAstrology(docId, astroData));
        this.isEditing.set(false);
        this.outdatedPillar.set(true);
      } else {
        await firstValueFrom(this.astrologyService.createAstrologyByUser(astroData));
      }
      this.astroForm.reset();
      this.reload();
    } catch (error) {
      console.error(error);
    } finally {
      this.isLoading.set(false);
    }
  }
}
