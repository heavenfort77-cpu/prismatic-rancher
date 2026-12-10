// ===== UPLOAD =====
// Leaf module (R3, owner rule 26: update only on change). A pool's matrices go to the graphics chip
// only when one of them changed, and a pool with nothing showing (every scale 0) is not drawn.
// Call it in place of instanceMatrix.needsUpdate, once the pool's matrices are set for the frame.
// HOT
export function sent(mesh) {
  const a = mesh.instanceMatrix.array;
  let was = mesh.userData.sent;
  let moved = false;
  if (was === undefined) {
    // HOT-OK: once per pool, on its first frame.
    was = mesh.userData.sent = new Float32Array(a.length);
    moved = true;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] === was[i]) continue;
    was[i] = a[i];
    moved = true;
  }
  if (moved) mesh.instanceMatrix.needsUpdate = true;
  let live = false;
  for (let i = 0; i < a.length && !live; i += 16) live = a[i] !== 0 || a[i + 1] !== 0 || a[i + 2] !== 0;
  if (mesh.visible !== live) mesh.visible = live;
}
