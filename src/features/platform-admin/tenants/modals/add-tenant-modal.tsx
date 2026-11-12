import { useState } from 'react'
import {
  AlertCircle,
  Clock3,
  Info,
  Languages,
  Mail,
  MapPin,
  Send,
  X,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import { citiesOptions } from '../tenants-fixtures'
import type { Tenant } from '../tenants-fixtures'

interface AddTenantModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (newTenant: Tenant) => void
}

export function AddTenantModal({
  open,
  onOpenChange,
  onSuccess,
}: AddTenantModalProps) {
  // Form fields
  const [businessName, setBusinessName] = useState('Soto Cak Har')
  const [city, setCity] = useState('Surabaya')
  const [taxType, setTaxType] = useState('PB1 · restaurant tax')
  const [taxRate, setTaxRate] = useState('')
  const [pricesIncludeTax, setPricesIncludeTax] = useState('Exclude tax')
  const [timeZone, setTimeZone] = useState('Asia/Jakarta · WIB (UTC+7)')
  const [qrBaseUrl, setQrBaseUrl] = useState('soto-cak-har')

  const [ownerName, setOwnerName] = useState('Harun Wijaya')
  const [ownerEmail, setOwnerEmail] = useState('harun@sotocakhar')
  const [phone, setPhone] = useState('812-3300-4411')
  const [language, setLanguage] = useState('English')

  // Validation simulation mode (P06 vs clean P05)
  const [hasErrors, setHasErrors] = useState(true)

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()

    // If has errors, simulate failure or validate
    if (hasErrors) {
      // Keep error state visible
      return
    }

    const createdTenant: Tenant = {
      id: 'tnt_6p2r9x',
      code: 'tnt_6p2r9x',
      name: businessName || 'Soto Cak Har',
      initials: (businessName || 'Soto Cak Har')
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      city,
      timezone: 'WIB',
      ownerName: ownerName || 'Harun Wijaya',
      ownerEmail: ownerEmail.includes('@')
        ? ownerEmail
        : `${ownerEmail}@sotocakhar.id`,
      usersCount: 1,
      tablesCount: 0,
      status: 'Pending setup',
      createdAt: '9 Nov 2026',
      taxType,
      taxRate: Number(taxRate) || 10,
      pricesExcludeTax: pricesIncludeTax === 'Exclude tax',
      qrBaseUrl: `https://order.serva.id/${qrBaseUrl}`,
      phone: `+62 ${phone}`,
      language,
    }

    onOpenChange(false)
    onSuccess?.(createdTenant)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Create New Tenant"
      description="Add a new business and send the owner their setup invitation link."
      className="max-w-2xl p-0 overflow-hidden"
    >
      <form onSubmit={handleCreate} className="flex flex-col">
        {/* Toggle Simulation: Normal (P05) vs Validation Errors (P06) */}
        <div className="flex items-center justify-between border-b border-border bg-muted/30 px-6 py-2.5 text-[12px]">
          <span className="font-medium text-muted-foreground">
            Simulasi Tampilan Form:
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setHasErrors(false)
                setTaxRate('10')
                setQrBaseUrl('soto-cak-har-sby')
                setOwnerEmail('harun@sotocakhar.id')
              }}
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-all',
                !hasErrors
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              P05 · Normal (Valid)
            </button>
            <button
              type="button"
              onClick={() => {
                setHasErrors(true)
                setTaxRate('')
                setQrBaseUrl('soto-cak-har')
                setOwnerEmail('harun@sotocakhar')
              }}
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-all',
                hasErrors
                  ? 'bg-danger text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              P06 · 3 Validation Errors
            </button>
          </div>
        </div>

        {/* Error Banner (Pencil P06: KjZal) */}
        {hasErrors && (
          <div className="flex items-center gap-3 border-b border-danger/20 bg-danger-soft px-6 py-3 text-danger">
            <AlertCircle className="size-5 shrink-0 text-danger" />
            <div className="flex flex-col">
              <span className="text-[13px] font-bold text-danger">
                3 fields need attention
              </span>
              <span className="text-[12px] text-danger/90">
                Tax rate, QR base URL and owner email. Nothing was created yet.
              </span>
            </div>
          </div>
        )}

        <div className="max-h-[65vh] overflow-y-auto px-6 py-5 flex flex-col gap-6">
          {/* SECTION 1: Business Profile (Pencil P06: TKYg0) */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">
                1
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-foreground">
                  Business profile
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Brand, tax, and regional settings
                </p>
              </div>
            </div>

            {/* Row a: Name & City */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField
                label="Business name"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Soto Cak Har"
                required
              />

              <DropdownField
                label="City"
                leadingIcon={<MapPin className="size-4" />}
                options={citiesOptions
                  .filter((c) => c !== 'Semua kota')
                  .map((c) => ({ label: c, value: c }))}
                value={city}
                onValueChange={(val) => setCity(val)}
              />
            </div>

            {/* Row b: Tax Type, Tax Rate, Prices */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <DropdownField
                  label="Tax type"
                  options={[
                    {
                      label: 'PB1 · restaurant tax',
                      value: 'PB1 · restaurant tax',
                    },
                    { label: 'PPN · 11%', value: 'PPN · 11%' },
                    { label: 'No tax', value: 'No tax' },
                  ]}
                  value={taxType}
                  onValueChange={(val) => setTaxType(val)}
                />
              </div>

              <div className="sm:col-span-3">
                <InputField
                  label="Tax rate"
                  type="number"
                  min="0"
                  max="100"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  placeholder="Enter %"
                  error={hasErrors ? 'Enter 0–100' : undefined}
                />
              </div>

              <div className="sm:col-span-4">
                <DropdownField
                  label="Prices"
                  options={[
                    { label: 'Exclude tax', value: 'Exclude tax' },
                    { label: 'Include tax', value: 'Include tax' },
                  ]}
                  value={pricesIncludeTax}
                  onValueChange={(val) => setPricesIncludeTax(val)}
                />
              </div>
            </div>

            {/* Row c: Timezone & QR base URL */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DropdownField
                label="Time zone"
                leadingIcon={<Clock3 className="size-4" />}
                options={[
                  {
                    label: 'Asia/Jakarta · WIB (UTC+7)',
                    value: 'Asia/Jakarta · WIB (UTC+7)',
                  },
                  {
                    label: 'Asia/Makassar · WITA (UTC+8)',
                    value: 'Asia/Makassar · WITA (UTC+8)',
                  },
                  {
                    label: 'Asia/Jayapura · WIT (UTC+9)',
                    value: 'Asia/Jayapura · WIT (UTC+9)',
                  },
                ]}
                value={timeZone}
                onValueChange={(val) => setTimeZone(val)}
              />

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-foreground">
                  QR base URL
                </label>
                <div
                  className={cn(
                    'flex h-10 items-center rounded-full border bg-card px-3 text-[13px] transition-colors focus-within:ring-2 focus-within:ring-ring sm:h-10.5',
                    hasErrors
                      ? 'border-danger focus-within:ring-danger/20'
                      : 'border-border',
                  )}
                >
                  <span className="select-none text-muted-foreground font-mono text-[12px]">
                    order.serva.id/
                  </span>
                  <input
                    type="text"
                    value={qrBaseUrl}
                    onChange={(e) => setQrBaseUrl(e.target.value)}
                    className="w-full bg-transparent font-medium text-foreground outline-none"
                  />
                  {hasErrors && (
                    <AlertCircle className="size-4 text-danger shrink-0" />
                  )}
                </div>
                {hasErrors && (
                  <p className="mt-1 text-[11px] font-medium text-danger">
                    Already used by another tenant — try soto-cak-har-sby
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-border" />

          {/* SECTION 2: Owner Account (Pencil P06: W2syf) */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">
                2
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-foreground">
                  Owner account
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Recipient of the setup link and full admin rights
                </p>
              </div>
            </div>

            {/* Row a: Full Name & Email */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField
                label="Owner full name"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Harun Wijaya"
                required
              />

              <InputField
                label="Owner email"
                type="text"
                leadingIcon={<Mail className="size-4" />}
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="name@domain.com"
                error={
                  hasErrors
                    ? 'Enter a valid email address, e.g. name@domain.com'
                    : undefined
                }
                required
              />
            </div>

            {/* Row b: Phone & Language */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-foreground">
                  Phone (optional)
                </label>
                <div className="flex h-10 items-center rounded-full border border-border bg-card px-3 text-[13px] transition-colors focus-within:ring-2 focus-within:ring-ring sm:h-10.5">
                  <span className="select-none font-semibold text-muted-foreground mr-1.5">
                    +62
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="812-3300-4411"
                    className="w-full bg-transparent font-medium text-foreground outline-none"
                  />
                </div>
              </div>

              <DropdownField
                label="Language"
                leadingIcon={<Languages className="size-4" />}
                options={[
                  { label: 'English', value: 'English' },
                  { label: 'Bahasa Indonesia', value: 'Bahasa Indonesia' },
                ]}
                value={language}
                onValueChange={(val) => setLanguage(val)}
              />
            </div>
          </div>
        </div>

        {/* Footer (Pencil P06: l04VK) */}
        <div className="flex flex-col justify-between gap-3 border-t border-border bg-muted/20 px-6 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <Info className="size-4 text-muted-foreground shrink-0" />
            <span>tenant_id is generated on create</span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="gap-2"
            >
              <X className="size-4" />
              <span>Cancel</span>
            </Button>
            <Button type="submit" variant="primary" className="gap-2">
              <span>Create tenant & send invite</span>
              <Send className="size-4" />
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
