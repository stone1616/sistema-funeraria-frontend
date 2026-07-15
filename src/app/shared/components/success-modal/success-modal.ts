import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-success-modal',
  imports: [],
  templateUrl: './success-modal.html',
  styleUrl: './success-modal.css',
})
export class SuccessModal {
  @Input() open = false;
  @Input() message = 'Registro guardado exitosamente.';
  @Output() closed = new EventEmitter<void>();

  onBackdropClick() {
    this.closed.emit();
  }

  onDialogClick(event: MouseEvent) {
    event.stopPropagation();
  }
}
