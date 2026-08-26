import type {
  ChainContext,
  ChainHandler,
} from "./chain-handler.js";

export class AuthorizationMiddleware
  implements ChainHandler
{
  private next?: ChainHandler;

  setNext(handler: ChainHandler): ChainHandler {
    this.next = handler;
    return handler;
  }

  async handle(context: ChainContext): Promise<void> {
    if (context.request.role !== "admin") {
      throw new Error("Forbidden");
    }

    if (this.next) {
      await this.next.handle(context);
    }
  }
}