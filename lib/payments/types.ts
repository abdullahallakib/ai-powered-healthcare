import type { PaymentStatus } from "@/lib/constants";

export type PaymentIntentResult = {
  intentId: string;
  status: PaymentStatus;
};

export interface PaymentProvider {
  name: string;
  createPaymentIntent(params: { appointmentId: string; amount: number }): Promise<PaymentIntentResult>;
  confirmPayment(intentId: string): Promise<PaymentIntentResult>;
  refund(intentId: string): Promise<PaymentIntentResult>;
}
