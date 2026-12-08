import type { AppointmentStatus, PaymentMethod, PaymentKind, ServiceLocation, InventoryMovementType, NotificationType, TransactionStatus, TransactionType, ConsentType } from "@/generated/prisma/enums";

export const appointmentStatusLabel: Record<AppointmentStatus, string> = {
  REQUESTED: "Solicitado",
  AWAITING_CONFIRMATION: "Aguardando confirmação",
  AWAITING_DEPOSIT: "Aguardando sinal",
  CONFIRMED: "Confirmado",
  IN_SERVICE: "Em atendimento",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  NO_SHOW: "Não compareceu",
};

/** Classes Tailwind para identificar o status visualmente (fundo + texto + marcador). */
export const appointmentStatusTone: Record<AppointmentStatus, string> = {
  REQUESTED: "bg-[#F3E3D3] text-[#5A3A1E] border-[#D9B5A3]",
  AWAITING_CONFIRMATION: "bg-[#F6E7C8] text-[#5C4210] border-[#E2C27A]",
  AWAITING_DEPOSIT: "bg-[#F9DCCB] text-[#6B2E12] border-[#E5A07C]",
  CONFIRMED: "bg-[#650D20] text-[#F7EBDF] border-[#650D20]",
  IN_SERVICE: "bg-[#38060D] text-[#F7EBDF] border-[#38060D]",
  COMPLETED: "bg-[#DDE8DC] text-[#1F4421] border-[#A9C7A8]",
  CANCELLED: "bg-[#ECE6E4] text-[#5E5457] border-[#CFC5C3] line-through",
  NO_SHOW: "bg-[#EBDCDC] text-[#6E2A2A] border-[#C9A1A1]",
};

/** Status que ocupam a agenda (protegidos contra sobreposição no banco). */
export const OCCUPYING_STATUSES: AppointmentStatus[] = ["AWAITING_DEPOSIT", "CONFIRMED", "IN_SERVICE", "COMPLETED"];
/** Status que ainda geram valor a receber / faturamento contratado. */
export const CONTRACTED_STATUSES: AppointmentStatus[] = ["AWAITING_DEPOSIT", "CONFIRMED", "IN_SERVICE", "COMPLETED"];
export const OPEN_REQUEST_STATUSES: AppointmentStatus[] = ["REQUESTED", "AWAITING_CONFIRMATION"];

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  PIX: "PIX",
  CASH: "Dinheiro",
  CREDIT_CARD: "Cartão de crédito",
  DEBIT_CARD: "Cartão de débito",
  OTHER: "Outros",
};

export const paymentKindLabel: Record<PaymentKind, string> = {
  DEPOSIT: "Sinal",
  PARTIAL: "Pagamento parcial",
  FULL: "Pagamento integral",
  BALANCE: "Saldo",
};

export const locationLabel: Record<ServiceLocation, string> = {
  STUDIO: "Atendimento em estúdio",
  HOME: "Atendimento a domicílio",
};

export const movementTypeLabel: Record<InventoryMovementType, string> = {
  PURCHASE: "Compra",
  CONSUMPTION: "Consumo",
  ADJUSTMENT: "Ajuste",
  DISCARD: "Descarte",
};

export const notificationTypeLabel: Record<NotificationType, string> = {
  NEW_BOOKING: "Nova solicitação",
  UPCOMING_APPOINTMENT: "Atendimento próximo",
  PAYMENT_PENDING: "Pagamento pendente",
  PRODUCT_EXPIRING: "Produto vencendo",
  LOW_STOCK: "Estoque baixo",
};

export const transactionStatusLabel: Record<TransactionStatus, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  CANCELLED: "Cancelado",
};

export const transactionTypeLabel: Record<TransactionType, string> = {
  INCOME: "Receita",
  EXPENSE: "Despesa",
};

export const consentTypeLabel: Record<ConsentType, string> = {
  DATA_PROCESSING: "Tratamento de dados (política de privacidade)",
  IMAGE_USE: "Uso de imagem",
  MARKETING: "Contato para novidades",
};
