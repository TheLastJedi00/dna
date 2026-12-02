import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ListRow } from '../list-row/list-row';
import { UserData } from '../../../core/models/userdata.model';

/**
 * Linha do usuário na listagem (painel em linhas desde a spec 011). Dumb: o modal de detalhe deixou de morar aqui
 * (spec 005) — o detalhe precisa de um `GET /users/:id` ao abrir, e isso é da
 * página smart. Aqui só se avisa qual usuário foi escolhido.
 */
@Component({
  selector: 'app-detailed-item',
  imports: [ListRow],
  templateUrl: './detailed-item.html',
  styleUrl: './detailed-item.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailedItem {
  data = input.required<UserData>();
  select = output<UserData>();
}
