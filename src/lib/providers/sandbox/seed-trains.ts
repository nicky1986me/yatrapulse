import type {
  AvailabilityStatus,
  ClassCode,
  DayOfWeek,
  RouteStop,
  TrainType,
} from '@/lib/schemas';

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

export const SEED_TRAINS: readonly SeedTrainTemplate[] = [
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
];
