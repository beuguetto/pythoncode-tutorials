import { Badge } from "@/components/ui/surface";
import { appointmentStatusLabel, appointmentStatusTone } from "@/lib/labels";
import type { AppointmentStatus } from "@/generated/prisma/enums";

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge className={appointmentStatusTone[status]}>{appointmentStatusLabel[status]}</Badge>;
}
