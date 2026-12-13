import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ShowtimeService } from '../../services/showtime.service';
import { ScreenService } from '../../services/screen.service';
import { BookingService, CreateBookingDto } from '../../services/booking.service';
import { AuthService } from '../../services/auth.service';
import { Showtime, Screen, Seat } from '../../models/models';

@Component({
  selector: 'app-seat-grid',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './seat-grid.component.html',
  styleUrl: './seat-grid.component.css'
})
export class SeatGridComponent implements OnInit, OnDestroy {
  showtimeId!: number;
  showtime?: Showtime;
  screen?: Screen;
  categories: { type: string; price: number; rows: string[] }[] = [];
  seatsByRow: { [key: string]: any[] } = {};
  selectedSeats: number[] = []; // Store seat IDs
  bookedSeatIds: number[] = [];
  lockToken?: string;
  private holdRefreshTimer?: ReturnType<typeof setInterval>;
  private seatStatusTimer?: ReturnType<typeof setInterval>;

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private showtimeService: ShowtimeService,
    private screenService: ScreenService,
    private bookingService: BookingService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.showtimeId = +params['id'];
      this.loadData();
      this.startTimers();
    });
  }

  ngOnDestroy(): void {
    if (this.holdRefreshTimer) clearInterval(this.holdRefreshTimer);
    if (this.seatStatusTimer) clearInterval(this.seatStatusTimer);
    this.releaseCurrentHold();
  }

  loadData() {
    this.showtimeService.getShowtime(this.showtimeId).subscribe(show => {
      this.showtime = show;
      this.showtimeService.getSeatStatus(this.showtimeId).subscribe(statuses => {
        this.bookedSeatIds = statuses.filter(s => s.status === 'Sold').map(s => s.id);
        const heldSeatIds = statuses.filter(s => s.status === 'Held').map(s => s.id);
        this.screenService.getScreen(show.screenId).subscribe(screen => {
        this.screen = screen;
        this.organizeSeats(screen.seats || [], heldSeatIds);
        });
      });
    });
  }

  extractBookedSeats(show: any): number[] {
    const booked: number[] = [];
    if (show.bookings) {
      show.bookings.forEach((b: any) => {
        if (b.selectedSeats) {
          b.selectedSeats.forEach((ss: any) => booked.push(ss.seatId));
        }
      });
    }
    return booked;
  }

  organizeSeats(seats: Seat[], heldSeatIds: number[] = []) {
    this.seatsByRow = {};
    const categoryMap = new Map<string, { price: number, rows: Set<string> }>();

    seats.sort((a, b) => a.number - b.number).forEach(seat => {
      // Group by row
      if (!this.seatsByRow[seat.row]) {
        this.seatsByRow[seat.row] = [];
      }
      this.seatsByRow[seat.row].push({
        id: seat.id,
        number: seat.number,
        type: seat.seatType,
        status: this.bookedSeatIds.includes(seat.id)
          ? 'sold'
          : heldSeatIds.includes(seat.id)
            ? 'held'
            : 'available',
        price: seat.price
      });

      // Group into categories
      const key = seat.seatType || 'Standard';
      if (!categoryMap.has(key)) {
        categoryMap.set(key, { price: seat.price || 0, rows: new Set() });
      }
      categoryMap.get(key)!.rows.add(seat.row);
    });

    this.categories = Array.from(categoryMap.entries()).map(([type, data]) => ({
      type: type,
      price: data.price,
      rows: Array.from(data.rows).sort()
    })).sort((a, b) => a.price - b.price); // Cheapest first (closest to screen)
  }

  getTotalPrice(): number {
    if (!this.showtime) return 0;
    let total = 0;
    this.selectedSeats.forEach(id => {
      const seat = this.findSeatById(id);
      if (seat) {
        total += (seat.price || 0);
      }
    });
    return total;
  }

  findSeatById(id: number) {
    for (const row in this.seatsByRow) {
      const seat = this.seatsByRow[row].find(s => s.id === id);
      if (seat) return seat;
    }
    return null;
  }

  toggleSeat(seat: any) {
    if ((seat.status === 'sold' || seat.status === 'held') && !this.isSelected(seat.id)) return;

    const index = this.selectedSeats.indexOf(seat.id);
    if (index > -1) {
      this.selectedSeats.splice(index, 1);
    } else {
      this.selectedSeats.push(seat.id);
    }
    this.syncSeatHold();
  }

  private startTimers(): void {
    this.holdRefreshTimer = setInterval(() => {
      if (this.lockToken) {
        this.bookingService.refreshHold(this.lockToken).subscribe({
          error: () => {
            this.lockToken = undefined;
            this.loadData();
          }
        });
      }
    }, 4 * 60 * 1000);

    this.seatStatusTimer = setInterval(() => this.loadData(), 5000);
  }

  private syncSeatHold(): void {
    if (this.selectedSeats.length === 0) {
      this.releaseCurrentHold();
      return;
    }

    this.bookingService.holdSeats(this.showtimeId, this.selectedSeats).subscribe({
      next: hold => {
        this.lockToken = hold.lockToken;
      },
      error: err => {
        alert('Seat unavailable: ' + (err.error?.message || err.error || 'Please choose again.'));
        this.selectedSeats = [];
        this.lockToken = undefined;
        this.loadData();
      }
    });
  }

  private releaseCurrentHold(): void {
    if (!this.lockToken) return;
    const token = this.lockToken;
    this.lockToken = undefined;
    this.bookingService.releaseHold(token).subscribe({
      error: () => {}
    });
  }

  isSelected(seatId: number) {
    return this.selectedSeats.includes(seatId);
  }

  confirmBooking() {
    const user = this.authService.getUser();
    if (!user) {
      alert('Please login to book tickets');
      this.router.navigate(['/login']);
      return;
    }

    if (this.selectedSeats.length === 0) {
      alert('Please select at least one seat');
      return;
    }

    const bookingData: CreateBookingDto = {
      showtimeId: this.showtimeId,
      seatIds: this.selectedSeats,
      lockToken: this.lockToken
    };

    const activeId = user.id || user.Id;

    if (user.role?.toLowerCase() === 'admin') {
      bookingData.adminId = activeId;
    } else {
      bookingData.userId = activeId;
    }

    this.bookingService.createBooking(bookingData).subscribe({
      next: (res) => {
        alert('Booking Successful ✅');
        this.lockToken = undefined;
        this.router.navigate(['/summary'], { queryParams: { id: res.id } });
      },
      error: (err) => {
        alert('Booking Failed ❌: ' + (err.error || 'Server Error'));
      }
    });
  }
}
