import { ZodError } from "zod";
import {
  getCurrentEnvPrefix,
  PublishValidationError,
  RepositoryConflictError,
} from "@/lib/storage/repository";
import { RestoreValidationError } from "@/lib/storage/backup";
import { MediaValidationError } from "@/lib/media/inspector";

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export function resolveDeployAlias(requestUrl: URL): string | undefined {
  const envPrefix = getCurrentEnvPrefix();
  if (envPrefix === "prod") {
    return undefined;
  }
  return (
    process.env.DEPLOY_ID ||
    process.env.BRANCH ||
    requestUrl.hostname ||
    "preview"
  );
}

export function handleAdminApiError(error: unknown): Response {
  if (error instanceof RepositoryConflictError) {
    return jsonResponse({ error: "conflict", message: error.message }, 409);
  }
  if (error instanceof PublishValidationError) {
    return jsonResponse(
      {
        error: "publish_validation_failed",
        message: error.message,
        details: error.details,
      },
      422,
    );
  }
  if (
    error instanceof RestoreValidationError ||
    error instanceof MediaValidationError
  ) {
    return jsonResponse(
      { error: "validation_error", message: error.message },
      400,
    );
  }
  if (error instanceof ZodError) {
    return jsonResponse(
      {
        error: "invalid_payload",
        message: error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join(" ; "),
      },
      400,
    );
  }
  return jsonResponse(
    {
      error: "internal_error",
      message: error instanceof Error ? error.message : "Erreur serveur",
    },
    500,
  );
}
