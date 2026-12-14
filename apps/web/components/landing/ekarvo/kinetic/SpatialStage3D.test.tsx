import React, { StrictMode } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const threeMockState = vi.hoisted(() => ({
  mode: "ok" as "ok" | "throw-before-ctx" | "throw-after-ctx" | "throw-after-setup",
  disposedCount: 0,
  renderedCount: 0,
  reducedMotion: false,
}));

vi.mock("framer-motion", () => ({
  useReducedMotion: () => threeMockState.reducedMotion,
}));

vi.mock("three", async () => {
  const actual = await vi.importActual<typeof import("three")>("three");
  class MockWebGLRenderer {
    domElement: HTMLCanvasElement;
    constructor(opts: { canvas: HTMLCanvasElement }) {
      this.domElement = opts.canvas;
      if (threeMockState.mode === "throw-before-ctx") {
        throw new Error("Simulated WebGLRenderer failure before context acquisition");
      }
      opts.canvas.getContext("webgl2");
      if (threeMockState.mode === "throw-after-ctx") {
        throw new Error("Simulated WebGLRenderer failure after context acquisition");
      }
    }
    setPixelRatio() {}
    setSize() {}
    render() {
      if (threeMockState.mode === "throw-after-setup") {
        throw new Error("Simulated render failure after setup");
      }
      threeMockState.renderedCount++;
    }
    dispose() {
      threeMockState.disposedCount++;
    }
  }
  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  };
});

import { SpatialStage3D } from "./SpatialStage3D";

function createMock2DContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;
}

