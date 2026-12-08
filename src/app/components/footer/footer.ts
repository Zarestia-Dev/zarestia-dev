import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GITHUB_ORG, GITHUB_SPONSORS, NAV_LINKS } from '../../constants/navigation.constants';
import { TabService } from '../../services/tab.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  protected readonly tabs = inject(TabService);
  protected readonly i18n = inject(TranslationService);
  protected readonly navLinks = NAV_LINKS;
  protected readonly githubUrl = GITHUB_ORG;
  protected readonly sponsorsUrl = GITHUB_SPONSORS;
  protected readonly year = new Date().getFullYear();
}
