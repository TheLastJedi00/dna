import { Component, inject } from '@angular/core';
import { UserPanelHeader } from '../../shared/headers/user-panel-header/user-panel-header';
import { UserPanelFooter } from '../../shared/footers/user-panel-footer/user-panel-footer';
import { PageBand } from '../../shared/headers/page-band/page-band';
import { Router } from '@angular/router';
import { UserSupplyList } from '../../shared/list/user-supply-list/user-supply-list';

@Component({
  selector: 'app-dna-management',
  imports: [UserPanelHeader, UserPanelFooter, PageBand, UserSupplyList],
  templateUrl: './dna-management.html',
  styleUrl: './dna-management.scss',
})
export class DnaManagement {
  router = inject(Router);
}
