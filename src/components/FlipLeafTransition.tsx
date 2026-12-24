import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface FlipLeafHandle {
  /** Imperatively capture the current visible spread (including inner scroll offsets) right before a tab or spread switch. */
  captureBeforeFlip: () => void;
}

interface FlipLeafTransitionProps {
  pageKey: string;
  direction?: 'forward' | 'backward';
  /** 'spread' uses true center-spine hinged 2-page turn on lg+ and clean paper sheet fold on mobile; 'single' always uses single-sheet fold. */
  mode?: 'spread' | 'single';
  /** Respect in-app Reduced VFX setting in addition to OS prefers-reduced-motion. */
  reducedMotion?: boolean;
  className?: string;
  children: React.ReactNode;
}

const DESKTOP_DURATION_MS = 420;
const MOBILE_DURATION_MS = 260;
const SAFETY_BUFFER_MS = 40;

interface ScrollRecord {
  index: number;
  top: number;
  left: number;
}

interface CapturedSnapshot {
  root: HTMLElement;
  rootTop: number;
  rootLeft: number;
  scrolls: ScrollRecord[];
}

function captureSnapshot(source: HTMLElement): CapturedSnapshot {
  const scrolls: ScrollRecord[] = [];
  const srcDescendants = source.querySelectorAll<HTMLElement>('*');
  for (let i = 0; i < srcDescendants.length; i++) {
    const el = srcDescendants[i];
    if (el.scrollTop > 0 || el.scrollLeft > 0) {
      scrolls.push({ index: i, top: el.scrollTop, left: el.scrollLeft });
    }
  }

  const clone = source.cloneNode(true) as HTMLElement;
  clone.setAttribute('aria-hidden', 'true');
  clone.style.pointerEvents = 'none';
  clone.style.userSelect = 'none';
  clone.removeAttribute('id');
  clone.removeAttribute('data-testid');

  const descendants = clone.querySelectorAll<HTMLElement>('*');
  for (let i = 0; i < descendants.length; i++) {
    const node = descendants[i];
    if (node.hasAttribute('id')) node.removeAttribute('id');
    if (node.hasAttribute('data-testid')) node.removeAttribute('data-testid');
    if (node.hasAttribute('name')) node.removeAttribute('name');
    if (node.hasAttribute('for')) node.removeAttribute('for');
    if (node.tabIndex >= 0) node.tabIndex = -1;
    // Freeze any ongoing animations inside the frozen paper leaf snapshot
    if (node.className && typeof node.className === 'string' && node.className.includes('animate-')) {
      node.style.animation = 'none';
    }
  }

  return {
    root: clone,
    rootTop: source.scrollTop,
    rootLeft: source.scrollLeft,
    scrolls,
  };
}

function restoreSnapshotScrolls(mountedClone: HTMLElement, snapshot: CapturedSnapshot): void {
  if (snapshot.rootTop > 0) mountedClone.scrollTop = snapshot.rootTop;
  if (snapshot.rootLeft > 0) mountedClone.scrollLeft = snapshot.rootLeft;
  if (snapshot.scrolls.length === 0) return;

  const descendants = mountedClone.querySelectorAll<HTMLElement>('*');
  for (let i = 0; i < snapshot.scrolls.length; i++) {
    const rec = snapshot.scrolls[i];
    const target = descendants[rec.index];
    if (target) {
      target.scrollTop = rec.top;
      target.scrollLeft = rec.left;
    }
  }
}

