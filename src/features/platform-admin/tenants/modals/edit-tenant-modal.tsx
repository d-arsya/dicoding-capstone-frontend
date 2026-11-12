import { useState } from 'react'
import { Check, Clock3, Languages, MapPin, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import { citiesOptions } from '../tenants-fixtures'
import type { Tenant } from '../tenants-fixtures'

interface EditTenantModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant: Tenant | null
  onSave?: (updatedTenant: Tenant) => void
}

export function EditTenantModal({
  open,
  onOpenChange,
  tenant,
  onSave,
}: EditTenantModalProps) {
  const [businessName, setBusinessName] = useState(
    tenant?.name ?? 'Soto Cak Har',
  )
  const [city, setCity] = useState(tenant?.city ?? 'Surabaya')
  const [taxType, setTaxType] = useState(
    tenant?.taxType ?? 'PB1 · restaurant tax',
  )
  const [taxRate, setTaxRate] = useState(String(tenant?.taxRate ?? '10'))
  const [pricesIncludeTax, setPricesIncludeTax] = useState(
    tenant?.pricesExcludeTax === false ? 'Include tax' : 'Exclude tax',
  )
  const [timeZone, setTimeZone] = useState(
    tenant?.timezone === 'WITA'
      ? 'Asia/Makassar · WITA (UTC+8)'
      : tenant?.timezone === 'WIT'
        ? 'Asia/Jayapura · WIT (UTC+9)'
        : 'Asia/Jakarta · WIB (UTC+7)',
  )
  const [qrBaseUrl, setQrBaseUrl] = useState(
    tenant?.qrBaseUrl ?? 'https://order.serva.id/soto-cak-har-sby',
  )
  const [phone, setPhone] = useState(tenant?.phone ?? '+62 812-3300-4411')
  const [language, setLanguage] = useState(tenant?.language ?? 'English')

  if (!tenant) return null

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    onSave?.({
      ...tenant,
      name: businessName,
      city,
      taxType,
      taxRate: Number(taxRate) || 10,
      pricesExcludeTax: pricesIncludeTax === 'Exclude tax',
      qrBaseUrl,
      phone,
      language,
    })
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Tenant Profile"
      description={`Update settings for ${tenant.name} (${tenant.code}).`}
      className="max-w-xl p-0 overflow-hidden"
    >
      <form onSubmit={handleSave} className="flex flex-col">
        <div className="max-h-[65vh] overflow-y-auto px-6 py-5 flex flex-col gap-4">
          <InputField
            label="Business name"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DropdownField
              label="City"
              leadingIcon={<MapPin className="size-4" />}
              options={citiesOptions
                .filter((c) => c !== 'Semua kota')
                .map((c) => ({ label: c, value: c }))}
              value={city}
              onValueChange={setCity}
            />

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
              onValueChange={setTimeZone}
            />
          </div>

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
                onValueChange={setTaxType}
              />
            </div>
            <div className="sm:col-span-3">
              <InputField
                label="Tax rate (%)"
                type="number"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                required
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
                onValueChange={setPricesIncludeTax}
              />
            </div>
          </div>

          <InputField
            label="QR base URL"
            value={qrBaseUrl}
            onChange={(e) => setQrBaseUrl(e.target.value)}
            helperText="The public URL where customers scan tables and access menus."
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <DropdownField
              label="Default language"
              leadingIcon={<Languages className="size-4" />}
              options={[
                { label: 'English', value: 'English' },
                { label: 'Bahasa Indonesia', value: 'Bahasa Indonesia' },
              ]}
              value={language}
              onValueChange={setLanguage}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border bg-muted/20 px-6 py-4">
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
            <Check className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </form>
    </Modal>
  )
}

