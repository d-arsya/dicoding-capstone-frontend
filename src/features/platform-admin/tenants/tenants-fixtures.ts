export type TenantStatus = 'Active' | 'Pending setup' | 'Inactive'

export interface Tenant {
  id: string
  code: string
  name: string
  initials: string
  city: string
  timezone: 'WIB' | 'WITA' | 'WIT'
  ownerName: string
  ownerEmail: string
  usersCount: number
  tablesCount: number
  status: TenantStatus
  createdAt: string
}

export interface TenantStats {
  totalTenants: number
  totalTenantsSub: string
  activeCount: number
  activeSub: string
  pendingCount: number
  pendingSub: string
  inactiveCount: number
  inactiveSub: string
}

export const tenantStatsFixture: TenantStats = {
  totalTenants: 128,
  totalTenantsSub: '+4 this month',
  activeCount: 117,
  activeSub: '91% of tenants',
  pendingCount: 6,
  pendingSub: "Owner hasn't set password",
  inactiveCount: 5,
  inactiveSub: 'Login & new orders blocked',
}

export const tenantListFixture: readonly Tenant[] = [
  {
    id: 'tnt_9h4v6s',
    code: 'tnt_9h4v6s',
    name: 'Dapur Nona Bali',
    initials: 'DN',
    city: 'Denpasar',
    timezone: 'WITA',
    ownerName: 'Ni Luh Ayu',
    ownerEmail: 'ayu@dapurnona.com',
    usersCount: 1,
    tablesCount: 0,
    status: 'Pending setup',
    createdAt: '8 Nov 2026',
  },
  {
    id: 'tnt_8f3k2q',
    code: 'tnt_8f3k2q',
    name: 'Fernhouse Eatery & Coffee',
    initials: 'FE',
    city: 'Bandung',
    timezone: 'WIB',
    ownerName: 'Rina Anjani',
    ownerEmail: 'rina@fernhouse.id',
    usersCount: 14,
    tablesCount: 24,
    status: 'Active',
    createdAt: '12 Mar 2026',
  },
  {
    id: 'tnt_2m9x7d',
    code: 'tnt_2m9x7d',
    name: 'Kopi Senja Kotabaru',
    initials: 'KS',
    city: 'Yogyakarta',
    timezone: 'WIB',
    ownerName: 'Bayu Pratama',
    ownerEmail: 'bayu@kopisenja.co',
    usersCount: 6,
    tablesCount: 12,
    status: 'Active',
    createdAt: '28 Feb 2026',
  },
  {
    id: 'tnt_5r1c8w',
    code: 'tnt_5r1c8w',
    name: 'Warung Bu Tini',
    initials: 'WB',
    city: 'Surabaya',
    timezone: 'WIB',
    ownerName: 'Tini Suharti',
    ownerEmail: 'tini.warung@gmail.com',
    usersCount: 3,
    tablesCount: 8,
    status: 'Active',
    createdAt: '19 Feb 2026',
  },
  {
    id: 'tnt_3k8p1z',
    code: 'tnt_3k8p1z',
    name: 'Sate Pak Kumis',
    initials: 'SP',
    city: 'Jakarta',
    timezone: 'WIB',
    ownerName: 'Kumis Hartono',
    ownerEmail: 'owner@satekumis.id',
    usersCount: 9,
    tablesCount: 30,
    status: 'Active',
    createdAt: '2 Jan 2026',
  },
  {
    id: 'tnt_7d2n5b',
    code: 'tnt_7d2n5b',
    name: 'Roti Mentari',
    initials: 'RM',
    city: 'Malang',
    timezone: 'WIB',
    ownerName: 'Sinta Wulandari',
    ownerEmail: 'sinta@rotimentari.id',
    usersCount: 4,
    tablesCount: 6,
    status: 'Active',
    createdAt: '14 Dec 2025',
  },
  {
    id: 'tnt_1q6t3j',
    code: 'tnt_1q6t3j',
    name: 'Nasi Uduk 88',
    initials: 'NU',
    city: 'Jakarta',
    timezone: 'WIB',
    ownerName: 'Hendra Gunawan',
    ownerEmail: 'hendra88@gmail.com',
    usersCount: 5,
    tablesCount: 16,
    status: 'Inactive',
    createdAt: '30 Sep 2025',
  },
  {
    id: 'tnt_4w7y9m',
    code: 'tnt_4w7y9m',
    name: 'Teh Tarik Co.',
    initials: 'TT',
    city: 'Medan',
    timezone: 'WIB',
    ownerName: 'Rizal Siregar',
    ownerEmail: 'rizal@tehtarik.co',
    usersCount: 7,
    tablesCount: 18,
    status: 'Active',
    createdAt: '21 Aug 2025',
  },
]

export const citiesOptions = [
  'Semua kota',
  'Bandung',
  'Denpasar',
  'Jakarta',
  'Malang',
  'Medan',
  'Surabaya',
  'Yogyakarta',
] as const