describe("SpatialStage3D", () => {
  let origGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let origIntersectionObserver: typeof globalThis.IntersectionObserver;
  let origResizeObserver: typeof globalThis.ResizeObserver;
  let origRAF: typeof window.requestAnimationFrame;
  let origCAF: typeof window.cancelAnimationFrame;

  beforeEach(() => {
    threeMockState.mode = "ok";
    threeMockState.disposedCount = 0;
    threeMockState.renderedCount = 0;
    threeMockState.reducedMotion = false;

    origGetContext = HTMLCanvasElement.prototype.getContext;
    origIntersectionObserver = globalThis.IntersectionObserver;
    origResizeObserver = globalThis.ResizeObserver;
    origRAF = window.requestAnimationFrame;
    origCAF = window.cancelAnimationFrame;

    globalThis.IntersectionObserver = class {
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    } as unknown as typeof IntersectionObserver;

    globalThis.ResizeObserver = class {
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
    } as unknown as typeof ResizeObserver;

    let rafCounter = 1;
    window.requestAnimationFrame = vi.fn(() => rafCounter++);
    window.cancelAnimationFrame = vi.fn();
  });

  afterEach(() => {
    cleanup();
    HTMLCanvasElement.prototype.getContext = origGetContext;
    globalThis.IntersectionObserver = origIntersectionObserver;
    globalThis.ResizeObserver = origResizeObserver;
    window.requestAnimationFrame = origRAF;
    window.cancelAnimationFrame = origCAF;
    vi.restoreAllMocks();
  });

  it("probes WebGL on a disposable canvas, releases the probe context, and renders Three.js", () => {
    const loseContext = vi.fn();
    const probedCanvases: HTMLCanvasElement[] = [];
    const contextModes = new WeakMap<HTMLCanvasElement, string>();

    HTMLCanvasElement.prototype.getContext = vi.fn(function (
      this: HTMLCanvasElement,
      type: string,
    ) {
      if (!this.isConnected && (type === "webgl2" || type === "webgl")) {
        probedCanvases.push(this);
        return {
          isContextLost: () => false,
          getExtension: (ext: string) =>
            ext === "WEBGL_lose_context" ? { loseContext } : null,
        } as unknown as WebGL2RenderingContext;
      }
      if (!contextModes.has(this)) {
        contextModes.set(this, type);
      }
      if (contextModes.get(this) !== type) return null;
      return (type === "2d" ? createMock2DContext() : {}) as never;
    }) as typeof HTMLCanvasElement.prototype.getContext;

    const { container, unmount } = render(<SpatialStage3D variant="products-hero" />);
    const mountedCanvas = container.querySelector("canvas")!;

    expect(probedCanvases.length).toBe(1);
    expect(probedCanvases[0]).not.toBe(mountedCanvas);
    expect(loseContext).toHaveBeenCalledTimes(1);
    expect(threeMockState.renderedCount).toBe(1);
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);

    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(threeMockState.disposedCount).toBe(1);
  });

  it("falls back cleanly to 2D on the untouched canvas when WebGL probing fails or throws", () => {
    const mock2d = createMock2DContext();
    const mountedWebGLRequests: HTMLCanvasElement[] = [];

    HTMLCanvasElement.prototype.getContext = vi.fn(function (
      this: HTMLCanvasElement,
      type: string,
    ) {
      if (type === "webgl2" || type === "webgl") {
        if (this.isConnected) {
          mountedWebGLRequests.push(this);
        }
        throw new Error("WebGL disabled");
      }
      return (type === "2d" ? mock2d : null) as never;
    }) as typeof HTMLCanvasElement.prototype.getContext;

    const { container } = render(<SpatialStage3D variant="pulse-ivory" />);
    expect(container.querySelector("canvas")).not.toBeNull();
    expect(mountedWebGLRequests).toEqual([]);
    expect(mock2d.fillRect).toHaveBeenCalled();
    expect(mock2d.stroke).toHaveBeenCalled();
    expect(mock2d.fill).toHaveBeenCalled();
  });

  it("swaps to an uncontaminated fallback canvas when WebGLRenderer throws after acquiring a WebGL context", async () => {
    threeMockState.mode = "throw-after-ctx";
    const mock2d = createMock2DContext();
    const contextModes = new WeakMap<HTMLCanvasElement, string>();
    const webglCanvases: HTMLCanvasElement[] = [];
    const fallback2dCanvases: HTMLCanvasElement[] = [];

    HTMLCanvasElement.prototype.getContext = vi.fn(function (
      this: HTMLCanvasElement,
      type: string,
    ) {
      if (!this.isConnected && (type === "webgl2" || type === "webgl")) {
        return {
          isContextLost: () => false,
          getExtension: () => ({ loseContext: vi.fn() }),
        } as unknown as WebGL2RenderingContext;
      }
      // Enforce HTML5 single-context lock per canvas element!
      if (!contextModes.has(this)) {
        contextModes.set(this, type);
      }
      if (contextModes.get(this) !== type) {
        return null;
      }
      if (type === "webgl2" || type === "webgl") {
        webglCanvases.push(this);
        return {} as never;
      }
      if (type === "2d") {
        fallback2dCanvases.push(this);
        return mock2d as never;
      }
      return null as never;
    }) as typeof HTMLCanvasElement.prototype.getContext;

    const { container } = render(<SpatialStage3D variant="drive-hero" />);

    await waitFor(() => {
      expect(mock2d.fillRect).toHaveBeenCalled();
    });

    const canvases = container.querySelectorAll("canvas");
    expect(canvases).toHaveLength(1);
    expect(webglCanvases).toHaveLength(1);
    expect(fallback2dCanvases).toHaveLength(1);
    expect(fallback2dCanvases[0]).not.toBe(webglCanvases[0]);
    expect(canvases[0]).toBe(fallback2dCanvases[0]);
    expect(contextModes.get(webglCanvases[0]!)).toBe("webgl2");
    expect(contextModes.get(canvases[0]!)).toBe("2d");
    expect(mock2d.stroke).toHaveBeenCalled();
    expect(mock2d.fill).toHaveBeenCalled();
  });

  it("disposes partial Three.js resources and falls back if rendering throws after setup", async () => {
    threeMockState.mode = "throw-after-setup";
    const mock2d = createMock2DContext();
    const contextModes = new WeakMap<HTMLCanvasElement, string>();

    HTMLCanvasElement.prototype.getContext = vi.fn(function (
      this: HTMLCanvasElement,
      type: string,
    ) {
      if (!this.isConnected && (type === "webgl2" || type === "webgl")) {
        return {
          isContextLost: () => false,
          getExtension: () => ({ loseContext: vi.fn() }),
        } as unknown as WebGL2RenderingContext;
      }
      if (!contextModes.has(this)) contextModes.set(this, type);
      if (contextModes.get(this) !== type) return null;
      return (type === "2d" ? mock2d : {}) as never;
    }) as typeof HTMLCanvasElement.prototype.getContext;

    render(<SpatialStage3D variant="products-surfaces" />);

    await waitFor(() => {
      expect(mock2d.fillRect).toHaveBeenCalled();
    });
    expect(threeMockState.disposedCount).toBe(1);
  });

  it("does not crash or schedule RAF when both WebGL and 2D context creation return null", () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null);
    const { container } = render(<SpatialStage3D variant="pulse-roles" />);
    expect(container.querySelector("canvas")).not.toBeNull();
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("renders a static frame without scheduling RAF under prefers-reduced-motion", () => {
    threeMockState.reducedMotion = true;
    HTMLCanvasElement.prototype.getContext = vi.fn(function (
      this: HTMLCanvasElement,
      type: string,
    ) {
      if (!this.isConnected && (type === "webgl2" || type === "webgl")) {
        return {
          isContextLost: () => false,
          getExtension: () => ({ loseContext: vi.fn() }),
        } as unknown as WebGL2RenderingContext;
      }
      return {} as never;
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    render(<SpatialStage3D variant="products-hero" />);
    expect(threeMockState.renderedCount).toBe(1);
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("cleans up cleanly under React StrictMode remounting", () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(function (
      this: HTMLCanvasElement,
      type: string,
    ) {
      if (!this.isConnected && (type === "webgl2" || type === "webgl")) {
        return {
          isContextLost: () => false,
          getExtension: () => ({ loseContext: vi.fn() }),
        } as unknown as WebGL2RenderingContext;
      }
      return {} as never;
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    const { unmount } = render(
      <StrictMode>
        <SpatialStage3D variant="products-hero" />
      </StrictMode>,
    );
    expect(threeMockState.disposedCount).toBe(1);
    expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1);

    unmount();
    expect(threeMockState.disposedCount).toBe(2);
    expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(2);
  });
});
