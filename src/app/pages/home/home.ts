import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ProjectCard } from '../../components/project-card/project-card';
import { WindRibbon } from '../../components/wind-ribbon/wind-ribbon';
import { GITHUB_ORG } from '../../constants/navigation.constants';
import { GithubService } from '../../services/github.service';
import { TabService } from '../../services/tab.service';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-home',
  imports: [ProjectCard, WindRibbon],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly tabs = inject(TabService);
  protected readonly github = inject(GithubService);
  protected readonly i18n = inject(TranslationService);
  protected readonly githubUrl = GITHUB_ORG;
}
