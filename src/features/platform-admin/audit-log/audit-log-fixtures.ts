export type AuditActionType =
  | 'tenant_create'
  | 'tenant_update'
  | 'tenant_deactivate'
  | 'tenant_reactivate'
  | 'password_link'
  | 'sign_in'
  | 'sign_in_failed'

export interface AuditChangeDiff {
  field: string
  before: string
  after: string
  isDestructive?: boolean
}

export interface AuditLogEvent {
  id: string
  time: string
  timestamp: string
  actorName: string
  actorRole: 'Super Admin' | 'Admin' | 'Viewer' | 'System'
  action: string
  actionType: AuditActionType
  targetName: string
  targetId?: string
  ip: string
  location?: string
  device?: string
  requestId?: string
  changes?: AuditChangeDiff[]
}

export const auditLogEventsFixture: readonly AuditLogEvent[] = [
  {
    id: 'evt_1',
    time: '15:02',
    timestamp: '9 Nov 2026 · 15:02:18 WIB',
    actorName: 'Dewi Anggraini',
    actorRole: 'Super Admin',
    action: 'Password link resent',
    actionType: 'password_link',
    targetName: 'Soto Cak Har',
    targetId: 'tnt_6p2r9x',
    ip: '103.28.14.9',
    location: 'Jakarta',
    device: 'Chrome 130 · macOS',
    requestId: 'req_9Lp27qX0',
  },
  {
    id: 'evt_2',
    time: '14:41',
    timestamp: '9 Nov 2026 · 14:41:52 WIB',
    actorName: 'Bima Santoso',
    actorRole: 'Admin',
    action: 'Tenant reactivated',
    actionType: 'tenant_reactivate',
    targetName: 'Fernhouse Eatery & Coffee',
    targetId: 'tnt_8f3k2q',
    ip: '180.252.164.12',
    location: 'Bandung',
    device: 'Safari 18 · macOS',
    requestId: 'req_8Vm42kL9',
    changes: [
      { field: 'Status', before: 'Inactive', after: 'Active' },
      { field: 'Staff sign-in', before: 'Blocked', after: 'Allowed' },
      { field: 'New orders (POS & QR)', before: 'Blocked', after: 'Allowed' },
    ],
  },
  {
    id: 'evt_3',
    time: '14:20',
    timestamp: '9 Nov 2026 · 14:20:07 WIB',
    actorName: 'Dewi Anggraini',
    actorRole: 'Super Admin',
    action: 'Tenant deactivated',
    actionType: 'tenant_deactivate',
    targetName: 'Fernhouse Eatery & Coffee',
    targetId: 'tnt_8f3k2q',
    ip: '103.28.14.9',
    location: 'Jakarta',
    device: 'Chrome 130 · macOS',
    requestId: 'req_7Kd92hQ1',
    changes: [
      {
        field: 'Status',
        before: 'Active',
        after: 'Inactive',
        isDestructive: true,
      },
      {
        field: 'Staff sign-in',
        before: 'Allowed',
        after: 'Blocked',
        isDestructive: true,
      },
      {
        field: 'New orders (POS & QR)',
        before: 'Allowed',
        after: 'Blocked',
        isDestructive: true,
      },
    ],
  },
  {
    id: 'evt_4',
    time: '13:12',
    timestamp: '9 Nov 2026 · 13:12:44 WIB',
    actorName: 'Bima Santoso',
    actorRole: 'Admin',
    action: 'Tenant profile edited · tax rate',
    actionType: 'tenant_update',
    targetName: 'Kopi Senja Kotabaru',
    targetId: 'tnt_2m9x7d',
    ip: '180.252.164.12',
    location: 'Bandung',
    device: 'Safari 18 · macOS',
    requestId: 'req_6Xz81rM4',
    changes: [{ field: 'PB1 Tax Rate', before: '10%', after: '11%' }],
  },
  {
    id: 'evt_5',
    time: '13:10',
    timestamp: '9 Nov 2026 · 13:10:02 WIB',
    actorName: 'Bima Santoso',
    actorRole: 'Admin',
    action: 'Signed in',
    actionType: 'sign_in',
    targetName: 'Platform Console',
    ip: '180.252.164.12',
    location: 'Bandung',
    device: 'Safari 18 · macOS',
    requestId: 'req_5Yn99wB2',
  },
  {
    id: 'evt_6',
    time: '10:24',
    timestamp: '9 Nov 2026 · 10:24:45 WIB',
    actorName: 'Dewi Anggraini',
    actorRole: 'Super Admin',
    action: 'Password link sent',
    actionType: 'password_link',
    targetName: 'Dapur Nona Bali',
    targetId: 'tnt_9h4v6s',
    ip: '103.28.14.9',
    location: 'Jakarta',
    device: 'Chrome 130 · macOS',
    requestId: 'req_4Qm23pZ8',
  },
  {
    id: 'evt_7',
    time: '10:24',
    timestamp: '9 Nov 2026 · 10:24:12 WIB',
    actorName: 'Dewi Anggraini',
    actorRole: 'Super Admin',
    action: 'Tenant created',
    actionType: 'tenant_create',
    targetName: 'Dapur Nona Bali',
    targetId: 'tnt_9h4v6s',
    ip: '103.28.14.9',
    location: 'Jakarta',
    device: 'Chrome 130 · macOS',
    requestId: 'req_3Kp77vL5',
    changes: [
      { field: 'Tenant Name', before: '—', after: 'Dapur Nona Bali' },
      { field: 'City', before: '—', after: 'Denpasar' },
      { field: 'Owner', before: '—', after: 'Ni Luh Ayu' },
    ],
  },
  {
    id: 'evt_8',
    time: '09:58',
    timestamp: '9 Nov 2026 · 09:58:30 WIB',
    actorName: 'Dewi Anggraini',
    actorRole: 'Super Admin',
    action: 'Signed in',
    actionType: 'sign_in',
    targetName: 'Platform Console',
    ip: '103.28.14.9',
    location: 'Jakarta',
    device: 'Chrome 130 · macOS',
    requestId: 'req_2Jb88sN1',
  },
  {
    id: 'evt_9',
    time: '09:44',
    timestamp: '9 Nov 2026 · 09:44:06 WIB',
    actorName: 'Tidak Dikenal',
    actorRole: 'System',
    action: 'Sign-in failed · wrong password',
    actionType: 'sign_in_failed',
    targetName: 'dewi.anggraini@serva.id',
    ip: '36.85.21.14',
    location: 'Surabaya',
    device: 'Firefox 131 · Windows 11',
    requestId: 'req_1Ff44hP7',
  },
  {
    id: 'evt_10',
    time: '09:31',
    timestamp: '9 Nov 2026 · 09:31:19 WIB',
    actorName: 'Rani Putri',
    actorRole: 'Viewer',
    action: 'Signed in',
    actionType: 'sign_in',
    targetName: 'Platform Console',
    ip: '114.122.38.71',
    location: 'Medan',
    device: 'Edge 129 · Windows 11',
    requestId: 'req_0Dd11gK3',
  },
]

export const auditDateOptions = [
  'Today · 9 Nov 2026',
  'Yesterday · 8 Nov 2026',
  'Last 7 days',
  'Last 30 days',
] as const

export const auditActionFilterOptions = [
  'All actions',
  'Tenant created',
  'Tenant deactivated',
  'Tenant reactivated',
  'Password link',
  'Signed in',
  'Sign-in failed',
] as const

export const auditAdminFilterOptions = [
  'All admins',
  'Dewi Anggraini',
  'Bima Santoso',
  'Rani Putri',
  'System',
] as const

export const auditTenantFilterOptions = [
  'All tenants',
  'Fernhouse Eatery & Coffee',
  'Dapur Nona Bali',
  'Kopi Senja Kotabaru',
  'Soto Cak Har',
  'Platform Console',
] as const
