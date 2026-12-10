// What a painter may draw on: a page canvas's context or a worker's (OffscreenCanvas). Painters touch nothing else of the page.
export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
