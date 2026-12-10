import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const iconPaths = {
  arrow: ['M4 12h15m-6-6 6 6-6 6'],
  'arrow-up-right': ['M6 18 18 6M8 6h10v10'],
  bookmark: ['M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4V5Z'],
  check: ['m5 12 4 4L19 6'],
  eye: [
    'M2 12s3.75-6 10-6 10 6 10 6-3.75 6-10 6-10-6-10-6Z',
    'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  ],
  'eye-off': [
    'm3 3 18 18M10.6 6.1 12 6c6.25 0 10 6 10 6a17.4 17.4 0 0 1-2.65 3.09M6.37 7.86A17.4 17.4 0 0 0 2 12s3.75 6 10 6a10.8 10.8 0 0 0 3.55-.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  ],
  film: [
    'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
    'M8 4v16m8-16v16M4 9h4m8 0h4M4 15h4m8 0h4',
  ],
  search: ['M15.5 15.5 20 20m-2.5-9A6.5 6.5 0 1 1 4.5 11a6.5 6.5 0 0 1 13 0Z'],
  sparkles: [
    'M10 3.5c.8 4.6 2.4 6.2 7 7-4.6.8-6.2 2.4-7 7-.8-4.6-2.4-6.2-7-7 4.6-.8 6.2-2.4 7-7ZM19 14v6m-3-3h6m-3-13v4m-2-2h4',
  ],
  star: [
    'm12 3 2.75 5.58 6.16.9-4.46 4.34 1.05 6.13L12 17.06l-5.5 2.89 1.05-6.13-4.46-4.34 6.16-.9L12 3Z',
  ],
  user: [
    'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 21v-1.5A3.5 3.5 0 0 1 8.5 16h7a3.5 3.5 0 0 1 3.5 3.5V21',
  ],
} as const;

export type IconName = keyof typeof iconPaths;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      inline-size: var(--icon-size, 1.25rem);
      block-size: var(--icon-size, 1.25rem);
    }
  `,
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
    >
      @for (path of paths(); track path) {
        <path [attr.d]="path" />
      }
    </svg>
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly paths = computed(() => iconPaths[this.name()]);
}
