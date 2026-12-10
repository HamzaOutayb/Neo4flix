import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import type { DiscoveryPageContent } from './discovery-sections';

@Component({
  selector: 'app-discovery-page',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './discovery-page.html',
  styleUrl: './discovery-page.css',
})
export class DiscoveryPage {
  protected readonly content = inject(ActivatedRoute).snapshot.data[
    'content'
  ] as DiscoveryPageContent;
}
