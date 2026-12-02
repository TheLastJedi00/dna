import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { ListRow } from './list-row';
import { PageBand } from '../../headers/page-band/page-band';

describe('ListRow e PageBand (spec 011)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListRow, PageBand],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();
  });

  it('a linha inteira é um botão com nome, detalhe e situação', async () => {
    const fixture: ComponentFixture<ListRow> = TestBed.createComponent(ListRow);
    fixture.componentRef.setInput('title', 'Ana Souza');
    fixture.componentRef.setInput('meta', 'ana@dna.com');
    fixture.componentRef.setInput('status', 'Inativa');
    fixture.componentRef.setInput('statusTone', 'off');
    await fixture.whenStable();
    let clicou = false;
    fixture.componentInstance.action.subscribe(() => (clicou = true));
    const botao: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(botao.textContent).toContain('Ana Souza');
    expect(botao.textContent).toContain('ana@dna.com');
    expect(botao.querySelector('.status-badge.is-off')!.textContent).toContain('Inativa');
    botao.click();
    expect(clicou).toBe(true);
  });

  it('a faixa mostra o título como h1 e o voltar só com rota', async () => {
    const fixture: ComponentFixture<PageBand> = TestBed.createComponent(PageBand);
    fixture.componentRef.setInput('titulo', 'Análises do DNA');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')!.textContent).toContain('Análises do DNA');
    expect(el.querySelector('a.band-back')).toBeNull();
    fixture.componentRef.setInput('voltarPara', '/dashboard');
    fixture.componentRef.setInput('nome', 'Ana Souza');
    await fixture.whenStable();
    expect(el.querySelector('a.band-back')!.getAttribute('href')).toBe('/dashboard');
    expect(el.querySelector('.page-band-name')!.textContent).toContain('Ana Souza');
  });
});
