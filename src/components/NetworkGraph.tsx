import { useCallback, useRef, useMemo, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import ForceGraph2D, { ForceGraphMethods } from "react-force-graph-2d";
import { ConnectionWithProfile, type ConnectionStatus } from "@/hooks/useConnections";
import { Profile, ProfileDirectory } from "@/hooks/useProfile";
import { ConnectionType, connectionTypeLabels, occupationLabels, OccupationField } from "@/types";

// Base profile type that works for both full profiles and directory profiles
type BaseProfile = {
  id: string;
  full_name: string;
  occupation?: OccupationField | null;
  city?: string | null;
  avatar_url?: string | null;
};
import { Dialog, DialogPortal, DialogOverlay, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Badge } from "@/components/ui/badge";
import { Filter, Search, X, ZoomIn, ZoomOut, Maximize2, Minimize2, Focus, User, Type } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface NetworkGraphProps {
  connections: ConnectionWithProfile[];
  currentProfile: Profile | null;
  allProfiles?: BaseProfile[]; // Optional: when provided, shows all profiles as nodes
  allConnections?: Array<{ 
    id: string;
    from_user_id: string; 
    to_user_id: string; 
    type: string;
    notes?: string | null;
    created_at?: string;
    status: ConnectionStatus;
    responded_at?: string | null;
    notes_author_id?: string | null;
    fromProfile?: BaseProfile;
    toProfile?: BaseProfile;
  }>; // All connections for full network view
  onNodeClick?: (nodeId: string) => void;
  onProfileClick?: (profile: BaseProfile) => void;
  onConnectionClick?: (connection: {
    id: string;
    fromProfile: BaseProfile;
    toProfile: BaseProfile;
    type: ConnectionType;
    notes?: string | null;
    created_at?: string;
    status?: ConnectionStatus;
    responded_at?: string | null;
    notes_author_id?: string | null;
  }) => void;
  className?: string;
}

interface GraphNode {
  id: string;
  name: string;
  occupation?: OccupationField | null;
  city?: string | null;
  isCurrentUser: boolean;
  val: number; // node size
  color: string;
  x?: number;
  y?: number;
}

interface GraphLink {
  source: string;
  target: string;
  type: ConnectionType;
  color: string;
  width: number;
  // Full connection data for popup
  connectionId?: string;
  notes?: string | null;
  created_at?: string;
  status?: ConnectionStatus;
  responded_at?: string | null;
  notes_author_id?: string | null;
  fromProfile?: BaseProfile;
  toProfile?: BaseProfile;
  // Mutual connection data
  isMutual?: boolean;
  secondaryType?: ConnectionType;
  secondaryColor?: string;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// Color mapping for connection types
const connectionColors: Record<ConnectionType, string> = {
  want_to_talk: "#f59e0b", // amber
  talked_continue: "#8b5cf6", // violet
  collaborated: "#10b981", // emerald
  no_followup: "#6b7280", // gray
};

// Color mapping for occupations - warm teal/coral palette
const occupationColors: Record<OccupationField, string> = {
  philanthropy: "#e07a5f",    // warm coral
  cultural_center: "#2d9596", // teal
  entrepreneurship: "#d4a048", // amber
  artist: "#7c9a92",          // sage
  local_authority: "#5a8f7b", // deep sage
  other: "#6b8e9f",           // slate
};

const allOccupations: OccupationField[] = ["philanthropy", "cultural_center", "entrepreneurship", "artist", "local_authority", "other"];
const allConnectionTypes: ConnectionType[] = ["want_to_talk", "talked_continue", "collaborated"];

// Special color for mutual connections
const MUTUAL_CONNECTION_COLOR = "#3b82f6"; // blue

export function NetworkGraph({ connections, currentProfile, allProfiles, allConnections, onNodeClick, onProfileClick, onConnectionClick, className }: NetworkGraphProps) {
  const { toast } = useToast();
  const graphRef = useRef<ForceGraphMethods>();
  const containerRef = useRef<HTMLDivElement>(null);
  const topOverlayRef = useRef<HTMLDivElement>(null);
  const bottomLeftOverlayRef = useRef<HTMLDivElement>(null);
  const bottomRightOverlayRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Handle fullscreen toggle
  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.error("Error entering fullscreen:", err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((err) => {
        console.error("Error exiting fullscreen:", err);
      });
    }
  }, []);

  // Listen for fullscreen changes (e.g., user presses Escape)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedLink, setSelectedLink] = useState<GraphLink | null>(null);
  const [selectedOccupations, setSelectedOccupations] = useState<Set<OccupationField | "none">>(
    new Set([...allOccupations, "none"])
  );
  const [selectedConnectionTypes, setSelectedConnectionTypes] = useState<Set<ConnectionType>>(
    new Set(allConnectionTypes)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showNameLabels, setShowNameLabels] = useState(true);
  const [isGraphVisible, setIsGraphVisible] = useState(false);
  const didInitialFocusRef = useRef(false);
  const userInteractedRef = useRef(false);
  const initialFocusStatusRef = useRef<'idle' | 'pending' | 'done'>('idle');

  const toggleOccupation = (occ: OccupationField | "none") => {
    setSelectedOccupations((prev) => {
      const next = new Set(prev);
      if (next.has(occ)) {
        next.delete(occ);
      } else {
        next.add(occ);
      }
      return next;
    });
  };

  const toggleConnectionType = (type: ConnectionType) => {
    setSelectedConnectionTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedOccupations(new Set([...allOccupations, "none"]));
  };

  const clearAll = () => {
    setSelectedOccupations(new Set());
  };

  const selectAllConnTypes = () => {
    setSelectedConnectionTypes(new Set(allConnectionTypes));
  };

  const clearAllConnTypes = () => {
    setSelectedConnectionTypes(new Set());
  };
  // Handle resize using ResizeObserver for accurate container sizing
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      const width = container.clientWidth || 800;
      const height = container.clientHeight || 400;
      setDimensions({ width, height });
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  // Uniform node size for all nodes
  const NODE_SIZE = 12;

  // Build graph data from connections (with occupation filter)
  const graphData = useMemo<GraphData>(() => {
    const nodesMap = new Map<string, GraphNode>();
    const links: GraphLink[] = [];

    // Helper to check if occupation passes filter
    const passesFilter = (occ: OccupationField | null | undefined) => {
      if (!occ) return selectedOccupations.has("none");
      return selectedOccupations.has(occ);
    };

    // If allProfiles is provided, show all profiles as nodes (full network view)
    if (allProfiles && allProfiles.length > 0) {
      // Add all profiles as nodes
      allProfiles.forEach((profile) => {
        if (!passesFilter(profile.occupation)) return;

        nodesMap.set(profile.id, {
          id: profile.id,
          name: profile.full_name,
          occupation: profile.occupation,
          city: profile.city,
          isCurrentUser: currentProfile?.id === profile.id,
          val: NODE_SIZE,
          color: profile.occupation
            ? occupationColors[profile.occupation as OccupationField] || "#6b7280"
            : "#6b7280",
        });
      });

      // Add all connections as links - each connection is already bidirectional
      if (allConnections) {
        allConnections.filter((conn) => conn.status !== "declined").forEach((conn) => {
          const connType = conn.type as ConnectionType;
          if (!selectedConnectionTypes.has(connType)) return;
          if (!conn.fromProfile || !conn.toProfile) return;
          if (!nodesMap.has(conn.from_user_id) || !nodesMap.has(conn.to_user_id)) return;

          // Cast profiles to BaseProfile type
          const fromProfile: BaseProfile = {
            id: conn.fromProfile.id,
            full_name: conn.fromProfile.full_name,
            occupation: conn.fromProfile.occupation as OccupationField | null | undefined,
            city: conn.fromProfile.city,
            avatar_url: conn.fromProfile.avatar_url,
          };
          const toProfile: BaseProfile = {
            id: conn.toProfile.id,
            full_name: conn.toProfile.full_name,
            occupation: conn.toProfile.occupation as OccupationField | null | undefined,
            city: conn.toProfile.city,
            avatar_url: conn.toProfile.avatar_url,
          };

          links.push({
            source: conn.from_user_id,
            target: conn.to_user_id,
            type: connType,
            color: connectionColors[connType] || "#6b7280",
            width: 2,
            connectionId: conn.id,
            notes: conn.notes,
            created_at: conn.created_at,
            status: conn.status,
            responded_at: conn.responded_at,
            notes_author_id: conn.notes_author_id,
            fromProfile,
            toProfile,
            isMutual: false,
            secondaryType: undefined,
            secondaryColor: undefined,
          });
        });
      }
    } else {
      // Original behavior: show current user and their connections
      // Add current user as central node (always show if passes filter)
      if (currentProfile && passesFilter(currentProfile.occupation)) {
        nodesMap.set(currentProfile.id, {
          id: currentProfile.id,
          name: currentProfile.full_name,
          occupation: currentProfile.occupation,
          city: currentProfile.city,
          isCurrentUser: true,
          val: NODE_SIZE,
          color: currentProfile.occupation
            ? occupationColors[currentProfile.occupation as OccupationField] || "#6b7280"
            : "#6b7280",
        });
      }

      // Add connected profiles and links
      connections.filter((conn) => conn.status !== "declined").forEach((conn) => {
        const profile = conn.profile;
        if (!profile) return;

        // Check if profile passes filter
        if (!passesFilter(profile.occupation)) return;

        // Add connected profile node if not exists
        if (!nodesMap.has(profile.id)) {
          nodesMap.set(profile.id, {
            id: profile.id,
            name: profile.full_name,
            occupation: profile.occupation,
            city: profile.city,
            isCurrentUser: false,
            val: NODE_SIZE,
            color: profile.occupation
              ? occupationColors[profile.occupation as OccupationField] || "#6b7280"
              : "#6b7280",
          });
        }

        // Determine source and target
        const sourceId = currentProfile?.id || conn.from_user_id;
        const targetId = profile.id;

        // Only add link if both nodes exist in the filtered set AND connection type is selected
        const connType = conn.type as ConnectionType;
        if (nodesMap.has(sourceId) && nodesMap.has(targetId) && selectedConnectionTypes.has(connType)) {
          links.push({
            source: sourceId,
            target: targetId,
            type: connType,
            color: connectionColors[connType] || "#6b7280",
            width: 2,
            connectionId: conn.id,
            notes: conn.notes,
            created_at: conn.created_at,
            status: conn.status,
            responded_at: conn.responded_at,
            notes_author_id: conn.notes_author_id,
          });
        }
      });
    }

    return {
      nodes: Array.from(nodesMap.values()),
      links,
    };
  }, [connections, currentProfile, selectedOccupations, selectedConnectionTypes, allProfiles, allConnections]);

  // Handle node click - show popup or call callback
  const handleNodeClick = useCallback(
    (node: GraphNode) => {
      if (onNodeClick) {
        onNodeClick(node.id);
      } else if (onProfileClick) {
        // Try to find profile from allProfiles first
        let profile = allProfiles?.find(p => p.id === node.id);
        
        // If not found and it's the current user, build from currentProfile
        if (!profile && currentProfile?.id === node.id) {
          profile = {
            id: currentProfile.id,
            full_name: currentProfile.full_name,
            occupation: currentProfile.occupation,
            city: currentProfile.city,
            avatar_url: currentProfile.avatar_url,
            organization: currentProfile.organization,
          } as BaseProfile;
        }
        
        // If still not found, try to find from connections (for My Network view)
        if (!profile && connections) {
          const conn = connections.find(c => c.profile?.id === node.id);
          if (conn?.profile) {
            profile = conn.profile as BaseProfile;
          }
        }
        
        if (profile) {
          onProfileClick(profile);
        } else {
          // Fallback to internal popup if we can't resolve the profile
          setSelectedNode(node);
        }
      } else {
        setSelectedNode(node);
      }
    },
    [onNodeClick, onProfileClick, allProfiles, currentProfile, connections]
  );

  // Handle link click - show popup or call callback
  const handleLinkClick = useCallback((link: GraphLink) => {
    if (onConnectionClick && link.fromProfile && link.toProfile && link.connectionId) {
      onConnectionClick({
        id: link.connectionId,
        fromProfile: link.fromProfile,
        toProfile: link.toProfile,
        type: link.type,
        notes: link.notes,
        created_at: link.created_at,
        status: link.status,
        responded_at: link.responded_at,
        notes_author_id: link.notes_author_id,
      });
    } else {
      setSelectedLink(link);
    }
  }, [onConnectionClick]);

  // Check if a node matches search query
  const isNodeHighlighted = useCallback(
    (node: GraphNode) => {
      if (!searchQuery.trim()) return false;
      return node.name.toLowerCase().includes(searchQuery.toLowerCase());
    },
    [searchQuery]
  );

  // Custom node rendering
  const nodeCanvasObject = useCallback(
    (node: GraphNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const label = node.name;
      const fontSize = Math.max(12 / globalScale, 4);
      const nodeSize = NODE_SIZE;
      const highlighted = isNodeHighlighted(node);
      const hasSearch = searchQuery.trim().length > 0;
      const dimmed = hasSearch && !highlighted;

      // Draw glow for highlighted nodes
      if (highlighted) {
        ctx.beginPath();
        ctx.arc(node.x!, node.y!, nodeSize + 6, 0, 2 * Math.PI);
        ctx.fillStyle = "rgba(250, 204, 21, 0.4)"; // yellow glow
        ctx.fill();
      }

      // Draw node circle
      ctx.beginPath();
      ctx.arc(node.x!, node.y!, nodeSize, 0, 2 * Math.PI);
      ctx.globalAlpha = dimmed ? 0.3 : 1;
      ctx.fillStyle = highlighted ? "#facc15" : node.color; // yellow for highlighted
      ctx.fill();

      // Draw border for current user or highlighted
      if (node.isCurrentUser || highlighted) {
        ctx.strokeStyle = highlighted ? "#fef08a" : "#fff";
        ctx.lineWidth = highlighted ? 3 : 2;
        ctx.stroke();
      }

      // Draw label
      ctx.font = `${fontSize}px Heebo, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = highlighted ? "#1f2937" : "#fff";

      // Draw initial inside node
      const initial = label.charAt(0);
      ctx.fillText(initial, node.x!, node.y!);

      // Draw full name below node (only if showNameLabels is true)
      if (showNameLabels) {
        ctx.fillStyle = highlighted ? "#facc15" : node.isCurrentUser ? "#a855f7" : "#64748b";
        ctx.font = `${Math.max(10 / globalScale, 3)}px Heebo, sans-serif`;
        ctx.fillText(label, node.x!, node.y! + nodeSize + 8);
      }
      
      ctx.globalAlpha = 1;
    },
    [isNodeHighlighted, searchQuery, showNameLabels]
  );

  // Custom link rendering - special handling for mutual connections
  const linkCanvasObject = useCallback(
    (link: GraphLink, ctx: CanvasRenderingContext2D) => {
      const source = link.source as unknown as GraphNode;
      const target = link.target as unknown as GraphNode;

      if (!source.x || !target.x) return;

      if (link.isMutual) {
        // Draw a thicker, dual-colored line for mutual connections
        const dx = target.x - source.x;
        const dy = target.y! - source.y!;
        const len = Math.sqrt(dx * dx + dy * dy);
        const midX = source.x + dx / 2;
        const midY = source.y! + dy / 2;

        // Draw first half with primary type color
        ctx.beginPath();
        ctx.moveTo(source.x, source.y!);
        ctx.lineTo(midX, midY);
        ctx.strokeStyle = connectionColors[link.type] || MUTUAL_CONNECTION_COLOR;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.8;
        ctx.stroke();

        // Draw second half with secondary type color (or same if no secondary)
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.lineTo(target.x, target.y!);
        ctx.strokeStyle = link.secondaryColor || connectionColors[link.type] || MUTUAL_CONNECTION_COLOR;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.8;
        ctx.stroke();

        // Draw a small circle at the center to indicate mutual
        ctx.beginPath();
        ctx.arc(midX, midY, 4, 0, 2 * Math.PI);
        ctx.fillStyle = MUTUAL_CONNECTION_COLOR;
        ctx.globalAlpha = 1;
        ctx.fill();
      } else {
        // Standard single-direction connection
        ctx.beginPath();
        ctx.moveTo(source.x, source.y!);
        ctx.lineTo(target.x, target.y!);
        ctx.strokeStyle = link.color;
        ctx.lineWidth = link.width;
        ctx.globalAlpha = link.status === "pending" ? 0.22 : 0.6;
        if (link.status === "pending") ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
    },
    []
  );

  const FIT_PADDING = 40;
  const MIN_ZOOM = 0.3;


  // Overlay-aware fit + center: keep all nodes visible and away from corner widgets
  const fitAndCenter = useCallback(() => {
    const fg = graphRef.current;
    const container = containerRef.current;
    if (!fg || !container) return;

    // Defer a tick so DOM overlay sizes are accurate
    setTimeout(() => {
      const bbox = fg.getGraphBbox();
      if (!bbox) return;

      const graphWidth = Math.max(1, bbox.x[1] - bbox.x[0]);
      const graphHeight = Math.max(1, bbox.y[1] - bbox.y[0]);

      const canvasWidth = container.clientWidth;
      const canvasHeight = container.clientHeight;

      // Compute "safe" insets based on actual corner overlay sizes
      const SAFE_MARGIN = 16;
      const topInset = (topOverlayRef.current?.offsetHeight ?? 0) + SAFE_MARGIN;
      const bottomInset =
        Math.max(
          bottomLeftOverlayRef.current?.offsetHeight ?? 0,
          bottomRightOverlayRef.current?.offsetHeight ?? 0
        ) + SAFE_MARGIN;
      
      // Use symmetric horizontal insets to prevent left/right drift
      const leftInset = (bottomLeftOverlayRef.current?.offsetWidth ?? 0) + SAFE_MARGIN;
      const rightInset = (bottomRightOverlayRef.current?.offsetWidth ?? 0) + SAFE_MARGIN;
      const sideInset = Math.max(leftInset, rightInset);

      const availableWidth = Math.max(1, canvasWidth - 2 * sideInset);
      const availableHeight = Math.max(1, canvasHeight - topInset - bottomInset);

      // Fit within the safe area
      const zoomX = availableWidth / (graphWidth + FIT_PADDING * 2);
      const zoomY = availableHeight / (graphHeight + FIT_PADDING * 2);
      const zoom = Math.max(Math.min(zoomX, zoomY, 2), MIN_ZOOM);

      const bboxCenterX = (bbox.x[0] + bbox.x[1]) / 2;
      const bboxCenterY = (bbox.y[0] + bbox.y[1]) / 2;

      // Only apply vertical offset (for top/bottom asymmetry), keep horizontal centered
      const canvasCenterY = canvasHeight / 2;
      const safeCenterY = topInset + availableHeight / 2;
      const deltaY = (canvasCenterY - safeCenterY) / zoom;

      fg.zoom(zoom, 300);
      fg.centerAt(bboxCenterX, bboxCenterY + deltaY, 300);
    }, 0);
  }, []);

  // Center on current user node with zoom - for "center on me" button
  // When isAutoFocus=true, never falls back to fitAndCenter (used for page load)
  const centerOnCurrentUser = useCallback((isAutoFocus = false) => {
    const fg = graphRef.current as any;
    if (!fg || !currentProfile) return;

    const isMobile = dimensions.width < 600;
    const minZoom = isMobile ? 1.8 : 2.6;

    // Try multiple sources to find the user node immediately
    const graphNodes = fg.graphData?.()?.nodes as GraphNode[] | undefined;
    let userNode = graphNodes?.find((n) => n.id === currentProfile.id);
    
    // Fallback: check memoized graphData if not found in live data
    if (!userNode) {
      userNode = graphData.nodes.find((n) => n.isCurrentUser);
    }

    // If node not found at all, show toast and return immediately (no retry)
    if (!userNode) {
      if (!isAutoFocus) {
        toast({
          title: "לא נמצא",
          description: "הצומת שלך לא מופיע כעת (ייתכן שסונן)",
          variant: "destructive",
        });
      }
      return;
    }

    const hasValidCoords =
      Number.isFinite(userNode.x) && Number.isFinite(userNode.y);

    // If coords not ready, use rAF for quick retry
    if (!hasValidCoords) {
      let frameCount = 0;
      const maxFrames = isAutoFocus ? 45 : 12; // ~750ms for auto, ~200ms for manual
      
      const tryCenter = () => {
        // Abort if user interacted (only for auto-focus)
        if (isAutoFocus && userInteractedRef.current) return;
        
        frameCount++;
        const freshNodes = fg.graphData?.()?.nodes as GraphNode[] | undefined;
        const freshUserNode = freshNodes?.find((n) => n.id === currentProfile.id);
        
        if (freshUserNode && Number.isFinite(freshUserNode.x) && Number.isFinite(freshUserNode.y)) {
          // Found valid coords - center immediately with no animation for initial load
          fg.zoom(minZoom, 0);
          fg.centerAt(freshUserNode.x, freshUserNode.y, 0);
          if (isAutoFocus) {
            initialFocusStatusRef.current = 'done';
            setIsGraphVisible(true);
          }
        } else if (frameCount < maxFrames) {
          requestAnimationFrame(tryCenter);
        } else if (!isAutoFocus) {
          // Manual button: fall back to fit all if coords never ready
          fitAndCenter();
        }
        // Auto-focus: just give up silently, don't zoom out
      };
      
      requestAnimationFrame(tryCenter);
      return;
    }

    // Coords are valid - center immediately with no animation for initial load
    fg.zoom(minZoom, isAutoFocus ? 0 : 150);
    fg.centerAt(userNode.x, userNode.y, isAutoFocus ? 0 : 150);
    if (isAutoFocus) {
      initialFocusStatusRef.current = 'done';
      setIsGraphVisible(true);
    }
  }, [currentProfile, fitAndCenter, dimensions.width, graphData.nodes, toast]);


  // Configure forces: shorter links, pull disconnected nodes closer to center
  useEffect(() => {
    const fg = graphRef.current;
    if (!fg) return;

    // Shorter link distance for connected nodes
    const linkForce = fg.d3Force("link") as any;
    linkForce?.distance?.(60);

    // Reduced repulsion so nodes stay closer together
    const chargeForce = fg.d3Force("charge") as any;
    chargeForce?.strength?.(-80);

    // Add centering forces - pull all components toward center
    const d3 = (window as any).d3;
    if (d3) {
      // Strong centering forces pull everything toward the center
      fg.d3Force("x", d3.forceX(0).strength(0.15));
      fg.d3Force("y", d3.forceY(0).strength(0.15));

      // Add collision force to prevent overlapping nodes
      fg.d3Force("collision", d3.forceCollide().radius(NODE_SIZE + 3));
    }

    fg.d3ReheatSimulation();
  }, [graphData.nodes.length, graphData.links.length, graphData.links]);

  // Deterministic initial focus: start immediately when graph is ready
  useEffect(() => {
    // Only run once, and only if we have the prerequisites
    if (initialFocusStatusRef.current !== 'idle') return;
    if (!graphRef.current) return;
    if (graphData.nodes.length === 0) return;
    
    initialFocusStatusRef.current = 'pending';
    
    // Start focus attempt immediately on next frame
    if (userInteractedRef.current) {
      initialFocusStatusRef.current = 'done';
      return;
    }
    
    if (currentProfile) {
      centerOnCurrentUser(true); // true = isAutoFocus
    } else {
      fitAndCenter();
      initialFocusStatusRef.current = 'done';
      setIsGraphVisible(true);
    }
  }, [graphData.nodes.length, currentProfile, centerOnCurrentUser, fitAndCenter]);

  // Engine stop handler - only used as backup snap, not primary trigger
  const handleEngineStop = useCallback(() => {
    // Skip if user interacted or initial focus already done
    if (userInteractedRef.current) return;
    if (initialFocusStatusRef.current === 'done') return;
    if (didInitialFocusRef.current) return;
    didInitialFocusRef.current = true;
    
    // This is a backup - if initial focus is still pending, try again
    if (initialFocusStatusRef.current === 'pending' && currentProfile) {
      centerOnCurrentUser(true);
    }
  }, [centerOnCurrentUser, currentProfile]);

  if (graphData.nodes.length === 0) {
    return (
      <div className={`flex items-center justify-center h-96 ${className}`}>
        <p className="text-muted-foreground">אין חיבורים להצגה</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative rounded-xl overflow-hidden bg-card border transition-opacity duration-200 ${isGraphVisible ? 'opacity-100' : 'opacity-0'} ${className}`}>
      {/* Filter Dropdowns & Search */}
      <div ref={topOverlayRef} className="absolute top-4 left-4 right-4 md:right-auto z-10 flex flex-nowrap gap-1.5 md:gap-2">
        {/* Search Input */}
        <div className="relative flex-1 md:flex-none">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 md:h-4 md:w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="חיפוש לפי שם"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-7 pr-7 md:pl-8 md:pr-8 h-8 md:h-9 w-full md:w-40 glass bg-background/80 text-xs md:text-sm"
            dir="rtl"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5 md:h-4 md:w-4" />
            </button>
          )}
        </div>

        {/* Occupation Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="glass gap-1 md:gap-2 h-8 md:h-9 px-2 md:px-3 text-xs md:text-sm shrink-0">
              <Filter className="h-3.5 w-3.5 md:h-4 md:w-4" />
              <span className="hidden xs:inline">תחום</span>
              {selectedOccupations.size < allOccupations.length + 1 && (
                <Badge variant="secondary" className="text-[10px] md:text-xs px-1 md:px-1.5">
                  {selectedOccupations.size}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48 bg-popover">
            <DropdownMenuLabel>בחר תחומים להצגה</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={selectedOccupations.size === allOccupations.length + 1}
              onCheckedChange={(checked) => (checked ? selectAll() : clearAll())}
            >
              הכל
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            {allOccupations.map((occ) => (
              <DropdownMenuCheckboxItem
                key={occ}
                checked={selectedOccupations.has(occ)}
                onCheckedChange={() => toggleOccupation(occ)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: occupationColors[occ] }}
                  />
                  {occupationLabels[occ]}
                </div>
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuCheckboxItem
              checked={selectedOccupations.has("none")}
              onCheckedChange={() => toggleOccupation("none")}
            >
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full shrink-0 bg-muted-foreground" />
                ללא תחום
              </div>
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Connection Type Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="glass gap-1 md:gap-2 h-8 md:h-9 px-2 md:px-3 text-xs md:text-sm shrink-0">
              <Filter className="h-3.5 w-3.5 md:h-4 md:w-4" />
              <span className="hidden xs:inline">סוג קשר</span>
              {selectedConnectionTypes.size < allConnectionTypes.length && (
                <Badge variant="secondary" className="text-[10px] md:text-xs px-1 md:px-1.5">
                  {selectedConnectionTypes.size}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48 bg-popover">
            <DropdownMenuLabel>בחר סוגי קשרים להצגה</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={selectedConnectionTypes.size === allConnectionTypes.length}
              onCheckedChange={(checked) => (checked ? selectAllConnTypes() : clearAllConnTypes())}
            >
              הכל
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            {allConnectionTypes.map((type) => (
              <DropdownMenuCheckboxItem
                key={type}
                checked={selectedConnectionTypes.has(type)}
                onCheckedChange={() => toggleConnectionType(type)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-1 rounded-full shrink-0"
                    style={{ backgroundColor: connectionColors[type] }}
                  />
                  {connectionTypeLabels[type]}
                </div>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Show/Hide Names Toggle */}
        <div className="flex items-center gap-1.5 glass bg-background/80 rounded-md px-2 py-1 h-8 md:h-9 shrink-0">
          <Switch
            id="show-names"
            checked={showNameLabels}
            onCheckedChange={setShowNameLabels}
            className="scale-75 md:scale-100"
          />
          <Label htmlFor="show-names" className="text-xs md:text-sm cursor-pointer whitespace-nowrap">
            <Type className="h-3.5 w-3.5 md:h-4 md:w-4" />
          </Label>
        </div>
      </div>

      {/* Legends - hidden on mobile to prevent overlap */}
      <div className="hidden md:block absolute top-4 right-4 z-10 glass rounded-lg p-3 text-xs space-y-3 max-w-[180px]">
        <div>
          <p className="font-medium text-foreground mb-2">צבעי צמתים (תחום)</p>
          {(Object.keys(occupationColors) as OccupationField[]).map((occ) => (
            <div key={occ} className="flex items-center gap-2 mb-1">
              <div
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: occupationColors[occ] }}
              />
              <span className="text-muted-foreground truncate">{occupationLabels[occ]}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-border pt-2">
          <p className="font-medium text-foreground mb-2">צבעי קשרים</p>
          {allConnectionTypes.map((type) => (
            <div key={type} className="flex items-center gap-2 mb-1">
              <div
                className="w-4 h-1 rounded-full shrink-0"
                style={{ backgroundColor: connectionColors[type] }}
              />
              <span className="text-muted-foreground truncate">{connectionTypeLabels[type]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Zoom Controls */}
      <div ref={bottomLeftOverlayRef} className="absolute bottom-4 left-4 z-10 flex flex-col gap-1">
        <Button
          variant="outline"
          size="icon"
          className="glass h-8 w-8"
          onClick={() => graphRef.current?.zoom(graphRef.current.zoom() * 1.3, 300)}
          title="הגדל"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="glass h-8 w-8"
          onClick={() => graphRef.current?.zoom(graphRef.current.zoom() / 1.3, 300)}
          title="הקטן"
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="glass h-8 w-8"
          onClick={() => {
            userInteractedRef.current = true;
            didInitialFocusRef.current = true;
            fitAndCenter();
          }}
          title="התאם הכל"
        >
          <Focus className="h-4 w-4" />
        </Button>
        {currentProfile && (
          <Button
            variant="outline"
            size="icon"
            className="glass h-8 w-8"
            onClick={() => {
              userInteractedRef.current = true;
              didInitialFocusRef.current = true;
              centerOnCurrentUser();
            }}
            title="מרכז עליי"
          >
            <User className="h-4 w-4" />
          </Button>
        )}
        <Button
          variant="outline"
          size="icon"
          className="glass h-8 w-8"
          onClick={toggleFullscreen}
          title={isFullscreen ? "צא ממסך מלא" : "מסך מלא"}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
      </div>

      {/* Stats */}
      <div ref={bottomRightOverlayRef} className="absolute bottom-4 right-4 z-10 glass rounded-lg px-3 py-2 text-xs">
        <span className="text-muted-foreground">
          {graphData.nodes.length} משתתפים • {graphData.links.filter((link) => link.status === "approved").length} חיבורים
          {graphData.links.some((link) => link.status === "pending") && ` • ${graphData.links.filter((link) => link.status === "pending").length} ממתינים`}
        </span>
      </div>

      <div>
        <ForceGraph2D
          ref={graphRef}
          graphData={graphData}
          width={dimensions.width}
          height={dimensions.height}
          nodeCanvasObject={nodeCanvasObject}
          linkCanvasObject={linkCanvasObject}
          onNodeClick={handleNodeClick}
          onLinkClick={handleLinkClick}
          nodePointerAreaPaint={(node, color, ctx) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(node.x!, node.y!, (node as GraphNode).val + 5, 0, 2 * Math.PI);
            ctx.fill();
          }}
          cooldownTicks={80}
          d3AlphaDecay={0.04}
          d3VelocityDecay={0.4}
          warmupTicks={30}
          onEngineStop={handleEngineStop}
          enableNodeDrag={true}
          enableZoomInteraction={true}
          enablePanInteraction={true}
          backgroundColor="transparent"
        />
      </div>

      {/* Node Details Popup */}
      <Dialog open={!!selectedNode} onOpenChange={() => setSelectedNode(null)}>
        <DialogPortal container={isFullscreen ? containerRef.current : undefined}>
          <DialogOverlay />
          <DialogPrimitive.Content 
            className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-sm translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg"
            dir="rtl"
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: selectedNode?.color }}
                />
                {selectedNode?.name}
                {selectedNode?.isCurrentUser && (
                  <Badge variant="secondary" className="text-xs">אני</Badge>
                )}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              {selectedNode?.occupation && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">תחום:</span>
                  <span>{occupationLabels[selectedNode.occupation]}</span>
                </div>
              )}
              {selectedNode?.city && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">עיר:</span>
                  <span>{selectedNode.city}</span>
                </div>
              )}
            </div>
            <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>

      {/* Link Details Popup */}
      <Dialog open={!!selectedLink} onOpenChange={() => setSelectedLink(null)}>
        <DialogPortal container={isFullscreen ? containerRef.current : undefined}>
          <DialogOverlay />
          <DialogPrimitive.Content 
            className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-sm translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg"
            dir="rtl"
          >
            <DialogHeader>
              <DialogTitle>פרטי חיבור</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">סוג חיבור:</span>
                <div className="flex items-center gap-2">
                  {selectedLink?.status === "pending" && <Badge variant="secondary">ממתין לאישור</Badge>}
                  <Badge style={{ backgroundColor: selectedLink?.color }}>
                    {selectedLink?.type && connectionTypeLabels[selectedLink.type]}
                  </Badge>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">מ:</span>
                <span>{typeof selectedLink?.source === 'object' ? (selectedLink.source as GraphNode).name : ''}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">אל:</span>
                <span>{typeof selectedLink?.target === 'object' ? (selectedLink.target as GraphNode).name : ''}</span>
              </div>
            </div>
            <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </div>
  );
}
