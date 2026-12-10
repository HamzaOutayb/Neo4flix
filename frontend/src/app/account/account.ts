import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-account',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account.html',
  styleUrl: './account.css',
})
export class Account {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly accountCreated =
    this.router.currentNavigation()?.extras.info === 'account-created';

  protected signOut(): void {
    this.auth.signOut();
    void this.router.navigate(['/'], { replaceUrl: true });
  }
}
