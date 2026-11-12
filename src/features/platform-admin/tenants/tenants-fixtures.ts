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
  taxType?: string
  taxRate?: number
  pricesExcludeTax?: boolean
  qrBaseUrl?: string
  phone?: string
  language?: string
  deactivatedAt?: string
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

export interface SetupStep {
  id: string
  title: string
  status: 'done' | 'waiting' | 'todo'
}

export interface TenantActivity {
  id: string
  icon: 'mail' | 'user-plus' | 'building-2' | 'circle-pause' | 'circle-play'
  title: string
  time: string
}

export interface TenantDetail extends Tenant {
  outletsCount: number
  productsCount: number
  lastLoginText: string
  passwordLinkExpiresIn: string
  setupProgress: {
    completed: number
    total: number
    steps: SetupStep[]
  }
  activities: TenantActivity[]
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
    id: 'tnt_6p2r9x',
    code: 'tnt_6p2r9x',
    name: 'Soto Cak Har',
    initials: 'SC',
    city: 'Surabaya',
    timezone: 'WIB',
    ownerName: 'Harun Wijaya',
    ownerEmail: 'harun@sotocakhar.id',
    usersCount: 1,
    tablesCount: 0,
    status: 'Pending setup',
    createdAt: '9 Nov 2026',
    taxType: 'PB1 · restaurant tax',
    taxRate: 10,
    pricesExcludeTax: true,
    qrBaseUrl: 'https://order.serva.id/soto-cak-har-sby',
    phone: '+62 812-3300-4411',
    language: 'English',
  },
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
    taxType: 'PB1 · restaurant tax',
    taxRate: 10,
    pricesExcludeTax: true,
    qrBaseUrl: 'https://order.serva.id/dapur-nona-bali',
    phone: '+62 813-2211-9988',
    language: 'Bahasa Indonesia',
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
    taxType: 'PB1 · restaurant tax',
    taxRate: 10,
    pricesExcludeTax: true,
    qrBaseUrl: 'https://order.serva.id/fernhouse',
    phone: '+62 811-9988-7766',
    language: 'English',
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
    taxType: 'PB1 · restaurant tax',
    taxRate: 10,
    pricesExcludeTax: false,
    qrBaseUrl: 'https://order.serva.id/kopi-senja',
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
  // Inactive Tenants (P03. Platform Admin – Tenants · Inactive)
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
    deactivatedAt: '12 Jan 2026',
  },
  {
    id: 'tnt_4k9l2m',
    code: 'tnt_4k9l2m',
    name: 'Kedai Kopi Laut',
    initials: 'KL',
    city: 'Surabaya',
    timezone: 'WIB',
    ownerName: 'Farhan Maulana',
    ownerEmail: 'farhan@kopilaut.id',
    usersCount: 3,
    tablesCount: 10,
    status: 'Inactive',
    createdAt: '15 Jul 2025',
    deactivatedAt: '9 Nov 2026',
  },
  {
    id: 'tnt_8m2p5q',
    code: 'tnt_8m2p5q',
    name: 'Mie Ayam Gajah',
    initials: 'MG',
    city: 'Yogyakarta',
    timezone: 'WIB',
    ownerName: 'Gajah Wardhana',
    ownerEmail: 'owner@mieayamgajah.com',
    usersCount: 2,
    tablesCount: 8,
    status: 'Inactive',
    createdAt: '11 Jun 2025',
    deactivatedAt: '14 Oct 2025',
  },
  {
    id: 'tnt_3b7x9w',
    code: 'tnt_3b7x9w',
    name: 'Bakmi Ahong',
    initials: 'BA',
    city: 'Bandung',
    timezone: 'WIB',
    ownerName: 'Ahong Setiawan',
    ownerEmail: 'ahong@bakmi.co',
    usersCount: 4,
    tablesCount: 14,
    status: 'Inactive',
    createdAt: '2 Mei 2025',
    deactivatedAt: '20 Sep 2025',
  },
  {
    id: 'tnt_5e1r8t',
    code: 'tnt_5e1r8t',
    name: 'Es Teler Rindu',
    initials: 'ER',
    city: 'Malang',
    timezone: 'WIB',
    ownerName: 'Rindu Cahyani',
    ownerEmail: 'rindu@esteler.id',
    usersCount: 2,
    tablesCount: 6,
    status: 'Inactive',
    createdAt: '18 Jan 2025',
    deactivatedAt: '8 Aug 2025',
  },
]

export const sotoCakHarDetailFixture: TenantDetail = {
  id: 'tnt_6p2r9x',
  code: 'tnt_6p2r9x',
  name: 'Soto Cak Har',
  initials: 'SC',
  city: 'Surabaya',
  timezone: 'WIB',
  ownerName: 'Harun Wijaya',
  ownerEmail: 'harun@sotocakhar.id',
  usersCount: 1,
  tablesCount: 0,
  outletsCount: 0,
  productsCount: 0,
  status: 'Pending setup',
  createdAt: '9 Nov 2026',
  taxType: 'PB1 · restaurant tax',
  taxRate: 10,
  pricesExcludeTax: true,
  qrBaseUrl: 'https://order.serva.id/soto-cak-har-sby',
  phone: '+62 812-3300-4411',
  language: 'English',
  lastLoginText: 'No sign-ins yet — waiting for the owner to set a password',
  passwordLinkExpiresIn: 'Password link sent 10:24 WIB · expires in 72 hours',
  setupProgress: {
    completed: 1,
    total: 5,
    steps: [
      { id: 'step_1', title: 'Tenant created', status: 'done' },
      {
        id: 'step_2',
        title: 'Owner sets password (waiting)',
        status: 'waiting',
      },
      { id: 'step_3', title: 'Tax configured', status: 'todo' },
      { id: 'step_4', title: 'Products added', status: 'todo' },
      { id: 'step_5', title: 'Tables & QR codes', status: 'todo' },
    ],
  },
  activities: [
    {
      id: 'act_1',
      icon: 'mail',
      title: 'Password setup link sent to harun@sotocakhar.id',
      time: 'Just now · 10:24',
    },
    {
      id: 'act_2',
      icon: 'user-plus',
      title: 'Owner account created for Harun Wijaya',
      time: 'Just now · 10:24',
    },
    {
      id: 'act_3',
      icon: 'building-2',
      title: 'Tenant created by Dewi A. · tnt_6p2r9x',
      time: 'Just now · 10:24',
    },
  ],
}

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
