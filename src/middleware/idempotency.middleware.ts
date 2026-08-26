import type {
  ChainContext,
  ChainHandler,
} from "./chain-handler.js";

export class IdempotencyMiddleware
  implements ChainHandler
{
  private next?: ChainHandler;

  private readonly processedKeys = new Set<string>();

  setNext(handler: ChainHandler): ChainHandler {
    this.next = handler;
    return handler;
  }

  async handle(context: ChainContext): Promise<void> {
    const key = context.request.idempotencyKey;

    if (!key) {
      throw new Error("Missing idempotency key");
    }

    if (this.processedKeys.has(key)) {
      throw new Error("Duplicate request");
    }

    this.processedKeys.add(key);

    if (this.next) {
      await this.next.handle(context);
    }
  }
}