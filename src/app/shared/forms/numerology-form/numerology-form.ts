import {
  Component,
  OnInit,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconTextButton } from '../../buttons/icon-text-button/icon-text-button';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
  ɵInternalFormsSharedModule,
} from '@angular/forms';
import { NumerologyService } from '../../../core/services/numerology.service';
import { NumerologyData, PeriodoNumerologico } from '../../../core/models/numdata.model';
import { EM_DIANTE, FAIXAS } from '../../../core/models/numerology.constants';
import { firstValueFrom } from 'rxjs';
import { Infinity } from '../../loading/infinity/infinity';
import { Skeleton } from '../../feedback/skeleton/skeleton';
import { LoadError } from '../../feedback/load-error/load-error';
import { DnaStatus } from '../../../core/models/dna-status.model';
import { PillarFormBase } from '../pillar-form.base';
import { Parcial } from '../../../core/models/parcial';
import { Field } from '../field/field';
import { ateDoPeriodo, fimDoPeriodo, inteiroEntre } from '../field/validators';
import {
  anoDoAniversarioAtual,
  formatarPeriodo,
  lerPeriodo,
  sugerirPeriodo,
} from '../../../core/utils/periodo-ano-pessoal';
import { FormIndex, FormSection } from '../form-index/form-index';
import { FormPending } from '../form-pending/form-pending';
import { FormSubmit } from '../form-pending/form-submit';

type NumeroControl = FormControl<number | null>;

/** Os oito números do perfil, na ordem do formulário. */
const PERFIL = [
  ['motivacao', 'Motivação'],
  ['impressao', 'Impressão'],
  ['expressao', 'Expressão'],
  ['destino', 'Destino'],
  ['missao', 'Missão'],
  ['data_natalicia', 'Data natalícia'],
  ['numero_psiquico', 'Número psíquico'],
  ['talento_oculto', 'Talento oculto'],
] as const;

type CampoPerfil = (typeof PERFIL)[number][0];

/** Grupos de períodos: quantas linhas, nome da linha e faixa do número. */
const GRUPOS = [
  {
    chave: 'ciclos_de_vida',
    titulo: 'Ciclos de vida',
    linha: 'Ciclo',
    linhas: 3,
    faixa: FAIXAS.numero,
  },
  { chave: 'desafios', titulo: 'Desafios', linha: 'Desafio', linhas: 3, faixa: FAIXAS.desafio },
  {
    chave: 'momentos_decisivos',
    titulo: 'Momentos decisivos',
    linha: 'Momento',
    linhas: 4,
    faixa: FAIXAS.numero,
  },
] as const;

type ChaveGrupo = (typeof GRUPOS)[number]['chave'];

