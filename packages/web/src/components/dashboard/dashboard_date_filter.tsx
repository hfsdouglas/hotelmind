import { DatePicker, Label } from '@hotelmind/ui'

interface DashboardDateFilterProps {
  /** `YYYY-MM-DD` */
  value: string
  onChange: (date: string) => void
}

export function DashboardDateFilter({
  value,
  onChange,
}: DashboardDateFilterProps) {
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="dashboard-date" className="text-sm">
        Data
      </Label>
      <DatePicker
        id="dashboard-date"
        className="w-40"
        value={value}
        onChange={date => {
          // An emptied field keeps the current date until a full one is typed.
          if (date) onChange(date)
        }}
      />
    </div>
  )
}
