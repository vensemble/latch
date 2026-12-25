import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"

const root = document.getElementById("root")!
// Clickjacking protection: refuse to run inside a frame.
if (window.top !== window.self) root.textContent = "Please open Latch in its own tab."
else
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
