// Fångar fel när en del av editorn som laddas för sig inte går att hämta (t.ex.
// tappad uppkoppling), så att resten av editorn finns kvar.
import { Component, type ReactNode } from "react";

interface Props {
  fallback: ReactNode;
  children: ReactNode;
}

export class LazyBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[LazyBoundary]", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
