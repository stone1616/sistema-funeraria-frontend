import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal',
  imports: [],
  templateUrl: './modal.html',
  styleUrl: './modal.css',
})
export class Modal {
  @Input() open = false;
  @Input() title = '';
  @Output() closed = new EventEmitter<void>();

  onBackdropClick() {
    this.closed.emit();
  }

  onDialogClick(event: MouseEvent) {
    event.stopPropagation();
  }
}
