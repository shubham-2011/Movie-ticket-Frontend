import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TheaterService } from '../../services/theater.service';
import { ScreenService } from '../../services/screen.service';
import { Theater, Screen, Seat } from '../../models/models';

@Component({
  selector: 'app-seat-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './seat-management.component.html',
  styleUrl: './seat-management.component.css'
})
export class SeatManagementComponent implements OnInit {
  theaters: Theater[] = [];
  screens: Screen[] = [];
  selectedTheaterId: number | null = null;
  selectedScreenId: number | null = null;
  
  rowLetter: string = 'A';
  startNumber: number = 1;
  endNumber: number = 10;
  seatType: string = 'Silver';
  price: number = 100;
  
  existingSeats: Seat[] = [];
  isLoading = false;
  
  totalCapacity: number = 0;
  remainingCapacity: number = 0;

  private seatApiUrl = 'http://localhost:5002/api/Seats';

  get seatRows(): Array<{ row: string; seats: Seat[] }> {
    const rows = new Map<string, Seat[]>();
    for (const seat of this.existingSeats) {
      const seats = rows.get(seat.row) ?? [];
      seats.push(seat);
      rows.set(seat.row, seats);
    }

    return Array.from(rows, ([row, seats]) => ({ row, seats }));
  }

  constructor(
    private theaterService: TheaterService,
    private screenService: ScreenService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadTheaters();
  }

  loadTheaters() {
    this.theaterService.getAll().subscribe(res => this.theaters = res);
  }

  onTheaterChange() {
    this.selectedScreenId = null;
    this.existingSeats = [];
    this.totalCapacity = 0;
    this.remainingCapacity = 0;
    if (this.selectedTheaterId) {
      this.screenService.getAll().subscribe(res => {
        this.screens = res.filter(s => s.theaterId == this.selectedTheaterId);
      });
    }
  }

  onScreenChange() {
    if (this.selectedScreenId) {
      const selectedScreen = this.screens.find(s => s.id == this.selectedScreenId);
      this.totalCapacity = selectedScreen?.capacity || 0;
      this.loadExistingSeats();
    } else {
      this.existingSeats = [];
      this.totalCapacity = 0;
      this.remainingCapacity = 0;
    }
  }

  loadExistingSeats() {
    this.isLoading = true;
    this.http.get<Seat[]>(`${this.seatApiUrl}/screen/${this.selectedScreenId}`).subscribe({
      next: (res) => {
        this.existingSeats = res.sort((a, b) => {
          if (a.row < b.row) return -1;
          if (a.row > b.row) return 1;
          return a.number - b.number;
        });
        this.remainingCapacity = this.totalCapacity - this.existingSeats.length;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.remainingCapacity = this.totalCapacity;
      }
    });
  }

  generateSeats() {
    if (!this.selectedScreenId) {
      alert('Please select a screen first ❌');
      return;
    }

    const requestedCount = this.endNumber - this.startNumber + 1;
    if (requestedCount <= 0) {
      alert('Invalid seat range ❌');
      return;
    }

    if (requestedCount > this.remainingCapacity) {
      alert(`Cannot generate ${requestedCount} seats. Only ${this.remainingCapacity} spaces left in this screen! ❌`);
      return;
    }

    const dto = {
      screenId: Number(this.selectedScreenId),
      row: this.rowLetter.toUpperCase(),
      startNumber: this.startNumber,
      endNumber: this.endNumber,
      seatType: this.seatType,
      price: this.price
    };

    this.http.post(`${this.seatApiUrl}/bulk`, dto).subscribe({
      next: () => {
        alert(`Seats for Row ${dto.row} Generated ✅`);
        this.loadExistingSeats();
      },
      error: (err) => {
        const errorMsg = typeof err.error === 'object' ? JSON.stringify(err.error) : err.error;
        alert('Error generating seats ❌: ' + (errorMsg || 'Server error'));
      }
    });
  }

  deleteAllSeats() {
    if (!this.selectedScreenId) return;
    if (confirm('Are you sure you want to delete ALL seats for this screen?')) {
      this.http.delete(`${this.seatApiUrl}/screen/${this.selectedScreenId}`).subscribe({
        next: () => {
          alert('All seats deleted ❌');
          this.loadExistingSeats();
        },
        error: (err) => alert('Delete error ❌')
      });
    }
  }
}