function isReducedMotionEnabled(propReduced: boolean): boolean {
  if (propReduced) return true;
  if (typeof window === 'undefined') return true;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

interface ActiveFlip {
  id: number;
  dir: 'forward' | 'backward';
  isSpread: boolean;
  outgoing: CapturedSnapshot;
  incoming: CapturedSnapshot;
  lockedHeight: number;
}

/**
 * Physical 3D Passport Page-Flipping Engine (Visabound v8.3):
 * - Keeps active {children} inside ONE permanent, never-unmounted wrapper so changing pageKey
 *   NEVER unmounts/remounts inner state or spawns duplicate live React trees.
 * - Paints the REAL outgoing page half on the leaf's front face AND the REAL incoming page half
 *   on the turning leaf's opaque back face (`rotateY(180deg) translateZ(0.6px)`, opacity: 1)
 *   so there are ZERO blank placeholder watermarks and ZERO end-of-flip snap.
 * - Preserves exact `scrollTop`/`scrollLeft` of every scrollable inner list across clones.
 * - Uses imperative pre-capture (`captureBeforeFlip`) on actual tab/spread switches + settled
 *   rAF fallback — ZERO global `pointerdown` full-DOM cloning overhead.
 */
export const FlipLeafTransition = forwardRef<FlipLeafHandle, FlipLeafTransitionProps>(
  (
    {
      pageKey,
      direction = 'forward',
      mode = 'spread',
      reducedMotion = false,
      className = '',
      children,
    },
    ref
  ) => {
    const contentRef = useRef<HTMLDivElement | null>(null);
    const prevKeyRef = useRef<string>(pageKey);
    const cachedSnapshotRef = useRef<CapturedSnapshot | null>(null);
    const cachedHeightRef = useRef<number>(0);
    const flipCounterRef = useRef<number>(0);
    const isFlippingRef = useRef<boolean>(false);
    const timerRef = useRef<number | null>(null);

    const [activeFlip, setActiveFlip] = useState<ActiveFlip | null>(null);

    const captureCurrentContent = useCallback((allowDuringFlip = false) => {
      const el = contentRef.current;
      if (!el) return;
      if (isFlippingRef.current && !allowDuringFlip) return;
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) cachedHeightRef.current = h;
      cachedSnapshotRef.current = captureSnapshot(el);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        captureBeforeFlip: () => {
          if (isReducedMotionEnabled(reducedMotion)) return;
          // Allow capturing live underlying content even mid-flip so rapid consecutive clicks stay smooth
          captureCurrentContent(true);
        },
      }),
      [reducedMotion, captureCurrentContent]
    );

    // Keep a fresh static DOM snapshot once render settles (safe fallback when captureBeforeFlip isn't called)
    useEffect(() => {
      if (activeFlip || isReducedMotionEnabled(reducedMotion)) return;
      const raf = window.requestAnimationFrame(() => {
        captureCurrentContent(false);
      });
      return () => window.cancelAnimationFrame(raf);
    }, [pageKey, activeFlip, reducedMotion, captureCurrentContent]);

    const finishFlip = useCallback(() => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      isFlippingRef.current = false;
      setActiveFlip(null);
    }, []);

    // Synchronous pre-paint transition trigger right after React commits incoming {children}
    useLayoutEffect(() => {
      if (prevKeyRef.current === pageKey) return;
      prevKeyRef.current = pageKey;

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      if (
        isReducedMotionEnabled(reducedMotion) ||
        !cachedSnapshotRef.current ||
        !contentRef.current
      ) {
        isFlippingRef.current = false;
        setActiveFlip(null);
        return;
      }

      const isDesktopSpread =
        mode === 'spread' && typeof window !== 'undefined' && window.innerWidth >= 1024;

      const incomingH = Math.round(contentRef.current.getBoundingClientRect().height);
      const lockedHeight = Math.max(cachedHeightRef.current, incomingH, 0);

      const outgoingSnapshot = cachedSnapshotRef.current;
      const incomingSnapshot = captureSnapshot(contentRef.current);

      // Prime cache with the newly committed page so rapid consecutive clicks always have the latest outgoing page
      cachedSnapshotRef.current = incomingSnapshot;
      if (incomingH > 0) cachedHeightRef.current = incomingH;

      const nextId = ++flipCounterRef.current;
      isFlippingRef.current = true;

      setActiveFlip({
        id: nextId,
        dir: direction,
        isSpread: isDesktopSpread,
        outgoing: outgoingSnapshot,
        incoming: incomingSnapshot,
        lockedHeight,
      });

      const duration = isDesktopSpread ? DESKTOP_DURATION_MS : MOBILE_DURATION_MS;
      timerRef.current = window.setTimeout(() => {
        if (flipCounterRef.current === nextId) {
          finishFlip();
        }
      }, duration + SAFETY_BUFFER_MS);
    }, [pageKey, direction, mode, reducedMotion, finishFlip]);

    useEffect(() => {
      return () => {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
      };
    }, []);

    const handleLeafAnimEnd = (e: React.AnimationEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      finishFlip();
    };

    const isMobileFlip = Boolean(activeFlip && !activeFlip.isSpread);
    const mobileInClass =
      isMobileFlip && activeFlip
        ? activeFlip.dir === 'forward'
          ? 'animate-sheet-unfold-in-fwd'
          : 'animate-sheet-unfold-in-bwd'
        : '';

    return (
      <div
        className={`relative bg-[#F5EFE2] ${className}`}
        style={
          activeFlip && activeFlip.lockedHeight > 0
            ? { minHeight: `${activeFlip.lockedHeight}px` }
            : undefined
        }
        data-testid="flip-leaf-stage"
        data-flip-active={activeFlip ? 'true' : 'false'}
        data-flip-dir={activeFlip?.dir ?? direction}
      >
        {/* ONE PERMANENT, NEVER-UNMOUNTED LIVE REACT TREE */}
        <div
          ref={contentRef}
          className={`relative z-10 w-full ${mobileInClass}`}
        >
          {children}
        </div>

        {/* DESKTOP TWO-PAGE SPINE-HINGED 3D LEAF OVERLAY (SINGLE UN-NESTED PERSPECTIVE STAGE) */}
        {activeFlip && activeFlip.isSpread && (
          <div
            key={`spread-flip-${activeFlip.id}`}
            aria-hidden="true"
            className="passport-3d-stage pointer-events-none absolute inset-0 z-30"
          >
            {/* Stationary opposite half of the outgoing spread stays painted underneath until the turning leaf lands */}
            {activeFlip.dir === 'forward' ? (
              <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden z-10 bg-[#F5EFE2] rounded-bl-xl">
                <SnapshotSlot
                  flipId={activeFlip.id}
                  side="left"
                  snapshot={activeFlip.outgoing}
                />
              </div>
            ) : (
              <div className="absolute inset-y-0 left-1/2 w-1/2 overflow-hidden z-10 bg-[#F5EFE2] rounded-br-xl">
                <SnapshotSlot
                  flipId={activeFlip.id}
                  side="right"
                  snapshot={activeFlip.outgoing}
                />
              </div>
            )}

            {/* Cast Shadow A (0% -> 50%): Shadow cast onto the newly uncovered incoming page as leaf lifts */}
            <div
              className={`absolute inset-y-0 z-20 animate-leaf-shadow-uncover ${
                activeFlip.dir === 'forward'
                  ? 'left-1/2 w-1/2 bg-gradient-to-r from-[#090D16]/44 via-[#090D16]/16 to-transparent'
                  : 'left-0 w-1/2 bg-gradient-to-l from-[#090D16]/44 via-[#090D16]/16 to-transparent'
              }`}
            />

            {/* Cast Shadow B (50% -> 100%): Soft landing shadow cast onto the opposite page as leaf settles */}
            <div
              className={`absolute inset-y-0 z-20 animate-leaf-shadow-land ${
                activeFlip.dir === 'forward'
                  ? 'left-0 w-1/2 bg-gradient-to-l from-[#090D16]/42 via-[#090D16]/14 to-transparent'
                  : 'left-1/2 w-1/2 bg-gradient-to-r from-[#090D16]/42 via-[#090D16]/14 to-transparent'
              }`}
            />

            {/* Hinged 3D Paper Leaf Turning Around the Center Sewn Spine */}
            <div
              onAnimationEnd={handleLeafAnimEnd}
              className={`passport-3d-preserve absolute inset-y-0 w-1/2 z-30 will-change-transform ${
                activeFlip.dir === 'forward'
                  ? 'left-1/2 origin-left animate-leaf-forward'
                  : 'left-0 origin-right animate-leaf-backward'
              }`}
            >
              {/* FRONT FACE (0deg -> 90deg): Actual outgoing page half lifted off the spread */}
              <div
                data-testid="flip-leaf-front"
                className={`passport-3d-face absolute inset-0 overflow-hidden bg-[#F5EFE2] ${
                  activeFlip.dir === 'forward'
                    ? 'rounded-br-xl shadow-[-8px_0_26px_rgba(9,13,22,0.28)]'
                    : 'rounded-bl-xl shadow-[8px_0_26px_rgba(9,13,22,0.28)]'
                }`}
                style={{ transform: 'translateZ(0.6px)' }}
              >
                <SnapshotSlot
                  flipId={activeFlip.id}
                  side={activeFlip.dir === 'forward' ? 'right' : 'left'}
                  snapshot={activeFlip.outgoing}
                />
                {/* Spine curvature shading */}
                <div
                  className={`absolute inset-0 ${
                    activeFlip.dir === 'forward'
                      ? 'bg-gradient-to-r from-[#0E1525]/18 via-transparent to-transparent'
                      : 'bg-gradient-to-l from-[#0E1525]/18 via-transparent to-transparent'
                  }`}
                />
                {/* Dynamic moving specular paper-curl sheen (0% -> 50%) */}
                <div
                  className={`absolute inset-0 ${
                    activeFlip.dir === 'forward'
                      ? 'animate-leaf-sheen-front-fwd'
                      : 'animate-leaf-sheen-front-bwd'
                  }`}
                />
                {/* Crisp 1.5px warm-cream outer deckle paper thickness highlight */}
                <div
                  className={`absolute inset-y-0 w-[1.5px] bg-[#FFFDF8]/95 ${
                    activeFlip.dir === 'forward' ? 'right-0' : 'left-0'
                  }`}
                />
              </div>

              {/* BACK FACE (90deg -> 180deg): ACTUAL INCOMING PAGE HALF — opaque opacity:1 throughout, ZERO snap! */}
              <div
                data-testid="flip-leaf-back"
                className={`passport-3d-back absolute inset-0 overflow-hidden bg-[#F5EFE2] ${
                  activeFlip.dir === 'forward'
                    ? 'rounded-bl-xl shadow-[8px_0_26px_rgba(9,13,22,0.26)]'
                    : 'rounded-br-xl shadow-[-8px_0_26px_rgba(9,13,22,0.26)]'
                }`}
                style={{ transform: 'rotateY(180deg) translateZ(0.6px)' }}
              >
                <SnapshotSlot
                  flipId={activeFlip.id}
                  side={activeFlip.dir === 'forward' ? 'left' : 'right'}
                  snapshot={activeFlip.incoming}
                />
                {/* Spine curvature shading along the edge that meets the sewn center gutter */}
                <div
                  className={`absolute inset-0 ${
                    activeFlip.dir === 'forward'
                      ? 'bg-gradient-to-l from-[#0E1525]/18 via-transparent to-transparent'
                      : 'bg-gradient-to-r from-[#0E1525]/18 via-transparent to-transparent'
                  }`}
                />
                {/* Dynamic moving specular paper-curl sheen (50% -> 100%) */}
                <div
                  className={`absolute inset-0 ${
                    activeFlip.dir === 'forward'
                      ? 'animate-leaf-sheen-back-fwd'
                      : 'animate-leaf-sheen-back-bwd'
                  }`}
                />
                {/* Crisp 1.5px warm-cream outer deckle edge along the swinging side */}
                <div
                  className={`absolute inset-y-0 w-[1.5px] bg-[#FFFDF8]/95 ${
                    activeFlip.dir === 'forward' ? 'left-0' : 'right-0'
                  }`}
                />
              </div>
            </div>
          </div>
        )}

        {/* MOBILE / SINGLE-PAGE OVERLAY (Synchronized 260ms fold-out & unfold-in on opaque cream floor) */}
        {activeFlip && !activeFlip.isSpread && (
          <div
            key={`single-flip-${activeFlip.id}`}
            aria-hidden="true"
            className="passport-3d-stage pointer-events-none absolute inset-0 z-30 overflow-hidden"
          >
            <div
              onAnimationEnd={handleLeafAnimEnd}
              className={`absolute inset-0 bg-[#F5EFE2] will-change-transform ${
                activeFlip.dir === 'forward'
                  ? 'animate-sheet-fold-out-fwd shadow-[-8px_0_24px_rgba(0,0,0,0.26)]'
                  : 'animate-sheet-fold-out-bwd shadow-[8px_0_24px_rgba(0,0,0,0.26)]'
              }`}
            >
              <SnapshotSlot
                flipId={activeFlip.id}
                side="full"
                snapshot={activeFlip.outgoing}
              />
              <div
                className={`absolute inset-y-0 w-[1.5px] bg-[#FFFDF8]/90 ${
                  activeFlip.dir === 'forward' ? 'right-0' : 'left-0'
                }`}
              />
            </div>
          </div>
        )}
      </div>
    );
  }
);

