export interface Payment {
  pay(amount: number): string;
}

export interface Refund {
  refund(amount: number): string;
}

export interface PaymentFactory {
  createPayment(): Payment;
  createRefund(): Refund;
}

class StripePayment implements Payment {
  pay(amount: number): string {
    return `Stripe payment: ${amount}`;
  }
}

class StripeRefund implements Refund {
  refund(amount: number): string {
    return `Stripe refund: ${amount}`;
  }
}

export class StripeFactory
  implements PaymentFactory
{
  createPayment(): Payment {
    return new StripePayment();
  }

  createRefund(): Refund {
    return new StripeRefund();
  }
}

class PayPalPayment implements Payment {
  pay(amount: number): string {
    return `PayPal payment: ${amount}`;
  }
}

class PayPalRefund implements Refund {
  refund(amount: number): string {
    return `PayPal refund: ${amount}`;
  }
}

export class PayPalFactory
  implements PaymentFactory
{
  createPayment(): Payment {
    return new PayPalPayment();
  }

  createRefund(): Refund {
    return new PayPalRefund();
  }
}