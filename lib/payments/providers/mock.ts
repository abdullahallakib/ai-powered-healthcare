import "server-only";
import type { PaymentProvider, PaymentIntentResult } from "@/lib/payments/types";

/**
 * The only payment provider wired up in this build — no real payment credentials are
 * configured (Stripe/SSLCommerz/bKash etc). It never touches card data and always
 * "succeeds" deterministically, purely to exercise the paymentStatus lifecycle end to end.
 * Swapping in a real provider later only requires implementing this interface again and
 * switching PAYMENT_PROVIDER — lib/payments/service.ts and all callers stay unchanged.
 */
export const mockPaymentProvider: PaymentProvider = {
  name: "mock",

  async createPaymentIntent({ appointmentId }): Promise<PaymentIntentResult> {
    return { intentId: `mock_${appointmentId}_${Date.now()}`, status: "PENDING" };
  },

  async confirmPayment(intentId: string): Promise<PaymentIntentResult> {
    return { intentId, status: "PAID" };
  },

  async refund(intentId: string): Promise<PaymentIntentResult> {
    return { intentId, status: "REFUNDED" };
  },
};
