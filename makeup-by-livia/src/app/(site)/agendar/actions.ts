"use server";

import { revalidatePath } from "next/cache";
import { bookingRequestSchema, createBookingRequest } from "@/server/booking/service";
import { rateLimit } from "@/server/auth/rate-limit";
import { clientIp } from "@/server/request";
import { DomainError } from "@/server/action";
import { bookingRequestMessage, whatsappLink } from "@/lib/whatsapp";
import { z } from "zod";

export type BookingResult =
  | { ok: true; code: string; summary: { packageName: string; dateLabel: string; timeLabel: string; totalLabel: string }; whatsappUrl: string | null }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export async function submitBookingRequest(input: unknown): Promise<BookingResult> {
  const ip = await clientIp();
  const limit = rateLimit(`booking:submit:${ip}`, 5, 60 * 60_000);
  if (!limit.ok) return { ok: false, error: "Você já enviou várias solicitações. Tente novamente mais tarde ou fale pelo WhatsApp." };

  const parsed = bookingRequestSchema.safeParse(input);
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error);
    return { ok: false, error: flat.formErrors[0] ?? "Revise os campos destacados.", fieldErrors: flat.fieldErrors as Record<string, string[]> };
  }
  // Robôs que preenchem o campo oculto recebem uma resposta neutra
  if (parsed.data.website) return { ok: false, error: "Não foi possível enviar a solicitação." };

  try {
    const r = await createBookingRequest(parsed.data);
    revalidatePath("/admin", "layout");
    const message = bookingRequestMessage({
      code: r.code,
      customerName: r.customerName,
      packageName: r.packageName,
      dateLabel: r.dateLabel,
      timeLabel: r.timeLabel,
      occasion: r.occasion,
      address: r.address,
      notes: r.notes,
      totalLabel: r.totalLabel,
    });
    return {
      ok: true,
      code: r.code,
      summary: { packageName: r.packageName, dateLabel: r.dateLabel, timeLabel: r.timeLabel, totalLabel: r.totalLabel },
      whatsappUrl: r.whatsappNumber ? whatsappLink(r.whatsappNumber, message) : null,
    };
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message };
    console.error("[booking]", error);
    return { ok: false, error: "Não foi possível registrar a solicitação agora. Tente novamente em instantes." };
  }
}
