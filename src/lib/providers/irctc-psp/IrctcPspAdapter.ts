import { getIrctcPartnerConfig } from '@/lib/env';
import { ServiceUnavailableError } from '@/lib/http/errors';
import type {
  BookingRecord,
  ExploreQuery,
  FareBreakdown,
  FlightOption,
  HotelOption,
  PnrRecord,
  Station,
  StationBoardQuery,
  StationBoardResult,
  TrainCoachLayout,
  TrainLookupItem,
  TrainRunningStatus,
  TrainScheduleDetail,
  TrainSearchQuery,
} from '@/lib/schemas';
import type {
  BookingListQuery,
  CancellationResult,
  CreateBookingCommand,
  FareQuoteQuery,
  TrainSearchResult,
  TravelProviderAdapter,
  TravelProviderCapabilities,
} from '../travel-provider.port';

/**
 * Authorized IRCTC B2C PSP / RSP partner adapter skeleton.
 * Fails closed unless official partner credentials & mTLS endpoints are configured.
 */
export class IrctcPspAdapter implements TravelProviderAdapter {
  private isConfigured(): boolean {
    const cfg = getIrctcPartnerConfig();
    return Boolean(
      cfg.baseUrl.startsWith('https://') && cfg.clientId && cfg.clientSecret
    );
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableError(
        'PARTNER_NOT_CONFIGURED',
        'Authorized IRCTC PSP partner credentials are not configured in server environment'
      );
    }
  }

  getCapabilities(): TravelProviderCapabilities {
    const configured = this.isConfigured();
    return {
      mode: 'authorized_partner',
      providerName: 'IRCTC Authorized PSP / RSP Gateway',
      isLiveInventory: configured,
      notice: configured
        ? 'Authorized B2C PSP / RSP credentials detected (endpoints pending activation).'
        : 'Partner credentials missing or non-HTTPS; failing closed.',
    };
  }

  async searchStations(): Promise<Station[]> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async lookupTrains(_query: string, _limit?: number): Promise<TrainLookupItem[]> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async searchTrains(_query: TrainSearchQuery): Promise<TrainSearchResult> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async getTrainSchedule(_trainNumber: string): Promise<TrainScheduleDetail> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async getTrainCoachLayout(_trainNumber: string, _stationCode?: string): Promise<TrainCoachLayout> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async getRunningStatus(_trainNumber: string, _startDate: string): Promise<TrainRunningStatus> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async getStationBoard(_query: StationBoardQuery): Promise<StationBoardResult> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async lookupPnr(_pnr: string): Promise<PnrRecord | null> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async simulateChartPreparation(_pnr: string, _sessionId: string): Promise<PnrRecord> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async quoteFare(_input: FareQuoteQuery): Promise<FareBreakdown> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async createBooking(_cmd: CreateBookingCommand): Promise<BookingRecord> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async listBookings(_sessionId: string, _filters?: BookingListQuery): Promise<BookingRecord[]> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async cancelBooking(_pnr: string, _sessionId: string): Promise<CancellationResult> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }

  async exploreTravel(_query: ExploreQuery): Promise<{
    flights: FlightOption[];
    hotels: HotelOption[];
  }> {
    this.assertConfigured();
    throw new ServiceUnavailableError('PARTNER_NOT_WIRED', 'Partner endpoint pending wiring');
  }
}
