import { Component, type ReactNode } from "react";
export default class Boundary extends Component<{ children: ReactNode; lost: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.lost();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
