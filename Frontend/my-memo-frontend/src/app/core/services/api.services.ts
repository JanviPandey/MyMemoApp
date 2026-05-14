import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private baseUrl = 'http://localhost:5058/api';

  constructor(private http: HttpClient) {}

  getMemes() {
    return this.http.get(`${this.baseUrl}/meme/all`);
  }

  addMeme(data: any) {
    return this.http.post(`${this.baseUrl}/meme/add`, data);
  }
}
