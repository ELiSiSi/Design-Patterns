import type {
  ChainContext,
  ChainHandler,
} from "./chain-handler.js";

export class ValidationMiddleware
  implements ChainHandler
{
  private next?: ChainHandler;

  setNext(handler: ChainHandler): ChainHandler {
    this.next = handler;
    return handler;
  }

  async handle(context: ChainContext): Promise<void> {
    const { body } = context.request;

    if (!body || typeof body !== "object") {
      throw new Error("Invalid request body");
    }

    if (this.next) {
      await this.next.handle(context);
    }
  }
}