import {
  describe,
  expect,
  it,
} from "vitest";

import { AuthenticationMiddleware } from "../authentication.middleware.js";
import { AuthorizationMiddleware } from "../authorization.middleware.js";
import { ValidationMiddleware } from "../validation.middleware.js";
import { IdempotencyMiddleware } from "../idempotency.middleware.js";

function createChain(onComplete: () => void) {
  const authentication =
    new AuthenticationMiddleware();

  const authorization =
    new AuthorizationMiddleware();

  const validation =
    new ValidationMiddleware();

  const idempotency =
    new IdempotencyMiddleware();

  const finalHandler = {
    setNext() {
      return this;
    },

    async handle() {
      onComplete();
    },
  };

  authentication
    .setNext(authorization)
    .setNext(validation)
    .setNext(idempotency)
    .setNext(finalHandler);

  return {
    authentication,
  };
}

describe("Chain of Responsibility", () => {
  it("should pass a valid request through the full chain", async () => {
    let completed = false;

    const { authentication } =
      createChain(() => {
        completed = true;
      });

    await authentication.handle({
      request: {
        authenticated: true,
        role: "admin",
        body: {
          destination: "Dubai",
        },
        idempotencyKey: "REQ-1",
      },
    });

    expect(completed).toBe(true);
  });

  it("should stop when authentication fails", async () => {
    let completed = false;

    const { authentication } =
      createChain(() => {
        completed = true;
      });

    await expect(
      authentication.handle({
        request: {
          authenticated: false,
          role: "admin",
          body: {
            destination: "Dubai",
          },
          idempotencyKey: "REQ-2",
        },
      }),
    ).rejects.toThrow("Unauthenticated");

    expect(completed).toBe(false);
  });

  it("should stop when authorization fails", async () => {
    let completed = false;

    const { authentication } =
      createChain(() => {
        completed = true;
      });

    await expect(
      authentication.handle({
        request: {
          authenticated: true,
          role: "user",
          body: {
            destination: "Dubai",
          },
          idempotencyKey: "REQ-3",
        },
      }),
    ).rejects.toThrow("Forbidden");

    expect(completed).toBe(false);
  });

  it("should stop when validation fails", async () => {
    let completed = false;

    const { authentication } =
      createChain(() => {
        completed = true;
      });

    await expect(
      authentication.handle({
        request: {
          authenticated: true,
          role: "admin",
          body: null,
          idempotencyKey: "REQ-4",
        },
      }),
    ).rejects.toThrow("Invalid request body");

    expect(completed).toBe(false);
  });

  it("should stop duplicate requests", async () => {
    let completedCount = 0;

    const { authentication } =
      createChain(() => {
        completedCount++;
      });

    const context = {
      request: {
        authenticated: true,
        role: "admin" as const,
        body: {
          destination: "Dubai",
        },
        idempotencyKey: "REQ-5",
      },
    };

    await authentication.handle(context);

    await expect(
      authentication.handle(context),
    ).rejects.toThrow("Duplicate request");

    expect(completedCount).toBe(1);
  });
});