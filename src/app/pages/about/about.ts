import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GITHUB_ORG } from '../../constants/navigation.constants';
import { TabService } from '../../services/tab.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-about',
  templateUrl: './about.html',
  styleUrl: './about.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class About {
  protected readonly i18n = inject(TranslationService);
  protected readonly tabs = inject(TabService);
  protected readonly githubUrl = GITHUB_ORG;
}
