import * as React from "react";

interface HebrewAxisTickProps {
  x?: number;
  y?: number;
  payload?: { value: unknown };
  maxLength?: number;
  xShift?: number;
  yShift?: number;
  textAnchor?: "start" | "middle" | "end";
}

export const HebrewAxisTick = React.forwardRef<SVGTextElement, HebrewAxisTickProps>(
  (
    {
      x = 0,
      y = 0,
      payload,
      maxLength = 24,
      xShift = 0,
      yShift = 0,
      textAnchor = "middle",
    },
    ref,
  ) => {
    const raw = String(payload?.value ?? "");
    const text = raw.length > maxLength ? `${raw.slice(0, Math.max(0, maxLength - 1))}…` : raw;

    return (
      <text
        ref={ref}
        x={x + xShift}
        y={y + yShift}
        textAnchor={textAnchor}
        dominantBaseline="middle"
        fontSize={12}
        className="fill-muted-foreground"
        style={{ direction: "rtl", unicodeBidi: "plaintext" }}
      >
        {text}
      </text>
    );
  },
);
HebrewAxisTick.displayName = "HebrewAxisTick";

export default HebrewAxisTick;

