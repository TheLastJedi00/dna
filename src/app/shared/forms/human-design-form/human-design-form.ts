import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Field } from '../field/field';
import { FormIndex, FormSection } from '../form-index/form-index';
import { FormPending } from '../form-pending/form-pending';
import { FormSubmit } from '../form-pending/form-submit';
import { inteiroEntre } from '../field/validators';
import { IconTextButton } from '../../buttons/icon-text-button/icon-text-button';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  ɵInternalFormsSharedModule,
} from '@angular/forms';
import { HumanDesignService } from '../../../core/services/human-design.service';
import { Canal, HumanDesignData } from '../../../core/models/dhdata.model';
import { firstValueFrom } from 'rxjs';
import { Infinity } from '../../loading/infinity/infinity';
import { Skeleton } from '../../feedback/skeleton/skeleton';
import { LoadError } from '../../feedback/load-error/load-error';
import { DnaStatus } from '../../../core/models/dna-status.model';
import { PillarFormBase } from '../pillar-form.base';
import { PillarReview, TEXTO_GERAR_BLOQUEADO } from '../pillar-review/pillar-review';
import { Parcial } from '../../../core/models/parcial';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EstadoCentro, gradeParaTexto, textoParaGrade } from '../../../core/utils/centros';
import {
  ANGULOS,
  AUTORIDADES,
  CANAL_PATTERN,
  CENTROS,
  Centro,
  PERFIS,
  PORTAO,
  PORTOES_PATTERN,
  ANGULO_GRUPO_MAP,
  Angulo,
  QUARTOS_DE_CRUZ,
  TIPOS_AURICOS,
  TIPO_AURICO_MAP,
  TipoAurico,
} from '../../../core/models/human-design.constants';

@Component({
  selector: 'app-human-design-form',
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
  templateUrl: './human-design-form.html',
  styleUrl: './human-design-form.scss',
})
export class HumanDesignForm extends PillarFormBase implements OnInit {
  protected readonly textoGerarBloqueado = TEXTO_GERAR_BLOQUEADO;
  protected readonly pillar = 'human-design' as const;
  private readonly fb = inject(FormBuilder);
  private readonly hdService = inject(HumanDesignService);
  readonly humanDesignData = signal<HumanDesignData | null>(null);
  /** Leitura dos dados salvos, sem supor que todo grupo existe. */
  protected readonly leitura = computed(
    () => this.humanDesignData() as Parcial<HumanDesignData> | null,
  );

  protected dhForm = this.fb.nonNullable.group({
    tipo_aurico: this.fb.control('', [Validators.required]),
    aura: this.fb.control(''),
    energia: this.fb.control(''),
    palavra_chave: this.fb.control(''),
    estrategia: this.fb.control(''),
    assinatura: this.fb.control(''),
    nao_ser: this.fb.control(''),
    autoridade: this.fb.control('', [Validators.required]),
    perfil: this.fb.control('', [Validators.required]),
    /** Grade dos 9 centros: cada um definido, indefinido ou aberto (spec 011). */
    centros: new FormGroup(
      Object.fromEntries(
        CENTROS.map((c) => [
          c,
          new FormControl<EstadoCentro | ''>('', {
            nonNullable: true,
            validators: Validators.required,
          }),
        ]),
      ) as Record<Centro, FormControl<EstadoCentro | ''>>,
    ),
    canais: this.fb.nonNullable.array([this.novoCanal()]),
    personalidade_sol: this.fb.control('', [Validators.required, inteiroEntre(...PORTAO)]),
    personalidade_terra: this.fb.control('', [Validators.required, inteiroEntre(...PORTAO)]),
    personalidade_lua: this.fb.control('', [Validators.required, inteiroEntre(...PORTAO)]),
    desenho_sol: this.fb.control('', [Validators.required, inteiroEntre(...PORTAO)]),
    desenho_terra: this.fb.control('', [Validators.required, inteiroEntre(...PORTAO)]),
    desenho_lua: this.fb.control('', [Validators.required, inteiroEntre(...PORTAO)]),
    angulo: this.fb.control('', [Validators.required]),
    grupo_de_destino: this.fb.control(''),
    cruz: this.fb.control('', [Validators.required]),
    portoes: this.fb.control('', [Validators.required, Validators.pattern(PORTOES_PATTERN)]),
    quarto_cruz: this.fb.control('', [Validators.required]),
  });

