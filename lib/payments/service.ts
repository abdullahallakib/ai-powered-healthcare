import "server-only";
import { mockPaymentProvider } from "@/lib/payments/providers/mock";
import type { PaymentProvider } from "@/lib/payments/types";

function getProvider(): PaymentProvider {
  // Only "mock" is implemented in this build — see lib/payments/providers/mock.ts.
  // A real provider (Stripe/SSLCommerz/bKash) would be selected here via PAYMENT_PROVIDER
  // once credentials are configured, without changing any appointment-side code.
  return mockPaymentProvider;
}

/**
 * Pays for an appointment via the configured provider. Kept entirely separate from
 * appointment business logic — appointment routes call this façade, never a provider
 * directly, and never store card data themselves.
 */
export const PaymentService = {
  async payForAppointment(appointmentId: string, amount: number) {
    const provider = getProvider();
    const intent = await provider.createPaymentIntent({ appointmentId, amount });
    return provider.confirmPayment(intent.intentId);
  },

  async refundAppointment(intentId: string) {
    const provider = getProvider();
    return provider.refund(intentId);
  },
};