FlipLeafTransition.displayName = 'FlipLeafTransition';

interface SnapshotSlotProps {
  flipId: number;
  side: 'left' | 'right' | 'full';
  snapshot: CapturedSnapshot;
}

/**
 * Memoized static DOM snapshot host: mounts once per (flipId, side) via useLayoutEffect
 * so parent re-renders never re-clone or re-insert DOM subtrees mid-flip.
 */
const SnapshotSlot = memo<SnapshotSlotProps>(
  ({ flipId, side, snapshot }) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const snapshotRef = useRef<CapturedSnapshot>(snapshot);
    snapshotRef.current = snapshot;

    useLayoutEffect(() => {
      const host = hostRef.current;
      const snap = snapshotRef.current;
      if (!host || !snap) return;
      const cloned = snap.root.cloneNode(true) as HTMLElement;
      if (side === 'full') {
        cloned.style.width = '100%';
      } else {
        cloned.style.width = '200%';
        cloned.style.maxWidth = 'none';
        cloned.style.position = 'relative';
        cloned.style.left = side === 'right' ? '-100%' : '0%';
      }
      host.replaceChildren(cloned);
      restoreSnapshotScrolls(cloned, snap);
    }, [flipId, side]);

    return <div ref={hostRef} className="w-full h-full" />;
  },
  (prev, next) => prev.flipId === next.flipId && prev.side === next.side
);

SnapshotSlot.displayName = 'SnapshotSlot';
