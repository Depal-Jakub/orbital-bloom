import type {
  OrbitWorkerRequest,
  OrbitWorkerResponse,
} from "../workers/orbit.worker";

let worker: Worker | null = null;
let requestSequence = 0;

const pending = new Map<
  string,
  {
    resolve: (response: OrbitWorkerResponse) => void;
    reject: (error: Error) => void;
  }
>();

const rejectPending = (error: Error) => {
  pending.forEach(({ reject }) => reject(error));
  pending.clear();
};

const getWorker = () => {
  if (worker) return worker;
  worker = new Worker(new URL("../workers/orbit.worker.ts", import.meta.url), {
    type: "module",
    name: "orbital-bloom-propagation",
  });
  worker.addEventListener("message", (event: MessageEvent<OrbitWorkerResponse>) => {
    const response = event.data;
    const request = pending.get(response.requestId);
    if (!request) return;
    pending.delete(response.requestId);
    if (response.type === "error") {
      request.reject(new Error(response.message));
      return;
    }
    request.resolve(response);
  });
  worker.addEventListener("error", () => {
    rejectPending(new Error("Orbital worker stopped unexpectedly."));
    worker?.terminate();
    worker = null;
  });
  return worker;
};

export const createOrbitRequestId = (prefix: string) => {
  requestSequence = (requestSequence + 1) % Number.MAX_SAFE_INTEGER;
  return `${prefix}-${Date.now().toString(36)}-${requestSequence.toString(36)}`;
};

export async function runOrbitWorker(
  request: OrbitWorkerRequest,
): Promise<OrbitWorkerResponse> {
  if (typeof Worker === "undefined") {
    const { handleOrbitWorkerRequest } = await import("../workers/orbit.worker");
    return handleOrbitWorkerRequest(request);
  }
  return new Promise<OrbitWorkerResponse>((resolve, reject) => {
    pending.set(request.requestId, { resolve, reject });
    getWorker().postMessage(request);
  });
}
