import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SaveTheaterRequest, Theater } from '../models/models';
import { API_BASE_URL } from './api-base-url';

@Injectable({ providedIn: 'root' })
export class TheaterService {
  private readonly apiUrl = `${API_BASE_URL}/theater`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Theater[]> {
    return this.http.get<Theater[]>(this.apiUrl);
  }

  getTheater(id: number): Observable<Theater> {
    return this.http.get<Theater>(`${this.apiUrl}/${id}`);
  }

  create(theater: SaveTheaterRequest): Observable<Theater> {
    return this.http.post<Theater>(this.apiUrl, theater);
  }

  update(id: number, theater: SaveTheaterRequest): Observable<Theater> {
    return this.http.put<Theater>(`${this.apiUrl}/${id}`, theater);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
