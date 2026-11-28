import type {
  AvailabilityStatus,
  ClassCode,
  DayOfWeek,
  RouteStop,
  TrainType,
} from '@/lib/schemas';
import rawAllIndiaTrains from './all-india-trains.json';
import { STATION_BY_CODE } from './seed-stations';

export interface SeedClassProfile {
  readonly classCode: ClassCode;
  readonly baseFarePerPax: number;
  readonly status: AvailabilityStatus;
  readonly availableCount: number;
  readonly waitlistPosition: number;
  readonly racPosition: number;
}

export interface SeedTrainTemplate {
  readonly trainNumber: string;
  readonly trainName: string;
  readonly trainType: TrainType;
  readonly punctualityScore: number;
  readonly hasPantry: boolean;
  readonly runningDays: readonly DayOfWeek[];
  readonly stops: readonly RouteStop[];
  readonly classes: readonly SeedClassProfile[];
}

const ALL_DAYS: readonly DayOfWeek[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const HANDCRAFTED_TRAINS: readonly SeedTrainTemplate[] = [
  {
    trainNumber: '12952',
    trainName: 'Mumbai Tejas Rajdhani Express',
    trainType: 'RAJDHANI',
    punctualityScore: 96,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '16:55', departureTime: '16:55', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '3' },
      { stationCode: 'KOTA', stationName: 'Kota Junction', arrivalTime: '21:35', departureTime: '21:45', haltMinutes: 10, dayOffset: 0, distanceKm: 465, platform: '1' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '03:45', departureTime: '03:55', haltMinutes: 10, dayOffset: 1, distanceKm: 993, platform: '2' },
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrivalTime: '08:35', departureTime: '08:35', haltMinutes: 0, dayOffset: 1, distanceKm: 1386, platform: '4' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4680, status: 'AVL', availableCount: 6, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2820, status: 'AVL', availableCount: 19, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1980, status: 'AVL', availableCount: 42, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12954',
    trainName: 'August Kranti Rajdhani Express',
    trainType: 'RAJDHANI',
    punctualityScore: 92,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NZM', stationName: 'Hazrat Nizamuddin', arrivalTime: '17:15', departureTime: '17:15', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '5' },
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '17:35', departureTime: '17:40', haltMinutes: 5, dayOffset: 0, distanceKm: 8, platform: '4' },
      { stationCode: 'KOTA', stationName: 'Kota Junction', arrivalTime: '22:30', departureTime: '22:40', haltMinutes: 10, dayOffset: 0, distanceKm: 465, platform: '2' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '04:50', departureTime: '05:00', haltMinutes: 10, dayOffset: 1, distanceKm: 993, platform: '1' },
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrivalTime: '10:05', departureTime: '10:05', haltMinutes: 0, dayOffset: 1, distanceKm: 1386, platform: '2' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4590, status: 'AVL', availableCount: 4, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2740, status: 'RAC', availableCount: 0, waitlistPosition: 0, racPosition: 8 },
      { classCode: '3A', baseFarePerPax: 1920, status: 'GNWL', availableCount: 0, waitlistPosition: 14, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12926',
    trainName: 'Paschim Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 84,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '16:35', departureTime: '16:35', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '6' },
      { stationCode: 'KOTA', stationName: 'Kota Junction', arrivalTime: '23:20', departureTime: '23:30', haltMinutes: 10, dayOffset: 0, distanceKm: 465, platform: '3' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '07:55', departureTime: '08:05', haltMinutes: 10, dayOffset: 1, distanceKm: 993, platform: '4' },
      { stationCode: 'BDTS', stationName: 'Bandra Terminus', arrivalTime: '14:15', departureTime: '14:15', haltMinutes: 0, dayOffset: 1, distanceKm: 1372, platform: '3' },
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrivalTime: '14:45', departureTime: '14:45', haltMinutes: 0, dayOffset: 1, distanceKm: 1386, platform: '1' },
    ],
    classes: [
      { classCode: '2A', baseFarePerPax: 2290, status: 'AVL', availableCount: 11, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1580, status: 'AVL', availableCount: 28, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3E', baseFarePerPax: 1460, status: 'AVL', availableCount: 34, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 610, status: 'GNWL', availableCount: 0, waitlistPosition: 32, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12904',
    trainName: 'Golden Temple Mail',
    trainType: 'SUPERFAST',
    punctualityScore: 88,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NZM', stationName: 'Hazrat Nizamuddin', arrivalTime: '04:00', departureTime: '04:00', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '3' },
      { stationCode: 'KOTA', stationName: 'Kota Junction', arrivalTime: '10:15', departureTime: '10:25', haltMinutes: 10, dayOffset: 0, distanceKm: 458, platform: '1' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '18:10', departureTime: '18:20', haltMinutes: 10, dayOffset: 0, distanceKm: 986, platform: '2' },
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrivalTime: '23:35', departureTime: '23:35', haltMinutes: 0, dayOffset: 0, distanceKm: 1378, platform: '5' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 3890, status: 'AVL', availableCount: 3, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2290, status: 'AVL', availableCount: 14, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1580, status: 'AVL', availableCount: 22, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 615, status: 'AVL', availableCount: 36, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12060',
    trainName: 'Hazrat Nizamuddin - Kota Jan Shatabdi',
    trainType: 'SHATABDI',
    punctualityScore: 93,
    hasPantry: false,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '05:50', departureTime: '05:50', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '7' },
      { stationCode: 'NZM', stationName: 'Hazrat Nizamuddin', arrivalTime: '06:05', departureTime: '06:10', haltMinutes: 5, dayOffset: 0, distanceKm: 8, platform: '2' },
      { stationCode: 'KOTA', stationName: 'Kota Junction', arrivalTime: '09:05', departureTime: '09:05', haltMinutes: 0, dayOffset: 0, distanceKm: 465, platform: '4' },
    ],
    classes: [
      { classCode: 'CC', baseFarePerPax: 710, status: 'AVL', availableCount: 48, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2S', baseFarePerPax: 245, status: 'AVL', availableCount: 92, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12951',
    trainName: 'New Delhi Tejas Rajdhani Express',
    trainType: 'RAJDHANI',
    punctualityScore: 95,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrivalTime: '17:00', departureTime: '17:00', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '3' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '21:15', departureTime: '21:25', haltMinutes: 10, dayOffset: 0, distanceKm: 393, platform: '1' },
      { stationCode: 'KOTA', stationName: 'Kota Junction', arrivalTime: '03:15', departureTime: '03:25', haltMinutes: 10, dayOffset: 1, distanceKm: 921, platform: '2' },
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '08:32', departureTime: '08:32', haltMinutes: 0, dayOffset: 1, distanceKm: 1386, platform: '1' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4680, status: 'AVL', availableCount: 8, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2820, status: 'AVL', availableCount: 25, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1980, status: 'RAC', availableCount: 0, waitlistPosition: 0, racPosition: 5 },
    ],
  },
  {
    trainNumber: '22436',
    trainName: 'Varanasi Vande Bharat Express',
    trainType: 'VANDE_BHARAT',
    punctualityScore: 97,
    hasPantry: true,
    runningDays: ['MON', 'TUE', 'WED', 'FRI', 'SAT', 'SUN'],
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '06:00', departureTime: '06:00', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '16' },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrivalTime: '10:08', departureTime: '10:10', haltMinutes: 2, dayOffset: 0, distanceKm: 440, platform: '4' },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Junction', arrivalTime: '12:08', departureTime: '12:10', haltMinutes: 2, dayOffset: 0, distanceKm: 634, platform: '1' },
      { stationCode: 'BSB', stationName: 'Varanasi Junction', arrivalTime: '14:00', departureTime: '14:00', haltMinutes: 0, dayOffset: 0, distanceKm: 759, platform: '1' },
    ],
    classes: [
      { classCode: 'EC', baseFarePerPax: 2940, status: 'AVL', availableCount: 16, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'CC', baseFarePerPax: 1560, status: 'AVL', availableCount: 54, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12560',
    trainName: 'Shiv Ganga Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 89,
    hasPantry: false,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '20:05', departureTime: '20:05', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '12' },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrivalTime: '01:00', departureTime: '01:05', haltMinutes: 5, dayOffset: 1, distanceKm: 440, platform: '5' },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Junction', arrivalTime: '03:45', departureTime: '03:55', haltMinutes: 10, dayOffset: 1, distanceKm: 634, platform: '2' },
      { stationCode: 'BSB', stationName: 'Varanasi Junction', arrivalTime: '06:25', departureTime: '06:25', haltMinutes: 0, dayOffset: 1, distanceKm: 759, platform: '4' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 2680, status: 'AVL', availableCount: 5, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 1590, status: 'AVL', availableCount: 14, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1120, status: 'GNWL', availableCount: 0, waitlistPosition: 18, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 425, status: 'GNWL', availableCount: 0, waitlistPosition: 46, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12302',
    trainName: 'Howrah Rajdhani Express',
    trainType: 'RAJDHANI',
    punctualityScore: 94,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '16:50', departureTime: '16:50', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '9' },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrivalTime: '21:32', departureTime: '21:37', haltMinutes: 5, dayOffset: 0, distanceKm: 440, platform: '1' },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Junction', arrivalTime: '23:41', departureTime: '23:43', haltMinutes: 2, dayOffset: 0, distanceKm: 634, platform: '1' },
      { stationCode: 'PNBE', stationName: 'Patna Junction', arrivalTime: '03:45', departureTime: '03:55', haltMinutes: 10, dayOffset: 1, distanceKm: 1000, platform: '1' },
      { stationCode: 'HWH', stationName: 'Howrah Junction', arrivalTime: '09:55', departureTime: '09:55', haltMinutes: 0, dayOffset: 1, distanceKm: 1451, platform: '9' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4890, status: 'AVL', availableCount: 4, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2940, status: 'AVL', availableCount: 16, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2070, status: 'AVL', availableCount: 31, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12015',
    trainName: 'Ajmer Shatabdi Express',
    trainType: 'SHATABDI',
    punctualityScore: 95,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '06:10', departureTime: '06:10', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '1' },
      { stationCode: 'JP', stationName: 'Jaipur Junction', arrivalTime: '10:35', departureTime: '10:35', haltMinutes: 0, dayOffset: 0, distanceKm: 308, platform: '1' },
    ],
    classes: [
      { classCode: 'EC', baseFarePerPax: 1580, status: 'AVL', availableCount: 22, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'CC', baseFarePerPax: 840, status: 'AVL', availableCount: 64, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '20608',
    trainName: 'Mysuru - Chennai Vande Bharat',
    trainType: 'VANDE_BHARAT',
    punctualityScore: 98,
    hasPantry: true,
    runningDays: ['MON', 'TUE', 'THU', 'FRI', 'SAT', 'SUN'],
    stops: [
      { stationCode: 'SBC', stationName: 'KSR Bengaluru City', arrivalTime: '14:50', departureTime: '14:55', haltMinutes: 5, dayOffset: 0, distanceKm: 0, platform: '7' },
      { stationCode: 'MAS', stationName: 'Puratchi Thalaivar Dr. MGR Chennai Central', arrivalTime: '19:20', departureTime: '19:20', haltMinutes: 0, dayOffset: 0, distanceKm: 362, platform: '3' },
    ],
    classes: [
      { classCode: 'EC', baseFarePerPax: 1860, status: 'AVL', availableCount: 14, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'CC', baseFarePerPax: 980, status: 'AVL', availableCount: 58, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12123',
    trainName: 'Deccan Queen Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 96,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'CSMT', stationName: 'Chhatrapati Shivaji Maharaj Terminus', arrivalTime: '17:10', departureTime: '17:10', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '8' },
      { stationCode: 'PUNE', stationName: 'Pune Junction', arrivalTime: '20:25', departureTime: '20:25', haltMinutes: 0, dayOffset: 0, distanceKm: 192, platform: '1' },
    ],
    classes: [
      { classCode: 'EC', baseFarePerPax: 940, status: 'AVL', availableCount: 12, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'CC', baseFarePerPax: 465, status: 'AVL', availableCount: 44, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2S', baseFarePerPax: 120, status: 'AVL', availableCount: 78, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '20901',
    trainName: 'Mumbai Central - Gandhinagar Vande Bharat',
    trainType: 'VANDE_BHARAT',
    punctualityScore: 97,
    hasPantry: true,
    runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    stops: [
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrivalTime: '06:00', departureTime: '06:00', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '1' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '10:02', departureTime: '10:05', haltMinutes: 3, dayOffset: 0, distanceKm: 393, platform: '1' },
      { stationCode: 'ADI', stationName: 'Ahmedabad Junction', arrivalTime: '11:25', departureTime: '11:25', haltMinutes: 0, dayOffset: 0, distanceKm: 492, platform: '2' },
    ],
    classes: [
      { classCode: 'EC', baseFarePerPax: 2190, status: 'AVL', availableCount: 18, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'CC', baseFarePerPax: 1185, status: 'AVL', availableCount: 62, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12229',
    trainName: 'Lucknow Mail Superfast',
    trainType: 'SUPERFAST',
    punctualityScore: 91,
    hasPantry: false,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '22:00', departureTime: '22:00', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '14' },
      { stationCode: 'LKO', stationName: 'Lucknow Charbagh NR', arrivalTime: '06:55', departureTime: '06:55', haltMinutes: 0, dayOffset: 1, distanceKm: 493, platform: '1' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 1960, status: 'AVL', availableCount: 6, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 1180, status: 'AVL', availableCount: 24, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 840, status: 'AVL', availableCount: 41, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 315, status: 'RAC', availableCount: 0, waitlistPosition: 0, racPosition: 9 },
    ],
  },
  {
    trainNumber: '12810',
    trainName: 'Howrah - Mumbai CSMT Mail (via Nagpur)',
    trainType: 'MAIL_EXPRESS',
    punctualityScore: 87,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'HWH', stationName: 'Howrah Junction', arrivalTime: '19:50', departureTime: '19:50', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '22' },
      { stationCode: 'TATA', stationName: 'Tatanagar Junction', arrivalTime: '23:30', departureTime: '23:35', haltMinutes: 5, dayOffset: 0, distanceKm: 250, platform: '3' },
      { stationCode: 'JSG', stationName: 'Jharsuguda Junction', arrivalTime: '03:45', departureTime: '03:50', haltMinutes: 5, dayOffset: 1, distanceKm: 514, platform: '2' },
      { stationCode: 'RIG', stationName: 'Raigarh', arrivalTime: '04:50', departureTime: '04:52', haltMinutes: 2, dayOffset: 1, distanceKm: 586, platform: '1' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '05:54', departureTime: '05:56', haltMinutes: 2, dayOffset: 1, distanceKm: 665, platform: '1' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '06:55', departureTime: '07:10', haltMinutes: 15, dayOffset: 1, distanceKm: 718, platform: '2' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '08:45', departureTime: '08:50', haltMinutes: 5, dayOffset: 1, distanceKm: 828, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '09:40', departureTime: '09:45', haltMinutes: 5, dayOffset: 1, distanceKm: 865, platform: '1' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '13:55', departureTime: '14:00', haltMinutes: 5, dayOffset: 1, distanceKm: 1130, platform: '1' },
      { stationCode: 'BSL', stationName: 'Bhusaval Junction', arrivalTime: '19:20', departureTime: '19:25', haltMinutes: 5, dayOffset: 1, distanceKm: 1523, platform: '3' },
      { stationCode: 'CSMT', stationName: 'Chhatrapati Shivaji Maharaj Terminus', arrivalTime: '04:25', departureTime: '04:25', haltMinutes: 0, dayOffset: 2, distanceKm: 1968, platform: '16' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4920, status: 'AVL', availableCount: 4, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2890, status: 'AVL', availableCount: 14, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2010, status: 'AVL', availableCount: 36, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 765, status: 'AVL', availableCount: 54, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12102',
    trainName: 'Jnaneswari Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 91,
    hasPantry: true,
    runningDays: ['SUN', 'MON', 'WED', 'THU'],
    stops: [
      { stationCode: 'HWH', stationName: 'Howrah Junction', arrivalTime: '22:55', departureTime: '22:55', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '21' },
      { stationCode: 'TATA', stationName: 'Tatanagar Junction', arrivalTime: '02:20', departureTime: '02:25', haltMinutes: 5, dayOffset: 1, distanceKm: 250, platform: '4' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '07:55', departureTime: '07:57', haltMinutes: 2, dayOffset: 1, distanceKm: 665, platform: '2' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '08:50', departureTime: '09:05', haltMinutes: 15, dayOffset: 1, distanceKm: 718, platform: '1' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '10:40', departureTime: '10:45', haltMinutes: 5, dayOffset: 1, distanceKm: 828, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '11:30', departureTime: '11:35', haltMinutes: 5, dayOffset: 1, distanceKm: 865, platform: '2' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '15:25', departureTime: '15:30', haltMinutes: 5, dayOffset: 1, distanceKm: 1130, platform: '2' },
      { stationCode: 'BSL', stationName: 'Bhusaval Junction', arrivalTime: '20:40', departureTime: '20:45', haltMinutes: 5, dayOffset: 1, distanceKm: 1523, platform: '4' },
      { stationCode: 'CSMT', stationName: 'Chhatrapati Shivaji Maharaj Terminus', arrivalTime: '05:45', departureTime: '05:45', haltMinutes: 0, dayOffset: 2, distanceKm: 1968, platform: '14' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4990, status: 'AVL', availableCount: 5, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2940, status: 'AVL', availableCount: 18, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2060, status: 'AVL', availableCount: 38, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 790, status: 'AVL', availableCount: 52, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12809',
    trainName: 'Mumbai CSMT - Howrah Mail (via Nagpur)',
    trainType: 'MAIL_EXPRESS',
    punctualityScore: 86,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'CSMT', stationName: 'Chhatrapati Shivaji Maharaj Terminus', arrivalTime: '21:10', departureTime: '21:10', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '15' },
      { stationCode: 'BSL', stationName: 'Bhusaval Junction', arrivalTime: '04:30', departureTime: '04:35', haltMinutes: 5, dayOffset: 1, distanceKm: 445, platform: '2' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '10:25', departureTime: '10:30', haltMinutes: 5, dayOffset: 1, distanceKm: 838, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '14:40', departureTime: '14:45', haltMinutes: 5, dayOffset: 1, distanceKm: 1103, platform: '1' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '15:25', departureTime: '15:30', haltMinutes: 5, dayOffset: 1, distanceKm: 1140, platform: '2' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '17:15', departureTime: '17:30', haltMinutes: 15, dayOffset: 1, distanceKm: 1250, platform: '1' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '18:16', departureTime: '18:18', haltMinutes: 2, dayOffset: 1, distanceKm: 1303, platform: '2' },
      { stationCode: 'RIG', stationName: 'Raigarh', arrivalTime: '19:24', departureTime: '19:26', haltMinutes: 2, dayOffset: 1, distanceKm: 1382, platform: '1' },
      { stationCode: 'JSG', stationName: 'Jharsuguda Junction', arrivalTime: '20:45', departureTime: '20:50', haltMinutes: 5, dayOffset: 1, distanceKm: 1454, platform: '1' },
      { stationCode: 'TATA', stationName: 'Tatanagar Junction', arrivalTime: '01:15', departureTime: '01:20', haltMinutes: 5, dayOffset: 2, distanceKm: 1718, platform: '2' },
      { stationCode: 'HWH', stationName: 'Howrah Junction', arrivalTime: '05:50', departureTime: '05:50', haltMinutes: 0, dayOffset: 2, distanceKm: 1968, platform: '21' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4920, status: 'AVL', availableCount: 3, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2890, status: 'AVL', availableCount: 12, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2010, status: 'RAC', availableCount: 0, waitlistPosition: 0, racPosition: 6 },
      { classCode: 'SL', baseFarePerPax: 765, status: 'AVL', availableCount: 42, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '18237',
    trainName: 'Chhattisgarh Express',
    trainType: 'MAIL_EXPRESS',
    punctualityScore: 84,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'KRBA', stationName: 'Korba', arrivalTime: '11:30', departureTime: '11:30', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '1' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '12:12', departureTime: '12:17', haltMinutes: 5, dayOffset: 0, distanceKm: 38, platform: '2' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '14:00', departureTime: '14:15', haltMinutes: 15, dayOffset: 0, distanceKm: 91, platform: '3' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '16:05', departureTime: '16:15', haltMinutes: 10, dayOffset: 0, distanceKm: 201, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '17:05', departureTime: '17:10', haltMinutes: 5, dayOffset: 0, distanceKm: 238, platform: '1' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '22:00', departureTime: '22:20', haltMinutes: 20, dayOffset: 0, distanceKm: 503, platform: '2' },
      { stationCode: 'BPL', stationName: 'Bhopal Junction', arrivalTime: '06:15', departureTime: '06:25', haltMinutes: 10, dayOffset: 1, distanceKm: 892, platform: '2' },
      { stationCode: 'VGLJ', stationName: 'Virangana Lakshmibai Jhansi', arrivalTime: '11:30', departureTime: '11:38', haltMinutes: 8, dayOffset: 1, distanceKm: 1184, platform: '1' },
      { stationCode: 'NZM', stationName: 'Hazrat Nizamuddin', arrivalTime: '19:55', departureTime: '19:57', haltMinutes: 2, dayOffset: 1, distanceKm: 1587, platform: '4' },
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '20:20', departureTime: '20:20', haltMinutes: 0, dayOffset: 1, distanceKm: 1595, platform: '7' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4120, status: 'AVL', availableCount: 2, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2460, status: 'AVL', availableCount: 15, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1710, status: 'AVL', availableCount: 29, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 645, status: 'AVL', availableCount: 48, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '18238',
    trainName: 'Chhattisgarh Express (Return)',
    trainType: 'MAIL_EXPRESS',
    punctualityScore: 83,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrivalTime: '04:10', departureTime: '04:10', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '10' },
      { stationCode: 'NZM', stationName: 'Hazrat Nizamuddin', arrivalTime: '04:23', departureTime: '04:25', haltMinutes: 2, dayOffset: 0, distanceKm: 8, platform: '2' },
      { stationCode: 'VGLJ', stationName: 'Virangana Lakshmibai Jhansi', arrivalTime: '11:55', departureTime: '12:03', haltMinutes: 8, dayOffset: 0, distanceKm: 411, platform: '3' },
      { stationCode: 'BPL', stationName: 'Bhopal Junction', arrivalTime: '17:55', departureTime: '18:05', haltMinutes: 10, dayOffset: 0, distanceKm: 703, platform: '1' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '01:40', departureTime: '02:00', haltMinutes: 20, dayOffset: 1, distanceKm: 1092, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '07:15', departureTime: '07:20', haltMinutes: 5, dayOffset: 1, distanceKm: 1357, platform: '2' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '08:05', departureTime: '08:15', haltMinutes: 10, dayOffset: 1, distanceKm: 1394, platform: '2' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '10:15', departureTime: '10:30', haltMinutes: 15, dayOffset: 1, distanceKm: 1504, platform: '2' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '11:36', departureTime: '11:41', haltMinutes: 5, dayOffset: 1, distanceKm: 1557, platform: '1' },
      { stationCode: 'KRBA', stationName: 'Korba', arrivalTime: '12:45', departureTime: '12:45', haltMinutes: 0, dayOffset: 1, distanceKm: 1595, platform: '1' },
    ],
    classes: [
      { classCode: '1A', baseFarePerPax: 4120, status: 'AVL', availableCount: 3, waitlistPosition: 0, racPosition: 0 },
      { classCode: '2A', baseFarePerPax: 2460, status: 'AVL', availableCount: 11, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1710, status: 'GNWL', availableCount: 0, waitlistPosition: 10, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 645, status: 'AVL', availableCount: 36, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12130',
    trainName: 'Azad Hind Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 89,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'HWH', stationName: 'Howrah Junction', arrivalTime: '22:10', departureTime: '22:10', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '20' },
      { stationCode: 'TATA', stationName: 'Tatanagar Junction', arrivalTime: '01:45', departureTime: '01:50', haltMinutes: 5, dayOffset: 1, distanceKm: 250, platform: '1' },
      { stationCode: 'JSG', stationName: 'Jharsuguda Junction', arrivalTime: '05:35', departureTime: '05:40', haltMinutes: 5, dayOffset: 1, distanceKm: 514, platform: '2' },
      { stationCode: 'RIG', stationName: 'Raigarh', arrivalTime: '06:35', departureTime: '06:37', haltMinutes: 2, dayOffset: 1, distanceKm: 586, platform: '2' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '07:35', departureTime: '07:37', haltMinutes: 2, dayOffset: 1, distanceKm: 665, platform: '1' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '08:40', departureTime: '08:55', haltMinutes: 15, dayOffset: 1, distanceKm: 718, platform: '1' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '10:35', departureTime: '10:40', haltMinutes: 5, dayOffset: 1, distanceKm: 828, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '11:30', departureTime: '11:35', haltMinutes: 5, dayOffset: 1, distanceKm: 865, platform: '1' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '15:55', departureTime: '16:00', haltMinutes: 5, dayOffset: 1, distanceKm: 1130, platform: '2' },
      { stationCode: 'BSL', stationName: 'Bhusaval Junction', arrivalTime: '21:30', departureTime: '21:35', haltMinutes: 5, dayOffset: 1, distanceKm: 1523, platform: '3' },
      { stationCode: 'PUNE', stationName: 'Pune Junction', arrivalTime: '07:05', departureTime: '07:05', haltMinutes: 0, dayOffset: 2, distanceKm: 2005, platform: '1' },
    ],
    classes: [
      { classCode: '2A', baseFarePerPax: 2940, status: 'AVL', availableCount: 16, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2050, status: 'AVL', availableCount: 38, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 785, status: 'AVL', availableCount: 64, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '12834',
    trainName: 'Howrah - Ahmedabad Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 88,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'HWH', stationName: 'Howrah Junction', arrivalTime: '23:40', departureTime: '23:40', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '23' },
      { stationCode: 'TATA', stationName: 'Tatanagar Junction', arrivalTime: '03:20', departureTime: '03:25', haltMinutes: 5, dayOffset: 1, distanceKm: 250, platform: '2' },
      { stationCode: 'JSG', stationName: 'Jharsuguda Junction', arrivalTime: '07:20', departureTime: '07:22', haltMinutes: 2, dayOffset: 1, distanceKm: 514, platform: '1' },
      { stationCode: 'RIG', stationName: 'Raigarh', arrivalTime: '08:25', departureTime: '08:27', haltMinutes: 2, dayOffset: 1, distanceKm: 586, platform: '1' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '09:28', departureTime: '09:30', haltMinutes: 2, dayOffset: 1, distanceKm: 665, platform: '1' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '10:40', departureTime: '10:55', haltMinutes: 15, dayOffset: 1, distanceKm: 718, platform: '2' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '12:35', departureTime: '12:40', haltMinutes: 5, dayOffset: 1, distanceKm: 828, platform: '1' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '13:30', departureTime: '13:35', haltMinutes: 5, dayOffset: 1, distanceKm: 865, platform: '1' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '18:10', departureTime: '18:15', haltMinutes: 5, dayOffset: 1, distanceKm: 1130, platform: '3' },
      { stationCode: 'BSL', stationName: 'Bhusaval Junction', arrivalTime: '00:25', departureTime: '00:30', haltMinutes: 5, dayOffset: 2, distanceKm: 1523, platform: '2' },
      { stationCode: 'BRC', stationName: 'Vadodara Junction', arrivalTime: '10:05', departureTime: '10:15', haltMinutes: 10, dayOffset: 2, distanceKm: 1995, platform: '1' },
      { stationCode: 'ADI', stationName: 'Ahmedabad Junction', arrivalTime: '12:05', departureTime: '12:05', haltMinutes: 0, dayOffset: 2, distanceKm: 2095, platform: '2' },
    ],
    classes: [
      { classCode: '2A', baseFarePerPax: 2990, status: 'AVL', availableCount: 12, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2090, status: 'AVL', availableCount: 31, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 805, status: 'RAC', availableCount: 0, waitlistPosition: 0, racPosition: 7 },
    ],
  },
  {
    trainNumber: '12252',
    trainName: 'Wainganga Superfast Express',
    trainType: 'SUPERFAST',
    punctualityScore: 91,
    hasPantry: false,
    runningDays: ['TUE', 'FRI', 'SUN'],
    stops: [
      { stationCode: 'KRBA', stationName: 'Korba', arrivalTime: '08:05', departureTime: '08:05', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '1' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '08:45', departureTime: '08:47', haltMinutes: 2, dayOffset: 0, distanceKm: 38, platform: '1' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '09:50', departureTime: '10:05', haltMinutes: 15, dayOffset: 0, distanceKm: 91, platform: '2' },
      { stationCode: 'R', stationName: 'Raipur Junction', arrivalTime: '11:50', departureTime: '11:55', haltMinutes: 5, dayOffset: 0, distanceKm: 201, platform: '2' },
      { stationCode: 'DURG', stationName: 'Durg Junction', arrivalTime: '12:45', departureTime: '12:50', haltMinutes: 5, dayOffset: 0, distanceKm: 238, platform: '2' },
      { stationCode: 'NGP', stationName: 'Nagpur Junction', arrivalTime: '17:15', departureTime: '17:20', haltMinutes: 5, dayOffset: 0, distanceKm: 503, platform: '1' },
      { stationCode: 'SC', stationName: 'Secunderabad Junction', arrivalTime: '02:55', departureTime: '03:05', haltMinutes: 10, dayOffset: 1, distanceKm: 1085, platform: '4' },
      { stationCode: 'YPR', stationName: 'Yesvantpur Junction', arrivalTime: '16:15', departureTime: '16:15', haltMinutes: 0, dayOffset: 1, distanceKm: 1758, platform: '3' },
    ],
    classes: [
      { classCode: '2A', baseFarePerPax: 2760, status: 'AVL', availableCount: 10, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 1910, status: 'AVL', availableCount: 26, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3E', baseFarePerPax: 1780, status: 'AVL', availableCount: 32, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 725, status: 'AVL', availableCount: 49, waitlistPosition: 0, racPosition: 0 },
    ],
  },
  {
    trainNumber: '18477',
    trainName: 'Kalinga Utkal Express',
    trainType: 'MAIL_EXPRESS',
    punctualityScore: 85,
    hasPantry: true,
    runningDays: ALL_DAYS,
    stops: [
      { stationCode: 'PURI', stationName: 'Puri', arrivalTime: '20:45', departureTime: '20:45', haltMinutes: 0, dayOffset: 0, distanceKm: 0, platform: '2' },
      { stationCode: 'BBS', stationName: 'Bhubaneswar', arrivalTime: '22:10', departureTime: '22:15', haltMinutes: 5, dayOffset: 0, distanceKm: 62, platform: '1' },
      { stationCode: 'TATA', stationName: 'Tatanagar Junction', arrivalTime: '05:45', departureTime: '05:55', haltMinutes: 10, dayOffset: 1, distanceKm: 472, platform: '3' },
      { stationCode: 'JSG', stationName: 'Jharsuguda Junction', arrivalTime: '09:40', departureTime: '09:45', haltMinutes: 5, dayOffset: 1, distanceKm: 736, platform: '2' },
      { stationCode: 'RIG', stationName: 'Raigarh', arrivalTime: '10:42', departureTime: '10:44', haltMinutes: 2, dayOffset: 1, distanceKm: 808, platform: '1' },
      { stationCode: 'CPH', stationName: 'Champa Junction', arrivalTime: '11:45', departureTime: '11:47', haltMinutes: 2, dayOffset: 1, distanceKm: 887, platform: '2' },
      { stationCode: 'BSP', stationName: 'Bilaspur Junction', arrivalTime: '13:05', departureTime: '13:20', haltMinutes: 15, dayOffset: 1, distanceKm: 940, platform: '4' },
      { stationCode: 'KTE', stationName: 'Katni Junction', arrivalTime: '19:15', departureTime: '19:20', haltMinutes: 5, dayOffset: 1, distanceKm: 1252, platform: '2' },
      { stationCode: 'VGLJ', stationName: 'Virangana Lakshmibai Jhansi', arrivalTime: '02:45', departureTime: '02:55', haltMinutes: 10, dayOffset: 2, distanceKm: 1656, platform: '2' },
      { stationCode: 'NZM', stationName: 'Hazrat Nizamuddin', arrivalTime: '12:55', departureTime: '12:55', haltMinutes: 0, dayOffset: 2, distanceKm: 2059, platform: '3' },
    ],
    classes: [
      { classCode: '2A', baseFarePerPax: 2980, status: 'AVL', availableCount: 9, waitlistPosition: 0, racPosition: 0 },
      { classCode: '3A', baseFarePerPax: 2080, status: 'AVL', availableCount: 24, waitlistPosition: 0, racPosition: 0 },
      { classCode: 'SL', baseFarePerPax: 795, status: 'AVL', availableCount: 40, waitlistPosition: 0, racPosition: 0 },
    ],
  },
];

type CompactTrainTuple = readonly [string, string, string, number, number, string, string];

const TYPE_CODE_TO_TRAIN_TYPE: Record<string, TrainType> = {
  R: 'RAJDHANI',
  S: 'SHATABDI',
  V: 'VANDE_BHARAT',
  D: 'DURONTO',
  F: 'SUPERFAST',
  E: 'MAIL_EXPRESS',
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function decodeDataMeetTrain(row: CompactTrainTuple): SeedTrainTemplate {
  const [
    trainNumber,
    trainName,
    typeCode,
    punctualityScore,
    hasPantryFlag,
    stopsCompact,
    classesCompact,
  ] = row;
  const trainType = TYPE_CODE_TO_TRAIN_TYPE[typeCode] ?? 'MAIL_EXPRESS';
  const baseHash = hashSeed(trainNumber);

  const stops: RouteStop[] = stopsCompact.split(';').map((seg, idx) => {
    const [
      stationCode = '',
      arrivalTime = '00:00',
      departureTime = '00:00',
      dayStr = '0',
      distStr = '0',
    ] = seg.split(',');
    const arrM = hmToMinutes(arrivalTime);
    const depM = hmToMinutes(departureTime);
    const haltMinutes =
      idx === 0 ? 0 : Math.max(0, depM >= arrM ? depM - arrM : depM + 1440 - arrM);
    const station = STATION_BY_CODE.get(stationCode);
    return {
      stationCode,
      stationName: station?.name ?? stationCode,
      arrivalTime,
      departureTime,
      haltMinutes,
      dayOffset: Number(dayStr) || 0,
      distanceKm: Number(distStr) || 0,
      platform: String(1 + ((baseHash + idx) % 6)),
    };
  });

  const totalDistKm = Math.max(80, stops[stops.length - 1]?.distanceKm ?? 400);
  const fareForClass = (code: ClassCode): number => {
    switch (code) {
      case '1A':
        return Math.max(1450, Math.round(totalDistKm * 2.85));
      case '2A':
        return Math.max(760, Math.round(totalDistKm * 1.72));
      case '3A':
        return Math.max(460, Math.round(totalDistKm * 1.18));
      case '3E':
        return Math.max(410, Math.round(totalDistKm * 1.08));
      case 'EC':
        return Math.max(680, Math.round(totalDistKm * 2.25));
      case 'CC':
        return Math.max(260, Math.round(totalDistKm * 1.15));
      case '2S':
        return Math.max(110, Math.round(totalDistKm * 0.42));
      case 'SL':
      default:
        return Math.max(120, Math.round(totalDistKm * 0.44));
    }
  };

  const classCodes = classesCompact.split(',').filter(Boolean) as ClassCode[];
  const classes: SeedClassProfile[] = classCodes.map((classCode, idx) => {
    const roll = (baseHash + idx * 31) % 10;
    const isSlOr3a = classCode === 'SL' || classCode === '3A';
    if (isSlOr3a && roll < 2) {
      return {
        classCode,
        baseFarePerPax: fareForClass(classCode),
        status: 'GNWL',
        availableCount: 0,
        waitlistPosition: 14 + ((baseHash + idx) % 18),
        racPosition: 0,
      };
    }
    if (isSlOr3a && roll === 2) {
      return {
        classCode,
        baseFarePerPax: fareForClass(classCode),
        status: 'RAC',
        availableCount: 0,
        waitlistPosition: 0,
        racPosition: 5 + ((baseHash + idx) % 8),
      };
    }
    return {
      classCode,
      baseFarePerPax: fareForClass(classCode),
      status: 'AVL',
      availableCount: 6 + ((baseHash + idx * 7) % 42),
      waitlistPosition: 0,
      racPosition: 0,
    };
  });

  return {
    trainNumber,
    trainName,
    trainType,
    punctualityScore,
    hasPantry: hasPantryFlag === 1,
    runningDays: ALL_DAYS,
    stops,
    classes,
  };
}

const handcraftedNumbers = new Set(HANDCRAFTED_TRAINS.map((t) => t.trainNumber));
const expandedTrains: SeedTrainTemplate[] = [...HANDCRAFTED_TRAINS];
for (const row of rawAllIndiaTrains as unknown as readonly CompactTrainTuple[]) {
  if (!handcraftedNumbers.has(row[0])) {
    expandedTrains.push(decodeDataMeetTrain(row));
  }
}

export const SEED_TRAINS: readonly SeedTrainTemplate[] = expandedTrains;

export const TRAIN_BY_NUMBER: ReadonlyMap<string, SeedTrainTemplate> = new Map(
  SEED_TRAINS.map((t) => [t.trainNumber, t])
);

const stopIndexMap = new Map<string, ReadonlyMap<string, number>>();
const trainsByStation = new Map<string, SeedTrainTemplate[]>();

for (const template of SEED_TRAINS) {
  const idxMap = new Map<string, number>();
  for (let idx = 0; idx < template.stops.length; idx += 1) {
    const code = template.stops[idx]!.stationCode;
    if (!idxMap.has(code)) {
      idxMap.set(code, idx);
      let bucket = trainsByStation.get(code);
      if (!bucket) {
        bucket = [];
        trainsByStation.set(code, bucket);
      }
      bucket.push(template);
    }
  }
  stopIndexMap.set(template.trainNumber, idxMap);
}

export const TRAIN_STOP_INDEX: ReadonlyMap<string, ReadonlyMap<string, number>> = stopIndexMap;
export const TRAINS_AT_STATION: ReadonlyMap<string, readonly SeedTrainTemplate[]> = trainsByStation;
