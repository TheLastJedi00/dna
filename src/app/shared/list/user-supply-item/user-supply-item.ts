import { Component, input, output } from '@angular/core';
import { UserData } from '../../../core/models/userdata.model';
import { ListRow } from '../list-row/list-row';

/** Linha do usuário em "Análises do DNA": abre a ficha (spec 011). */
@Component({
  selector: 'app-user-supply-item',
  imports: [ListRow],
  templateUrl: './user-supply-item.html',
  styleUrl: './user-supply-item.scss',
})
export class UserSupplyItem {
  userData = input.required<UserData>();
  select = output<void>();
}
