// copied from memory-den src/den/lib/scene/dispose.ts
/**
 * Freeing what a rebuild leaves behind. three frees nothing on `remove()` or
 * `clear()`: a geometry, a material and the textures on it stay on the GPU
 * until something calls `dispose()` (docs/modelling-guide.md, budgets:
 * "DISPOSE what you built when you rebuild it"). `disposeTree(root)` walks a
 * subtree and disposes every resource it OWNS, calls each object's
 * `userData.dispose` hook, and leaves every SHARED resource alone.
 *
 * The owned-vs-shared rule: a resource is shared when a CACHE owns it and
 * hands the same instance to every builder that asks (`cachedMat`, `makeTex`,
 * a module's one leaf texture, a style cache's pieces); the cache marks it
 * with `shared(x)` at creation and is the only thing that may dispose it.
 * Everything else a builder makes is owned by the tree it hangs in and goes
 * with it. The mark is a registry, not `userData`: `Texture.clone()`,
 * `Material.clone()` and `BufferGeometry.clone()` all copy `userData`, and
 * a clone of a cached texture (the shell's walls) is a new GPU resource the
 * tree owns.
 */
import * as THREE from 'three';

type Resource = THREE.BufferGeometry | THREE.Material | THREE.Texture;

const SHARED: WeakSet<object> = new WeakSet();

/** mark a cached resource as shared: `disposeTree` leaves it alone; the cache that made it frees it */
export function shared<T extends object>(resource: T): T {
  SHARED.add(resource);
  return resource;
}

export function isShared(resource: object): boolean {
  return SHARED.has(resource);
}

/** a cache giving a resource up (it frees it itself, or hands it over): shared no more */
export function unshare<T extends object>(resource: T): T {
  SHARED.delete(resource);
  return resource;
}

/** every texture slot a built-in material may carry */
const TEXTURE_SLOTS: readonly string[] = [
  'map', 'emissiveMap', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap',
  'alphaMap', 'displacementMap', 'envMap', 'specularMap', 'gradientMap', 'matcap',
];

/** the textures a material holds, in its slots or (a shader) its uniforms */
export function texturesOf(m: THREE.Material): THREE.Texture[] {
  const out: THREE.Texture[] = [];
  const slots = m as unknown as Record<string, unknown>;
  for (const k of TEXTURE_SLOTS) {
    const t = slots[k] as THREE.Texture | null | undefined;
    if (t !== null && t !== undefined && t.isTexture) { out.push(t); }
  }
  const sm = m as THREE.ShaderMaterial;
  if (sm.isShaderMaterial) {
    for (const u of Object.values(sm.uniforms)) {
      const v = u.value as THREE.Texture | null | undefined;
      if (v !== null && v !== undefined && v.isTexture) { out.push(v); }
    }
  }
  return out;
}

const asList = (m: unknown): THREE.Material[] => (Array.isArray(m) ? m : m ? [m] : []) as THREE.Material[];

/** the materials an object wears: its own, and the tree view's faded copies and originals kept on it (scene/index.ts fadeAll) */
export function materialsOf(o: THREE.Object3D): THREE.Material[] {
  const m = o as THREE.Mesh;
  return [...asList(m.material), ...asList(o.userData.fadeMat), ...asList(o.userData.fadeOrig)];
}

/** dispose everything the subtree owns: geometries, materials, their
    textures, instance attributes, lights' shadow maps; never touch a shared
    resource; then call each object's `userData.dispose` hook (a cache's
    release: the hooks run AFTER the walk, so what a cache frees there the
    walk has already passed over as shared). The objects stay in the graph:
    the caller removes or clears them. */
export function disposeTree(root: THREE.Object3D): void {
  const done: Set<object> = new Set();
  const hooks: Array<() => void> = [];
  const free = (r: Resource): void => {
    if (done.has(r) || SHARED.has(r)) { return; }
    done.add(r);
    r.dispose();
  };
  root.traverse((o: THREE.Object3D): void => {
    const hook: unknown = o.userData.dispose;
    if (typeof hook === 'function') { hooks.push(hook as () => void); }
    const mesh = o as THREE.Mesh;
    // (a Sprite's geometry is three's one static quad, every sprite's)
    if (mesh.geometry !== undefined && !(o as THREE.Sprite).isSprite) { free(mesh.geometry); }
    for (const m of materialsOf(o)) {
      if (SHARED.has(m)) { continue; }   // a shared material's textures are its own
      for (const t of texturesOf(m)) { free(t); }
      free(m);
    }
    const instanced = o as THREE.InstancedMesh;
    if (instanced.isInstancedMesh) { instanced.dispose(); }
    const light = o as THREE.Light & { shadow?: THREE.LightShadow };
    if (light.isLight) {
      light.shadow?.map?.dispose();
      light.dispose();
    }
  });
  for (const hook of hooks) { hook(); }
}
