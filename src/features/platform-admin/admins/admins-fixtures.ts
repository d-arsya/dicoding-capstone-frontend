export type AdminRole = 'Super Admin' | 'Admin' | 'Viewer'
export type AdminStatus = 'Active' | 'Invited' | 'Suspended'

export interface PlatformAdmin {
  id: string
  name: string
  email: string
  initials: string
  role: AdminRole
  twoStep: 'On' | 'Off' | '—'
  status: AdminStatus
  lastSignIn: string
  addedDate: string
}

export interface RoleStat {
  role: AdminRole
  count: number
  description: string
}

export const roleStatsFixture: readonly RoleStat[] = [
  {
    role: 'Super Admin',
    count: 1,
    description:
      'Akses penuh, termasuk mengelola admin platform dan role hak akses.',
  },
  {
    role: 'Admin',
    count: 3,
    description:
      'Membuat, mengubah profil, serta menonaktifkan dan mengaktifkan tenant.',
  },
  {
    role: 'Viewer',
    count: 2,
    description:
      'Akses baca saja ke data tenant dan audit log untuk keperluan support.',
  },
]

export const adminListFixture: readonly PlatformAdmin[] = [
  {
    id: 'adm_1',
    name: 'Dewi Anggraini',
    email: 'dewi.anggraini@serva.id',
    initials: 'DA',
    role: 'Super Admin',
    twoStep: 'On',
    status: 'Active',
    lastSignIn: 'Hari ini 09:58',
    addedDate: 'Jan 2025',
  },
  {
    id: 'adm_2',
    name: 'Bima Santoso',
    email: 'bima.santoso@serva.id',
    initials: 'BS',
    role: 'Admin',
    twoStep: 'On',
    status: 'Active',
    lastSignIn: 'Hari ini 13:10',
    addedDate: 'Mar 2025',
  },
  {
    id: 'adm_3',
    name: 'Rani Putri',
    email: 'rani.putri@serva.id',
    initials: 'RP',
    role: 'Viewer',
    twoStep: 'On',
    status: 'Active',
    lastSignIn: 'Hari ini 09:31',
    addedDate: 'Jun 2025',
  },
  {
    id: 'adm_4',
    name: 'Yoga Pratama',
    email: 'yoga.pratama@serva.id',
    initials: 'YP',
    role: 'Admin',
    twoStep: 'Off',
    status: 'Active',
    lastSignIn: '6 Nov 2026 · 16:44',
    addedDate: 'Agu 2025',
  },
  {
    id: 'adm_5',
    name: 'Sari Wulandari',
    email: 'sari.w@serva.id',
    initials: 'SW',
    role: 'Admin',
    twoStep: '—',
    status: 'Invited',
    lastSignIn: 'Undangan dikirim 8 Nov',
    addedDate: '8 Nov 2026',
  },
  {
    id: 'adm_6',
    name: 'Andre Kurniawan',
    email: 'andre.k@serva.id',
    initials: 'AK',
    role: 'Viewer',
    twoStep: 'On',
    status: 'Suspended',
    lastSignIn: '12 Sep 2026',
    addedDate: 'Feb 2025',
  },
]

export const roleOptions = [
  'Semua role',
  'Super Admin',
  'Admin',
  'Viewer',
] as const
