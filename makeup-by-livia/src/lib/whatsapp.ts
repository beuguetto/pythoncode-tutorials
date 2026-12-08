/**
 * Links "clique para conversar" do WhatsApp (wa.me). Não é automação: a mensagem
 * só é enviada se a pessoa tocar em "enviar" no próprio aplicativo.
 */
export function whatsappLink(phoneDigits: string, message?: string): string {
  const base = `https://wa.me/${phoneDigits.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export type BookingMessageInput = {
  code: string;
  customerName: string;
  packageName: string;
  dateLabel: string;
  timeLabel: string;
  occasion?: string | null;
  address?: string | null;
  notes?: string | null;
  totalLabel: string;
};

export function bookingRequestMessage(i: BookingMessageInput): string {
  const lines = [
    "Olá, Lívia! Acabei de solicitar um atendimento pelo site.",
    "",
    `Solicitação: ${i.code}`,
    `Nome: ${i.customerName}`,
    `Pacote: ${i.packageName}`,
    `Data: ${i.dateLabel}`,
    `Horário: ${i.timeLabel}`,
  ];
  if (i.occasion) lines.push(`Ocasião: ${i.occasion}`);
  if (i.address) lines.push(`Endereço: ${i.address}`);
  if (i.notes) lines.push(`Observações: ${i.notes}`);
  lines.push(`Valor do pacote: ${i.totalLabel}`, "", "Aguardo a confirmação do horário.");
  return lines.join("\n");
}
