export function SceneLoader() {
  return (
    <div className="scene-loader" role="status" aria-live="polite">
      <div className="loader-orbit" aria-hidden="true">
        <i />
      </div>
      <span>Aligning orbital frame</span>
      <small>Loading local Earth textures</small>
    </div>
  );
}
