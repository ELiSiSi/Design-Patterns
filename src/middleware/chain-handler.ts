export interface ChainRequest {
  readonly authenticated: boolean;
  readonly role: "user" | "admin";
  readonly body: unknown;
  readonly idempotencyKey?: string;
}

export interface ChainContext {
  readonly request: ChainRequest;
}

export interface ChainHandler {
  setNext(handler: ChainHandler): ChainHandler;

  handle(context: ChainContext): Promise<void>;
}