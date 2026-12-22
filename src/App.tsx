import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster, toast } from "sonner";
import Index from "./pages/Index";
import CanvasPage from "./pages/CanvasPage";
import { CanvasProvider } from "./components/canvas/CanvasContext";

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.log("ErrorBoundary caught:", error);
    toast.error("页面出现错误，请刷新重试");
  }
  render() {
    return this.state.hasError ? (
      <div className="p-8 text-center text-muted-foreground">
        页面出现错误，请刷新重试
      </div>
    ) : (
      this.props.children
    );
  }
}

const App = () => (
  <>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/+$/, "")}>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route
            path="/canvas"
            element={
              <CanvasProvider>
                <CanvasPage />
              </CanvasProvider>
            }
          />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
    <Toaster position="top-right" />
  </>
);

export default App;
