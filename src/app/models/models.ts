export interface Movie {
  id: number;
  title: string;
  description: string;
  duration: number;
  genre: string[];
  rating: number;
  posterUrl?: string;
  widePosterUrl?: string;
  posterData?: string; 
  widePosterData?: string;
  releaseDate: string;
  recomended: boolean;
  running: boolean;
}

export interface Theater {
  id: number;
  name: string;
  locationId?: number | null;
  location?: AppLocation;
  formattedAddress?: string | null;
  locality?: string | null;
  postalCode?: string | null;
  googlePlaceId?: string | null;
  screens?: Screen[];
  isNearby?: boolean;
  distance?: number;
  lat?: number | null;
  lng?: number | null;
}

export interface AppLocation {
  id: number;
  state: string;
  city: string;
  countryCode: string;
  location?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface MapSelection {
  lat: number;
  lng: number;
  formattedAddress: string;
  city: string;
  state: string;
  countryCode: string;
  locality: string;
  postalCode: string;
  placeId: string;
}

export interface SaveLocationRequest {
  state: string;
  city: string;
  countryCode: string;
}

export interface SaveTheaterRequest {
  name: string;
  locationId: number;
  formattedAddress: string;
  locality: string | null;
  postalCode: string | null;
  googlePlaceId: string | null;
  lat: number | null;
  lng: number | null;
}

export interface SaveScreenRequest {
  name: string;
  capacity: number;
  screenType: string;
  theaterId: number;
}

export interface Screen {
  id: number;
  name: string;
  capacity: number;
  screenType?: string;
  layoutStyle?: 'Rectangular';
  theaterId: number;
  theaterName?: string;
  locationId?: number | null;
  city?: string | null;
  state?: string | null;
  theater?: Theater;
  seats?: Seat[];
}

export interface Seat {
  id: number;
  row: string;
  number: number;
  screenId: number;
  seatType: string;
  price?: number;
  isAvailable?: boolean;
}

export interface Showtime {
  id: number;
  startTime: string;
  endTime: string;
  movieId: number;
  movie?: Movie;
  screenId: number;
  screen?: Screen;
}

export interface Booking {
  id: number;
  bookingTime: string;
  totalAmount: number;
  status: string;
  showtimeId: number;
  userId?: number;
  adminId?: number;
  showtime?: Showtime;
  selectedSeats?: { seat: Seat }[];
}

export interface Review {
  id?: number;
  movieId: number;
  userId?: number;
  adminId?: number;
  rating: number;
  comment: string;
  createdAt?: string;
  userName?: string;
}
