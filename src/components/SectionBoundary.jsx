import { Component } from 'react';

// If one section of a page throws, hide just that section instead of blanking the whole page.
export default class SectionBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error(`The "${this.props.name}" section failed to render:`, error, info.componentStack);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
