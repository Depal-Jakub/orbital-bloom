import { Component, type ErrorInfo, type ReactNode } from "react";
import { StaticFallback } from "./StaticFallback";

interface SceneBoundaryProps {
  children: ReactNode;
}

interface SceneBoundaryState {
  failed: boolean;
}

export class SceneBoundary extends Component<SceneBoundaryProps, SceneBoundaryState> {
  state: SceneBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Orbital renderer entered static fallback.", error, info.componentStack);
  }

  render() {
    return this.state.failed ? <StaticFallback /> : this.props.children;
  }
}
