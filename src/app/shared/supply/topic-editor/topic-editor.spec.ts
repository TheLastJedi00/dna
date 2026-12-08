import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Topic } from '../../../core/models/supply.model';
import { TopicEditor, validarTopico } from './topic-editor';

describe('TopicEditor (spec 013)', () => {
  let fixture: ComponentFixture<TopicEditor>;
  let el: HTMLElement;
  const topico: Topic = { title: 'Missão', items: ['Primeiro', 'Segundo'] };

  async function montar(inputs: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [TopicEditor],
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(TopicEditor);
    fixture.componentRef.setInput('topic', topico);
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    await fixture.whenStable();
    el = fixture.nativeElement;
  }

  async function render() {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const botao = (texto: string) =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(texto))!;

  function digitar(campo: HTMLInputElement | HTMLTextAreaElement, valor: string) {
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  it('leitura: título, itens e o botão Editar com rótulo acessível', async () => {
    await montar();
    expect(el.querySelector('.topic-title')?.textContent).toContain('Missão');
    expect(el.querySelectorAll('li').length).toBe(2);
    const editar = el.querySelector('.btn-editar') as HTMLButtonElement;
    expect(editar.getAttribute('aria-label')).toBe('Editar tópico Missão');
    let pediu = false;
    fixture.componentInstance.edit.subscribe(() => (pediu = true));
    editar.click();
    expect(pediu).toBeTrue();
  });

  it('Editar fica desabilitado quando outro tópico está em edição', async () => {
    await montar({ locked: true });
    expect((el.querySelector('.btn-editar') as HTMLButtonElement).disabled).toBeTrue();
  });

  it('edição: altera título, adiciona e remove itens e salva aparado', async () => {
    await montar({ editing: true });
    let salvo: Topic | undefined;
    fixture.componentInstance.save.subscribe((t) => (salvo = t));

    digitar(el.querySelector('input')!, '  Missão revista ');
    botao('+ Adicionar item').click();
    await render();
    const campos = el.querySelectorAll('textarea');
    expect(campos.length).toBe(3);
    digitar(campos[2], ' Terceiro ');
    botao('Remover').click(); // remove o primeiro
    await render();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    expect(salvo).toEqual({ title: 'Missão revista', items: ['Segundo', 'Terceiro'] });
  });

  it('não remove o último item', async () => {
    await montar({ editing: true, topic: { title: 'T', items: ['só'] } });
    expect(botao('Remover').disabled).toBeTrue();
  });

  it('validação local: item vazio não chega à API', async () => {
    await montar({ editing: true });
    let salvou = false;
    fixture.componentInstance.save.subscribe(() => (salvou = true));
    digitar(el.querySelectorAll('textarea')[1], '   ');
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await render();
    expect(salvou).toBeFalse();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Preencha ou remova o item vazio.',
    );
  });

  it('Cancelar emite e não salva', async () => {
    await montar({ editing: true });
    let cancelou = false;
    fixture.componentInstance.cancel.subscribe(() => (cancelou = true));
    botao('Cancelar').click();
    expect(cancelou).toBeTrue();
  });

  it('cancelar descarta: reabrir parte do tópico original', async () => {
    await montar({ editing: true });
    digitar(el.querySelector('input')!, 'Rascunho');
    fixture.componentRef.setInput('editing', false);
    await render();
    fixture.componentRef.setInput('editing', true);
    await render();
    expect((el.querySelector('input') as HTMLInputElement).value).toBe('Missão');
  });

  it('erro ao salvar aparece e o rascunho fica', async () => {
    await montar({ editing: true });
    digitar(el.querySelector('input')!, 'Rascunho');
    fixture.componentRef.setInput('error', 'O servidor está com instabilidade.');
    await render();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('instabilidade');
    expect((el.querySelector('input') as HTMLInputElement).value).toBe('Rascunho');
  });

  it('salvando: botões desabilitados e texto "Salvando…"', async () => {
    await montar({ editing: true, saving: true });
    expect(botao('Salvando').disabled).toBeTrue();
    expect(botao('Cancelar').disabled).toBeTrue();
  });
});

describe('validarTopico', () => {
  it('aceita um tópico válido', () => {
    expect(validarTopico({ title: 'T', items: ['a'] })).toBeNull();
  });

  it('recusa título vazio, lista vazia e limites', () => {
    expect(validarTopico({ title: ' ', items: ['a'] })).toContain('título');
    expect(validarTopico({ title: 'T', items: [] })).toContain('pelo menos 1');
    expect(validarTopico({ title: 'x'.repeat(201), items: ['a'] })).toContain('200');
    expect(validarTopico({ title: 'T', items: Array(31).fill('a') })).toContain('30');
    expect(validarTopico({ title: 'T', items: ['x'.repeat(2001)] })).toContain('2000');
  });
});
