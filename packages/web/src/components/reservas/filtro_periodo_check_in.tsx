import { DatePicker, Label } from "@hotelmind/ui";
import type { CampoPeriodo } from "@/lib/periodo_check_in";

interface FiltroPeriodoCheckInProps {
  check_in_de?: string;
  check_in_ate?: string;
  onChange: (campo: CampoPeriodo, valor: string) => void;
}

export function FiltroPeriodoCheckIn({
  check_in_de,
  check_in_ate,
  onChange,
}: FiltroPeriodoCheckInProps) {
  return (
    <>
      <div className="relative">
        <Label
          htmlFor="filtro-check-in-de"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Check-in
        </Label>
        <DatePicker
          id="filtro-check-in-de"
          className="w-36"
          value={check_in_de ?? ""}
          onChange={(v) => onChange("check_in_de", v)}
        />
      </div>
      <div className="relative">
        <Label
          htmlFor="filtro-check-in-ate"
          className="absolute -top-4 left-0 text-xs text-muted-foreground"
        >
          Check-in
        </Label>
        <DatePicker
          id="filtro-check-in-ate"
          className="w-36"
          value={check_in_ate ?? ""}
          onChange={(v) => onChange("check_in_ate", v)}
        />
      </div>
    </>
  );
}
