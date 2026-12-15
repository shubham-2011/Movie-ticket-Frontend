import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SaveScreenRequest, Screen } from '../models/models';
import { API_BASE_URL } from './api-base-url';

@Injectable({
  providedIn: 'root'
})
export class ScreenService {
  private readonly apiUrl = `${API_BASE_URL}/screen`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Screen[]> {
    return this.http.get<Screen[]>(this.apiUrl);
  }

  getScreen(id: number): Observable<Screen> {
    return this.http.get<Screen>(`${this.apiUrl}/${id}`);
  }

  create(screen: SaveScreenRequest): Observable<Screen> {
    return this.http.post<Screen>(this.apiUrl, screen);
  }

  update(id: number, screen: SaveScreenRequest): Observable<Screen> {
    return this.http.put<Screen>(`${this.apiUrl}/${id}`, screen);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
