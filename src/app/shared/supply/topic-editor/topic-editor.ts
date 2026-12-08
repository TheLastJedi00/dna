import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  Injector,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Topic } from '../../../core/models/supply.model';

/** Limites do `EditarTopicoDto` da API (spec 013, Estratégia 2). */
export const TITULO_MAX = 200;
export const ITEM_MAX = 2000;
export const ITENS_MAX = 30;

/** Primeiro problema do rascunho, no texto que a tela mostra; `null` se ok. */
export function validarTopico(topico: Topic): string | null {
  const titulo = topico.title.trim();
  if (!titulo) return 'Escreva o título do tópico.';
  if (titulo.length > TITULO_MAX) return `O título pode ter no máximo ${TITULO_MAX} caracteres.`;
  if (topico.items.length === 0) return 'O tópico precisa de pelo menos 1 item.';
  if (topico.items.length > ITENS_MAX) return `Use no máximo ${ITENS_MAX} itens.`;
  if (topico.items.some((i) => !i.trim())) return 'Preencha ou remova o item vazio.';
  if (topico.items.some((i) => i.trim().length > ITEM_MAX)) {
    return `Cada item pode ter no máximo ${ITEM_MAX} caracteres.`;
  }
  return null;
}

/**
 * Spec 013, Estratégia 9: um tópico da análise com o botão "Editar" ao lado do
 * título. Em edição: título, um campo por item, adicionar/remover item,
 * Salvar/Cancelar. Quem coordena (um tópico por vez, chamada à API) é a página;
 * o rascunho vive aqui e sobrevive a um erro ao salvar.
 */
@Component({
  selector: 'app-topic-editor',
  templateUrl: './topic-editor.html',
  styleUrl: './topic-editor.scss',
})
export class TopicEditor {
  private static seq = 0;
  /** Prefixo único dos ids do formulário (vários editores na página). */
  protected readonly uid = `topic-editor-${++TopicEditor.seq}`;

  topic = input.required<Topic>();
  /** Este tópico está em edição. */
  editing = input(false);
  /** Outro tópico está em edição: o botão "Editar" fica desabilitado. */
  locked = input(false);
  saving = input(false);
  /** Erro ao salvar, vindo da página. */
  error = input<string | null>(null);

  edit = output<void>();
  cancel = output<void>();
  save = output<Topic>();

  protected readonly TITULO_MAX = TITULO_MAX;
  protected readonly ITEM_MAX = ITEM_MAX;
  protected readonly ITENS_MAX = ITENS_MAX;

  /** Rascunho: recomeça do tópico a cada abertura da edição. */
  readonly titulo = linkedSignal(() => (this.editing() ? this.topic().title : ''));
  readonly itens = linkedSignal(() => (this.editing() ? [...this.topic().items] : []));
  /** Erro de validação local (antes de chamar a API). */
  readonly invalido = signal<string | null>(null);
  readonly mensagem = computed(() => this.invalido() ?? this.error());

  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly campoTitulo = viewChild<ElementRef<HTMLInputElement>>('campoTitulo');
  private readonly botaoEditar = viewChild<ElementRef<HTMLButtonElement>>('botaoEditar');
  private abriu = false;

  constructor() {
    // Foco: no título ao abrir; de volta ao "Editar" ao fechar.
    effect(() => {
      const editando = this.editing();
      if (editando === this.abriu) return;
      this.abriu = editando;
      this.invalido.set(null);
      afterNextRender(
        () => (editando ? this.campoTitulo() : this.botaoEditar())?.nativeElement.focus(),
        { injector: this.injector },
      );
    });
  }

  alterarItem(indice: number, valor: string) {
    this.itens.update((lista) => lista.map((item, i) => (i === indice ? valor : item)));
  }

  removerItem(indice: number) {
    if (this.itens().length <= 1) return;
    this.itens.update((lista) => lista.filter((_, i) => i !== indice));
  }

  adicionarItem() {
    if (this.itens().length >= ITENS_MAX) return;
    this.itens.update((lista) => [...lista, '']);
    afterNextRender(
      () => {
        const campos = this.host.nativeElement.querySelectorAll<HTMLTextAreaElement>('textarea');
        campos[campos.length - 1]?.focus();
      },
      { injector: this.injector },
    );
  }

  salvar(evento: Event) {
    evento.preventDefault();
    if (this.saving()) return;
    const topico: Topic = {
      title: this.titulo().trim(),
      items: this.itens().map((i) => i.trim()),
    };
    const problema = validarTopico(topico);
    this.invalido.set(problema);
    if (!problema) this.save.emit(topico);
  }
}
