import type {
  AlternateRouteSuggestion,
  BookingRecord,
  ClassCode,
  CreateBookingRequest,
  ExploreQuery,
  FareBreakdown,
  FlightOption,
  HotelOption,
  PnrRecord,
  QuotaCode,
  Station,
  StationBoardQuery,
  StationBoardResult,
  TrainCoachLayout,
  TrainLookupItem,
  TrainRunningStatus,
  TrainScheduleDetail,
  TrainSearchQuery,
  TrainService,
} from '@/lib/schemas';

export interface TravelProviderCapabilities {
  readonly mode: 'sandbox' | 'authorized_partner';
  readonly providerName: string;
  readonly isLiveInventory: boolean;
  readonly notice: string;
}

export interface TrainSearchResult {
  readonly route: {
    readonly from: Station;
    readonly to: Station;
    readonly journeyDate: string;
  };
  readonly trains: readonly TrainService[];
  readonly alternateRoutes: readonly AlternateRouteSuggestion[];
}

export interface FareQuoteQuery {
  readonly trainNumber: string;
  readonly from?: string;
  readonly to?: string;
  readonly classCode: ClassCode;
  readonly quota: QuotaCode;
  readonly passengerCount: number;
  readonly freeCancellation?: boolean;
}

export interface CreateBookingCommand {
  readonly request: CreateBookingRequest;
  readonly sessionId: string;
  readonly idempotencyKey?: string;
}

export interface BookingListQuery {
  readonly status?: BookingRecord['bookingStatus'];
  readonly limit?: number;
  readonly offset?: number;
}

export interface CancellationResult {
  readonly pnr: string;
  readonly bookingStatus: 'CANCELLED';
  readonly cancellationFeeInr: number;
  readonly refundAmountInr: number;
  readonly cancelledAtIso: string;
}

export interface TravelProviderAdapter {
  getCapabilities(): TravelProviderCapabilities;
  searchStations(query: string, limit?: number): Promise<Station[]>;
  lookupTrains(query: string, limit?: number): Promise<TrainLookupItem[]>;
  searchTrains(query: TrainSearchQuery): Promise<TrainSearchResult>;
  getTrainSchedule(trainNumber: string): Promise<TrainScheduleDetail>;
  getTrainCoachLayout(trainNumber: string, stationCode?: string): Promise<TrainCoachLayout>;
  getRunningStatus(trainNumber: string, startDate: string): Promise<TrainRunningStatus>;
  getStationBoard(query: StationBoardQuery): Promise<StationBoardResult>;
  lookupPnr(pnr: string): Promise<PnrRecord | null>;
  simulateChartPreparation(pnr: string, sessionId: string): Promise<PnrRecord>;
  quoteFare(input: FareQuoteQuery): Promise<FareBreakdown>;
  createBooking(cmd: CreateBookingCommand): Promise<BookingRecord>;
  listBookings(sessionId: string, filters?: BookingListQuery): Promise<BookingRecord[]>;
  cancelBooking(pnr: string, sessionId: string): Promise<CancellationResult>;
  exploreTravel(query: ExploreQuery): Promise<{
    flights: FlightOption[];
    hotels: HotelOption[];
  }>;
}
