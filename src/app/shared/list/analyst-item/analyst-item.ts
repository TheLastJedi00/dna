import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ListRow } from '../list-row/list-row';
import { AnalystData } from '../../../core/models/analyst.model';

/**
 * Linha do Analista na listagem (painel em linhas desde a spec 011). Dumb: recebe o dado pronto e só avisa a página
 * (`select`) quando o Manager pede os detalhes — quem carrega a supervisão e
 * executa as ações é a página smart.
 */
@Component({
  selector: 'app-analyst-item',
  imports: [ListRow],
  templateUrl: './analyst-item.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalystItem {
  data = input.required<AnalystData>();
  select = output<AnalystData>();
}
