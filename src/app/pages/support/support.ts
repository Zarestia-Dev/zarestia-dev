import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GITHUB_REPOS, GITHUB_SPONSORS } from '../../constants/navigation.constants';
import { TabService } from '../../services/tab.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-support',
  templateUrl: './support.html',
  styleUrl: './support.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Support {
  protected readonly i18n = inject(TranslationService);
  protected readonly tabs = inject(TabService);
  protected readonly sponsorsUrl = GITHUB_SPONSORS;
  protected readonly reposUrl = GITHUB_REPOS;
}
