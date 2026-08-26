import {
  describe,
  expect,
  it,
} from "vitest";

import {
  PayPalFactory,
  StripeFactory,
} from "./payment.factory.js";

describe("Abstract Factory", () => {
  it("should create a complete Stripe family", () => {
    const factory = new StripeFactory();

    const payment = factory.createPayment();
    const refund = factory.createRefund();

    expect(payment.pay(100)).toBe(
      "Stripe payment: 100",
    );

    expect(refund.refund(50)).toBe(
      "Stripe refund: 50",
    );
  });

  it("should create a complete PayPal family", () => {
    const factory = new PayPalFactory();

    const payment = factory.createPayment();
    const refund = factory.createRefund();

    expect(payment.pay(100)).toBe(
      "PayPal payment: 100",
    );

    expect(refund.refund(50)).toBe(
      "PayPal refund: 50",
    );
  });
});