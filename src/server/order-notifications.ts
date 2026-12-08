import "server-only";
import type { Order } from "@/shared/types/commerce";
import { formatNaira } from "@/shared/lib/format-naira";
import { toKobo } from "@/shared/types/money";
import { escapeEmailHtml } from "@/server/email-template";
import { sendEmail } from "@/server/resend";
import type { OrderRefund } from "@/shared/types/refund";

export async function sendOrderNotifications(order: Order) {
  const rows = order.lines
    .map(
      (line) =>
        `${line.quantity} x ${line.name} (${line.size}) - ${formatNaira(toKobo(line.priceKobo * line.quantity))}`,
    )
    .join("\n");
  const subject = `SWAG order ${order.orderNumber} confirmed`;
  const text = [
    `Hi ${order.contact.fullName},`,
    "",
    `Payment for order ${order.orderNumber} is confirmed.`,
    rows,
    "",
    `Total: ${formatNaira(order.totalKobo)}`,
  ].join("\n");
  const html = `<p>Hi ${escapeEmailHtml(order.contact.fullName)},</p><p>Payment for order <strong>${escapeEmailHtml(order.orderNumber)}</strong> is confirmed.</p><ul>${order.lines
    .map(
      (line) =>
        `<li>${line.quantity} x ${escapeEmailHtml(line.name)} (${escapeEmailHtml(line.size)}) - ${escapeEmailHtml(formatNaira(toKobo(line.priceKobo * line.quantity)))}</li>`,
    )
    .join("")}</ul><p>Total: <strong>${escapeEmailHtml(formatNaira(order.totalKobo))}</strong></p>`;

  const emailResult = await sendEmail({
    to: order.email,
    subject,
    text,
    html,
    idempotencyKey: `order-confirmation-${order.orderNumber}`,
  });

  return emailResult;
}

export async function sendRefundNotification(order: Order, refund: OrderRefund) {
  const amount = formatNaira(toKobo(refund.amountKobo));
  const subject = `Refund completed for SWAG order ${order.orderNumber}`;
  const text = [
    `Hi ${order.contact.fullName},`,
    "",
    `Your full refund of ${amount} for order ${order.orderNumber} has been processed by Paystack.`,
    "Your bank or payment provider may take additional time to show the funds.",
  ].join("\n");
  return sendEmail({
    to: order.email,
    subject,
    text,
    html: `<p>Hi ${escapeEmailHtml(order.contact.fullName)},</p><p>Your full refund of <strong>${escapeEmailHtml(amount)}</strong> for order <strong>${escapeEmailHtml(order.orderNumber)}</strong> has been processed by Paystack.</p><p>Your bank or payment provider may take additional time to show the funds.</p>`,
    idempotencyKey: `refund-processed-${refund.providerRefundId ?? refund.id}`,
  });
}
