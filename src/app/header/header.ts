import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-header',
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  // Inputs: values this component receives from its parent.
  fullName = input.required<string>();
  location = input.required<string>();
  email = input.required<string>();
  phone = input.required<string>();
  profile = input.required<string>();

  // Label of the "copy email" button (a signal so the view always updates).
  copyStatus = signal('✉ Copy My Email');

  async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.email());
      this.copyStatus.set('✓ Email Copied!');
    } catch {
      this.copyStatus.set('Copy unavailable');
    }
  }
}
