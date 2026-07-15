import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SideBar } from '../side-bar/side-bar';
import { Topbar } from '../topbar/topbar';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, SideBar, Topbar],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {}
