import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, map, switchMap } from 'rxjs';
import type { Observable } from 'rxjs';
import { Icon } from '../shared/icon';
import { AuthFailure, type AuthField } from './auth-api';
import { AuthService } from './auth.service';

const requiredMessages = {
  email: 'Enter your email address.',
  username: 'Enter a username.',
  password: 'Enter your password.',
  code: 'Enter the 6-digit verification code.',
} as const;

function requiredText(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

function emailAddress(control: AbstractControl<string>): ValidationErrors | null {
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*$/u.test(control.value.trim()) ? null : { email: true };
}

function passwordRules(password: string) {
  return [
    { description: 'At least 8 characters', met: [...password].length >= 8 },
    { description: 'An uppercase letter', met: /\p{Uppercase}/u.test(password) },
    { description: 'A symbol or punctuation mark', met: /[\p{P}\p{S}]/u.test(password) },
  ];
}

function registrationPassword(control: AbstractControl<string>): ValidationErrors | null {
  return passwordRules(control.value).every((rule) => rule.met) ? null : { passwordRules: true };
}

function safeReturnUrl(value: string | null): string {
  return value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
    ? value
    : '/account';
}

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.css',
})
export class AuthPage {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly builder = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
  protected readonly registration = this.route.snapshot.data['registration'] === true;
  protected readonly accountCreated =
    this.route.snapshot.queryParamMap.get('registered') === 'true';
  protected readonly form = this.builder.group({
    email: ['', [requiredText, emailAddress]],
    username: ['', this.registration ? [requiredText] : []],
    password: ['', this.registration ? [requiredText, registrationPassword] : [requiredText]],
    code: [
      '',
      [
        requiredText,
        (control: AbstractControl<string>) =>
          /^\d{6}$/u.test(control.value) ? null : { code: true },
      ],
    ],
  });

  protected readonly loginChallengeId = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly showSummary = signal(false);
  protected readonly formError = signal<string | null>(null);
  private readonly serverField = signal<{ field: AuthField; message: string } | null>(null);
  private readonly password = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });
  private readonly fields: readonly AuthField[] = this.registration
    ? ['email', 'username', 'password']
    : ['email', 'password'];

  constructor() {
    this.form.controls.code.disable();
  }

  protected passwordFeedback() {
    return passwordRules(this.password());
  }

  protected fieldError(field: AuthField): string | null {
    const serverField = this.serverField();
    if (serverField?.field === field) return serverField.message;

    const control = this.form.controls[field];
    if (!control.touched) return null;
    if (control.hasError('required')) return requiredMessages[field];
    if (control.hasError('email')) return 'Enter a valid email address.';
    if (control.hasError('code')) return 'Enter the 6-digit verification code.';
    if (control.hasError('passwordRules'))
      return 'Use a password that meets the requirements below.';
    return null;
  }

  protected fieldIssues(): { field: AuthField; message: string }[] {
    const fields: readonly AuthField[] = this.loginChallengeId() ? ['code'] : this.fields;
    return fields.flatMap((field) => {
      const message = this.fieldError(field);
      return message ? [{ field, message }] : [];
    });
  }

  protected clearError(field: AuthField): void {
    if (this.serverField()?.field === field) this.serverField.set(null);
    this.formError.set(null);
  }

  protected focusField(event: Event, field: AuthField): void {
    event.preventDefault();
    this.host.nativeElement.querySelector<HTMLElement>(`#${field}`)?.focus();
  }

  protected submit(): void {
    if (this.submitting() || this.auth.email()) return;
    if (this.loginChallengeId()) {
      this.submitVerification();
      return;
    }

    this.formError.set(null);
    this.serverField.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      const issues = this.fieldIssues();
      this.showSummary.set(issues.length > 1);
      this.focusAfterRender(issues.length > 1 ? 'form-summary' : issues[0]?.field);
      return;
    }

    this.showSummary.set(false);
    this.submitting.set(true);
    const { email, username, password } = this.form.getRawValue();
    let request: Observable<string | null>;
    if (this.registration) {
      request = this.auth
        .register({ email, username: username.trim(), password })
        .pipe(map((): string | null => null));
    } else {
      request = this.auth
        .login({ email, password })
        .pipe(map((response): string | null => response.challengeId));
    }

    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (challengeId) => {
          if (challengeId) {
            this.loginChallengeId.set(challengeId);
            this.form.controls.password.reset();
            this.form.controls.code.enable();
            this.form.controls.code.reset();
            this.focusAfterRender('code');
            return;
          }
          const destination = this.registration
            ? this.router.createUrlTree(['/login'], {
                queryParams: { registered: true, returnUrl: this.returnUrl },
              })
            : this.returnUrl;
          void this.router.navigateByUrl(destination, { replaceUrl: true });
        },
        error: (error: unknown) => {
          this.showSubmitError(error);
        },
      });
  }

  protected restartLogin(): void {
    this.loginChallengeId.set(null);
    this.form.controls.code.reset();
    this.form.controls.code.disable();
    this.form.controls.password.reset();
    this.serverField.set(null);
    this.formError.set(null);
    this.showSummary.set(false);
  }

  private submitVerification(): void {
    const challengeId = this.loginChallengeId();
    if (!challengeId || this.submitting()) return;
    this.formError.set(null);
    this.form.controls.code.markAsTouched();
    if (this.form.controls.code.invalid) {
      this.focusAfterRender('code');
      return;
    }

    this.submitting.set(true);
    this.auth
      .verifyLogin(
        { challengeId, code: this.form.controls.code.value },
        this.form.controls.email.value,
      )
      .pipe(
        switchMap(() => this.router.navigateByUrl(this.returnUrl, { replaceUrl: true })),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        error: (error: unknown) => this.showSubmitError(error),
      });
  }

  private showSubmitError(error: unknown): void {
    if (error instanceof AuthFailure && error.field) {
      this.serverField.set({ field: error.field, message: error.message });
      this.focusAfterRender(error.field);
      return;
    }

    this.formError.set(
      error instanceof AuthFailure ? error.message : 'Something went wrong. Please try again.',
    );
    this.focusAfterRender('auth-error');
  }

  private focusAfterRender(id: string | undefined): void {
    if (!id) return;
    afterNextRender(
      { write: () => this.host.nativeElement.querySelector<HTMLElement>(`#${id}`)?.focus() },
      { injector: this.injector },
    );
  }
}
