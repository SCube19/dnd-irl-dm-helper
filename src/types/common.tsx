export type ViewerRole = "dm" | "player";

export interface XY {
  x: number;
  y: number;
}

export interface Measure {
  width: number;
  height: number;
}

export class Point implements XY {
  constructor(
    public x: number,
    public y: number,
  ) {}
}
