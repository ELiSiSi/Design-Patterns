import { AuthenticationMiddleware } from "./authentication.middleware.js";
import { AuthorizationMiddleware } from "./authorization.middleware.js";
import { ValidationMiddleware } from "./validation.middleware.js";
import { IdempotencyMiddleware } from "./idempotency.middleware.js";

const authentication = new AuthenticationMiddleware();
const authorization = new AuthorizationMiddleware();
const validation = new ValidationMiddleware();
const idempotency = new IdempotencyMiddleware();

authentication
  .setNext(authorization)
  .setNext(validation)
  .setNext(idempotency);