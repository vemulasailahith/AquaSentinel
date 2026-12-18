import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Droplets, RefreshCw } from 'lucide-react';
import { errorMessage, fieldErrors as extractFieldErrors, label } from './api';

const FormErrorContext = createContext({});

export function Brand({ light = false }) {
  return <Link to="/" className={`brand ${light ? 'light' : ''}`}><span className="brand-icon"><Droplets size={25}/></span><span>Aqua<span className="brand-thin">Sentinel</span><small>EVERY DROP MATTERS</small></span></Link>;
}
export function Field({ title, name, children, hint, ...props }) {
  const id = useId();
  const errors = useContext(FormErrorContext);
  const childName = children?.props?.name || name;
  const fieldError = childName ? errors[childName] : undefined;
  const describedBy = [hint ? `${id}-help` : null, fieldError ? `${id}-err` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{title}</label>
      {children
        ? React.cloneElement(children, { id, 'aria-describedby': describedBy, 'aria-invalid': fieldError ? 'true' : undefined })
        : <input className="form-control" id={id} name={name} aria-describedby={describedBy} aria-invalid={fieldError ? 'true' : undefined} {...props}/>}
      {fieldError && <small id={`${id}-err`} className="field-error" role="alert">{fieldError}</small>}
      {hint && <small id={`${id}-help`} className="field-help">{hint}</small>}
    </div>
  );
}
export function Notice({ children, success = false, warning = false }) {
  return children ? <div role={success ? 'status' : 'alert'} className={`alert ${success ? 'success' : warning ? 'warning' : ''}`}>{children}</div> : null;
}
export function Badge({ status }) { return <span className={`badge status-${status?.toLowerCase()}`}><i/>{label(status)}</span>; }
export function Loading() { return <div className="empty-state" role="status"><RefreshCw className="spin" size={25}/><p>Loading your workspace…</p></div>; }
export function Empty({ title, children }) { return <div className="empty-state"><Droplets size={30}/><h3>{title}</h3>{children && <p>{children}</p>}</div>; }
export function Form({ children, onSave, submit = 'Save changes', disabled = false }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [inlineErrors, setInlineErrors] = useState({});
  const errorRef = useRef();
  return (
    <FormErrorContext.Provider value={inlineErrors}>
      <form onSubmit={async e => {
        e.preventDefault(); if (busy) return;
        const values = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true); setError(''); setInlineErrors({});
        try { await onSave(values); }
        catch (err) {
          setInlineErrors(extractFieldErrors(err));
          setError(errorMessage(err));
          requestAnimationFrame(() => errorRef.current?.focus());
        }
        finally { setBusy(false); }
      }}>
        <div ref={errorRef} tabIndex={-1}><Notice>{error}</Notice></div>
        <fieldset disabled={busy || disabled}>
          {children}
          <button className="button primary" type="submit" disabled={busy || disabled}>
            {busy ? 'Saving…' : submit}<ArrowRight size={16}/>
          </button>
        </fieldset>
      </form>
    </FormErrorContext.Provider>
  );
}
export function Pager({ data, page, setPage }) {
  if (!data) return null;
  return <div className="pager"><span>{data.totalElements} records · Page {page + 1} of {Math.max(1, data.totalPages)}</span><div><button className="button secondary" onClick={() => setPage(page - 1)} disabled={page === 0}>Previous page</button><button className="button secondary" onClick={() => setPage(page + 1)} disabled={data.last || page + 1 >= data.totalPages}>Next page</button></div></div>;
}
export function useResource(loader, dependencies = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: '' });
    Promise.resolve().then(() => loader(controller.signal)).then(data => {
      if (!controller.signal.aborted) setState({ data, loading: false, error: '' });
    }).catch(error => { if (!controller.signal.aborted) setState({ data: null, loading: false, error: errorMessage(error) }); });
    return () => controller.abort();
  }, [...dependencies, version]);
  return { ...state, reload: () => setVersion(v => v + 1) };
}
export function Resource({ state, children }) {
  if (state.loading) return <Loading/>;
  if (state.error) return <><Notice>{state.error}</Notice><button className="button secondary" onClick={state.reload}>Try again</button></>;
  return children(state.data);
}
