import { ChangeDetectorRef, Component } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginService } from './login.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
  });

  loading = false;
  passwordVisible = false;
  statusMsg = '';
  shaking = false;

  constructor(private loginService: LoginService, private router: Router, private cdr: ChangeDetectorRef) {}

  get email() { return this.form.get('email')!; }
  get password() { return this.form.get('password')!; }

  togglePassword() {
    this.passwordVisible = !this.passwordVisible;
  }

  submit() {
    this.statusMsg = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.doShake();
      return;
    }

    this.loading = true;

    this.loginService.login({
      email: this.email.value!,
      password: this.password.value!,
    }).subscribe({
      next: (res) => {
        this.loading = false;
        this.statusMsg = 'Acceso concedido. Redirigiendo al panel…';
        this.loginService.saveSession(res.data);
        setTimeout(() => this.router.navigate(['/dashboard']), 1000);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.statusMsg = err.error?.message || 'Credenciales incorrectas.';
        this.doShake();
        this.cdr.detectChanges();
      },
    });
  }

  doShake() {
    this.shaking = true;
    setTimeout(() => this.shaking = false, 400);
  }
}
