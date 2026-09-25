import { useEffect, useRef, type RefObject } from "react";
import type { Mesh, Object3D } from "three";
import { announceTurn } from "./keyboard";
import { chooseDragAxis, faceFromPoint, moveFor, type SignedAxis, type Vec3 } from "./gestures";
import type { PuzzleSize } from "./size";
import type { CubeApi } from "./useCube";

let box3: typeof import("three").Box3 | null = null;
let vector3: typeof import("three").Vector3 | null = null;

type Drag = {
  pointerId: number;
  startX: number;
  startY: number;
  point: Vec3;
  normal: SignedAxis;
  half: number;
  fired: boolean;
};

export function useGestures(
  hostRef: RefObject<HTMLElement | null>,
  size: PuzzleSize,
  api: CubeApi,
  onMove?: (move: string) => void,
): void {
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }
    let cancelled = false;
    let detach = () => {};
    void import("three").then(({ Box3: Box3Ctor, Raycaster, Vector2, Vector3: Vector3Ctor }) => {
      if (cancelled) {
        return;
      }
      box3 = Box3Ctor;
      vector3 = Vector3Ctor;
      const raycaster = new Raycaster();
      const pointer = new Vector2();
    let drag: Drag | null = null;

    const onPointerDown = (event: PointerEvent) => {
      if (drag && event.pointerId !== drag.pointerId) {
        cancel(host);
        return;
      }
      const scene = api.getScene();
      if (!scene) {
        return;
      }
      const { canvas, camera, puzzleObject } = scene;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return;
      }
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      camera.updateMatrixWorld(true);
      puzzleObject.updateWorldMatrix(true, true);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster
        .intersectObject(puzzleObject, true)
        .find((item) => shown(item.object));
      if (!hit) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      host.setPointerCapture(event.pointerId);
      const local = puzzleObject.worldToLocal(hit.point.clone());
      const half = localHalf(puzzleObject);
      if (half === 0) {
        if (host.hasPointerCapture(event.pointerId)) {
          host.releasePointerCapture(event.pointerId);
        }
        return;
      }
      const point = { x: local.x, y: local.y, z: local.z };
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        point,
        normal: faceFromPoint(point, half),
        half,
        fired: false,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId || drag.fired) {
        return;
      }
      const active = drag;
      const screenDelta = {
        x: event.clientX - active.startX,
        y: event.clientY - active.startY,
      };
      const distance = Math.hypot(screenDelta.x, screenDelta.y);
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (distance < (coarse ? 16 : 12)) {
        return;
      }
      active.fired = true;
      const scene = api.getScene();
      if (!scene) {
        return;
      }
      const dragAxis = chooseDragAxis(active.normal, screenDelta, (axis) => {
        const origin = project(scene, active.point);
        const nudged = {
          x: active.point.x + axis.x * 0.1,
          y: active.point.y + axis.y * 0.1,
          z: active.point.z + axis.z * 0.1,
        };
        const next = project(scene, nudged);
        return { x: next.x - origin.x, y: next.y - origin.y };
      });
      if (!dragAxis) {
        return;
      }
      const move = moveFor(
        active.normal,
        dragAxis,
        {
          x: active.point.x / active.half,
          y: active.point.y / active.half,
          z: active.point.z / active.half,
        },
        size,
      );
      if (!move) {
        return;
      }
      host.dataset.lastMove = move;
      announceTurn(move);
      const apply = onMoveRef.current ?? api.applyMove;
      apply(move);
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointerId) {
        return;
      }
      cancel(host);
    };

    function cancel(target: HTMLElement) {
      if (drag && target.hasPointerCapture(drag.pointerId)) {
        target.releasePointerCapture(drag.pointerId);
      }
      drag = null;
    }

    const markReady = window.setInterval(() => {
      if (api.getScene()) {
        host.dataset.sceneReady = "true";
        window.clearInterval(markReady);
      }
    }, 50);

      host.addEventListener("pointerdown", onPointerDown, true);
      host.addEventListener("pointermove", onPointerMove);
      host.addEventListener("pointerup", onPointerEnd);
      host.addEventListener("pointercancel", onPointerEnd);
      detach = () => {
        window.clearInterval(markReady);
        host.removeEventListener("pointerdown", onPointerDown, true);
        host.removeEventListener("pointermove", onPointerMove);
        host.removeEventListener("pointerup", onPointerEnd);
        host.removeEventListener("pointercancel", onPointerEnd);
      };
    });
    return () => {
      cancelled = true;
      detach();
    };
  }, [api, hostRef, size]);
}

function shown(object: Object3D): boolean {
  let current: Object3D | null = object;
  while (current) {
    if (!current.visible) {
      return false;
    }
    current = current.parent;
  }
  return true;
}

function localHalf(object: Object3D): number {
  object.updateWorldMatrix(true, true);
  const Box3Ctor = box3;
  if (!Box3Ctor) {
    return 0;
  }
  const box = new Box3Ctor();
  object.traverse((child) => {
    if (!child.visible || !isMesh(child)) {
      return;
    }
    const { geometry } = child;
    if (!geometry.boundingBox) {
      geometry.computeBoundingBox();
    }
    if (!geometry.boundingBox) {
      return;
    }
    box.union(geometry.boundingBox.clone().applyMatrix4(child.matrixWorld));
  });
  if (box.isEmpty()) {
    return 0;
  }
  box.applyMatrix4(object.matrixWorld.clone().invert());
  const Vector3Ctor = vector3;
  if (!Vector3Ctor) {
    return 0;
  }
  const extent = new Vector3Ctor();
  box.getSize(extent);
  return Math.max(extent.x, extent.y, extent.z) / 2;
}

function isMesh(object: Object3D): object is Mesh {
  return "isMesh" in object && object.isMesh === true;
}

function project(
  scene: NonNullable<ReturnType<CubeApi["getScene"]>>,
  point: Vec3,
): { x: number; y: number } {
  const Vector3Ctor = vector3;
  if (!Vector3Ctor) {
    return { x: 0, y: 0 };
  }
  const vector = new Vector3Ctor(point.x, point.y, point.z);
  scene.puzzleObject.localToWorld(vector);
  scene.camera.updateMatrixWorld();
  vector.project(scene.camera);
  const rect = scene.canvas.getBoundingClientRect();
  return {
    x: (vector.x * 0.5 + 0.5) * rect.width,
    y: (-vector.y * 0.5 + 0.5) * rect.height,
  };
}
