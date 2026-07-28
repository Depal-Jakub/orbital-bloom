import { AlertTriangle } from "lucide-react";

export function StaticFallback() {
  return (
    <div className="static-fallback" role="img" aria-label="Static Earth fallback">
      <div className="static-fallback__message" role="status">
        <AlertTriangle aria-hidden="true" />
        <div>
          <strong>Static orbital view</strong>
          <span>WebGL is unavailable. Data controls and exports remain accessible.</span>
        </div>
      </div>
    </div>
  );
}
