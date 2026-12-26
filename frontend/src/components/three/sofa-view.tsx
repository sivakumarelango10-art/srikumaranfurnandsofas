'use client';

import { useReducedMotion } from 'motion/react';
import { Component, type ComponentType, useCallback, useEffect, useRef, useState } from 'react';
import type { SofaSceneProps } from './sofa-scene';

class CatchFailure extends Component<{ onFail: () => void; children: React.ReactNode }> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override componentDidCatch(error: unknown) {
    console.error('The 3D view stopped working.', error);
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

const canDraw = () => document.createElement('canvas').getContext('webgl2') !== null;

interface SofaViewProps extends Omit<SofaSceneProps, 'still' | 'onReady' | 'onLost'> {
  /** Says what is shown, for people who cannot see it. */
  label: string;
  /** Shown while the 3D loads, and in its place where it cannot run. */
  poster: React.ReactNode;
  /** Buttons laid over the lower edge can set --bar to their height, which keeps the loading note above them. */
  className?: string;
}

/** A sofa in 3D. It loads only when it is about to be seen. */
export function SofaView({ label, poster, className = '', ...scene }: SofaViewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [Scene, setScene] = useState<ComponentType<SofaSceneProps> | null>(null);
  const [{ state, attempt }, setNow] = useState<{ state: 'waiting' | 'loading' | 'ready' | 'failed' | 'unable'; attempt: number }>({ state: 'waiting', attempt: 0 });
  const still = useReducedMotion() ?? false;

  // A view that was given up reports the loss of its drawing surface late. That must not end the next attempt.
  const fail = useCallback((failed: number) => setNow((now) => (now.attempt === failed ? { ...now, state: 'failed' } : now)), []);

  const load = useCallback(
    (next: number) => {
      if (!canDraw()) return setNow({ state: 'unable', attempt: next });
      setNow({ state: 'loading', attempt: next });
      import('./sofa-scene').then(
        (scene) => setScene(() => scene.default),
        (error: unknown) => {
          console.error('The 3D view could not be downloaded.', error);
          fail(next);
        },
      );
    },
    [fail],
  );

  useEffect(() => {
    // Not a moment earlier: 3D is the heaviest part of the site, and the still picture is already there.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      load(1);
    });
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, [load]);

  const showing = state === 'ready';
  const note = 'absolute inset-x-0 bg-ivory/95 px-5 text-stone';
  return (
    // A finger moving up or down over the sofa scrolls the page. Sideways, it turns the sofa.
    <div ref={frame} className={`relative overflow-hidden [&_canvas]:touch-pan-y! ${className}`} data-3d={state}>
      <div aria-hidden={showing} className={`absolute inset-0 transition-opacity duration-500 ${showing ? 'opacity-0' : ''}`}>
        {poster}
      </div>
      {Scene && (state === 'loading' || showing) && (
        <div
          role="img"
          aria-label={label}
          className={`absolute inset-0 cursor-grab transition-opacity duration-500 active:cursor-grabbing ${showing ? '' : 'opacity-0'}`}
        >
          <CatchFailure key={attempt} onFail={() => fail(attempt)}>
            <Scene {...scene} still={still} onReady={() => setNow((now) => (now.state === 'loading' ? { ...now, state: 'ready' } : now))} onLost={() => fail(attempt)} />
          </CatchFailure>
        </div>
      )}
      {state === 'loading' && <p className={`${note} appear-late bottom-(--bar,0px) py-2 text-center`}>Loading the 3D view</p>}
      {state === 'unable' && (
        <p role="status" className={`${note} bottom-0 py-3`}>
          3D cannot run on this device, so this is a still picture. Every choice still works.
        </p>
      )}
      {state === 'failed' && (
        <div role="status" className={`${note} bottom-0 flex flex-wrap items-center justify-between gap-x-6`}>
          <p className="py-3">3D did not load, so this is a still picture. Every choice still works.</p>
          <button type="button" onClick={() => load(attempt + 1)} className="min-h-12 font-medium text-teal underline decoration-1 underline-offset-8">
            Try 3D again
          </button>
        </div>
      )}
    </div>
  );
}
