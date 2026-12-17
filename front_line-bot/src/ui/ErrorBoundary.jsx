import React from "react";

const th = () => !(localStorage.getItem("i18nextLngAdmin") || "th").startsWith("en");

// Keeps one broken screen from emptying the whole page: says so and offers a reload. Its words do not
// come from the copy hook, because what broke may be above it. `watch`: a change (another page) tries again.
export default class ErrorBoundary extends React.Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch(error, info) {
    console.error("[screen]", error, info?.componentStack);
  }
  componentDidUpdate(prev) {
    if (this.state.broken && prev.watch !== this.props.watch) this.setState({ broken: false });
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="lb-fail lb-fail--page" role="alert">
        <b>{th() ? "หน้านี้แสดงผลไม่ได้" : "This page could not be shown"}</b>
        <p>{th() ? "ข้อมูลที่บันทึกไว้ยังอยู่ครบ โหลดหน้าใหม่แล้วลองอีกครั้ง" : "Everything you saved is still there. Reload the page and try again."}</p>
        <button type="button" onClick={() => window.location.reload()}>
          {th() ? "โหลดหน้าใหม่" : "Reload"}
        </button>
      </div>
    );
  }
}
