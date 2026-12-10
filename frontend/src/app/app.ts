import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';
import { discoverySections } from './discovery/discovery-sections';
import { Icon } from './shared/icon';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly sections = discoverySections;
  private readonly injector = inject(Injector);
  private readonly mainContent = viewChild<ElementRef<HTMLElement>>('mainContent');

  protected focusMain(): void {
    afterNextRender(
      { write: () => this.mainContent()?.nativeElement.focus({ preventScroll: true }) },
      { injector: this.injector },
    );
  }

  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.mainContent()?.nativeElement.focus();
  }
}
