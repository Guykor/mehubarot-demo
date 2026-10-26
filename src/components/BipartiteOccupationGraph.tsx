import { useMemo, useRef, useCallback, useEffect, useState } from "react";
import ForceGraph2D, { ForceGraphMethods } from "react-force-graph-2d";
import { ConnectionType, OccupationField, connectionTypeLabels, occupationLabels } from "@/types";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIsMobile } from "@/hooks/use-mobile";

interface OccupationLink {
  fromOccupation: OccupationField;
  toOccupation: OccupationField;
  count: number;
  type: ConnectionType | "all";
}

interface GraphNode {
  id: string;
  label: string;
  side: "left" | "right";
  occupation: OccupationField;
  x?: number;
  y?: number;
  fx?: number;
  fy?: number;
}

interface GraphLink {
  source: string;
  target: string;
  count: number;
}

const OCCUPATION_COLORS: Record<OccupationField, string> = {
  philanthropy: "hsl(270, 80%, 60%)",
  cultural_center: "hsl(330, 80%, 60%)",
  entrepreneurship: "hsl(200, 80%, 55%)",
  artist: "hsl(45, 90%, 55%)",
  local_authority: "hsl(30, 80%, 55%)",
  other: "hsl(160, 70%, 45%)",
};

interface BipartiteOccupationGraphProps {
  height?: number;
  connections?: any[];
}