  /** Seções do índice no topo do formulário (spec 011, Estratégia 2). */
  protected readonly secoes: FormSection[] = [
    { id: 'dh-tipo', titulo: 'Tipo', grupo: this.dhForm.controls.tipo_aurico },
    {
      id: 'dh-autoridade',
      titulo: 'Autoridade e perfil',
      grupo: [this.dhForm.controls.autoridade, this.dhForm.controls.perfil],
    },
    { id: 'dh-centros', titulo: 'Centros', grupo: this.dhForm.controls.centros },
    { id: 'dh-canais', titulo: 'Canais', grupo: this.dhForm.controls.canais },
    {
      id: 'dh-ativacoes',
      titulo: 'Ativações',
      grupo: [
        this.dhForm.controls.personalidade_sol,
        this.dhForm.controls.personalidade_terra,
        this.dhForm.controls.personalidade_lua,
        this.dhForm.controls.desenho_sol,
        this.dhForm.controls.desenho_terra,
        this.dhForm.controls.desenho_lua,
      ],
    },
    {
      id: 'dh-encarnacao',
      titulo: 'Encarnação',
      grupo: [
        this.dhForm.controls.angulo,
        this.dhForm.controls.cruz,
        this.dhForm.controls.portoes,
        this.dhForm.controls.quarto_cruz,
      ],
    },
  ];

  /** Botão de salvar sempre habilitado; com pendências mostra o resumo. */
  protected readonly envio = new FormSubmit();

  protected readonly tiposAuricos = TIPOS_AURICOS;
  protected readonly autoridades = AUTORIDADES;
  protected readonly centros = CENTROS;
  /** Tabela das ativações: linhas × colunas, nomes dos controles `lado_planeta`. */
  protected readonly ladosAtivacao = [
    { chave: 'personalidade', rotulo: 'Personalidade' },
    { chave: 'desenho', rotulo: 'Desenho' },
  ] as const;
  protected readonly planetasAtivacao = [
    { chave: 'sol', rotulo: 'Sol' },
    { chave: 'terra', rotulo: 'Terra' },
    { chave: 'lua', rotulo: 'Lua' },
  ] as const;
  protected readonly estadosCentro: { valor: EstadoCentro; rotulo: string }[] = [
    { valor: 'definido', rotulo: 'Definido' },
    { valor: 'indefinido', rotulo: 'Indefinido' },
    { valor: 'aberto', rotulo: 'Aberto' },
  ];

  /** Centro sem marcação depois do blur ou da tentativa de salvar. */
  protected centroPendente(centro: Centro): boolean {
    const control = this.dhForm.controls.centros.controls[centro];
    return control.invalid && control.touched;
  }

  protected centrosPendentes(): boolean {
    return this.centros.some((c) => this.centroPendente(c));
  }
  protected readonly perfis = PERFIS;
  protected readonly quartosDeCruz = QUARTOS_DE_CRUZ;
  protected readonly angulos = ANGULOS;

  constructor() {
    super();
    this.dhForm.controls.tipo_aurico.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((tipo) => this.applyTipoAurico(tipo as TipoAurico));
    this.dhForm.controls.angulo.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((angulo) => this.applyAngulo(angulo as Angulo));
  }

  /**
   * Tipo Áurico preenche aura, energia, palavra-chave, estratégia (spec 006),
   * assinatura e tema do não-ser (spec 011, decisão 6).
   */
  private applyTipoAurico(tipo: TipoAurico) {
    const derivados = TIPO_AURICO_MAP[tipo];
    this.dhForm.patchValue(
      {
        aura: derivados?.aura ?? '',
        energia: derivados?.energia ?? '',
        palavra_chave: derivados?.palavra_chave ?? '',
        estrategia: derivados?.estrategia ?? '',
        assinatura: derivados?.assinatura ?? '',
        nao_ser: derivados?.tema_do_nao_ser ?? '',
      },
      { emitEvent: false },
    );
  }

  /** Ângulo da Cruz preenche o Grupo de Destino. */
  private applyAngulo(angulo: Angulo) {
    this.dhForm.controls.grupo_de_destino.setValue(ANGULO_GRUPO_MAP[angulo] ?? '', {
      emitEvent: false,
    });
  }

  get canais() {
    return this.dhForm.get('canais') as FormArray;
  }

  addCanal() {
    this.canais.push(this.novoCanal());
  }

  /** Canal: os dois portões (`10-20`) e o nome. */
  private novoCanal(id = '', nome = '') {
    return this.fb.nonNullable.group({
      id: [id, [Validators.required, Validators.pattern(CANAL_PATTERN)]],
      nome: [nome, Validators.required],
    });
  }

  removeCanal(index: number) {
    this.canais.removeAt(index);
  }

  async ngOnInit(): Promise<void> {
    await this.initPillarForm();
  }

  protected hasPillarData(status: DnaStatus | null): boolean {
    return !!status?.human_design;
  }

  protected async loadPillarData(): Promise<void> {
    const dados = await firstValueFrom(this.hdService.getByUserId(this.userId()));
    this.humanDesignData.set(dados);
    this.dadosDeRevisao.set(dados);
  }

