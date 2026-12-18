import React from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './frontend.css';
import App from './app';

class ErrorBoundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() { return this.state.error ? <main className="error-page"><h1>Something interrupted your workspace.</h1><p>Refresh the page to reconnect. Saved reports remain on the server.</p><button className="button primary" onClick={() => window.location.reload()}>Refresh page</button></main> : this.props.children; }
}
createRoot(document.getElementById('root')).render(<ErrorBoundary><App/></ErrorBoundary>);
