import { Component, input } from '@angular/core';
import { Proficiency } from '../proficiency';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.html',
  styleUrl: './footer.css'
})
export class Footer {
  fullName = input.required<string>();
  proficiencies = input.required<Proficiency[]>();

  year = new Date().getFullYear();

  // How full the little progress bar is for each level.
  levelPercent(level: Proficiency['level']): number {
    switch (level) {
      case 'Advanced':
        return 90;
      case 'Intermediate':
        return 65;
      default:
        return 35;
    }
  }
}