  /** Repõe no formulário os dados já cadastrados, para a reedição. */
  protected prefillForm(): void {
    const data = this.humanDesignData();
    if (!data) return;

    // O FormArray de canais é reconstruído: a quantidade varia por usuário.
    this.canais.clear();
    for (const canal of data.canais ?? []) {
      this.canais.push(this.novoCanal(canal.id, canal.nome));
    }
    if (this.canais.length === 0) this.addCanal();

    // Aura, energia, palavra-chave, estratégia, assinatura, não-ser e grupo de
    // destino não vêm do registro: o tipo áurico e o ângulo os derivam.
    // Valor gravado fora da lista aparece vazio e com erro, para a pessoa
    // escolher (spec 011, Estratégia 4).
    const listas = {
      tipo_aurico: [data.tipo_aurico, TIPOS_AURICOS],
      autoridade: [data.autoridade, AUTORIDADES],
      perfil: [data.perfil, PERFIS],
      angulo: [data.encarnacao?.angulo, ANGULOS],
      quarto_cruz: [data.encarnacao?.quarto_de_cruz, QUARTOS_DE_CRUZ],
    } as const;
    const daLista = (campo: keyof typeof listas) => {
      const [valor, lista] = listas[campo];
      return (lista as readonly string[]).includes(valor ?? '') ? valor! : '';
    };

    this.dhForm.patchValue({
      tipo_aurico: daLista('tipo_aurico'),
      autoridade: daLista('autoridade'),
      perfil: daLista('perfil'),
      // Nome não reconhecido deixa o centro sem marcação (e com erro).
      centros: textoParaGrade(data.centros_energeticos),
      personalidade_sol: String(data.ativacoes?.personalidade?.sol ?? ''),
      personalidade_terra: String(data.ativacoes?.personalidade?.terra ?? ''),
      personalidade_lua: String(data.ativacoes?.personalidade?.lua ?? ''),
      desenho_sol: String(data.ativacoes?.desenho?.sol ?? ''),
      desenho_terra: String(data.ativacoes?.desenho?.terra ?? ''),
      desenho_lua: String(data.ativacoes?.desenho?.lua ?? ''),
      angulo: daLista('angulo'),
      cruz: data.encarnacao?.cruz,
      portoes: data.encarnacao?.portoes,
      quarto_cruz: daLista('quarto_cruz'),
    });
    if (data.centros_energeticos) {
      for (const control of Object.values(this.dhForm.controls.centros.controls)) {
        if (control.invalid) control.markAsTouched();
      }
    }
    for (const campo of Object.keys(listas) as (keyof typeof listas)[]) {
      if (listas[campo][0] && !daLista(campo)) this.dhForm.controls[campo].markAsTouched();
    }
  }

  /** Salvar: só envia sem pendências (spec 011). */
  async salvar(): Promise<void> {
    if (!this.envio.tentar(this.dhForm)) return;
    await this.saveHumanDesignData();
  }

  override cancelEdit(): void {
    this.envio.limpar();
    super.cancelEdit();
  }

  async saveHumanDesignData() {
    this.isLoading.set(true);
    const form = this.dhForm.getRawValue();
    try {
      const dhData: HumanDesignData = {
        userId: this.userId(),
        tipo_aurico: form.tipo_aurico!,
        aura: form.aura!,
        energia: form.energia!,
        palavra_chave: form.palavra_chave!,
        estrategia: form.estrategia!,
        assinatura: form.assinatura!,
        tema_do_nao_ser: form.nao_ser!,
        autoridade: form.autoridade!,
        perfil: form.perfil!,
        centros_energeticos: gradeParaTexto(form.centros),
        ativacoes: {
          personalidade: {
            sol: Number(form.personalidade_sol),
            terra: Number(form.personalidade_terra),
            lua: Number(form.personalidade_lua),
          },
          desenho: {
            sol: Number(form.desenho_sol),
            terra: Number(form.desenho_terra),
            lua: Number(form.desenho_lua),
          },
        },
        encarnacao: {
          angulo: form.angulo!,
          grupo_de_destino: form.grupo_de_destino!,
          cruz: form.cruz!,
          portoes: form.portoes!,
          quarto_de_cruz: form.quarto_cruz!,
        },
        canais: form.canais as Canal[],
      };
      const docId = this.humanDesignData()?.id;
      if (this.isEditing() && docId) {
        // `id` só na URL: o ValidationPipe do backend recusa campos fora do DTO.
        await firstValueFrom(this.hdService.updateHumanDesign(docId, dhData));
        this.isEditing.set(false);
        this.outdatedPillar.set(true);
      } else {
        await firstValueFrom(this.hdService.createHumanDesignByUser(dhData));
      }
      this.dhForm.reset();
      this.reload();
    } catch (error) {
      console.error(error);
    } finally {
      this.isLoading.set(false);
    }
  }
}