export function BipartiteOccupationGraph({ height = 350, connections = [] }: BipartiteOccupationGraphProps) {
  const [selectedType, setSelectedType] = useState<ConnectionType | "all">("all");
  const [hoveredLink, setHoveredLink] = useState<GraphLink | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const graphRef = useRef<ForceGraphMethods>();
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 400, height });

  // Resize observer for responsive width
  useEffect(() => {
    if (!containerRef.current) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height,
        });
      }
    });
    
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [height]);

  // Process connections to get occupation-to-occupation links
  const occupationLinks = useMemo(() => {
    const linkMap = new Map<string, OccupationLink>();

    connections.forEach((conn: any) => {
      const fromOccupation = (conn.fromProfile?.occupation || "other") as OccupationField;
      const toOccupation = (conn.toProfile?.occupation || "other") as OccupationField;
      const type = (conn.type || "want_to_talk") as ConnectionType;

      // Filter by selected type
      if (selectedType !== "all" && type !== selectedType) return;

      const key = `${fromOccupation}-${toOccupation}`;
      const existing = linkMap.get(key);
      
      if (existing) {
        existing.count++;
      } else {
        linkMap.set(key, {
          fromOccupation,
          toOccupation,
          count: 1,
          type: selectedType,
        });
      }
    });

    return Array.from(linkMap.values());
  }, [connections, selectedType]);

  // Create graph data - center nodes around origin for proper scaling
  const graphData = useMemo(() => {
    const occupations = Object.keys(occupationLabels) as OccupationField[];
    const numOccupations = occupations.length;

    // Spread nodes to roughly match the available drawing area so the graph fills the card.
    const usableHeight = Math.max(200, dimensions.height - 40);
    const verticalSpacing = Math.max(
      46,
      Math.min(78, usableHeight / Math.max(1, numOccupations - 1))
    );

    const horizontalSpread = Math.max(
      60,
      Math.min(isMobile ? 100 : 140, dimensions.width * 0.15)
    );

    // Center vertically around 0
    const totalHeight = (numOccupations - 1) * verticalSpacing;
    const startY = -totalHeight / 2;

    // Create nodes for left (from) and right (to) sides
    const nodes: GraphNode[] = [
      ...occupations.map((occ, i) => ({
        id: `from-${occ}`,
        label: occupationLabels[occ],
        side: "left" as const,
        occupation: occ,
        fx: -horizontalSpread,
        fy: startY + i * verticalSpacing,
      })),
      ...occupations.map((occ, i) => ({
        id: `to-${occ}`,
        label: occupationLabels[occ],
        side: "right" as const,
        occupation: occ,
        fx: horizontalSpread,
        fy: startY + i * verticalSpacing,
      })),
    ];

    // Create links
    const links: GraphLink[] = occupationLinks.map((link) => ({
      source: `from-${link.fromOccupation}`,
      target: `to-${link.toOccupation}`,
      count: link.count,
    }));

    return { nodes, links };
  }, [occupationLinks, dimensions.width, dimensions.height, isMobile]);

  // Zoom to fit after data changes
  useEffect(() => {
    if (graphRef.current && graphData.nodes.length > 0) {
      // Small delay to ensure nodes are positioned
      setTimeout(() => {
        // Reduced padding to let graph use more horizontal space
        const padding = isMobile ? 25 : 35;
        graphRef.current?.zoomToFit(0, padding);
      }, 100);
    }
  }, [graphData, dimensions, isMobile]);

  const nodeCanvasObject = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const label = node.label;
      const fontSize = Math.max(10, 12 / globalScale);
      ctx.font = `${fontSize}px Rubik, sans-serif`;

      // Draw node circle
      const radius = 8;
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = OCCUPATION_COLORS[node.occupation as OccupationField];
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Always draw labels on the outside (left column → left side, right column → right side)
      ctx.textAlign = node.side === "left" ? "right" : "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "hsl(var(--foreground))";

      // Get screen coordinates to calculate available space for label
      const screenCoords = graphRef.current?.graph2ScreenCoords(node.x, node.y);
      const screenX = screenCoords?.x ?? dimensions.width / 2;

      // Calculate max available width for label (in graph units)
      const maxLabelWidth = node.side === "left"
        ? Math.max(20, (screenX - 10) / globalScale)
        : Math.max(20, (dimensions.width - screenX - 10) / globalScale);

      // Truncate label if needed
      let displayLabel = label;
      let labelWidth = ctx.measureText(label).width;
      
      if (labelWidth > maxLabelWidth) {
        while (labelWidth > maxLabelWidth && displayLabel.length > 3) {
          displayLabel = displayLabel.slice(0, -1);
          labelWidth = ctx.measureText(displayLabel + "…").width;
        }
        if (displayLabel.length < label.length) {
          displayLabel = displayLabel + "…";
        }
      }

      const labelX = node.side === "left" ? node.x - radius - 6 : node.x + radius + 6;
      ctx.fillText(displayLabel, labelX, node.y);
    },
    [dimensions.width]
  );

  const linkCanvasObject = useCallback(
    (link: any, ctx: CanvasRenderingContext2D) => {
      const sourceNode = link.source;
      const targetNode = link.target;
      
      if (!sourceNode.x || !targetNode.x) return;

      const width = Math.max(1, Math.sqrt(link.count) * 2);
      
      // Gradient from source to target
      const gradient = ctx.createLinearGradient(
        sourceNode.x, sourceNode.y,
        targetNode.x, targetNode.y
      );
      gradient.addColorStop(0, OCCUPATION_COLORS[sourceNode.occupation as OccupationField]);
      gradient.addColorStop(1, OCCUPATION_COLORS[targetNode.occupation as OccupationField]);
      
      ctx.beginPath();
      ctx.moveTo(sourceNode.x + 8, sourceNode.y);
      
      // Bezier curve for smooth connection
      const midX = (sourceNode.x + targetNode.x) / 2;
      ctx.bezierCurveTo(
        midX, sourceNode.y,
        midX, targetNode.y,
        targetNode.x - 8, targetNode.y
      );
      
      ctx.strokeStyle = gradient;
      ctx.lineWidth = width;
      ctx.globalAlpha = 0.6;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Count label removed - tooltip shows count on hover
    },
    []
  );

  const hasData = occupationLinks.length > 0;

  const handleLinkHover = useCallback((link: any) => {
    setHoveredLink(link);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  }, []);

  // Get labels for tooltip
  const getTooltipContent = () => {
    if (!hoveredLink) return null;
    const source = hoveredLink.source as any;
    const target = hoveredLink.target as any;
    const fromLabel = source.label || occupationLabels[source.occupation];
    const toLabel = target.label || occupationLabels[target.occupation];
    return {
      from: fromLabel,
      to: toLabel,
      count: hoveredLink.count,
    };
  };

  const tooltipContent = getTooltipContent();

  return (
    <div className="space-y-4">
      {/* Connection Type Toggle */}
      <div className="flex justify-center">
        <ToggleGroup
          type="single"
          value={selectedType}
          onValueChange={(value) => value && setSelectedType(value as ConnectionType | "all")}
          className="flex-wrap justify-center"
        >
          <ToggleGroupItem value="all" className="text-xs px-3">
            הכל
          </ToggleGroupItem>
          {(Object.entries(connectionTypeLabels) as [ConnectionType, string][]).map(([type, label]) => (
            <ToggleGroupItem key={type} value={type} className="text-xs px-3">
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* Graph Container */}
      <div 
        ref={containerRef} 
        className="w-full relative" 
        style={{ height }}
        onMouseMove={handleMouseMove}
      >
        {hasData ? (
          <ForceGraph2D
            ref={graphRef}
            graphData={graphData}
            width={dimensions.width}
            height={dimensions.height}
            nodeCanvasObject={nodeCanvasObject}
            linkCanvasObject={linkCanvasObject}
            nodePointerAreaPaint={(node: any, color, ctx) => {
              ctx.beginPath();
              ctx.arc(node.x, node.y, 12, 0, 2 * Math.PI);
              ctx.fillStyle = color;
              ctx.fill();
            }}
            cooldownTicks={0}
            enableNodeDrag={false}
            enableZoomInteraction={false}
            enablePanInteraction={false}
            onLinkHover={handleLinkHover}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            אין חיבורים להצגה
          </div>
        )}

        {/* Tooltip */}
        {hoveredLink && tooltipContent && (
          <div
            className="absolute pointer-events-none z-10 bg-popover text-popover-foreground border border-border rounded-lg px-3 py-2 shadow-lg text-sm"
            style={{
              left: tooltipPos.x + 10,
              top: tooltipPos.y - 40,
              transform: tooltipPos.x > dimensions.width / 2 ? 'translateX(-100%)' : 'none',
            }}
          >
            <div className="font-medium text-center mb-1">{tooltipContent.count} חיבורים</div>
            <div className="text-xs text-muted-foreground">
              {tooltipContent.from} ← {tooltipContent.to}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
