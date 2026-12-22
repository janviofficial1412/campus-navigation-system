import { Directive, HostBinding, HostListener } from '@angular/core';

@Directive({
  selector: '[appRoutePanelToggle]',
  standalone: true
})
export class RoutePanelToggleDirective {
  isOpen = true;

  @HostBinding('class.panel-collapsed')
  get collapsed(): boolean {
    return !this.isOpen;
  }

  @HostListener('click')
  toggle(): void {
    this.isOpen = !this.isOpen;
  }
}
