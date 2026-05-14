import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http'; // Keep this here

export class LoginModel {
  email: string = "";
  password: string = "";
}

export class RegisterModel {
  username: string = "";
  email: string = "";
  password: string = "";
}

@Component({
  selector: 'app-login',
  standalone: true, // <--- Add this
  imports: [CommonModule, FormsModule],
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.css']
})
export class LoginComponent {
 baseUrl = 'http://localhost:5058/api/auth';
  selectedFile: File | null = null;
  logoUrl: string | ArrayBuffer | null = null;
  loginData: LoginModel = new LoginModel();
  registerData: RegisterModel = new RegisterModel();

  constructor(private router: Router,  private http: HttpClient) { }

onLogin() {

  if (!this.loginData.email || !this.loginData.password) {
    alert("Please fill all fields");
    return;
  }

  this.http.post(`${this.baseUrl}/login`, this.loginData)
    .subscribe({
      next: (res: any) => {

        console.log("Login Success", res);

        alert("Login Successful");

        localStorage.setItem("user", JSON.stringify(res.user));

        this.router.navigate(['/dashboard']);
      },

      error: (err) => {
        console.error(err);

        alert(err.error.message || "Login Failed");
      }
    });
}
  previewImage: string | ArrayBuffer | null = null;

  onFileChange(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    this.selectedFile = file; // <--- Don't forget to save the file for the FormData!

    const reader = new FileReader();
    reader.onload = () => {
      this.previewImage = reader.result;
    };
    reader.readAsDataURL(file);
  }

onRegisterAccount() {

  if (
    !this.registerData.username ||
    !this.registerData.email ||
    !this.registerData.password
  ) {
    alert("Please fill all fields");
    return;
  }

  const body = {
    username: this.registerData.username,
    email: this.registerData.email,
    password: this.registerData.password,
    profileImage: this.previewImage
  };

  this.http.post(`${this.baseUrl}/register`, body)
    .subscribe({
      next: (res: any) => {

        console.log("Register Success", res);

        alert("Account Created Successfully");

        this.registerData = new RegisterModel();

        this.previewImage = null;

        this.selectedFile = null;
      },

      error: (err) => {

        console.error(err);

        alert(err.error.message || "Register Failed");
      }
    });
}

  onLogoUpload(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => this.logoUrl = reader.result;
      reader.readAsDataURL(file);
    }
  }
}