@Component({
  selector: 'app-numerology-form',
  imports: [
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
  templateUrl: './numerology-form.html',
  styleUrl: './numerology-form.scss',
})
export class NumerologyForm extends PillarFormBase implements OnInit {
  protected readonly pillar = 'numerology' as const;
  private readonly fb = inject(FormBuilder);
  private readonly numService = inject(NumerologyService);
  readonly numerologyData = signal<NumerologyData | null>(null);
  /** Leitura dos dados salvos, sem supor que todo grupo existe. */
  protected readonly leitura = computed(
    () => this.numerologyData() as Parcial<NumerologyData> | null,
  );
  /**
   * Data de nascimento do usuário (vem da página, que já a carrega): sugere o
   * período do ano pessoal, de aniversário a aniversário (spec 011).
   */
  readonly nascimento = input<string | null | undefined>(null);

  protected readonly EM_DIANTE = EM_DIANTE;
  protected readonly perfilCampos = PERFIL;
  protected readonly grupos = GRUPOS;

  protected numForm = this.fb.nonNullable.group({
    perfil: this.fb.nonNullable.group(
      Object.fromEntries(PERFIL.map(([chave]) => [chave, this.numero(FAIXAS.numero)])) as Record<
        CampoPerfil,
        NumeroControl
      >,
    ),
    ciclos_de_vida: this.periodos(GRUPOS[0].linhas, GRUPOS[0].faixa),
    desafios: this.periodos(GRUPOS[1].linhas, GRUPOS[1].faixa),
    momentos_decisivos: this.periodos(GRUPOS[2].linhas, GRUPOS[2].faixa),

    ano_pessoal: this.fb.nonNullable.group({
      atual: this.anoPessoal(),
      proximo: this.anoPessoal(),
    }),

    respostas_subconscientes: this.numero(FAIXAS.respostasSubconscientes),
    tendencias_ocultas: this.fb.nonNullable.array([this.numeroDaLista()]),
    numeros_favoraveis: this.fb.nonNullable.array([this.numeroDaLista()]),
  });

  /** Seções do índice no topo do formulário (spec 011, Estratégia 2). */
  protected readonly secoes: FormSection[] = [
    { id: 'num-perfil', titulo: 'Perfil', grupo: this.numForm.controls.perfil },
    ...GRUPOS.map((g) => ({
      id: `num-${g.chave}`,
      titulo: g.titulo,
      grupo: this.numForm.controls[g.chave],
    })),
    { id: 'num-ano-pessoal', titulo: 'Ano pessoal', grupo: this.numForm.controls.ano_pessoal },
    {
      id: 'num-extras',
      titulo: 'Extras',
      grupo: [
        this.numForm.controls.respostas_subconscientes,
        this.numForm.controls.tendencias_ocultas,
        this.numForm.controls.numeros_favoraveis,
      ],
    },
  ];

  /** Botão de salvar sempre habilitado; com pendências mostra o resumo. */
  protected readonly envio = new FormSubmit();

  private readonly destroyRef = takeUntilDestroyed();

  constructor() {
    super();
    // "Termina em" depende do "Começa em" da mesma linha.
    for (const { chave } of GRUPOS) {
      for (const linha of this.numForm.controls[chave].controls) {
        linha.controls.inicio.valueChanges
          .pipe(this.destroyRef)
          .subscribe(() => linha.controls.fim.updateValueAndValidity());
      }
    }
    // "Até" depende do "De".
    for (const ano of Object.values(this.numForm.controls.ano_pessoal.controls)) {
      ano.controls.de.valueChanges
        .pipe(this.destroyRef)
        .subscribe(() => ano.controls.ate.updateValueAndValidity());
    }
    // A data de nascimento pode chegar depois do formulário abrir.
    effect(() => {
      const nascimento = this.nascimento();
      untracked(() => this.sugerirAnoPessoal(nascimento));
    });
  }

  /** Número de 1 a 9 e o período, como duas datas (`aaaa-mm-dd`). */
  private anoPessoal() {
    return this.fb.nonNullable.group({
      numero: this.numero(FAIXAS.anoPessoal),
      de: this.fb.nonNullable.control('', Validators.required),
      ate: this.fb.nonNullable.control('', [Validators.required, ateDoPeriodo]),
    });
  }

  protected readonly anosPessoais = [
    { chave: 'atual', rotulo: 'Ano atual' },
    { chave: 'proximo', rotulo: 'Próximo ano' },
  ] as const;

  /**
   * Preenche os períodos vazios pelo aniversário: o atual começa no último
   * aniversário e o próximo, um ano depois. Não mexe no que já está preenchido.
   */
  private sugerirAnoPessoal(nascimento: string | null | undefined): void {
    const ano = anoDoAniversarioAtual(nascimento);
    if (ano === null) return;
    const { atual, proximo } = this.numForm.controls.ano_pessoal.controls;
    (
      [
        [atual, ano],
        [proximo, ano + 1],
      ] as const
    ).forEach(([grupo, deQueAno]) => {
      if (grupo.controls.de.value || grupo.controls.ate.value) return;
      const sugestao = sugerirPeriodo(nascimento, deQueAno);
      if (sugestao) grupo.patchValue(sugestao);
    });
  }

  private numero(
    [min, max]: readonly [number, number],
    valor: number | null = null,
  ): NumeroControl {
    return this.fb.control<number | null>(valor, [Validators.required, inteiroEntre(min, max)]);
  }

  /** Item das listas de tendências ocultas e números favoráveis: 1 a 99. */
  private numeroDaLista(valor: number | null = null): NumeroControl {
    return this.numero(FAIXAS.lista, valor);
  }

  /** Linhas de um grupo de períodos; só a última aceita "em diante". */
  private periodos(linhas: number, faixa: readonly [number, number]) {
    return this.fb.nonNullable.array(
      Array.from({ length: linhas }, (_, i) =>
        this.fb.nonNullable.group({
          inicio: this.numero(FAIXAS.ano),
          fim: this.fb.control<number | string | null>(null, [
            Validators.required,
            fimDoPeriodo(i === linhas - 1),
          ]),
          numero: this.numero(faixa),
        }),
      ),
    );
  }

  protected linhasDe(chave: ChaveGrupo) {
    return this.numForm.controls[chave].controls;
  }

  protected emDiante(fim: AbstractControl): boolean {
    return fim.value === EM_DIANTE;
  }

  /** Caixa "em diante" do último período: troca o ano pelo texto e volta. */
  protected alternarEmDiante(fim: AbstractControl, marcado: boolean): void {
    fim.setValue(marcado ? EM_DIANTE : null);
    fim.markAsTouched();
  }

  get tendenciasOcultas() {
    return this.numForm.get('tendencias_ocultas') as FormArray;
  }

  get numerosFavoraveis() {
    return this.numForm.get('numeros_favoraveis') as FormArray;
  }

  addTendencia() {
    this.tendenciasOcultas.push(this.numeroDaLista());
  }

  removeTendencia(index: number) {
    this.tendenciasOcultas.removeAt(index);
  }

  addNumeroFavoravel() {
    this.numerosFavoraveis.push(this.numeroDaLista());
  }

  removeNumeroFavoravel(index: number) {
    this.numerosFavoraveis.removeAt(index);
  }

  async ngOnInit(): Promise<void> {
    await this.initPillarForm();
  }

  protected hasPillarData(status: DnaStatus | null): boolean {
    return !!status?.numerology;
  }

  protected async loadPillarData(): Promise<void> {
    this.numerologyData.set(await firstValueFrom(this.numService.getByUserId(this.userId())));
  }

  /** Repõe no formulário os dados já cadastrados, para a reedição. */
  protected prefillForm(): void {
    const data = this.numerologyData();
    if (!data) return;

    const periodos = (lista: PeriodoNumerologico[] | undefined, linhas: number) =>
      Array.from({ length: linhas }, (_, i) => ({
        inicio: lista?.[i]?.inicio ?? null,
        fim: lista?.[i]?.fim ?? null,
        numero: lista?.[i]?.numero ?? null,
      }));

    this.numForm.patchValue({
      perfil: data.perfil,
      ciclos_de_vida: periodos(data.ciclos_de_vida, GRUPOS[0].linhas),
      desafios: periodos(data.desafios, GRUPOS[1].linhas),
      momentos_decisivos: periodos(data.momentos_decisivos, GRUPOS[2].linhas),

      ano_pessoal: {
        atual: {
          numero: data.ano_pessoal?.atual?.numero ?? null,
          ...(lerPeriodo(data.ano_pessoal?.atual?.validade) ?? { de: '', ate: '' }),
        },
        proximo: {
          numero: data.ano_pessoal?.proximo?.numero ?? null,
          ...(lerPeriodo(data.ano_pessoal?.proximo?.validade) ?? { de: '', ate: '' }),
        },
      },

      respostas_subconscientes: data.extras?.respostas_subconscientes,
    });

    // FormArrays reconstruídos: a quantidade de itens varia por usuário.
    this.fillNumberArray(this.tendenciasOcultas, data.extras?.tendencias_ocultas);
    this.fillNumberArray(this.numerosFavoraveis, data.extras?.numeros_favoraveis);

    // Validade que não é um período: datas vazias, já com o erro.
    for (const qual of ['atual', 'proximo'] as const) {
      if (data.ano_pessoal?.[qual]?.validade && !lerPeriodo(data.ano_pessoal[qual].validade)) {
        this.numForm.controls.ano_pessoal.controls[qual].markAllAsTouched();
      }
    }

    // Valor gravado fora da regra aparece já com o erro (spec 011, Estratégia 4).
    this.marcarInvalidos(this.numForm);
  }

  private marcarInvalidos(control: AbstractControl): void {
    if (control instanceof FormControl) {
      if (control.invalid && control.value !== null && control.value !== '')
        control.markAsTouched();
      return;
    }
    Object.values(
      (control as unknown as { controls: Record<string, AbstractControl> }).controls,
    ).forEach((c) => this.marcarInvalidos(c));
  }

  private fillNumberArray(array: FormArray, values?: number[]) {
    array.clear();
    for (const value of values ?? []) {
      array.push(this.numeroDaLista(value));
    }
    if (array.length === 0) {
      array.push(this.numeroDaLista());
    }
  }

  /** Salvar: só envia sem pendências (spec 011). */
  async salvar(): Promise<void> {
    if (!this.envio.tentar(this.numForm)) return;
    await this.saveNumerologyData();
  }

  override cancelEdit(): void {
    this.envio.limpar();
    super.cancelEdit();
  }

  async saveNumerologyData() {
    this.isLoading.set(true);
    const form = this.numForm.getRawValue();
    const periodos = (linhas: typeof form.ciclos_de_vida): PeriodoNumerologico[] =>
      linhas.map((l) => ({ inicio: l.inicio!, fim: l.fim!, numero: l.numero! }));
    try {
      const numData: NumerologyData = {
        userId: this.userId(),
        perfil: form.perfil as NumerologyData['perfil'],
        ciclos_de_vida: periodos(form.ciclos_de_vida),
        desafios: periodos(form.desafios),
        momentos_decisivos: periodos(form.momentos_decisivos),
        ano_pessoal: {
          atual: {
            numero: form.ano_pessoal.atual.numero!,
            validade: formatarPeriodo(form.ano_pessoal.atual),
          },
          proximo: {
            numero: form.ano_pessoal.proximo.numero!,
            validade: formatarPeriodo(form.ano_pessoal.proximo),
          },
        },
        extras: {
          tendencias_ocultas: form.tendencias_ocultas as number[],
          respostas_subconscientes: form.respostas_subconscientes!,
          numeros_favoraveis: form.numeros_favoraveis as number[],
        },
      };
      const docId = this.numerologyData()?.id;
      if (this.isEditing() && docId) {
        // `id` só na URL: o ValidationPipe do backend recusa campos fora do DTO.
        await firstValueFrom(this.numService.updateNumerology(docId, numData));
        this.isEditing.set(false);
        this.outdatedPillar.set(true);
      } else {
        await firstValueFrom(this.numService.createNumerologyByUser(numData));
      }
      this.numForm.reset();
      this.reload();
    } catch (error) {
      console.error(error);
    } finally {
      this.isLoading.set(false);
    }
  }
}
