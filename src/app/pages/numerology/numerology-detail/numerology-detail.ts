import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SupplyService } from '../../../core/services/supply.service';
import { Topic } from '../../../core/models/supply.model';
import { IntroCard } from '../../../shared/cards/intro-card/intro-card';
import { ListsCardGrid } from '../../../shared/grid/lists-card-grid/lists-card-grid';
import { loadState } from '../../../core/utils/load-state';
import { fetchSupplyTopics } from '../../../core/utils/supply-topics';
import { PillarLoad } from '../../../shared/feedback/pillar-load/pillar-load';
import { secaoDaUsuaria } from '../../../core/constants/supply-catalog';

@Component({
  selector: 'app-numerology-detail',
  imports: [IntroCard, ListsCardGrid, PillarLoad],
  templateUrl: './numerology-detail.html',
  styleUrl: './numerology-detail.scss',
})
export class NumerologyDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly supplyService = inject(SupplyService);

  readonly userId = signal('');
  readonly moduleKey = signal('');
  readonly moduleTitle = signal('');
  /** Módulo pedido na URL não existe (vira o estado vazio, sem requisição). */
  private readonly unknownModule = signal(false);
  private supplyModules: string[] = [];
  /** Tópicos do supply: skeleton, erro com "Tentar novamente" ou vazio. */
  readonly content = loadState(
    () =>
      fetchSupplyTopics(
        this.supplyModules.map(
          (m) => () => this.supplyService.getNumerologyModule(this.userId(), m),
        ),
      ),
    { isEmpty: (topics) => topics.length === 0 },
  );
  readonly topics = computed(() => this.content.data());
  readonly emptyMessage = computed(() =>
    this.unknownModule() ? 'Módulo não encontrado.' : 'Conteúdo ainda não disponível.',
  );

  async ngOnInit() {
    const userId = this.route.snapshot.parent!.paramMap.get('userId') ?? '';
    const module = this.route.snapshot.paramMap.get('module') ?? '';
    this.userId.set(userId);
    this.moduleKey.set(module);

    const secao = secaoDaUsuaria('numerology', module);
    if (!secao) {
      this.unknownModule.set(true);
      this.content.set([]);
      return;
    }

    this.moduleTitle.set(secao.titulo);
    this.supplyModules = [...secao.modulos];
    await this.content.load();
  }
}
