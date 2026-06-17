export default function LoadingPanel() {
  return (
    <div className="panel loading-panel">
      <div className="loading-visual">
        <div className="pulse-ring" />
        <div className="spinner-lg" aria-hidden="true" />
      </div>
      <h2 className="loading-title">Authentication in progress</h2>
      <p className="loading-subtitle">
        Complete login in the browser window. Do not close it until redirect finishes.
      </p>
    </div>
  );
}
